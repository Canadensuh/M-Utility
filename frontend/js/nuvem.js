/* =========================================================
   nuvem.js — o banco online do M-Utility (Supabase)
   O app continua trabalhando com a cópia do navegador (js/api.js),
   e este módulo mantém essa cópia igual ao banco online:
   - Cada volume, crachá, cliente e registro de auditoria é uma linha
     na tabela mutility_registros (colecao + id). Só o que mudou trafega.
   - Antes de gravar, puxa o que os outros computadores mudaram; depois
     de gravar, envia o que mudou aqui. Se a internet cair, o app segue
     com a cópia local e envia o que ficou pendente quando voltar.
   - Ao vivo (Realtime): o que outro computador grava chega em segundos
     e a tela se atualiza sozinha.
   - Salas ao vivo (Nuvem.sala): só repassam mensagens, sem gravar (o Ambiente Virtual).
   - Ambiente Virtual (Nuvem.ambiente): onde cada Helpy ficou e as últimas 100 mensagens do chat,
     em linhas próprias (colecao "ambiente" e "ambiente-chat"), fora da cópia local do app.
   - Login: cada crachá entra com o próprio e-mail e senha do Supabase
     (Authentication › Users). Sem esse login, o banco não abre.
   - #IDs sem repetir: a numeração é reservada no banco (mutility_proximo).
   - Fotos dos anexos: ficam no Storage (bucket "anexos").
   Precisa, antes: supabase-js (CDN), js/sessao.js e js/api.js.
   ========================================================= */

const Nuvem = (() => {
  const URL_PROJETO = 'https://suuheydnwgyjszmtsjuz.supabase.co';
  const CHAVE_PUBLICA = 'sb_publishable_1grigVg8YeHfbHyAUV81_Q_tSCRgu_Y';
  const TABELA = 'mutility_registros';
  const BALDE = 'anexos';
  const K_ESPELHO = 'mutility-nuvem-espelho';   // hash de cada registro como está no banco online
  const K_CURSOR = 'mutility-nuvem-cursor';     // até quando já puxamos
  const K_ANEXOS = 'mutility-nuvem-anexos';     // fotos já enviadas
  const ESPERA_MAX = 4000;                      // não trava a tela se a internet estiver lenta

  /* Rotas que criam #ID: o número é reservado no banco antes */
  const CRIA_VOLUME = new Set(['inserirVolume']);
  const CRIA_VARIOS = new Set(['importarVolumes', 'restaurarCiclo']);

  const cliente = window.supabase?.createClient
    ? window.supabase.createClient(URL_PROJETO, CHAVE_PUBLICA, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'mutility-nuvem-login' },
    })
    : null;
  let sessao = null;
  let canal = null;
  let fila = Promise.resolve();
  let avisouOffline = false;

  // ---------- utilidades ----------
  const ler = (k, padrao) => { try { return JSON.parse(localStorage.getItem(k)) ?? padrao; } catch { return padrao; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem espaço */ } };
  /** JSON com as chaves em ordem (o banco devolve em outra ordem; o hash tem que bater). */
  const estavel = (v) => (v === null || typeof v !== 'object') ? JSON.stringify(v)
    : Array.isArray(v) ? `[${v.map(estavel).join(',')}]`
      : `{${Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => `${JSON.stringify(k)}:${estavel(v[k])}`).join(',')}}`;
  const hash = (texto) => {   // cyrb53: curto e rápido
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < texto.length; i++) { const c = texto.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  };
  const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  const comLimite = (p, ms = ESPERA_MAX) => Promise.race([p, new Promise((_, nao) => setTimeout(() => nao(new Error('tempo esgotado')), ms))]);
  /** Uma coisa de cada vez (puxar, enviar, aplicar o que chegou). */
  const emFila = (fn) => { const p = fila.then(fn, fn); fila = p.catch(() => {}); return p; };
  const ligado = () => !!(cliente && sessao);

  /* ---------- Acesso (quem DECIDE é o banco online, não este navegador) ----------
     'equipe' (Colaborador / Administrador) ou 'suporte'. Vem da função mutility_meu_acesso()
     do Supabase (supabase/seguranca.sql), que lê a tabela mutility_acessos. Sem a função
     instalada, vale o cargo do crachá (só para não travar quem ainda não rodou o SQL). */
  const K_ACESSO = 'mutility-nuvem-acesso';
  let acessoServidor = (() => { try { return sessionStorage.getItem(K_ACESSO) || null; } catch { return null; } })();
  async function lerAcesso() {
    if (!ligado()) return acessoServidor;
    try {
      const { data, error } = await comLimite(cliente.rpc('mutility_meu_acesso'), 6000);
      if (!error) {
        acessoServidor = data || 'nenhum';
        try { sessionStorage.setItem(K_ACESSO, acessoServidor); } catch { /* só memória */ }
      }
    } catch { /* sem a função (SQL ainda não rodou) ou sem internet: fica o que já sabíamos */ }
    return acessoServidor;
  }
  const acesso = () => acessoServidor || (window.Sessao?.usuario()?.perfil === 'suporte' ? 'suporte' : null);
  /** O suporte só lê: nunca envia volumes, crachás ou clientes para o banco online. */
  const soLeitura = () => acesso() === 'suporte' || acesso() === 'nenhum';
  /** Apaga a cópia deste navegador (o suporte não deixa dados guardados no computador). */
  function apagarCopiaLocal() {
    [typeof Banco !== 'undefined' ? Banco.CHAVE : 'mutility-db-v1', K_ESPELHO, K_CURSOR, K_ANEXOS, 'mutility-backup-antes-da-nuvem'].filter(Boolean).forEach((k) => { try { localStorage.removeItem(k); } catch { /* nada */ } });
    try { sessionStorage.removeItem(K_ACESSO); } catch { /* nada */ }
  }

  function avisarOffline(erro) {
    console.warn('[M-Utility] banco online indisponível:', erro?.message || erro);
    if (avisouOffline) return;
    avisouOffline = true;
    window.Efeitos?.toast?.('Sem conexão com o banco online. Seguindo com a cópia deste computador.', { tipo: 'alerta' });
  }

  // ---------- o banco local em registros (coleção + id) ----------
  function garantirUids(db) {   // auditoria com id único em todos os computadores
    let mudou = false;
    for (const r of db.auditoria || []) if (!r.uid) { r.uid = uid(); mudou = true; }
    return mudou;
  }
  function registros(db) {
    const m = new Map();
    const por = (colecao, id, dados) => m.set(`${colecao}|${id}`, { colecao, id: String(id), dados });
    (db.volumes || []).forEach((v) => por('volumes', v.numero, v));
    // a senha (e o hash do login sem internet) ficam só neste computador / no Supabase Auth
    (db.contas || []).forEach(({ senha, senha_hash, ...resto }) => por('contas', resto.id, resto));
    (db.clientes || []).forEach((c) => por('clientes', c.id, c));
    (db.auditoria || []).forEach((r) => por('auditoria', r.uid, r));
    (db.etiquetas || []).forEach((e) => por('etiquetas', e.id, e));   // Crossdocking: cada etiqueta impressa
    (db.lembretes || []).forEach((l) => por('lembretes', l.id, l));   // Meus lembretes (cada um é de uma pessoa)
    if (db.etiqueta_seq && Object.keys(db.etiqueta_seq).length) por('meta', 'etiquetas', db.etiqueta_seq);   // o número da próxima etiqueta de cada base
    if (db.etiqueta_config?.pin) por('meta', 'etiquetas-config', db.etiqueta_config);   // o PIN das etiquetas (o administrador troca)
    if (db.emails_cadastro) por('meta', 'emails', db.emails_cadastro);   // e-mails da filial e dos clientes (o suporte não lê esta linha)
    por('meta', 'geral', {
      seq: db.seq || {}, ciclo: db.ciclo || null, migracoes: db.migracoes || [],
      ciclos_fechados: db.ciclos_fechados || [], clientes_removidos: db.clientes_removidos || [],
    });
    return m;
  }

  function mesclarMeta(db, r) {
    const l = { seq: db.seq || {}, ciclo: db.ciclo || null };
    const seq = {};
    new Set([...Object.keys(l.seq), ...Object.keys(r.seq || {})]).forEach((k) => { seq[k] = Math.max(Number(l.seq[k]) || 0, Number(r.seq?.[k]) || 0); });
    const cr = r.ciclo?.id || '', cl = l.ciclo?.id || '';
    // o ciclo mais novo vence inteiro (fechar o mês zera a numeração do #ID)
    if (cr > cl) { db.ciclo = r.ciclo; seq.ciclo = Number(r.seq?.ciclo) || 0; }
    else if (cl > cr) { seq.ciclo = Number(l.seq.ciclo) || 0; }
    db.seq = seq;
    db.migracoes = [...new Set([...(db.migracoes || []), ...(r.migracoes || [])])];
    db.clientes_removidos = [...new Set([...(db.clientes_removidos || []), ...(r.clientes_removidos || [])])];
    const fechados = new Map((db.ciclos_fechados || []).map((c) => [c.id, c]));
    (r.ciclos_fechados || []).forEach((c) => { if (!fechados.has(c.id)) fechados.set(c.id, c); });
    db.ciclos_fechados = [...fechados.values()].sort((a, b) => String(a.id).localeCompare(String(b.id)));
  }

  /**
   * O número das etiquetas do Crossdocking, base por base: quem EDITOU por último (com o PIN) vence;
   * sem edição nova, fica o maior (cada impressão só faz o número subir).
   */
  function mesclarEtiquetas(db, r) {
    const l = db.etiqueta_seq && typeof db.etiqueta_seq === 'object' ? db.etiqueta_seq : (db.etiqueta_seq = {});
    for (const [base, rs] of Object.entries(r || {})) {
      if (!rs || typeof rs !== 'object') continue;
      const ls = l[base];
      if (!ls) { l[base] = { valor: Number(rs.valor) || 0, editado_em: rs.editado_em || '' }; continue; }
      const er = String(rs.editado_em || ''), el = String(ls.editado_em || '');
      if (er > el) l[base] = { valor: Number(rs.valor) || 0, editado_em: er };
      else if (er === el) ls.valor = Math.max(Number(ls.valor) || 0, Number(rs.valor) || 0);
    }
  }

  /** E-mails da filial e de cada cliente: em cada um, vale quem salvou por último. */
  function mesclarEmails(db, r) {
    const l = db.emails_cadastro || {};
    const novo = (a, b) => (!a ? b : !b ? a : String(b.em || '') > String(a.em || '') ? b : a);
    const clientes = { ...(l.clientes || {}) };
    for (const [id, x] of Object.entries(r.clientes || {})) clientes[id] = novo(clientes[id], x);
    const filial = novo(l.filial, r.filial);
    if (filial || Object.keys(clientes).length) db.emails_cadastro = { ...(filial ? { filial } : {}), clientes };
  }

  /** Aplica no banco local as linhas que vieram do banco online. Devolve se algo mudou. */
  function aplicar(db, linhas) {
    const espelho = ler(K_ESPELHO, {});
    const locais = registros(db);
    let mudou = false;
    const colecoes = { volumes: 'volumes', contas: 'contas', clientes: 'clientes', auditoria: 'auditoria', etiquetas: 'etiquetas', lembretes: 'lembretes' };
    const chaveDe = { volumes: (x) => String(x.numero), contas: (x) => String(x.id), clientes: (x) => String(x.id), auditoria: (x) => String(x.uid), etiquetas: (x) => String(x.id), lembretes: (x) => String(x.id) };
    for (const linha of linhas) {
      const k = `${linha.colecao}|${linha.id}`;
      const hRemoto = linha.apagado ? null : hash(estavel(linha.dados));
      if (linha.colecao === 'meta') {
        const antes = estavel(locais.get(k)?.dados);
        if (linha.id === 'etiquetas') mesclarEtiquetas(db, linha.dados || {});
        else if (linha.id === 'etiquetas-config') { if (String(linha.dados?.editado_em || '') > String(db.etiqueta_config?.editado_em || '')) db.etiqueta_config = { ...linha.dados }; }
        else if (linha.id === 'emails') mesclarEmails(db, linha.dados || {});
        else if (linha.id === 'geral') mesclarMeta(db, linha.dados || {});
        espelho[k] = hRemoto;
        if (estavel(registros(db).get(k)?.dados) !== antes) mudou = true;
        continue;
      }
      const col = colecoes[linha.colecao];
      if (!col) continue;
      const local = locais.get(k);
      const hLocal = local ? hash(estavel(local.dados)) : null;
      // mudança daqui que ainda não subiu: fica a daqui (ela vai ser enviada)
      if (espelho[k] !== undefined && hLocal !== espelho[k] && hLocal !== hRemoto) continue;
      if (linha.apagado) delete espelho[k]; else espelho[k] = hRemoto;
      if (hLocal === hRemoto) continue;
      const lista = db[col] || (db[col] = []);
      const i = lista.findIndex((x) => chaveDe[col](x) === String(linha.id));
      if (linha.apagado) { if (i >= 0) { lista.splice(i, 1); mudou = true; } continue; }
      const novo = { ...linha.dados };
      if (col === 'contas' && i >= 0) {   // o login sem internet deste computador continua
        if (lista[i].senha !== undefined) novo.senha = lista[i].senha;
        if (lista[i].senha_hash !== undefined) novo.senha_hash = lista[i].senha_hash;
      }
      if (i >= 0) lista[i] = novo; else lista.push(novo);
      mudou = true;
    }
    if (mudou) {
      db.volumes?.sort((a, b) => a.numero - b.numero);
      db.contas?.sort((a, b) => a.id - b.id);
      db.clientes?.sort((a, b) => a.id - b.id);
      db.auditoria?.sort((a, b) => String(a.em).localeCompare(String(b.em)));
    }
    gravar(K_ESPELHO, espelho);
    return mudou;
  }

  // ---------- puxar e enviar ----------
  /** Antes da primeira conexão deste navegador: cópia de tudo (arquivo baixado + cópia guardada). */
  function backupAntesDaNuvem() {
    try {
      const texto = JSON.stringify(Banco.ler());
      try { localStorage.setItem('mutility-backup-antes-da-nuvem', texto); } catch { /* sem espaço: fica só o arquivo */ }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
      a.download = `M-Utility - backup antes do banco online (${new Date().toISOString().slice(0, 10)}).json`;
      document.body.appendChild(a); a.click(); a.remove();
    } catch (erro) { console.warn('[M-Utility] backup antes da nuvem falhou:', erro); }
  }

  /**
   * Suporte: baixa TUDO o que o banco online libera para ele (o Supabase só devolve os volumes e o
   * cadastro dos clientes do crachá, e o próprio crachá) e a cópia deste navegador fica IGUAL a isso.
   * Assim, um ticket que mudou de cliente ou foi excluído some daqui também.
   */
  async function puxarSuporte() {
    const linhas = [];
    for (let de = 0; ; de += 1000) {
      const { data, error } = await cliente.from(TABELA).select('colecao,id,dados,apagado,atualizado_em').eq('apagado', false)
        .in('colecao', ['volumes', 'clientes', 'contas', 'meta']).order('atualizado_em', { ascending: true }).range(de, de + 999);
      if (error) throw error;
      linhas.push(...data);
      if (data.length < 1000) break;
    }
    const db = Banco.ler();
    const antes = estavel({ v: db.volumes, c: db.clientes, k: db.contas });
    const de = (col) => linhas.filter((l) => l.colecao === col).map((l) => ({ ...l.dados }));
    db.volumes = de('volumes').sort((a, b) => a.numero - b.numero);
    db.clientes = de('clientes').sort((a, b) => a.id - b.id);
    db.contas = de('contas').sort((a, b) => a.id - b.id);   // só o crachá dele vem do banco online
    db.auditoria = (db.auditoria || []).filter((r) => !ler(K_ESPELHO, {})[`auditoria|${r.uid}`]);   // a auditoria dele, só até subir
    const geral = linhas.find((l) => l.colecao === 'meta' && l.id === 'geral');
    if (geral) mesclarMeta(db, geral.dados || {});
    Banco.salvar(db);
    return estavel({ v: db.volumes, c: db.clientes, k: db.contas }) !== antes;
  }

  async function puxarAgora() {
    if (soLeitura()) return puxarSuporte();
    const cursor = ler(K_CURSOR, null);
    if (!cursor && !localStorage.getItem('mutility-backup-antes-da-nuvem')) backupAntesDaNuvem();
    const linhas = [];
    for (let de = 0; ; de += 1000) {
      let q = cliente.from(TABELA).select('colecao,id,dados,apagado,atualizado_em').not('colecao', 'like', 'ambiente%').order('atualizado_em', { ascending: true }).range(de, de + 999);
      if (cursor) q = q.gt('atualizado_em', cursor);
      const { data, error } = await q;
      if (error) throw error;
      linhas.push(...data);
      if (data.length < 1000) break;
    }
    if (!linhas.length) { const db = Banco.ler(); if (cursor && Banco.liberarModulos(db)) { Banco.salvar(db); return true; } if (!cursor) gravar(K_CURSOR, new Date(0).toISOString()); return false; }
    const db = Banco.ler();
    garantirUids(db);
    const chegou = aplicar(db, linhas);
    const mudou = Banco.liberarModulos(db) || chegou;
    Banco.salvar(db);
    // volta 5 s: uma gravação que terminou junto com a leitura não fica para trás
    const maior = new Date(linhas[linhas.length - 1].atualizado_em).getTime() - 5000;
    gravar(K_CURSOR, new Date(Math.max(maior, cursor ? new Date(cursor).getTime() : 0)).toISOString());
    return mudou;
  }

  /**
   * Suporte: não envia NADA da cópia dele (nem volumes, nem crachás, nem clientes). Só o registro de
   * auditoria do que ele fez (entrou, baixou planilha…), pela função mutility_auditar do banco, que
   * grava com o e-mail do login (ele não consegue se passar por outra pessoa).
   */
  async function enviarSuporte() {
    const db = Banco.ler();
    if (garantirUids(db)) Banco.salvar(db);
    const espelho = ler(K_ESPELHO, {});
    let n = 0;
    for (const r of db.auditoria || []) {
      const k = `auditoria|${r.uid}`;
      if (espelho[k]) continue;
      const { error } = await cliente.rpc('mutility_auditar', { p_uid: String(r.uid), p_dados: r });
      if (error) break;   // sem a função no banco (SQL ainda não rodou): tenta de novo depois
      espelho[k] = 1; n += 1;
    }
    gravar(K_ESPELHO, espelho);
    return n;
  }

  async function enviarAgora() {
    if (soLeitura()) return enviarSuporte();
    const db = Banco.ler();
    if (garantirUids(db)) Banco.salvar(db);
    const espelho = ler(K_ESPELHO, {});
    const atuais = registros(db);
    const subir = [];
    const novos = {};
    for (const [k, r] of atuais) {
      const h = hash(estavel(r.dados));
      if (espelho[k] !== h) { subir.push({ colecao: r.colecao, id: r.id, dados: r.dados, apagado: false }); novos[k] = h; }
    }
    const apagar = Object.keys(espelho).filter((k) => !atuais.has(k) && espelho[k] !== null);
    // TRAVA: um navegador que perdeu os dados não pode apagar tudo do banco online.
    // Apagar muitos volumes de uma vez só acontece no fechamento do mês (pelo administrador).
    const volumesApagados = apagar.filter((k) => k.startsWith('volumes|')).length;
    const volumesConhecidos = Object.keys(espelho).filter((k) => k.startsWith('volumes|')).length;
    const fechandoMes = window.__mutilityFechandoMes === true;
    if (!fechandoMes && volumesApagados > 10 && volumesApagados > volumesConhecidos * .3) {
      console.error(`[M-Utility] envio bloqueado: este computador tentou apagar ${volumesApagados} volumes do banco online.`);
      window.Efeitos?.toast?.('⚠️ Este computador está sem parte dos volumes. Não apaguei nada do banco online: entre de novo para receber os dados.', { tipo: 'alerta', duracao: 15000 });
      gravar(K_CURSOR, null); gravar(K_ESPELHO, {});   // na próxima vez, recebe tudo do banco online de novo
      return 0;
    }
    for (const k of apagar) {
      const [colecao, ...resto] = k.split('|');
      subir.push({ colecao, id: resto.join('|'), dados: {}, apagado: true });
      novos[k] = null;
    }
    for (let i = 0; i < subir.length; i += 300) {
      const { error } = await cliente.from(TABELA).upsert(subir.slice(i, i + 300), { onConflict: 'colecao,id' });
      if (error) throw error;
    }
    if (subir.length) {
      const esp = ler(K_ESPELHO, {});
      for (const [k, h] of Object.entries(novos)) { if (h === null) delete esp[k]; else esp[k] = h; }
      gravar(K_ESPELHO, esp);
    }
    return subir.length;
  }

  const puxar = () => emFila(() => puxarAgora());
  const enviar = () => emFila(() => enviarAgora());

  /** Reserva o próximo número no banco (dois computadores não pegam o mesmo #ID). */
  async function reservar(nome, minimo) {
    const { data, error } = await cliente.rpc('mutility_proximo', { p_nome: nome, p_minimo: Number(minimo) || 0 });
    if (error) throw error;
    return Number(data);
  }

  // ---------- ganchos do Banco (js/api.js) ----------
  /**
   * Várias gravações de uma vez (marcar vários e-mails, registrar uma sequência):
   * puxa UMA vez antes, grava tudo e envia UMA vez no fim (em vez de uma ida e volta por volume).
   */
  let emLote = 0;
  async function lote(fn) {
    if (!ligado()) return fn();
    try { await comLimite(puxar()); } catch (erro) { avisarOffline(erro); }
    emLote += 1;
    try { return await fn(); } finally {
      emLote -= 1;
      if (!emLote) depoisDeGravar('lote');
    }
  }

  async function antesDeGravar(rota) {
    if (!ligado()) return;
    if (soLeitura()) return;   // o suporte não grava nada no banco online (nem reserva #ID)
    try {
      if (!emLote) await comLimite(puxar());   // no lote, já puxou no começo
      if (CRIA_VOLUME.has(rota) || rota === 'novoPacote') {
        await comLimite(emFila(async () => {
          const db = Banco.ler();
          if (rota === 'novoPacote') {
            db.seq.pacote = (await reservar('pacote', db.seq.pacote)) - 1;
          } else if (rota === 'imprimirEtiquetas') {
            // o código da etiqueta também é reservado no banco (dois computadores não imprimem o mesmo)
            const base = window.Sessao?.base()?.id || 'etr';
            const s = db.etiqueta_seq?.[base];
            if (s) s.valor = (await reservar(`etiqueta:${base}`, s.valor)) - 1;
          } else {
            const [v, c] = await Promise.all([reservar('volume', db.seq.volume), reservar(`ciclo:${db.ciclo?.id}`, db.seq.ciclo)]);
            db.seq.volume = v - 1; db.seq.ciclo = c - 1;
          }
          Banco.salvar(db);
        }));
      }
      avisouOffline = false;
    } catch (erro) { avisarOffline(erro); }
  }

  function depoisDeGravar(rota) {
    if (!ligado()) return;
    if (soLeitura()) { emFila(() => enviarSuporte()).catch(() => {}); return; }   // só a auditoria dele sobe
    if (emLote && !CRIA_VARIOS.has(rota) && rota !== 'definirProximoId' && rota !== 'fecharCiclo') return;   // o lote envia tudo no fim
    if (rota === 'fecharCiclo') window.__mutilityFechandoMes = true;   // o único caso em que muitos volumes saem de uma vez
    emFila(async () => {
      const db = Banco.ler();
      if (CRIA_VARIOS.has(rota)) {
        await reservar('volume', Math.max(0, db.seq.volume - 1));
        await reservar(`ciclo:${db.ciclo?.id}`, Math.max(0, db.seq.ciclo - 1));
      }
      if (rota === 'definirProximoId' || rota === 'fecharCiclo') {   // o administrador mudou a numeração de propósito
        await cliente.from('mutility_contadores').upsert({ nome: `ciclo:${db.ciclo?.id}`, valor: Number(db.seq.ciclo) || 0 });
      }
      const base = window.Sessao?.base()?.id || 'etr';
      const s = db.etiqueta_seq?.[base];
      if (rota === 'definirProximaEtiqueta' && s) {   // editou o número da próxima etiqueta (com o PIN)
        await cliente.from('mutility_contadores').upsert({ nome: `etiqueta:${base}`, valor: Number(s.valor) || 0 });
      }
      if (rota === 'imprimirEtiquetas' && s && window.__mutilityEtiquetaPulou) {   // pulou um código que já estava na mesa: o contador do banco acompanha
        await reservar(`etiqueta:${base}`, Math.max(0, Number(s.valor) - 1));
      }
      return enviarAgora();
    }).catch(avisarOffline).finally(() => { window.__mutilityFechandoMes = false; });
  }

  // ---------- ao vivo ----------
  let esperaTela = 0;
  function atualizarTela() {
    clearTimeout(esperaTela);
    esperaTela = setTimeout(() => {
      const ativo = document.activeElement;
      if (ativo?.matches?.('input, textarea, select') && !ativo.closest('[data-livre]')) { atualizarTela(); return; }   // não atrapalha quem está digitando
      window.dispatchEvent(new CustomEvent('mutility:nuvem'));
      if (typeof window.atualizar === 'function') window.atualizar();
      else if (typeof window.carregar === 'function') window.carregar();
    }, 600);
  }
  function aoVivo() {
    if (canal || !ligado()) return;
    canal = cliente.channel('mutility-registros')
      .on('postgres_changes', { event: '*', schema: 'public', table: TABELA }, (p) => {
        if (!p.new?.colecao || p.new.colecao.startsWith('ambiente')) return;   // o Ambiente Virtual cuida das linhas dele
        // suporte: qualquer mudança faz baixar de novo o que ele pode ver (a cópia fica igual ao banco)
        if (soLeitura()) { puxar().then((m) => { if (m) atualizarTela(); }).catch(() => {}); return; }
        emFila(async () => {
          const db = Banco.ler();
          if (aplicar(db, [p.new])) { Banco.salvar(db); atualizarTela(); }
        });
      })
      .subscribe((estado) => { if (estado === 'SUBSCRIBED') puxar().then((m) => { if (m) atualizarTela(); }).catch(() => {}); });
  }

  // ---------- o que o Ambiente Virtual guarda ----------
  const LIMITE_CHAT = 100;
  const ambiente = {
    /** { gente: [onde cada um ficou], chat: [as últimas 100 mensagens, da mais antiga para a mais nova] } ou null. */
    async ler() {
      if (!ligado()) return null;
      try {
        const de = (colecao, n) => cliente.from(TABELA).select('id,dados').eq('colecao', colecao).eq('apagado', false).order('atualizado_em', { ascending: false }).limit(n);
        const [g, c] = await comLimite(Promise.all([de('ambiente', 60), de('ambiente-chat', LIMITE_CHAT)]), 8000);
        if (g.error || c.error) return null;
        return { gente: g.data.map((l) => ({ ...l.dados, uid: Number(l.id) })), chat: c.data.map((l) => ({ ...l.dados, id: l.id })).reverse() };
      } catch { return null; }
    },
    /** Onde o meu Helpy ficou (uma linha por pessoa). */
    async guardar(uid, dados) {
      if (!ligado() || !uid) return;
      try { await cliente.from(TABELA).upsert({ colecao: 'ambiente', id: String(uid), dados, apagado: false }, { onConflict: 'colecao,id' }); } catch { /* fica neste computador */ }
    },
    /** Guarda a mensagem e apaga de vez as que passaram das 100 mais novas. */
    async falar(id, dados) {
      if (!ligado()) return;
      try {
        const { error } = await cliente.from(TABELA).upsert({ colecao: 'ambiente-chat', id, dados, apagado: false }, { onConflict: 'colecao,id' });
        if (error || soLeitura()) return;
        const { data } = await cliente.from(TABELA).select('id').eq('colecao', 'ambiente-chat').order('atualizado_em', { ascending: false }).range(LIMITE_CHAT, LIMITE_CHAT + 99);
        if (data?.length) await cliente.from(TABELA).delete().eq('colecao', 'ambiente-chat').in('id', data.map((l) => l.id));
      } catch { /* a mensagem já foi para quem está na sala */ }
    },
    /** Apaga de vez uma mensagem (a tela só oferece apagar as próprias). */
    async apagar(id) {
      if (!ligado() || !id) return;
      try { await cliente.from(TABELA).delete().eq('colecao', 'ambiente-chat').eq('id', String(id)); } catch { /* já sumiu para quem está na sala */ }
    },
  };

  // ---------- salas ao vivo (o Ambiente Virtual) ----------
  /**
   * Uma sala que só REPASSA mensagens entre quem está nela (posição, chat, jogadas): nada é gravado
   * nas tabelas. Primeiro tenta a sala privada (só quem tem crachá no banco: supabase/fliperama.sql);
   * se o SQL ainda não rodou, o banco recusa e a sala abre no canal comum.
   * aoReceber(msg) · aoPresenca([quem está]) · aoEstado('ligada' | 'caiu' | 'fora')
   */
  const K_SALA = 'mutility-nuvem-sala-comum';
  function sala(nome, { chave, aoReceber, aoPresenca, aoEstado } = {}) {
    if (!ligado()) { setTimeout(() => aoEstado?.('fora'), 0); return null; }
    let atual = null;
    let fechada = false;
    let presenca = null;
    let privada = true;
    try { privada = sessionStorage.getItem(K_SALA) !== 'sim'; } catch { /* sem storage */ }
    async function abrir() {
      if (privada) { try { await cliente.realtime.setAuth(); } catch { /* segue com o login que já tem */ } }
      if (fechada) return;
      const este = cliente.channel(nome, { config: { private: privada, broadcast: { self: false }, presence: { key: String(chave) } } });
      atual = este;
      este
        .on('broadcast', { event: 'm' }, ({ payload }) => { if (atual === este && payload && typeof payload === 'object') aoReceber?.(payload); })
        .on('presence', { event: 'sync' }, () => { if (atual === este) aoPresenca?.(Object.values(este.presenceState()).map((l) => l[l.length - 1])); })
        .subscribe((estado, erro) => {
          if (fechada || atual !== este) return;
          if (estado === 'SUBSCRIBED') { if (presenca) este.track(presenca).catch?.(() => {}); aoEstado?.('ligada'); return; }
          if (estado === 'CHANNEL_ERROR' && privada && /unauthorized|permission/i.test(String(erro?.message || ''))) {
            privada = false; atual = null;
            try { sessionStorage.setItem(K_SALA, 'sim'); } catch { /* sem storage */ }
            Promise.resolve(cliente.removeChannel(este)).catch(() => {}).then(abrir);
            return;
          }
          aoEstado?.('caiu');   // a biblioteca tenta de novo sozinha
        });
    }
    abrir();
    return {
      enviar(msg) { if (atual?.state === 'joined') atual.send({ type: 'broadcast', event: 'm', payload: msg }).catch?.(() => {}); },
      presenca(dados) { presenca = dados; if (atual?.state === 'joined') atual.track(dados).catch?.(() => {}); },
      sair() { fechada = true; if (atual) Promise.resolve(cliente.removeChannel(atual)).catch(() => {}); atual = null; },
    };
  }

  // ---------- login ----------
  async function entrar(email, senha) {
    if (!cliente) return { erro: 'offline' };
    try {
      const { data, error } = await comLimite(cliente.auth.signInWithPassword({ email, password: senha }), 8000);
      if (error) return { erro: /invalid|credentials/i.test(error.message) ? 'senha' : error.message };
      sessao = data.session;
      try { sessionStorage.removeItem(K_ACESSO); } catch { /* nada */ }
      acessoServidor = null;
      await lerAcesso();
      // login sem acesso liberado no banco (fora da tabela mutility_acessos): não entra
      if (acessoServidor === "nenhum") { await cliente.auth.signOut({ scope: "local" }).catch(() => {}); sessao = null; return { erro: "sem-acesso" }; }
      if (acessoServidor === "suporte") apagarCopiaLocal();   // o suporte começa sempre do zero: só o que o banco liberar
      return { ok: true };
    } catch (erro) { return { erro: 'offline', detalhe: erro }; }
  }
  /** Primeira sincronização depois do login (puxa tudo o que mudou e envia o que só existe aqui). */
  async function sincronizar() {
    if (!ligado()) return false;
    try { await comLimite(puxar(), 15000); await comLimite(enviar(), 15000); aoVivo(); return true; } catch (erro) { avisarOffline(erro); return false; }
  }
  async function trocarSenha(email, atual, nova) {
    if (!ligado()) return { erro: 'Sem conexão com o banco online para trocar a senha.' };
    const conf = await cliente.auth.signInWithPassword({ email, password: atual });
    if (conf.error) return { erro: 'A senha atual não confere.' };
    const { error } = await cliente.auth.updateUser({ password: nova });
    return error ? { erro: error.message } : { ok: true };
  }

  // ---------- fotos dos anexos (Storage) ----------
  async function enviarAnexo(id, blob) {
    if (!ligado() || !blob || soLeitura()) return false;
    const { error } = await cliente.storage.from(BALDE).upload(`${id}.jpg`, blob, { upsert: true, contentType: 'image/jpeg', cacheControl: '31536000' });
    if (error) { console.warn('[M-Utility] foto não subiu:', error.message); return false; }
    const ja = new Set(ler(K_ANEXOS, [])); ja.add(id); gravar(K_ANEXOS, [...ja]);
    return true;
  }
  async function baixarAnexo(id) {
    if (!ligado()) return null;
    const { data, error } = await cliente.storage.from(BALDE).download(`${id}.jpg`);
    return error ? null : data;
  }
  async function apagarAnexos(ids) {
    if (!ligado() || !ids?.length || soLeitura()) return;
    await cliente.storage.from(BALDE).remove(ids.map((id) => `${id}.jpg`));
  }
  /** As fotos que já estavam neste computador sobem uma vez (em segundo plano). */
  async function subirAnexosAntigos() {
    if (!ligado() || !window.Anexos || soLeitura()) return;
    const ja = new Set(ler(K_ANEXOS, []));
    const ids = (Banco.ler().volumes || []).flatMap((v) => (v.anexos || []).map((a) => a.id)).filter((id) => id && !ja.has(id));
    for (const id of ids) {
      const dataUrl = await Anexos.dados(id);
      if (!dataUrl) continue;
      try { await enviarAnexo(id, await (await fetch(dataUrl)).blob()); } catch { break; }
    }
  }

  // ---------- início em cada tela ----------
  async function iniciar() {
    // sem a biblioteca do banco online (internet caiu, CDN bloqueada): o suporte não fica com a cópia local
    if (!cliente) { if (window.Sessao?.usuario()?.perfil === "suporte") { apagarCopiaLocal(); Sessao.limpar?.(); location.replace("login.html"); } return; }
    try { sessao = (await cliente.auth.getSession()).data.session; } catch { sessao = null; }
    cliente.auth.onAuthStateChange((_, s) => { sessao = s; });
    const naTelaDeLogin = /login\.html$/.test(location.pathname);
    // logado no app mas sem o login do banco online: entra de novo para conectar este computador
    if (!sessao && window.Sessao?.usuario() && !naTelaDeLogin) { Sessao.sair('conectar'); return; }
    if (!sessao || naTelaDeLogin) return;
    await lerAcesso();
    if (acessoServidor === "nenhum") { Sessao.sair("expirou"); return; }
    try {
      const mudou = await comLimite(puxar(), 12000);
      await comLimite(enviar(), 12000);
      if (mudou) atualizarTela();
    } catch (erro) { avisarOffline(erro); }
    aoVivo();
    // suporte: de 2 em 2 minutos confere de novo (um ticket que deixou de ser do cliente dele some)
    if (soLeitura()) setInterval(() => puxar().then((m) => { if (m) atualizarTela(); }).catch(() => {}), 120000);
    setTimeout(() => subirAnexosAntigos().catch(() => {}), 3000);
    // voltou a internet: manda o que ficou pendente
    addEventListener('online', () => { avisouOffline = false; puxar().then(() => enviar()).then(() => atualizarTela()).catch(avisarOffline); });
  }

  // sair do app também desconecta o login do banco neste navegador
  if (window.Sessao && cliente) {
    const sairOriginal = Sessao.sair.bind(Sessao);
    Sessao.sair = (motivo = "") => {
      const suporte = soLeitura();
      Promise.race([cliente.auth.signOut({ scope: "local" }), new Promise((ok) => setTimeout(ok, 800))])
        .finally(() => { if (suporte) apagarCopiaLocal(); sairOriginal(motivo); });   // o suporte não deixa dados neste computador
    };
  }

  const api = {
    configurado: !!cliente, ligado, acesso, soLeitura, iniciar, entrar, sincronizar, trocarSenha, lote, sala, ambiente,
    antesDeGravar, depoisDeGravar, enviarAnexo, baixarAnexo, apagarAnexos,
  };
  window.Nuvem = api;
  api.pronto = iniciar().catch(() => {});   // quem precisa saber se já está conectado espera por isto
  return api;
})();
