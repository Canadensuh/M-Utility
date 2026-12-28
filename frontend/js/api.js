/* =========================================================
   api.js — banco de dados local do M-Utility
   Não há servidor: tudo fica no localStorage deste navegador.
   As telas continuam chamando "await API.algo()" e recebem
   { ok, status, dados } — se um dia houver backend (ou a
   planilha online), só este arquivo muda.

   Toda ação que altera dados entra no Registro de Auditoria.
   ATENÇÃO: senhas e dados ficam no navegador. Serve para uso
   pessoal/local, não é segurança de verdade.
   ========================================================= */

const Banco = (() => {
  const CHAVE = 'mutility-db-v1';
  // sem senha no código: a senha de verdade é a do login do Supabase. Aqui só fica o hash da
  // senha do último login online (para entrar sem internet neste computador).
  const MIN_SENHA = 4;
  // PIN da opção secreta do Helpy (duplo clique nele): mostra o usuário e a senha do ICS
  const PIN_ICS = '0109';
  // PIN do computador do Ambiente Virtual, enquanto a pessoa não troca o dela (o administrador começa com o mesmo da opção secreta)
  const PIN_COMPUTADOR = '1234';
  const DONOS_DOS_COMPUTADORES = ['murilonb@mutility.com.br', 'rafaelasb@mutility.com.br', 'manoelass@mutility.com.br', 'francielyes@mutility.com.br'];
  // PIN para EDITAR o número da próxima etiqueta do Crossdocking (o padrão; o administrador troca no painel da aba Gerar etiqueta)
  const PIN_ETIQUETA = '0109';
  // Número da última etiqueta já impressa em cada base (a próxima é este + 1): etr9502482 é a primeira da ETR
  const ETIQUETA_INICIAL = { etr: 9502481 };
  const LIMITE_ETIQUETAS = 20000;
  const LIMITE_LEMBRETE = 300;     // letras de um lembrete
  const LIMITE_LEMBRETES = 300;    // lembretes guardados por pessoa
  const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  // usuario = Colaborador · suporte = Suporte (só vê os clientes do crachá dele) · admin = Administrador
  const PERFIS = ['usuario', 'suporte', 'admin'];
  const ROTULO_PERFIL = { usuario: 'Colaborador', suporte: 'Suporte', admin: 'Administrador' };
  const LIMITE_AUDITORIA = 5000;

  class ErroBanco extends Error {
    constructor(status, mensagem) { super(mensagem); this.status = status; }
  }
  const invalido = (msg) => new ErroBanco(422, msg);
  const negado = (msg = 'Só o administrador pode fazer isso.') => new ErroBanco(403, msg);
  const naoAchou = (msg) => new ErroBanco(404, msg);
  const naoLogado = () => new ErroBanco(401, 'Sessão encerrada. Entre novamente.');

  const agora = () => new Date().toISOString();
  const copia = (v) => JSON.parse(JSON.stringify(v));
  const chaveEmail = (e) => String(e || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');


  /* Clientes cadastrados no setor (vieram do navegador do administrador em 24/11/2026).
     Ficam no código para nunca se perderem: se faltar algum no banco, ele volta
     (sem mexer nos que já existem, que podem ter sido editados). */
  const CLIENTES_PADRAO = [
    { id: 4, nome: 'NEWELL BRANDS', cnpj: '60594538000950', cor: '#e3c567' },
    { id: 5, nome: 'ESSENTIAL (SELIA)', cnpj: '17979609000742', cor: '#242424' },
    { id: 6, nome: 'RPM (ENIVIX)', cnpj: '37136796000203', cor: '#9c7fd6' },
    { id: 7, nome: 'PROHALL', cnpj: '24815160000408', cor: '#6db85a' },
    { id: 8, nome: 'ENGAGE ELETRO', cnpj: '24867555000870', cor: '#d9668a' },
    { id: 9, nome: 'MUNDIAL', cnpj: '12744404000764', cor: '#cf4f4f' },
    { id: 10, nome: 'SCS-2', cnpj: '28778134002605', cor: '#fcff52' },
    { id: 11, nome: 'IZU STD', cnpj: '34744895000352', cor: '#b3b3b3' },
    { id: 12, nome: 'PLIE - STANDARD', cnpj: '35473287001719', cor: '#5d7fd1' },
  ];

  function garantirClientes(db) {
    let mudou = false;
    for (const padrao of CLIENTES_PADRAO) {
      const existe = db.clientes.some((c) => c.cnpj === padrao.cnpj
        || String(c.nome).trim().toLowerCase() === padrao.nome.toLowerCase());
      if (existe || (db.clientes_removidos || []).includes(padrao.cnpj)) continue;
      const id = db.clientes.some((c) => c.id === padrao.id) ? Math.max(db.seq.cliente, ...db.clientes.map((c) => c.id)) + 1 : padrao.id;
      db.clientes.push({ ...padrao, id });
      mudou = true;
    }
    db.seq.cliente = Math.max(db.seq.cliente || 0, ...db.clientes.map((c) => c.id));
    if (mudou) salvar(db);
  }
  /* Contas do setor, na ordem dos IDs: Murilo N.B (0001, administrador), Rafaela S.B (0002, usuária)
     e Total Guest (0003, a conta de usuário padrão para quem não tem crachá). */
  const CONTA_MURILO = { nome: 'Murilo N.B', email: 'murilonb@mutility.com.br', perfil: 'admin', foto: 'https://github.com/Canadensuh.png?size=200' };
  const CONTA_RAFAELA = { nome: 'Rafaela S.B', email: 'rafaelasb@mutility.com.br', perfil: 'usuario', foto: '' };
  const CONTA_GUEST = { nome: 'Total Guest', email: 'totalguest@mutility.com.br', perfil: 'usuario', foto: 'assets/total-guest.png' };
  const CONTAS_PADRAO = [CONTA_MURILO, CONTA_RAFAELA, CONTA_GUEST];
  /* 02/12/2026: o crachá de SUPORTE (o pessoal da Total Express que confere os pendentes de alguns clientes).
     Começa vendo só a NEWELL BRANDS; o administrador muda em Crachás › engrenagem › Clientes que vê. */
  const CNPJ_NEWELL = '60594538000950';
  const CONTA_SUPORTE = { nome: 'SUPORTE CX', email: 'suportecx@mutility.com.br', perfil: 'suporte', foto: 'assets/total-guest.png' };
  // (a senha fica só no login do Supabase)

  /* 02/12/2026 (2ª): o crachá do CROSS ETR. É um Colaborador, mas com UMA função só: o Crossdocking
     (impressão das etiquetas de rota). Não vê o Controle NC nem os outros utilitários. */
  const CONTA_CROSS = { nome: 'CROSS ETR', email: 'crossetr@mutility.com.br', perfil: 'usuario', funcoes: ['crossdocking'], foto: 'assets/total-guest.png' };

  /* 07/12/2026: o crachá da MANU S.S. Colaborador que vê SÓ o Controle de NF. */
  const CONTA_MANU = { nome: 'MANU S.S', email: 'manoelass@mutility.com.br', perfil: 'usuario', funcoes: ['nf'], paginas: ['controle-nf.html'], foto: 'assets/total-guest.png' };
  /* 17/12/2026: o crachá da FRAN E.S. Colaborador padrão (as páginas mudam em Crachás). */
  const CONTA_FRAN = { nome: 'FRAN E.S', email: 'francielyes@mutility.com.br', perfil: 'usuario', foto: 'assets/total-guest.png' };
  // a foto de todo crachá novo (dá para trocar depois)
  const FOTO_PADRAO = 'assets/total-guest.png';

  /** Cria um crachá padrão uma vez (e, se dois computadores criaram ao mesmo tempo, fica só o de menor ID). */
  function garantirConta(db, migracao, modelo, extras = () => ({})) {
    db.migracoes = Array.isArray(db.migracoes) ? db.migracoes : [];
    const mesmos = db.contas.filter((c) => chaveEmail(c.email) === modelo.email).sort((a, b) => a.id - b.id);
    let mudou = false;
    if (mesmos.length > 1) { db.contas = db.contas.filter((c) => !mesmos.slice(1).includes(c)); mudou = true; }
    if (!db.migracoes.includes(migracao)) {
      if (!mesmos.length) {
        db.seq.conta = Math.max(db.seq.conta || 0, ...db.contas.map((c) => c.id)) + 1;
        db.contas.push({ id: db.seq.conta, ...modelo, ...extras(), ativo: true, criado_em: agora() });
      }
      db.migracoes.push(migracao);
      mudou = true;
    }
    return mudou;
  }
  function garantirSuporte(db) {
    let mudou = garantirConta(db, 'suporte-cx', CONTA_SUPORTE, () => {
      const newell = db.clientes.find((c) => Catalogo.somenteDigitos(c.cnpj) === CNPJ_NEWELL);
      return { clientes: newell ? [newell.id] : [] };
    });
    if (garantirConta(db, 'cross-etr', CONTA_CROSS)) mudou = true;
    if (garantirConta(db, 'manu-ss', CONTA_MANU)) mudou = true;
    if (garantirConta(db, 'fran-es', CONTA_FRAN)) mudou = true;
    // se o crachá já existia (criado em Crachás), passa a ver só o Controle de NF (uma vez só)
    // (pelo ID: se dois computadores criaram e ficou o outro, ele também recebe)
    const manu = db.contas.find((c) => chaveEmail(c.email) === CONTA_MANU.email);
    if (manu && !db.migracoes.includes(`manu-ss-paginas-${manu.id}`)) {
      Object.assign(manu, { funcoes: [...CONTA_MANU.funcoes], paginas: [...CONTA_MANU.paginas], foto: manu.foto || FOTO_PADRAO });
      db.migracoes.push(`manu-ss-paginas-${manu.id}`);
      mudou = true;
    }
    if (!Array.isArray(db.etiquetas)) { db.etiquetas = []; mudou = true; }
    if (!Array.isArray(db.lembretes)) { db.lembretes = []; mudou = true; }
    if (!db.etiqueta_seq || typeof db.etiqueta_seq !== 'object') { db.etiqueta_seq = {}; mudou = true; }
    if (mudou) salvar(db);
  }

  /**
   * 21/12/2026: Controle de NF, Localizador de CEP e Crossdocking liberados para a Rafaela, a Manu e a Fran
   * (somados ao que o crachá já vê). Uma vez só: depois vale o que o administrador marcar em Crachás.
   * Quem chama é o js/nuvem.js, logo depois de receber o banco online: assim o crachá mexido é sempre o mais novo.
   */
  const LIBERADAS = ['controle-nf.html', 'localizador-cep.html', 'crossdocking.html'];
  function liberarModulos(db) {
    db.migracoes = Array.isArray(db.migracoes) ? db.migracoes : [];
    let mudou = false;
    for (const { email } of [CONTA_RAFAELA, CONTA_MANU, CONTA_FRAN]) {
      const conta = db.contas.find((c) => chaveEmail(c.email) === email);
      if (!conta || conta.perfil !== 'usuario' || db.migracoes.includes(`modulos-2026-12-${conta.id}`)) continue;
      const vistas = new Set([...Sessao.paginas(conta), ...LIBERADAS]);
      const marcadas = Sessao.PAGINAS.filter((p) => vistas.has(p.href));
      conta.paginas = marcadas.map((p) => p.href);
      conta.funcoes = [...new Set(marcadas.map((p) => p.funcao))];
      db.migracoes.push(`modulos-2026-12-${conta.id}`);
      mudou = true;
    }
    return mudou;
  }

  /** 25/11/2026 (2ª): a conta da Rafaela passa a ser "Rafaela S.B" (rafaelasb@). Uma vez só. */
  function migrarRafaela(db) {
    db.migracoes = Array.isArray(db.migracoes) ? db.migracoes : [];
    if (db.migracoes.includes('rafaela-sb')) return;
    const nova = CONTA_RAFAELA;
    const conta = db.contas.find((c) => ['rafaela@mutility.com.br', nova.email].includes(chaveEmail(c.email)))
      || db.contas.find((c) => /^rafaela\b/i.test(chaveEmail(c.nome)));
    if (conta) Object.assign(conta, { nome: nova.nome, email: nova.email, perfil: nova.perfil });
    else {
      db.seq.conta = Math.max(db.seq.conta || 0, ...db.contas.map((c) => c.id)) + 1;
      db.contas.push({ id: db.seq.conta, ...nova, ativo: true, criado_em: agora() });
    }
    db.migracoes.push('rafaela-sb');
    salvar(db);
  }

  /**
   * Usuário e senha do ICS NÃO ficam no código: o administrador cadastra em
   * Crachás › engrenagem › Editar usuário e senha do ICS (ficam só no navegador).
   * Esta função ficou só para marcar a migração antiga como feita.
   */
  function migrarIcs(db) {
    db.migracoes = Array.isArray(db.migracoes) ? db.migracoes : [];
    if (db.migracoes.includes('ics-murilo')) return;
    db.migracoes.push('ics-murilo');
    salvar(db);
  }

  /**
   * Uma vez só, nos bancos que já existiam (25/11/2026):
   * - a antiga conta de usuário "Murilo N.B" vira o Total Guest;
   * - o administrador Murilo N.B passa a entrar com murilonb@mutility.com.br;
   * - a Rafaela Superbi (administradora) é criada, se ainda não existir.
   * Depois disso, senhas e dados trocados pelas telas não são mais tocados.
   */
  function migrarContas(db) {
    db.migracoes = Array.isArray(db.migracoes) ? db.migracoes : [];
    if (db.migracoes.includes('contas-2026-11-25')) return;
    const [guest, murilo, rafaela] = [CONTA_GUEST, CONTA_MURILO, CONTA_RAFAELA];
    const porEmail = (e) => db.contas.find((c) => chaveEmail(c.email) === chaveEmail(e));
    const antigoUsuario = db.contas.find((c) => c.perfil === 'usuario' && chaveEmail(c.email) === chaveEmail(murilo.email));
    if (antigoUsuario) {
      if (porEmail(guest.email)) db.contas = db.contas.filter((c) => c !== antigoUsuario);   // o Total Guest já existe: some
      else Object.assign(antigoUsuario, { ...guest, ativo: true });
    } else if (!porEmail(guest.email)) {
      db.seq.conta += 1;
      db.contas.push({ id: db.seq.conta, ...guest, ativo: true, criado_em: agora() });
    }
    const adm = porEmail('admin@mutility.com.br') || db.contas.find((c) => c.perfil === 'admin' && c.nome === murilo.nome);
    if (adm && !db.contas.some((c) => c !== adm && chaveEmail(c.email) === chaveEmail(murilo.email))) {
      Object.assign(adm, { nome: murilo.nome, email: murilo.email, perfil: 'admin' });
    } else if (!adm && !porEmail(murilo.email)) {
      db.seq.conta += 1;
      db.contas.push({ id: db.seq.conta, ...murilo, ativo: true, criado_em: agora() });
    }
    if (!porEmail(rafaela.email) && !porEmail('rafaela@mutility.com.br')) {
      db.seq.conta = Math.max(db.seq.conta, ...db.contas.map((c) => c.id)) + 1;
      db.contas.push({ id: db.seq.conta, ...rafaela, ativo: true, criado_em: agora() });
    }
    db.migracoes.push('contas-2026-11-25');
    salvar(db);
  }

  /**
   * 27/11/2026: IDs fixos dos crachás (Murilo N.B 0001 · Rafaela S.B 0002 · Total Guest 0003)
   * e a Rafaela passa a ser usuária (não mais administradora). Uma vez só.
   * Outras contas que estavam nesses IDs ganham um número novo; a auditoria e a
   * sessão aberta acompanham a troca.
   */
  function migrarIds(db) {
    db.migracoes = Array.isArray(db.migracoes) ? db.migracoes : [];
    if (db.migracoes.includes('ids-2026-11-27')) return;
    const porEmail = (e) => db.contas.find((c) => chaveEmail(c.email) === chaveEmail(e));
    const fixas = new Map();   // conta -> id fixo
    CONTAS_PADRAO.forEach((padrao, i) => { const c = porEmail(padrao.email); if (c) fixas.set(c, i + 1); });
    const rafaela = porEmail(CONTA_RAFAELA.email);
    if (rafaela) rafaela.perfil = 'usuario';
    const mapa = new Map();   // id antigo -> id novo
    let proximo = Math.max(CONTAS_PADRAO.length, ...db.contas.filter((c) => !fixas.has(c)).map((c) => c.id));
    for (const c of db.contas) {
      const novo = fixas.has(c) ? fixas.get(c) : (c.id <= CONTAS_PADRAO.length ? (proximo += 1) : c.id);
      if (novo !== c.id) mapa.set(c.id, novo);
    }
    if (mapa.size) {
      db.contas.forEach((c) => { if (mapa.has(c.id)) c.id = mapa.get(c.id); });
      (db.auditoria || []).forEach((r) => { if (mapa.has(r.usuario_id)) r.usuario_id = mapa.get(r.usuario_id); });
      // a sessão aberta (token "local-<id>") continua apontando para a mesma pessoa
      for (const area of [sessionStorage, localStorage]) {
        try {
          const bruto = area.getItem('mutility-sessao');
          const sessao = bruto && JSON.parse(bruto);
          const antigo = Number(String(sessao?.token || '').replace('local-', ''));
          if (sessao && mapa.has(antigo)) {
            sessao.token = `local-${mapa.get(antigo)}`;
            if (sessao.usuario) { sessao.usuario.id = mapa.get(antigo); }
            area.setItem('mutility-sessao', JSON.stringify(sessao));
          }
        } catch { /* sem sessão guardada */ }
      }
    }
    // quem está logado como Rafaela vê o cargo novo já na próxima tela
    for (const area of [sessionStorage, localStorage]) {
      try {
        const sessao = JSON.parse(area.getItem('mutility-sessao') || 'null');
        if (sessao?.usuario && rafaela && sessao.token === `local-${rafaela.id}`) {
          sessao.usuario.perfil = 'usuario';
          area.setItem('mutility-sessao', JSON.stringify(sessao));
        }
      } catch { /* sem sessão guardada */ }
    }
    db.contas.sort((a, b) => a.id - b.id);
    db.seq.conta = Math.max(db.seq.conta || 0, ...db.contas.map((c) => c.id));
    db.migracoes.push('ids-2026-11-27');
    salvar(db);
  }

  function inicial() {
    const criado = agora();
    return {
      versao: 1,
      seq: { volume: 0, conta: CONTAS_PADRAO.length, cliente: Math.max(...CLIENTES_PADRAO.map((c) => c.id)), auditoria: 0 },
      contas: CONTAS_PADRAO.map((c, i) => ({ id: i + 1, ...c, ativo: true, criado_em: criado })),
      migracoes: ['contas-2026-11-25', 'rafaela-sb', 'ids-2026-11-27'],
      // Clientes do setor (CLIENTES_PADRAO)
      clientes: CLIENTES_PADRAO.map((c) => ({ ...c })),
      volumes: [],
      auditoria: [],
      etiquetas: [],
      etiqueta_seq: {},
      lembretes: [],
    };
  }

  /**
   * Ciclos mensais: o banco tem o ciclo aberto (ex.: "2026-11") e cada volume guarda de qual
   * ciclo é e o #ID dentro dele (id_ciclo). "numero" continua sendo a chave interna única,
   * porque o #001 de Outubro e o #001 de Novembro podem estar juntos na mesa.
   */
  function garantirCiclo(db) {
    let mudou = false;
    if (!db.ciclo?.id) { db.ciclo = { id: Catalogo.cicloDe(), aberto_em: agora() }; mudou = true; }
    for (const v of db.volumes) {
      if (!v.ciclo) { v.ciclo = db.ciclo.id; mudou = true; }
      if (!Number.isInteger(v.id_ciclo)) { v.id_ciclo = v.numero; mudou = true; }
    }
    if (!Number.isInteger(db.seq.ciclo)) {
      db.seq.ciclo = Math.max(0, ...db.volumes.filter((v) => v.ciclo === db.ciclo.id).map((v) => v.id_ciclo));
      mudou = true;
    }
    if (mudou) salvar(db);
  }

  function ler() {
    try {
      const bruto = localStorage.getItem(CHAVE);
      if (bruto) {
        const db = JSON.parse(bruto);
        if (db?.versao === 1) { migrarContas(db); migrarRafaela(db); migrarIds(db); migrarIcs(db); garantirClientes(db); garantirSuporte(db); garantirCiclo(db); return db; }
      }
    } catch { /* corrompido ou indisponível: recomeça */ }
    const db = inicial();
    migrarIcs(db);
    garantirCiclo(db);
    salvar(db);
    return db;
  }

  function salvar(db) {
    try { localStorage.setItem(CHAVE, JSON.stringify(db)); }
    catch { throw new ErroBanco(507, 'O armazenamento do navegador está cheio ou bloqueado.'); }
  }

  /* ---------- Sessão ---------- */
  function contaDoToken(db, token) {
    const id = Number(String(token || '').replace('local-', ''));
    const conta = db.contas.find((c) => c.id === id);
    if (!conta || !conta.ativo) throw naoLogado();
    return conta;
  }
  const publico = (c) => ({
    id: c.id, nome: c.nome, email: c.email, perfil: c.perfil, ativo: c.ativo, foto: c.foto || '', criado_em: c.criado_em, helpy: c.helpy || null, agua: c.agua || null, jogos: c.jogos || null, aguaAdmin: c.aguaAdmin || null,
    ...(c.perfil === 'suporte' ? { clientes: [...(c.clientes || [])] } : c.perfil !== 'admin' && Array.isArray(c.clientes) ? { clientes: [...c.clientes] } : {}),
    ...(Array.isArray(c.funcoes) && c.funcoes.length ? { funcoes: [...c.funcoes] } : {}),
    ...(c.perfil !== 'admin' && Array.isArray(c.paginas) ? { paginas: [...c.paginas] } : {}),
    ...(c.perfil !== 'admin' && c.recursos && typeof c.recursos === 'object' && Object.keys(c.recursos).length ? { recursos: { ...c.recursos } } : {}),
  });
  const exigirAdmin = (conta) => { if (conta.perfil !== 'admin') throw negado(); };
  /**
   * Funções do crachá: sem a lista, o Colaborador usa o Controle NC (como sempre).
   * Com a lista (ex.: CROSS ETR = ['crossdocking']), usa SÓ o que está nela. O administrador usa tudo.
   */
  const usaFuncao = (conta, funcao) => conta.perfil === 'admin'
    || (Array.isArray(conta.funcoes) && conta.funcoes.length ? conta.funcoes.includes(funcao) : funcao === 'nc');
  const exigirFuncao = (conta, funcao, msg = 'Este crachá não tem acesso a esta função.') => { if (!usaFuncao(conta, funcao)) throw negado(msg); };
  const naoSuporte = (conta, msg = 'O crachá de suporte não pode fazer isso.') => {
    if (conta.perfil === 'suporte') throw negado(msg);
    exigirFuncao(conta, 'nc');
  };
  /** O suporte só enxerga os clientes do crachá dele (os outros nem aparecem). null = vê tudo. */
  const clientesVisiveis = (conta) => (conta.perfil === 'suporte' ? new Set((conta.clientes || []).map(Number))
    : conta.perfil !== 'admin' && Array.isArray(conta.clientes) ? new Set(conta.clientes.map(Number))
      : !['nc', 'nf', 'awb'].some((f) => usaFuncao(conta, f)) ? new Set() : null);
  const podeVer = (conta, v) => { const s = clientesVisiveis(conta); return !s || s.has(Number(v.cliente_id)); };
  const volumesVisiveis = (db, conta) => db.volumes.filter((v) => podeVer(conta, v));

  /** A base da etiqueta (prefixo do código, nome e cidade). Sem base válida, a ETR. */
  function baseEtiqueta(id) {
    const bases = window.Sessao?.BASES || [];
    const b = bases.find((x) => x.id === id) || bases.find((x) => x.id === 'etr') || { id: 'etr', sigla: 'ETR', titulo: 'ETR - Extrema MG' };
    return { ...b, prefixo: b.prefixo || String(b.sigla || b.id).toLowerCase() };
  }
  /** O contador das etiquetas da base: { valor (a última impressa), editado_em (quando alguém editou com o PIN) }. */
  /** O primeiro número a partir de "n" que ainda não está na mesa (não pode ter dois códigos iguais). */
  function proximaLivre(db, base, n) {
    const usados = new Set(db.etiquetas.filter((e) => e.base === base).map((e) => Number(e.numero)));
    let x = Math.max(1, Number(n) || 1);
    while (usados.has(x)) x += 1;
    return x;
  }
  /** Lista de e-mails limpa: sem repetidos; um errado para tudo e diz qual é. */
  const listaDeEmails = (emails) => {
    const lista = [...new Map((Array.isArray(emails) ? emails : []).map((x) => String(x).trim()).filter(Boolean).map((x) => [x.toLowerCase(), x])).values()];
    const ruim = lista.find((x) => !EMAIL.test(x) || /[<>,;"]/.test(x) || x.length > 254);
    if (ruim) throw invalido(`Esse e-mail não parece certo: ${ruim}`);
    if (lista.length > 30) throw invalido('São no máximo 30 e-mails.');
    return lista;
  };
  const pinEtiqueta = (db) => (/^[0-9]{4}$/.test(String(db.etiqueta_config?.pin || '')) ? String(db.etiqueta_config.pin) : PIN_ETIQUETA);
  function seqEtiqueta(db, base) {
    if (!db.etiqueta_seq || typeof db.etiqueta_seq !== 'object') db.etiqueta_seq = {};
    const s = db.etiqueta_seq[base] || (db.etiqueta_seq[base] = { valor: ETIQUETA_INICIAL[base] ?? 0, editado_em: '' });
    if (!Number.isInteger(s.valor)) s.valor = Number(s.valor) || 0;
    return s;
  }

  /* ---------- Auditoria ---------- */
  function registrar(db, conta, acao, alvo = '', detalhe = '') {
    db.seq.auditoria += 1;
    db.auditoria.push({
      id: db.seq.auditoria, uid: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`, em: agora(),   // uid: único em todos os computadores (banco online)
      usuario_id: conta?.id ?? null, usuario: conta?.nome || 'Sistema', perfil: conta?.perfil || '',
      acao, alvo, detalhe,
    });
    if (db.auditoria.length > LIMITE_AUDITORIA) db.auditoria.splice(0, db.auditoria.length - LIMITE_AUDITORIA);
  }

  /* ---------- Volumes ---------- */
  /** O dono do CNPJ. Com dois ou mais clientes no mesmo CNPJ não dá para saber: fica sem (quem registra escolhe). */
  function clientePorCnpj(db, cnpj) {
    const donos = Catalogo.donosDoCnpj(db.clientes, cnpj);
    return donos.length === 1 ? donos[0] : null;
  }

  /** #ID que aparece na tela, na etiqueta e na planilha: o número dentro do ciclo. */
  const cod = (v) => Catalogo.codigo(v.id_ciclo ?? v.numero);

  function volumeDict(db, v) {
    const cliente = db.clientes.find((c) => c.id === v.cliente_id) || null;
    const ciclo = v.ciclo || db.ciclo?.id;
    return {
      ...copia(v),
      codigo: cod(v),
      ciclo,
      ciclo_titulo: Catalogo.tituloCiclo(ciclo),
      // ficou de um mês que já foi fechado (aparece com o marcador e o visual "antigo")
      anterior: !!db.ciclo && ciclo !== db.ciclo.id,
      cliente_nome: cliente?.nome || v.cliente_nome || '',
      cliente_cor: cliente?.cor || '',
      cliente_cor2: cliente?.cor2 || '',
      cliente_estilo: cliente?.estilo || 'lisa',
      cliente_logo: cliente?.logo || '',
      cliente_logo_ajuste: cliente?.logo_ajuste || null,
      tipo_titulo: Catalogo.tipo(v.tipo)?.titulo || v.tipo,
      status_titulo: Catalogo.statusDe(v.status)?.titulo || v.status,
      local_titulo: Catalogo.local(v.local)?.titulo || v.local,
    };
  }

  /**
   * Valida e normaliza os campos de um volume (novo ou alterado).
   * Regras: tipo, status e local do catálogo; DANFE válida preenche NF, série, CNPJ (e o cliente pelo CNPJ);
   * Tratado/Devolução exigem AWB e ganham DATA (S); os demais status não têm data de saída.
   */
  function normalizar(db, base, campos, { entrada = false } = {}) {
    const v = { ...base };
    const texto = (valor, max = 120) => String(valor ?? '').trim().slice(0, max);

    if ('tipo' in campos) v.tipo = campos.tipo;
    if ('status' in campos) v.status = campos.status;
    if ('local' in campos) v.local = campos.local;
    if ('awb' in campos) v.awb = Catalogo.formatarAwb(texto(campos.awb, 60));
    if ('transportadora' in campos) {
      v.transportadora = texto(campos.transportadora, 60).replace(/\s+/g, ' ');
      // a mesma transportadora escrita de outro jeito ("jadlog", "JADLOG"): fica com o nome que já existe
      const igual = v.transportadora && db.volumes.find((x) => x.transportadora && chaveEmail(x.transportadora) === chaveEmail(v.transportadora));
      if (igual) v.transportadora = igual.transportadora;
    }
    if ('nota' in campos) v.nota = texto(campos.nota, 1000);
    if ('anexos' in campos) {
      v.anexos = (Array.isArray(campos.anexos) ? campos.anexos : []).slice(0, 4)
        .filter((a) => a && a.id).map((a) => ({ id: String(a.id).slice(0, 40), nome: texto(a.nome, 80), tipo: texto(a.tipo, 40), tamanho: Number(a.tamanho) || 0 }));
    }
    if ('id_ciclo' in campos && campos.id_ciclo !== '' && campos.id_ciclo != null) {
      const id = Number(String(campos.id_ciclo).replace(/^#/, ''));
      if (!Number.isInteger(id) || id < 1 || id > 9999) throw invalido('O #ID precisa ser um número de 1 a 9999.');
      const ciclo = v.ciclo || db.ciclo?.id;
      if (db.volumes.some((x) => x.numero !== v.numero && (x.ciclo || db.ciclo?.id) === ciclo && (x.id_ciclo ?? x.numero) === id)) {
        throw new ErroBanco(409, `Já existe o ${Catalogo.codigo(id)} neste mês.`);
      }
      v.id_ciclo = id;
      if (ciclo === db.ciclo?.id && id > (db.seq.ciclo || 0)) db.seq.ciclo = id;   // a numeração continua depois do maior
    }
    if ('nf' in campos) v.nf = Catalogo.somenteDigitos(campos.nf).slice(0, 12);
    if ('serie' in campos) v.serie = Catalogo.somenteDigitos(campos.serie).slice(0, 5);
    if ('cnpj' in campos) v.cnpj = Catalogo.somenteDigitos(campos.cnpj).slice(0, 14);
    if ('cliente_id' in campos) v.cliente_id = campos.cliente_id ? Number(campos.cliente_id) : null;
    // Cliente escrito à mão: se o nome bater com um cadastrado, liga ao cadastro (e pega a cor)
    if ('cliente_nome' in campos) {
      v.cliente_nome = texto(campos.cliente_nome, 60);
      const porNome = db.clientes.find((c) => chaveEmail(c.nome) === chaveEmail(v.cliente_nome));
      v.cliente_id = porNome ? porNome.id : null;
      if (porNome) v.cliente_nome = porNome.nome;
      // sem CNPJ digitado (pedido / sem identificação): usa o do cadastro, para a coluna CNPJ da planilha
      if (porNome && !v.cnpj && !('cnpj' in campos && campos.cnpj)) v.cnpj = Catalogo.somenteDigitos(porNome.cnpj).slice(0, 14);
    }

    if ('codigo_caixa' in campos) {
      const bruto = texto(campos.codigo_caixa, 60);
      const danfe = Catalogo.danfe(bruto);
      if (danfe) {
        if (!danfe.valida) throw invalido('Essa chave DANFE não confere (dígito verificador). Confira se bipou a etiqueta certa.');
        v.chave = danfe.chave; v.pedido = '';
        v.nf = danfe.nf; v.serie = danfe.serie; v.cnpj = danfe.cnpj;
        const cli = clientePorCnpj(db, danfe.cnpj);
        if (cli && !v.cliente_id && !v.cliente_nome) { v.cliente_id = cli.id; v.cliente_nome = cli.nome; }
      } else {
        if (/^\d{40,48}$/.test(bruto.replace(/\s/g, ''))) throw invalido('A chave DANFE tem 44 dígitos. Confira se nenhum número ficou de fora.');
        v.chave = ''; v.pedido = bruto.toUpperCase();
      }
    }

    if (!Catalogo.tipo(v.tipo)) throw invalido('Escolha o tipo de não conformidade.');
    if (!Catalogo.statusDe(v.status)) throw invalido('Escolha o status atual da encomenda.');
    if (!Catalogo.local(v.local)) throw invalido('Escolha para onde o volume vai.');
    // Aguardando coleta e Devolvido são só de Outra transportadora (e ela só tem esses dois).
    // Só confere quando o status ou o tipo mudam: um volume antigo continua podendo ir para um pacote, sair da bandeja…
    if (('status' in campos || 'tipo' in campos) && !Catalogo.statusValeNoTipo(v.status, v.tipo)) {
      throw invalido(`${Catalogo.tipo(v.tipo).titulo} não fica como ${Catalogo.statusDe(v.status).titulo}. Os status desse tipo: ${Catalogo.statusDaEdicao(v.tipo).map((s) => s.titulo).join(', ')}.`);
    }
    // Outra transportadora: o nome dela é obrigatório; nos outros tipos o campo não existe
    if (Catalogo.daTransportadora(v.tipo)) { if (!v.transportadora) throw invalido('Escreva o nome da transportadora.'); }
    else v.transportadora = '';
    if (entrada && !Catalogo.statusDaEntrada(v.tipo).some((s) => s.id === v.status)) {
      throw invalido(`${Catalogo.tipo(v.tipo).titulo} só entra como: ${Catalogo.statusDaEntrada(v.tipo).map((s) => s.titulo).join(' ou ')}.`);
    }
    const locais = Catalogo[entrada ? 'locaisPermitidos' : 'locaisDaEdicao'](v.tipo, v.status).map((l) => l.id);
    if (!locais.includes(v.local)) {
      if (entrada) throw invalido(`Esse volume só pode ir para: ${Catalogo.locaisPermitidos(v.tipo, v.status).map((l) => l.titulo).join(', ')}.`);
      if (locais.length) v.local = locais[0];        // só quando o local não vale mais (ex.: saiu como Devolução)
    }
    // sem DANFE nem pedido, vale o nº da NF sozinho (Registro em sequência com "DANFE e NF")
    if (!v.chave && !v.pedido && !v.nf) throw invalido('Bipe a DANFE ou digite o número do pedido.');
    if (v.cliente_id && !db.clientes.some((c) => c.id === v.cliente_id)) throw invalido('Cliente não encontrado.');
    if (v.cnpj && v.cnpj.length !== 14) throw invalido('O CNPJ precisa ter 14 dígitos.');

    if (Catalogo.statusDe(v.status).saida) {
      if (Catalogo.exigeAwb(v.status, v.tipo) && !v.awb) throw invalido(`Para marcar como ${Catalogo.statusDe(v.status).titulo}, informe a AWB: sem ela o volume não sai do NC.`);
      if (!v.data_saida) v.data_saida = agora();
    } else {
      v.data_saida = null;
      v.oculto_bandeja = false;
    }
    return v;
  }

  /** "pct-031" → "PCT 031" (linha do tempo e auditoria). */
  const nomePacote = (id) => { const m = /^pct-(\d+)$/.exec(String(id || '')); return m ? `PCT ${m[1]}` : 'pacote'; };
  const ROTULOS_CAMPO = {
    id_ciclo: '#ID', status: 'Status', tipo: 'Tipo', local: 'Local', awb: 'AWB', transportadora: 'Transportadora', nota: 'Nota', nf: 'NF', serie: 'Série',
    cnpj: 'CNPJ', cliente_nome: 'Cliente', chave: 'DANFE', pedido: 'Pedido', data_saida: 'DATA (S)',
  };
  function valorLegivel(db, campo, valor) {
    if (valor == null || valor === '') return '—';
    if (campo === 'id_ciclo') return Catalogo.codigo(valor);
    if (campo === 'status') return Catalogo.statusDe(valor)?.titulo || valor;
    if (campo === 'tipo') return Catalogo.tipo(valor)?.titulo || valor;
    if (campo === 'local') return Catalogo.local(valor)?.titulo || valor;
    if (campo === 'cliente_id') return db.clientes.find((c) => c.id === valor)?.nome || `#${valor}`;
    if (campo === 'data_saida') return new Date(valor).toLocaleString('pt-BR');
    return String(valor);
  }

  function buscarVolume(db, numero, conta = null) {
    const v = db.volumes.find((x) => x.numero === Number(numero));
    // o suporte nem sabe que existem volumes de outros clientes: para ele, "não encontrado"
    if (!v || (conta && !podeVer(conta, v))) throw naoAchou(`Volume ${Catalogo.codigo(numero)} não encontrado.`);
    return v;
  }

  /* ---------- Senha local (só para entrar sem internet) ----------
     Fica guardado o HASH da senha do último login online, nunca a senha em texto.
     Uma senha antiga em texto (de antes desta versão) é trocada pelo hash no próximo login. */
  function conferirSenha(conta, senha, hash) {
    const ok = conta.senha_hash ? !!hash && conta.senha_hash === hash : !!conta.senha && conta.senha === senha;
    if (ok && hash) gravarSenha(conta, hash);
    return ok;
  }
  function gravarSenha(conta, hash) {
    delete conta.senha;
    if (hash) conta.senha_hash = hash; else delete conta.senha_hash;
  }

  /* ---------- Rotas ---------- */
  const rotas = {
    // Entra com o e-mail OU com o nome de usuário (ex.: "MURILO N.B"), sem ligar para maiúsculas e acentos.
    // Só é usado SEM internet (com internet quem confere é o Supabase).
    login(db, _, { email, senha, hash }) {
      const chave = chaveEmail(email).replace(/\s+/g, ' ');
      const conta = db.contas.find((c) => chaveEmail(c.email) === chave)
        || db.contas.find((c) => chaveEmail(c.nome).replace(/\s+/g, ' ') === chave);
      // o suporte (pessoa de fora do setor) só entra com o banco online: lá o Supabase decide o que ele vê
      if (conta?.perfil === 'suporte') throw new ErroBanco(403, 'O crachá de suporte só entra com internet. Confira a conexão e tente de novo.');
      if (conta && !conta.senha && !conta.senha_hash) throw new ErroBanco(401, 'Sem internet não dá para entrar: na primeira vez neste computador, o login precisa ser online.');
      if (!conta || !conferirSenha(conta, senha, hash)) throw new ErroBanco(401, 'Usuário ou senha incorretos.');
      if (!conta.ativo) throw new ErroBanco(403, 'Esta conta está suspensa. Fale com o administrador.');
      registrar(db, conta, 'Entrou no sistema');
      return { token: `local-${conta.id}`, usuario: publico(conta) };
    },
    /** Com o banco online: o Supabase já conferiu o e-mail e a senha. Guarda só o hash (para entrar sem internet). */
    loginConfiado(db, _, { email, hash }) {
      const conta = db.contas.find((c) => chaveEmail(c.email) === chaveEmail(email));
      if (!conta) throw new ErroBanco(404, 'O login funcionou, mas não existe crachá com esse e-mail no M-Utility. Peça ao administrador para criar.');
      if (!conta.ativo) throw new ErroBanco(403, 'Esta conta está suspensa. Fale com o administrador.');
      // o suporte não guarda senha neste computador (ele nunca entra sem internet)
      gravarSenha(conta, conta.perfil === 'suporte' ? '' : hash);
      registrar(db, conta, 'Entrou no sistema');
      return { token: `local-${conta.id}`, usuario: publico(conta) };
    },
    /** E-mail de quem entra pelo nome de usuário (o Supabase só aceita e-mail). */
    emailDoUsuario(db, _, { nome }) {
      const chave = chaveEmail(nome).replace(/\s+/g, ' ');
      const conta = db.contas.find((c) => chaveEmail(c.email) === chave) || db.contas.find((c) => chaveEmail(c.nome).replace(/\s+/g, ' ') === chave);
      return { email: conta?.email || '' };
    },
    eu(db, token) { return publico(contaDoToken(db, token)); },
    /** O Helpy de cada pessoa: nome (aparece no lugar de "Helpy BOT") e gênero (m | f). */
    salvarHelpy(db, token, { nome = '', genero = 'm', cor = '', visual = null }) {
      const conta = contaDoToken(db, token);
      const limpo = String(nome ?? '').replace(/[<>]/g, '').trim().slice(0, 24);
      const corOk = /^[a-z]{2,16}$/.test(String(cor || '')) ? String(cor) : '';
      // o visual do Vestiário (skin, modelo e garrafa): só ids curtos; sem ele, fica o que já estava
      const visualOk = {};
      Object.entries(visual && typeof visual === 'object' ? visual : (conta.helpy?.visual || {})).forEach(([k, v]) => {
        if (/^(skin|cabeca|olhos|antena|boca|orelhas|chapeu|garrafa|cenario)$/.test(k) && /^[a-z0-9-]{1,20}$/.test(String(v || ''))) visualOk[k] = String(v);
      });
      conta.helpy = { nome: limpo, genero: genero === 'f' ? 'f' : 'm', cor: corOk, visual: visualOk };
      registrar(db, conta, 'Mudou o visual do Helpy', limpo || 'Helpy BOT', `${conta.helpy.genero === 'f' ? 'Feminino' : 'Masculino'}${corOk ? ` · cor ${corOk}` : ''}`);
      return { ...conta.helpy };
    },
    /**
     * Desafio da Água: o placar da semana de cada pessoa (vai no crachá e sobe para o banco
     * online, assim o RANKING mostra todo mundo). Só números e ids curtos; sem auditoria (é a cada gole).
     */
    salvarAgua(db, token, { semana = '', xp = 0, total = 0, medalha = '', estrelas = 0, gastos = 0, garrafas = [], goles = 0, sequencia = 0, feitos = [] } = {}) {
      const conta = contaDoToken(db, token);
      const num = (x, max) => Math.max(0, Math.min(max, Math.round(Number(x) || 0)));
      conta.agua = {
        semana: /^\d{4}-\d{2}-\d{2}$/.test(String(semana)) ? String(semana) : '',
        xp: num(xp, 999999), medalha: /^[a-z]{1,16}$/.test(String(medalha)) ? String(medalha) : '',
        estrelas: num(estrelas, 999999), goles: num(goles, 999), sequencia: num(sequencia, 9999), em: agora(),
        // a loja: MUTI Coins gastas e as garrafas compradas (ids curtos)
        gastos: num(gastos, 999999),
        garrafas: (Array.isArray(garrafas) ? garrafas : []).map(String).filter((id) => /^[a-z0-9-]{1,20}$/.test(id)).slice(0, 40),
        // o XP de sempre (o nível) e os ajustes do administrador que este jogo já aplicou
        total: num(total, 9999999),
        feitos: (Array.isArray(feitos) ? feitos : []).map(String).filter((id) => /^[a-z0-9]{6,40}$/.test(id)).slice(-40),
      };
      return { ...conta.agua };
    },
    /**
     * Fliperama do Helpy: os recordes do mês (rec) e de sempre (sempre) de cada jogo, no crachá
     * (vai para o banco online, assim o ranking mostra todo mundo). Só números; sem auditoria.
     * palavras: o que já foi jogado no Termo (o dia, os palpites e o fim) e no Conexo (dia → resultado),
     * para não jogar duas vezes trocando de computador. Sem palavras no pedido, fica o que já estava.
     */
    salvarJogos(db, token, { mes = '', rec = {}, sempre = {}, palavras } = {}) {
      const conta = contaDoToken(db, token);
      const JOGOS = ['ritmo', 'torre', 'entregador', 'subida', 'guitarra', 'termo', 'conexo'];
      const num = (x) => Math.max(0, Math.min(9999999, Math.round(Number(x) || 0)));
      const limpo = (o) => Object.fromEntries(JOGOS.map((j) => [j, num(o && typeof o === 'object' ? o[j] : 0)]));
      const dia = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d));
      const objeto = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
      const palavrasOk = (p) => {
        const t = objeto(p.termo);
        return {
          termo: dia(t.d) ? { d: String(t.d), p: (Array.isArray(t.p) ? t.p : []).map(String).filter((x) => /^[A-Z]{5}$/.test(x)).slice(0, 6), f: t.f === 'v' || t.f === 'd' ? t.f : '' } : null,
          conexo: Object.fromEntries(Object.entries(objeto(p.conexo)).filter(([d, r]) => dia(d) && /^[vd]\d[0-3]$/.test(String(r))).map(([d, r]) => [d, String(r)]).sort().slice(-400)),
        };
      };
      const antes = conta.jogos?.palavras;
      conta.jogos = { mes: /^\d{4}-\d{2}$/.test(String(mes)) ? String(mes) : '', rec: limpo(rec), sempre: limpo(sempre), em: agora() };
      if (palavras && typeof palavras === 'object') conta.jogos.palavras = palavrasOk(palavras);
      else if (antes) conta.jogos.palavras = antes;
      return { ...conta.jogos };
    },
    /** O ranking do Fliperama: as contas ativas, com os recordes e o Helpy de cada um. */
    rankingJogos(db, token) {
      const eu = contaDoToken(db, token);
      // o Termo dos outros não vai junto (os palpites de quem já acertou entregariam a palavra do dia)
      const jogosDe = (c) => { if (!c.jogos || c.id === eu.id) return c.jogos || null; const { palavras, ...resto } = c.jogos; return resto; };
      return db.contas.filter((c) => c.ativo).map((c) => ({
        id: c.id, nome: c.nome, perfil: c.perfil, jogos: jogosDe(c), ...(Sessao.recurso(c, 'ambiente') ? {} : { semAmbiente: true }),
        helpy: { ...(c.helpy || {}), visual: { ...(c.helpy?.visual || {}), skin: c.helpy?.visual?.skin || (c.perfil === 'suporte' || /^(totalguest|crossetr)@/i.test(c.email || '') ? 'total' : 'padrao') } },
      }));
    },
    /** Os 4 computadores do Ambiente Virtual: de quem é cada um (null = o crachá não está neste computador). */
    computadores(db, token) {
      contaDoToken(db, token);
      return DONOS_DOS_COMPUTADORES.map((email) => {
        const c = db.contas.find((x) => x.ativo && chaveEmail(x.email) === email);
        return c ? { id: c.id, nome: c.nome } : null;
      });
    },
    /** Confere o PIN de um computador. Quem entra continua com o próprio crachá: só vê os módulos dele. */
    entrarNoComputador(db, token, { dono, pin }) {
      contaDoToken(db, token);
      const c = db.contas.find((x) => x.id === Number(dono));
      if (!c) throw naoAchou('Computador sem dono.');
      if (String(pin || '') !== (c.pin_pc || (c.perfil === 'admin' ? PIN_ICS : PIN_COMPUTADOR))) throw new ErroBanco(403, 'PIN errado.');
      return { ok: true };
    },
    /** Cada um troca só o PIN do próprio computador. */
    trocarPinComputador(db, token, { pin }) {
      const conta = contaDoToken(db, token);
      const p = String(pin ?? '').trim();
      if (!/^\d{4}$/.test(p)) throw invalido('O PIN precisa ter exatamente 4 números.');
      conta.pin_pc = p;
      registrar(db, conta, 'Trocou o PIN do computador');
      return { ok: true };
    },
    /** O ranking da água: as contas ativas, com o placar da semana (o banco online só manda as que a pessoa pode ver). */
    rankingAgua(db, token) {
      contaDoToken(db, token);
      return db.contas.filter((c) => c.ativo).map((c) => ({
        id: c.id, nome: c.nome, perfil: c.perfil, agua: c.agua || null,
        // o Helpy da pessoa (nome e visual), que aparece no ranking; sem skin escolhida, o uniforme da Total para quem já começa com ele
        helpy: { ...(c.helpy || {}), visual: { ...(c.helpy?.visual || {}), skin: c.helpy?.visual?.skin || (c.perfil === 'suporte' || /^(totalguest|crossetr)@/i.test(c.email || '') ? 'total' : 'padrao') } },
      }));
    },
    /**
     * Desafio da Água pelo ADMINISTRADOR (Crachás › painel do crachá):
     * - bloqueado: true/false liga ou desliga o jogo dessa pessoa (null = volta ao padrão);
     * - xp / mc: soma ou tira XP e MC · reset: 'xp' | 'moedas' | 'tudo'.
     * Os ajustes ficam no crachá (aguaAdmin.ajustes) e o jogo da pessoa aplica cada um uma vez só
     * (o id volta em agua.feitos). Tudo vai para a auditoria.
     */
    aguaAdmin(db, token, { id, bloqueado, xp = 0, mc = 0, reset = '' } = {}) {
      const adm = contaDoToken(db, token); exigirAdmin(adm);
      const conta = db.contas.find((c) => c.id === Number(id));
      if (!conta) throw naoAchou('Conta não encontrada.');
      const atual = conta.aguaAdmin && typeof conta.aguaAdmin === 'object' ? conta.aguaAdmin : {};
      const ajustes = Array.isArray(atual.ajustes) ? atual.ajustes.slice(-29) : [];
      const novo = { ...atual, ajustes };
      const num = (x) => Math.max(-999999, Math.min(999999, Math.round(Number(x) || 0)));
      if (bloqueado !== undefined) {
        novo.bloqueado = bloqueado === null ? null : !!bloqueado;
        registrar(db, adm, bloqueado === null ? 'Voltou o Desafio da Água ao padrão' : bloqueado ? 'Desligou o Desafio da Água' : 'Ligou o Desafio da Água', conta.nome);
      }
      const r = ['xp', 'moedas', 'tudo'].includes(reset) ? reset : '';
      const dxp = num(xp); const dmc = num(mc);
      if (r || dxp || dmc) {
        const uid = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
        ajustes.push({ id: uid, xp: dxp, mc: dmc, reset: r, em: agora(), por: adm.nome });
        const partes = [
          r === 'tudo' ? 'zerou o jogo inteiro' : r === 'xp' ? 'zerou o XP' : r === 'moedas' ? 'zerou as MC' : '',
          dxp ? `${dxp > 0 ? '+' : ''}${dxp} XP` : '', dmc ? `${dmc > 0 ? '+' : ''}${dmc} MC` : '',
        ].filter(Boolean);
        registrar(db, adm, 'Ajustou o Desafio da Água', conta.nome, partes.join(' · '));
      }
      conta.aguaAdmin = novo;
      return publico(conta);
    },
    trocarSenha(db, token, { atual, nova, hashAtual, hashNova }) {
      const conta = contaDoToken(db, token);
      if (!conferirSenha(conta, atual, hashAtual)) throw invalido('A senha atual não confere.');
      if (String(nova || '').length < MIN_SENHA) throw invalido(`A nova senha precisa de pelo menos ${MIN_SENHA} caracteres.`);
      gravarSenha(conta, conta.perfil === 'suporte' ? '' : hashNova);
      registrar(db, conta, 'Trocou a própria senha');
      return { ok: true };
    },

    // Crachás (contas) — administrador
    listarContas(db, token) { exigirAdmin(contaDoToken(db, token)); return db.contas.map(publico); },
    criarConta(db, token, { nome, email, perfil = 'usuario', senha = '', hash = '' }) {
      const adm = contaDoToken(db, token); exigirAdmin(adm);
      nome = String(nome || '').trim(); email = String(email || '').trim();
      if (nome.length < 2) throw invalido('Informe o nome.');
      if (!EMAIL.test(email)) throw invalido('Informe um e-mail válido.');
      if (!PERFIS.includes(perfil)) throw invalido('Cargo inválido.');
      if (String(senha).length < MIN_SENHA) throw invalido(`A senha precisa de pelo menos ${MIN_SENHA} caracteres.`);
      if (db.contas.some((c) => chaveEmail(c.email) === chaveEmail(email))) throw new ErroBanco(409, 'Já existe uma conta com esse e-mail.');
      if (db.contas.some((c) => chaveEmail(c.nome) === chaveEmail(nome))) throw new ErroBanco(409, 'Já existe uma conta com esse nome (o nome também serve para entrar).');
      db.seq.conta += 1;
      const conta = { id: db.seq.conta, nome, email, perfil, ativo: true, foto: FOTO_PADRAO, criado_em: agora() };
      if (perfil !== 'suporte') gravarSenha(conta, hash);
      db.contas.push(conta);
      registrar(db, adm, 'Criou um crachá', nome, `${ROTULO_PERFIL[perfil]} · ${email}`);
      return publico(conta);
    },
    atualizarConta(db, token, { id, ...campos }) {
      const adm = contaDoToken(db, token); exigirAdmin(adm);
      const conta = db.contas.find((c) => c.id === Number(id));
      if (!conta) throw naoAchou('Conta não encontrada.');
      if (conta.id === adm.id && (campos.ativo === false || (campos.perfil && campos.perfil !== 'admin'))) {
        throw invalido('Você não pode suspender nem rebaixar a própria conta de administrador.');
      }
      const mudou = [];
      if ('nome' in campos && String(campos.nome).trim().length >= 2) {
        if (db.contas.some((c) => c.id !== conta.id && chaveEmail(c.nome) === chaveEmail(campos.nome))) throw new ErroBanco(409, 'Já existe uma conta com esse nome (o nome também serve para entrar).');
        conta.nome = String(campos.nome).trim(); mudou.push('nome');
      }
      if ('email' in campos) {
        if (!EMAIL.test(campos.email)) throw invalido('Informe um e-mail válido.');
        if (db.contas.some((c) => c.id !== conta.id && chaveEmail(c.email) === chaveEmail(campos.email))) throw new ErroBanco(409, 'Já existe uma conta com esse e-mail.');
        conta.email = String(campos.email).trim(); mudou.push('e-mail');
      }
      if ('perfil' in campos && PERFIS.includes(campos.perfil)) {
        // trocou de cargo: as páginas voltam para o padrão do cargo novo
        if (campos.perfil !== conta.perfil) { delete conta.paginas; delete conta.funcoes; }
        conta.perfil = campos.perfil; mudou.push(`cargo: ${ROTULO_PERFIL[campos.perfil]}`);
      }
      if ('clientes' in campos && campos.clientes === null && conta.perfil !== 'suporte') {
        delete conta.clientes; mudou.push('clientes que vê: todos');
      } else if ('clientes' in campos && Array.isArray(campos.clientes)) {
        const ids = [...new Set(campos.clientes.map(Number))].filter((id) => db.clientes.some((c) => c.id === id));
        conta.clientes = ids;
        mudou.push(`clientes que vê: ${ids.map((id) => db.clientes.find((c) => c.id === id).nome).join(', ') || 'nenhum'}`);
      }
      // páginas que vê (Crachás › Páginas que vê): as funções do crachá saem delas. null = o padrão do cargo
      if ('paginas' in campos && conta.perfil !== 'admin') {
        const PAGS = window.Sessao?.PAGINAS || [];
        if (campos.paginas === null) {
          delete conta.paginas; delete conta.funcoes; mudou.push('páginas que vê: o padrão do cargo');
        } else if (Array.isArray(campos.paginas)) {
          const doCargo = PAGS.filter((p) => p.perfis.includes(conta.perfil));
          const marcadas = doCargo.filter((p) => campos.paginas.includes(p.href));
          if (!marcadas.length) throw invalido('Marque pelo menos uma página.');
          conta.paginas = marcadas.map((p) => p.href);
          if (conta.perfil === 'suporte') delete conta.funcoes;
          else conta.funcoes = [...new Set(marcadas.map((p) => p.funcao))];
          mudou.push(`páginas que vê: ${marcadas.map((p) => p.rotulo).join(', ')}`);
        }
      }
      // recursos (Crachás › painel › Recursos): true/false = escolha do administrador; null = volta ao padrão
      if (campos.recursos && typeof campos.recursos === 'object' && conta.perfil !== 'admin') {
        const novos = { ...(conta.recursos && typeof conta.recursos === 'object' ? conta.recursos : {}) };
        for (const r of window.Sessao?.RECURSOS || []) {
          if (!(r.id in campos.recursos)) continue;
          const v = campos.recursos[r.id];
          if (v === null) { delete novos[r.id]; mudou.push(`${r.rotulo}: padrão`); } else { novos[r.id] = !!v; mudou.push(`${r.rotulo}: ${v ? 'ligado' : 'desligado'}`); }
        }
        if (Object.keys(novos).length) conta.recursos = novos; else delete conta.recursos;
      }
      if ('ativo' in campos) { conta.ativo = !!campos.ativo; mudou.push(conta.ativo ? 'reativada' : 'suspensa'); }
      registrar(db, adm, 'Alterou um crachá', conta.nome, mudou.join(', '));
      return publico(conta);
    },
    redefinirSenha(db, token, { id, senha, hash }) {
      const adm = contaDoToken(db, token); exigirAdmin(adm);
      const conta = db.contas.find((c) => c.id === Number(id));
      if (!conta) throw naoAchou('Conta não encontrada.');
      if (String(senha || '').length < MIN_SENHA) throw invalido(`A senha precisa de pelo menos ${MIN_SENHA} caracteres.`);
      gravarSenha(conta, conta.perfil === 'suporte' ? '' : hash);
      registrar(db, adm, 'Gerou senha nova', conta.nome);
      return { ok: true };
    },

    // ICS (o aplicativo de trabalho): a própria pessoa vê com o PIN (duplo clique no Helpy);
    // o administrador edita em Crachás. A senha do ICS nunca vai para a auditoria.
    verIcs(db, token, { pin }) {
      const conta = contaDoToken(db, token);
      if (String(pin || '') !== PIN_ICS) throw new ErroBanco(403, 'PIN errado.');
      registrar(db, conta, 'Viu o usuário e a senha do ICS');
      return { usuario: conta.ics_usuario || '', senha: conta.ics_senha || '' };
    },
    icsDaConta(db, token, { id }) {
      exigirAdmin(contaDoToken(db, token));
      const conta = db.contas.find((c) => c.id === Number(id));
      if (!conta) throw naoAchou('Conta não encontrada.');
      return { usuario: conta.ics_usuario || '', senha: conta.ics_senha || '' };
    },
    salvarIcs(db, token, { id, usuario, senha }) {
      const adm = contaDoToken(db, token); exigirAdmin(adm);
      const conta = db.contas.find((c) => c.id === Number(id));
      if (!conta) throw naoAchou('Conta não encontrada.');
      conta.ics_usuario = String(usuario ?? '').trim();
      conta.ics_senha = String(senha ?? '');
      registrar(db, adm, 'Alterou o usuário e a senha do ICS', conta.nome, conta.ics_usuario ? '' : 'ICS apagado');
      return { ok: true };
    },

    // Volumes do Controle NC
    volumes(db, token) { const conta = contaDoToken(db, token); return volumesVisiveis(db, conta).map((v) => volumeDict(db, v)); },
    volume(db, token, { numero }) { const conta = contaDoToken(db, token); return volumeDict(db, buscarVolume(db, numero, conta)); },

    inserirVolume(db, token, dados) {
      const conta = contaDoToken(db, token); naoSuporte(conta, 'O crachá de suporte não insere volumes.');
      const v = normalizar(db, {
        tipo: null, status: null, local: null, chave: '', pedido: '', nf: '', serie: '', cnpj: '',
        cliente_id: null, cliente_nome: '', awb: '', transportadora: '', nota: '', anexos: [], data_entrada: agora(), data_saida: null, oculto_bandeja: false,
      }, dados, { entrada: true });
      db.seq.volume += 1;
      v.numero = db.seq.volume;
      db.seq.ciclo += 1;                 // #ID do mês: recomeça do #001 a cada ciclo
      v.id_ciclo = db.seq.ciclo;
      v.ciclo = db.ciclo.id;
      v.criado_por = conta.nome;
      // Registro em sequência: as peças da mesma leva formam um "pacote de tickets"
      if (dados?.pacote) v.pacote = String(dados.pacote).replace(/[^\w-]/g, '').slice(0, 40);
      v.criado_em = v.data_entrada;
      v.atualizado_em = v.data_entrada;
      v.historico = [{ em: v.data_entrada, por: conta.nome, texto: `Inserido no setor NC (${Catalogo.statusDe(v.status).titulo})` }];
      // nasceu dentro de um pacote: anota nele. Pacote com 1 peça só ainda é ticket solto, então
      // a primeira peça ganha a anotação quando chega a segunda (o pacote passa a existir)
      if (v.pacote) {
        const irmaos = db.volumes.filter((x) => x.pacote === v.pacote);
        if (irmaos.length) {
          const texto = `Adicionado ao pacote ${nomePacote(v.pacote)}`;
          v.historico.push({ em: v.data_entrada, por: conta.nome, texto });
          irmaos.filter((x) => !(x.historico || []).some((h) => h.texto === texto)).forEach((x) => {
            x.historico = [...(x.historico || []), { em: v.data_entrada, por: conta.nome, texto }];
          });
        }
      }
      db.volumes.push(v);
      registrar(db, conta, 'Inseriu um volume', cod(v),
        `${Catalogo.tipo(v.tipo).titulo}${v.transportadora ? ` (${v.transportadora})` : ''} · ${Catalogo.statusDe(v.status).titulo} · ${Catalogo.local(v.local).titulo}`);
      return volumeDict(db, v);
    },

    atualizarVolume(db, token, { numero, ...campos }) {
      const conta = contaDoToken(db, token);
      const atual = buscarVolume(db, numero, conta);
      const novo = normalizar(db, atual, campos);
      if (!podeVer(conta, novo)) throw negado('Este cliente não está no seu crachá.');
      const mudancas = Object.keys(ROTULOS_CAMPO)
        .filter((k) => (atual[k] ?? '') !== (novo[k] ?? ''))
        .map((k) => `${ROTULOS_CAMPO[k]}: ${valorLegivel(db, k, atual[k])} → ${valorLegivel(db, k, novo[k])}`);
      if (!mudancas.length) return volumeDict(db, atual);
      novo.atualizado_em = agora();
      novo.historico = [...(atual.historico || []), ...mudancas.map((texto) => ({ em: novo.atualizado_em, por: conta.nome, texto }))];
      Object.assign(atual, novo);
      registrar(db, conta, 'Alterou um volume', cod(atual), mudancas.join(' · '));
      return volumeDict(db, atual);
    },

    /** Número do próximo pacote de tickets (Registro em sequência): pct-001, pct-002… */
    novoPacote(db, token) {
      naoSuporte(contaDoToken(db, token));
      db.seq.pacote = (Number(db.seq.pacote) || 0) + 1;
      return { id: `pct-${String(db.seq.pacote).padStart(3, '0')}`, numero: db.seq.pacote };
    },

    /**
     * Coloca (pacote = "pct-031") ou tira (pacote = null) tickets de um pacote.
     * O pacote antigo que ficar com 1 ticket só se desfaz (o que sobrou volta a ser ticket solto).
     */
    moverParaPacote(db, token, { numeros, pacote = null }) {
      const conta = contaDoToken(db, token); naoSuporte(conta, 'O crachá de suporte não mexe nos pacotes.');
      const novo = pacote ? String(pacote).replace(/[^\w-]/g, '').slice(0, 40) : null;
      const lista = (Array.isArray(numeros) ? numeros : []).map((n) => buscarVolume(db, Number(n), conta));
      if (!lista.length) throw invalido('Nenhum ticket marcado.');
      const nomePct = nomePacote;
      const em = agora();
      const nota = (v, texto) => { v.atualizado_em = em; v.historico = [...(v.historico || []), { em, por: conta.nome, texto }]; };
      const antigos = new Set();
      lista.forEach((v) => {
        if ((v.pacote || null) === novo) return;
        if (v.pacote) antigos.add(v.pacote);
        nota(v, novo ? `Adicionado ao pacote ${nomePct(novo)}${v.pacote ? ` (removido do ${nomePct(v.pacote)})` : ''}` : `Removido do pacote ${nomePct(v.pacote)}`);
        if (novo) v.pacote = novo; else delete v.pacote;
      });
      antigos.forEach((id) => {
        const sobra = db.volumes.filter((v) => v.pacote === id);
        if (sobra.length === 1) { nota(sobra[0], `Removido do pacote ${nomePct(id)} (o pacote se desfez)`); delete sobra[0].pacote; }
      });
      registrar(db, conta, novo ? 'Montou um pacote de tickets' : 'Tirou tickets do pacote',
        novo ? nomePct(novo) : [...antigos].map(nomePct).join(', '), lista.map(cod).join(', '));
      return { pacote: novo, volumes: lista.map((v) => volumeDict(db, v)) };
    },

    excluirVolume(db, token, { numero }) {
      const conta = contaDoToken(db, token); naoSuporte(conta, 'O crachá de suporte não exclui tickets.');
      const v = buscarVolume(db, numero, conta);
      db.volumes = db.volumes.filter((x) => x !== v);
      // o pacote que ficar com 1 ticket só se desfaz: o que sobrou volta a ser ticket solto
      if (v.pacote) {
        const sobra = db.volumes.filter((x) => x.pacote === v.pacote);
        if (sobra.length === 1) {
          const em = agora();
          sobra[0].atualizado_em = em;
          sobra[0].historico = [...(sobra[0].historico || []),
            { em, por: conta.nome, texto: `Removido do pacote ${nomePacote(v.pacote)} (o pacote se desfez: ${cod(v)} foi excluído)` }];
          delete sobra[0].pacote;
        }
      }
      registrar(db, conta, 'Excluiu um volume', cod(v),
        `${Catalogo.tipo(v.tipo)?.titulo || v.tipo} · ${v.chave || v.pedido}`);
      return { ok: true };
    },

    /** Tira da bandeja "Saíram hoje" (continua no Histórico de Tickets). */
    tirarDaBandeja(db, token, { numero }) {
      const conta = contaDoToken(db, token);
      const v = buscarVolume(db, numero, conta);
      if (!Catalogo.saiu(v)) throw invalido('Só volumes que já saíram do NC vão para o histórico.');
      v.oculto_bandeja = true;
      registrar(db, conta, 'Tirou da bandeja do dia', cod(v));
      return { ok: true };
    },

    // Clientes
    clientes(db, token) { const s = clientesVisiveis(contaDoToken(db, token)); return copia(s ? db.clientes.filter((c) => s.has(c.id)) : db.clientes); },
    /** Para quem vai o e-mail de Sem integração: { filial: [...], clientes: { id: [...] } }. */
    emailsCadastro(db, token) {
      const conta = contaDoToken(db, token);
      if (conta.perfil === 'suporte') throw negado('O crachá de suporte não vê os e-mails.');
      const c = db.emails_cadastro || {};
      return { filial: [...(c.filial?.lista || [])], clientes: Object.fromEntries(Object.entries(c.clientes || {}).map(([id, x]) => [id, [...(x.lista || [])]])) };
    },
    /** O e-mail da filial (Cc de todos) e os de vários clientes de uma vez. Só grava o que mudou. */
    salvarEmails(db, token, { filial, clientes = {} }) {
      const adm = contaDoToken(db, token); exigirAdmin(adm);
      const novos = Object.entries(clientes).map(([id, l]) => [db.clientes.find((c) => c.id === Number(id)), listaDeEmails(l)]);
      const daFilial = listaDeEmails(filial);
      if (novos.some(([c]) => !c)) throw naoAchou('Cliente não encontrado.');
      const antes = db.emails_cadastro || {};
      const cad = { ...antes, clientes: { ...(antes.clientes || {}) } };
      const em = agora();
      if (daFilial.join() !== (antes.filial?.lista || []).join()) {
        cad.filial = { lista: daFilial, em };
        registrar(db, adm, 'Alterou o e-mail da filial', daFilial.join(', ') || 'sem e-mail');
      }
      novos.forEach(([c, lista]) => {
        if (lista.join() === (cad.clientes[c.id]?.lista || []).join()) return;
        cad.clientes[c.id] = { lista, em };
        registrar(db, adm, 'Alterou os e-mails do cliente', c.nome, lista.join(', ') || 'sem e-mail');
      });
      db.emails_cadastro = cad;
      return { ok: true };
    },
    salvarCliente(db, token, { id, nome, emails, cnpj = '', cor, cor2 = '', estilo = 'lisa', logo = '', logo_tam, logo_rot, logo_x, logo_y }) {
      const adm = contaDoToken(db, token); exigirAdmin(adm);
      nome = String(nome || '').trim();
      const d = Catalogo.somenteDigitos(cnpj);
      if (nome.length < 2) throw invalido('Informe o nome do cliente.');
      if (d && d.length !== 14) throw invalido('O CNPJ precisa ter 14 dígitos.');
      // clientes DIFERENTES podem ter o mesmo CNPJ; o mesmo nome com o mesmo CNPJ é cadastro repetido
      if (d && Catalogo.donosDoCnpj(db.clientes, d).some((c) => c.id !== Number(id) && chaveEmail(c.nome) === chaveEmail(nome))) throw new ErroBanco(409, 'Esse cliente já está cadastrado com esse CNPJ.');
      const corOk = /^#[0-9a-f]{6}$/i.test(cor || '') ? cor : Catalogo.cores[db.clientes.length % Catalogo.cores.length];
      // faixa com duas cores (degradê ou listras) e logo: deixam os clientes de cores parecidas diferentes
      const estiloOk = Catalogo.ESTILOS_FAIXA.some((e) => e.id === estilo) ? estilo : 'lisa';
      const cor2Ok = estiloOk !== 'lisa' && /^#[0-9a-f]{6}$/i.test(cor2 || '') ? cor2 : '';
      if (logo && !Catalogo.logoOk(logo)) throw invalido('A logo precisa ser uma imagem PNG, JPG ou WEBP.');
      if (logo && logo.length > 120000) throw invalido('A logo ficou grande demais. Tente uma imagem mais simples.');
      const visual = {
        cor: corOk, cor2: cor2Ok, estilo: cor2Ok ? estiloOk : 'lisa', logo: logo || '',
        // tamanho, rotação e posição da logo no ticket (sempre dentro dos limites do Catalogo)
        logo_ajuste: logo ? Catalogo.ajusteLogo({ tam: logo_tam, rot: logo_rot, x: logo_x, y: logo_y }) : null,
      };
      const listaEmails = emails === undefined ? null : listaDeEmails(emails);
      let cli = db.clientes.find((c) => c.id === Number(id));
      if (cli) {
        Object.assign(cli, { nome, cnpj: d, ...visual });
        registrar(db, adm, 'Alterou um cliente', nome, d ? Catalogo.formatarCnpj(d) : 'sem CNPJ');
      } else {
        db.seq.cliente += 1;
        cli = { id: db.seq.cliente, nome, cnpj: d, ...visual };
        db.clientes.push(cli);
        registrar(db, adm, 'Cadastrou um cliente', nome, d ? Catalogo.formatarCnpj(d) : 'sem CNPJ');
      }
      const antes = db.emails_cadastro?.clientes?.[cli.id]?.lista || [];
      if (listaEmails && listaEmails.join() !== antes.join()) {
        const c = db.emails_cadastro || {};
        db.emails_cadastro = { ...c, clientes: { ...(c.clientes || {}), [cli.id]: { lista: listaEmails, em: agora() } } };
        registrar(db, adm, 'Alterou os e-mails do cliente', nome, listaEmails.join(', ') || 'sem e-mail');
      }
      return copia(cli);
    },
    removerCliente(db, token, { id }) {
      const adm = contaDoToken(db, token); exigirAdmin(adm);
      const cli = db.clientes.find((c) => c.id === Number(id));
      if (!cli) throw naoAchou('Cliente não encontrado.');
      // Os volumes guardam o nome para o histórico não perder a informação
      db.volumes.forEach((v) => { if (v.cliente_id === cli.id) { v.cliente_nome = cli.nome; v.cliente_id = null; } });
      db.clientes = db.clientes.filter((c) => c !== cli);
      if (cli.cnpj) db.clientes_removidos = [...new Set([...(db.clientes_removidos || []), cli.cnpj])];   // não volta sozinho
      registrar(db, adm, 'Removeu um cliente', cli.nome);
      return { ok: true };
    },

    // Administração
    auditoria(db, token) { exigirAdmin(contaDoToken(db, token)); return copia(db.auditoria).reverse(); },
    registrarAcao(db, token, { acao, alvo, detalhe }) {
      registrar(db, contaDoToken(db, token), String(acao).slice(0, 80), alvo, detalhe);
      return { ok: true };
    },
    /** Alinha a numeração com a planilha: o próximo volume recebe este #ID. */
    definirProximoId(db, token, { numero }) {
      const adm = contaDoToken(db, token); exigirAdmin(adm);
      const n = Math.floor(Number(numero));
      const maior = Math.max(0, ...db.volumes.filter((v) => v.ciclo === db.ciclo.id).map((v) => v.id_ciclo));
      if (!Number.isFinite(n) || n < 1) throw invalido('Informe um número de #ID válido.');
      if (n <= maior) throw invalido(`Já existe o volume ${Catalogo.codigo(maior)} neste mês: o próximo #ID precisa ser maior que ${maior}.`);
      db.seq.ciclo = n - 1;
      registrar(db, adm, 'Definiu o próximo #ID', Catalogo.codigo(n), Catalogo.tituloCiclo(db.ciclo.id));
      return { proximo: n };
    },
    proximoId(db, token) { contaDoToken(db, token); return { proximo: db.seq.ciclo + 1 }; },

    /* ---------- Crossdocking: etiquetas de rota (CROSS ETR e administrador) ---------- */
    /** As etiquetas impressas (mais novas primeiro), o número da próxima e (para o administrador) o PIN. */
    etiquetas(db, token, { base } = {}) {
      const conta = contaDoToken(db, token); exigirFuncao(conta, 'crossdocking');
      const b = baseEtiqueta(base);
      return {
        etiquetas: db.etiquetas.filter((e) => !base || e.base === b.id).slice().sort((x, y) => String(y.em).localeCompare(String(x.em)) || y.numero - x.numero),
        proximo: proximaLivre(db, b.id, seqEtiqueta(db, b.id).valor + 1),
        prefixo: b.prefixo,
        ...(conta.perfil === 'admin' ? { pin: pinEtiqueta(db) } : {}),
      };
    },
    /**
     * Aperta o 1 ou o 4: UM código novo (etr9502482), impresso 1 ou 4 vezes (as 4 com o mesmo código).
     * Código que já está na mesa é pulado: nunca saem duas etiquetas iguais.
     */
    imprimirEtiquetas(db, token, { rota, qtd = 1, base } = {}) {
      const conta = contaDoToken(db, token); exigirFuncao(conta, 'crossdocking');
      const r = String(rota || '').trim().toUpperCase();
      if (!/^[A-Z0-9]{2,10}$/.test(r)) throw invalido('Escolha a rota da etiqueta (ex.: SAO, ETR, TZX; até 10 letras ou números).');
      const copias = Math.min(99, Math.max(1, Math.floor(Number(qtd)) || 1));   // 1, 4 ou a quantidade digitada: todas com o MESMO código
      const b = baseEtiqueta(base);
      const s = seqEtiqueta(db, b.id);
      const pedido = s.valor + 1;
      s.valor = proximaLivre(db, b.id, pedido);
      window.__mutilityEtiquetaPulou = s.valor !== pedido;   // o banco online acerta o contador (js/nuvem.js)
      const nova = {
        id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`,
        codigo: `${b.prefixo}${s.valor}`, numero: s.valor, base: b.id, rota: r, copias, em: agora(), por_id: conta.id, por: conta.nome,
      };
      db.etiquetas.push(nova);
      if (db.etiquetas.length > LIMITE_ETIQUETAS) db.etiquetas.splice(0, db.etiquetas.length - LIMITE_ETIQUETAS);
      registrar(db, conta, copias > 1 ? `Imprimiu ${copias} etiquetas do Crossdocking` : 'Imprimiu etiqueta do Crossdocking', nova.codigo,
        `Rota ${r} · ${b.titulo}${s.valor !== pedido ? ` · pulou para ${nova.codigo} (o código ${b.prefixo}${pedido} já existia)` : ''}`);
      return { etiqueta: nova, proximo: proximaLivre(db, b.id, s.valor + 1) };
    },
    /** Imprimir de novo uma etiqueta que já existe (o mesmo código). */
    reimprimirEtiqueta(db, token, { id }) {
      const conta = contaDoToken(db, token); exigirFuncao(conta, 'crossdocking');
      const e = db.etiquetas.find((x) => x.id === id);
      if (!e) throw naoAchou('Etiqueta não encontrada.');
      e.reimpressa = (Number(e.reimpressa) || 0) + 1;
      registrar(db, conta, 'Reimprimiu etiqueta do Crossdocking', e.codigo, `Rota ${e.rota}`);
      return { ...e };
    },
    /** Tira etiquetas da mesa (as marcadas na caixinha). */
    excluirEtiquetas(db, token, { ids }) {
      const conta = contaDoToken(db, token); exigirFuncao(conta, 'crossdocking');
      const alvo = new Set((Array.isArray(ids) ? ids : []).map(String));
      const saem = db.etiquetas.filter((e) => alvo.has(String(e.id)));
      if (!saem.length) throw naoAchou('Nenhuma etiqueta marcada.');
      db.etiquetas = db.etiquetas.filter((e) => !alvo.has(String(e.id)));
      registrar(db, conta, saem.length > 1 ? `Excluiu ${saem.length} etiquetas do Crossdocking` : 'Excluiu etiqueta do Crossdocking',
        saem.slice(0, 6).map((e) => e.codigo).join(', ') + (saem.length > 6 ? '…' : ''), '');
      return { excluidas: saem.length };
    },
    /** Confere o PIN antes de mostrar o campo do número (o número só muda em definirProximaEtiqueta, que confere de novo). */
    pinEtiqueta(db, token, { pin }) {
      exigirFuncao(contaDoToken(db, token), 'crossdocking');
      if (String(pin || '') !== pinEtiqueta(db)) throw new ErroBanco(403, 'PIN errado.');
      return { ok: true };
    },
    /** Editar o número da PRÓXIMA etiqueta (pede o PIN de 4 dígitos; o administrador não precisa). */
    definirProximaEtiqueta(db, token, { numero, pin, base }) {
      const conta = contaDoToken(db, token); exigirFuncao(conta, 'crossdocking');
      if (conta.perfil !== 'admin' && String(pin || '') !== pinEtiqueta(db)) throw new ErroBanco(403, 'PIN errado.');
      const n = Math.floor(Number(String(numero ?? '').replace(/\D/g, '')));
      if (!Number.isFinite(n) || n < 1 || n > 999999999) throw invalido('Informe um número válido (só os números, sem as letras da base).');
      const b = baseEtiqueta(base);
      const s = seqEtiqueta(db, b.id);
      const antes = proximaLivre(db, b.id, s.valor + 1);
      s.valor = n - 1;
      s.editado_em = agora();
      registrar(db, conta, 'Editou o número da próxima etiqueta', `${b.prefixo}${n}`, `antes: ${b.prefixo}${antes}`);
      return { proximo: proximaLivre(db, b.id, n) };
    },
    /** O administrador troca o PIN de 4 dígitos (vale para todos os computadores). */
    definirPinEtiqueta(db, token, { pin }) {
      const adm = contaDoToken(db, token); exigirAdmin(adm);
      const p = String(pin ?? '').trim();
      if (!/^\d{4}$/.test(p)) throw invalido('O PIN precisa ter exatamente 4 números.');
      db.etiqueta_config = { ...(db.etiqueta_config || {}), pin: p, editado_em: agora() };
      registrar(db, adm, 'Trocou o PIN das etiquetas do Crossdocking', '', '');
      return { pin: p };
    },

    /* ---------- Meus lembretes (o Helpy avisa na hora marcada) ----------
       Cada lembrete é de UMA pessoa (conta_id): só ela vê e mexe. Fica no banco online
       (coleção "lembretes"), então aparece em qualquer computador em que ela entrar. */
    lembretes(db, token) {
      const conta = contaDoToken(db, token);
      return (db.lembretes || []).filter((l) => l.conta_id === conta.id).map((l) => ({ ...l }))
        .sort((a, b) => String(a.quando).localeCompare(String(b.quando)));
    },
    salvarLembrete(db, token, { id, texto, quando } = {}) {
      const conta = contaDoToken(db, token);
      const t = String(texto ?? '').trim().replace(/\s+\n/g, '\n').slice(0, LIMITE_LEMBRETE);
      if (!t) throw invalido('Escreva do que o Helpy deve te lembrar.');
      const d = new Date(quando);
      if (!quando || Number.isNaN(d.getTime())) throw invalido('Escolha o dia e o horário do lembrete.');
      if (!Array.isArray(db.lembretes)) db.lembretes = [];
      if (id) {
        const l = db.lembretes.find((x) => x.id === id && x.conta_id === conta.id);
        if (!l) throw naoAchou('Lembrete não encontrado.');
        const mudouHora = l.quando !== d.toISOString();
        Object.assign(l, { texto: t, quando: d.toISOString(), editado_em: agora() });
        if (mudouHora) Object.assign(l, { avisado_em: null, feito: false });   // hora nova: avisa de novo
        return { ...l };
      }
      const novo = {
        id: `${conta.id}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,
        conta_id: conta.id, texto: t, quando: d.toISOString(), criado_em: agora(), avisado_em: null, feito: false,
      };
      db.lembretes.push(novo);
      const meus = db.lembretes.filter((l) => l.conta_id === conta.id);
      if (meus.length > LIMITE_LEMBRETES) {   // guarda os mais novos: some primeiro o feito mais antigo
        const sai = meus.filter((l) => l.feito).sort((a, b) => String(a.quando).localeCompare(String(b.quando)))[0];
        if (sai) db.lembretes = db.lembretes.filter((l) => l !== sai);
      }
      return { ...novo };
    },
    /** O Helpy avisou (ou "me lembra em 10 min": quando novo e avisa de novo). */
    avisarLembrete(db, token, { id, adiarPara } = {}) {
      const conta = contaDoToken(db, token);
      const l = (db.lembretes || []).find((x) => x.id === id && x.conta_id === conta.id);
      if (!l) throw naoAchou('Lembrete não encontrado.');
      if (adiarPara) Object.assign(l, { quando: new Date(adiarPara).toISOString(), avisado_em: null, feito: false });
      else l.avisado_em = agora();
      return { ...l };
    },
    concluirLembrete(db, token, { id, feito = true } = {}) {
      const conta = contaDoToken(db, token);
      const l = (db.lembretes || []).find((x) => x.id === id && x.conta_id === conta.id);
      if (!l) throw naoAchou('Lembrete não encontrado.');
      Object.assign(l, { feito: !!feito, avisado_em: l.avisado_em || (feito ? agora() : null), feito_em: feito ? agora() : null });
      return { ...l };
    },
    excluirLembrete(db, token, { id } = {}) {
      const conta = contaDoToken(db, token);
      const antes = (db.lembretes || []).length;
      db.lembretes = (db.lembretes || []).filter((x) => !(x.id === id && x.conta_id === conta.id));
      if (db.lembretes.length === antes) throw naoAchou('Lembrete não encontrado.');
      return { id };
    },

    // ---------- Ciclo do mês ----------
    /** O ciclo aberto e se o mês já virou (precisa fechar). */
    ciclo(db, token) {
      const vis = volumesVisiveis(db, contaDoToken(db, token));
      const doCiclo = vis.filter((v) => v.ciclo === db.ciclo.id);
      return {
        id: db.ciclo.id, titulo: Catalogo.tituloCiclo(db.ciclo.id), nome: Catalogo.nomeMes(db.ciclo.id),
        aberto_em: db.ciclo.aberto_em, fechados: copia(db.ciclos_fechados || []),
        proximo: db.seq.ciclo + 1, volumes: doCiclo.length,
        anteriores: vis.filter((v) => v.ciclo !== db.ciclo.id).length,
        // o mês do calendário passou do mês do ciclo aberto
        pendente: Catalogo.cicloDe() > db.ciclo.id,
        mes_atual: Catalogo.cicloDe(),
      };
    },
    /**
     * Cópia completa do que está no banco agora (para o arquivo do mês). Quem estiver logado pode
     * pedir: é ela que o salvamento automático grava na pasta escolhida.
     */
    backupCiclo(db, token) {
      const conta = contaDoToken(db, token);
      return {
        app: 'M-Utility', tipo: 'controle-nc-ciclo', versao: 1,
        ciclo: { id: db.ciclo.id, titulo: Catalogo.tituloCiclo(db.ciclo.id), aberto_em: db.ciclo.aberto_em },
        gerado_em: agora(), gerado_por: conta.nome,
        volumes: volumesVisiveis(db, conta).map((v) => volumeDict(db, v)),
        clientes: copia(db.clientes.filter((c) => !clientesVisiveis(conta) || clientesVisiveis(conta).has(c.id))),
      };
    },
    /**
     * Fecha o ciclo DEPOIS que os arquivos foram salvos: o que já saiu do NC fica só no arquivo do mês;
     * o que ainda está no setor passa para o mês novo com o mesmo #ID (marcado como do mês anterior).
     * O #ID recomeça do #001.
     */
    fecharCiclo(db, token, { id }) {
      const adm = contaDoToken(db, token); exigirAdmin(adm);
      if (id !== db.ciclo.id) throw new ErroBanco(409, 'O ciclo mudou enquanto os arquivos eram salvos. Tente de novo.');
      const fechado = db.ciclo.id;
      const saidos = db.volumes.filter((v) => Catalogo.saiu(v));
      const ficam = db.volumes.filter((v) => !Catalogo.saiu(v));
      const novo = Catalogo.cicloDe() > fechado ? Catalogo.cicloDe() : Catalogo.proximoCiclo(fechado);
      db.volumes = ficam;
      db.ciclos_fechados = [...(db.ciclos_fechados || []), { id: fechado, fechado_em: agora(), por: adm.nome, volumes: saidos.length + ficam.length, saidos: saidos.length, passaram: ficam.length }];
      db.ciclo = { id: novo, aberto_em: agora() };
      db.seq.ciclo = 0;
      registrar(db, adm, 'Fechou o ciclo do mês', Catalogo.tituloCiclo(fechado),
        `${saidos.length} saíram (ficam no arquivo) · ${ficam.length} passaram para ${Catalogo.tituloCiclo(novo)} · #ID recomeça do #001`);
      return {
        fechado: { id: fechado, titulo: Catalogo.tituloCiclo(fechado) },
        novo: { id: novo, titulo: Catalogo.tituloCiclo(novo) },
        arquivados: saidos.map((v) => ({ numero: v.numero, anexos: (v.anexos || []).map((a) => a.id) })),
        passaram: ficam.length,
      };
    },
    /** Desastre (o navegador foi limpo): volta o mês a partir do backup salvo na pasta. */
    restaurarCiclo(db, token, { backup }) {
      const adm = contaDoToken(db, token); exigirAdmin(adm);
      if (backup?.tipo !== 'controle-nc-ciclo' || !Array.isArray(backup.volumes) || !backup.ciclo?.id) throw invalido('Este arquivo não é um backup do Controle NC (.backup.json).');
      const CAMPOS = ['numero', 'id_ciclo', 'ciclo', 'tipo', 'status', 'local', 'chave', 'pedido', 'nf', 'serie', 'cnpj', 'cliente_id', 'cliente_nome',
        'awb', 'nota', 'anexos', 'data_entrada', 'data_saida', 'criado_por', 'criado_em', 'atualizado_em', 'oculto_bandeja', 'historico', 'pacote'];
      db.volumes = backup.volumes.map((v) => {
        const limpo = Object.fromEntries(CAMPOS.filter((k) => k in v).map((k) => [k, copia(v[k])]));
        if (limpo.cliente_id && !db.clientes.some((c) => c.id === limpo.cliente_id)) limpo.cliente_id = null;
        return limpo;
      });
      db.ciclo = { id: backup.ciclo.id, aberto_em: backup.ciclo.aberto_em || agora() };
      db.seq.volume = Math.max(db.seq.volume, ...db.volumes.map((v) => v.numero || 0));
      db.seq.ciclo = Math.max(0, ...db.volumes.filter((v) => v.ciclo === db.ciclo.id).map((v) => v.id_ciclo || 0));
      registrar(db, adm, 'Restaurou o mês pelo backup', Catalogo.tituloCiclo(db.ciclo.id), `${db.volumes.length} volume(s)`);
      return { volumes: db.volumes.length, ciclo: Catalogo.tituloCiclo(db.ciclo.id) };
    },
    limparVolumes(db, token) {
      const adm = contaDoToken(db, token); exigirAdmin(adm);
      const n = db.volumes.length;
      db.volumes = [];
      registrar(db, adm, 'Apagou todos os volumes', '', `${n} volume(s)`);
      return { removidos: n };
    },
    exportar(db, token) {
      const adm = contaDoToken(db, token); exigirAdmin(adm);
      registrar(db, adm, 'Exportou o banco (JSON)');
      const saida = copia(db);
      saida.contas = saida.contas.map(({ senha, ics_senha, pin_pc, ...c }) => c);   // a cópia não leva senhas (nem a do ICS)
      return saida;
    },
    importarVolumes(db, token, { volumes }) {
      const adm = contaDoToken(db, token); exigirAdmin(adm);
      if (!Array.isArray(volumes)) throw invalido('Arquivo sem a lista "volumes".');
      const CAMPOS = ['tipo', 'status', 'local', 'chave', 'pedido', 'nf', 'serie', 'cnpj', 'cliente_id', 'cliente_nome',
        'awb', 'nota', 'data_entrada', 'data_saida', 'criado_por', 'oculto_bandeja', 'historico', 'pacote'];
      let n = 0;
      for (const original of volumes) {
        const bruto = Object.fromEntries(CAMPOS.filter((k) => k in original).map((k) => [k, original[k]]));
        if (bruto.cliente_id && !db.clientes.some((c) => c.id === Number(bruto.cliente_id))) bruto.cliente_id = null;
        const v = normalizar(db, { ...bruto, data_entrada: bruto.data_entrada || agora() }, {});
        db.seq.volume += 1;
        v.numero = db.seq.volume;
        db.seq.ciclo += 1;
        v.id_ciclo = db.seq.ciclo;
        v.ciclo = db.ciclo.id;
        v.criado_por = v.criado_por || adm.nome;
        v.criado_em = v.data_entrada;
        v.atualizado_em = agora();
        v.historico = [...(Array.isArray(bruto.historico) ? bruto.historico : []), { em: agora(), por: adm.nome, texto: 'Importado' }];
        db.volumes.push(v); n += 1;
      }
      registrar(db, adm, 'Importou volumes', '', `${n} volume(s)`);
      return { importados: n };
    },
  };

  const SO_LEITURA = new Set(['eu', 'icsDaConta', 'volumes', 'volume', 'clientes', 'emailsCadastro', 'auditoria', 'listarContas', 'proximoId', 'ciclo', 'backupCiclo', 'exportar', 'login', 'registrarAcao', 'emailDoUsuario', 'etiquetas', 'pinEtiqueta', 'lembretes', 'rankingAgua', 'rankingJogos', 'computadores', 'entrarNoComputador']);
  // estas só leem de verdade; login e registrarAcao gravam a auditoria (que também sobe para o banco online)
  const LEITURA_PURA = new Set([...SO_LEITURA].filter((r) => !['login', 'registrarAcao'].includes(r)));

  /* O crachá de SUPORTE (pessoa de fora do setor) só acompanha: estas são as ÚNICAS rotas que ele usa.
     Qualquer outra (editar, inserir, excluir, mexer em pacote, imprimir…) é recusada aqui, antes de tudo.
     (No banco online quem garante isso é o Supabase: veja supabase/seguranca.sql.) */
  const ROTAS_DO_SUPORTE = new Set(['login', 'loginConfiado', 'emailDoUsuario', 'eu', 'salvarHelpy', 'salvarAgua', 'rankingAgua', 'salvarJogos', 'rankingJogos', 'computadores', 'entrarNoComputador', 'trocarSenha',
    'volumes', 'volume', 'clientes', 'ciclo', 'registrarAcao',
    // os lembretes são da própria pessoa (no suporte, ficam só neste computador)
    'lembretes', 'salvarLembrete', 'avisarLembrete', 'concluirLembrete', 'excluirLembrete']);
  function barrarSuporte(db, rota) {
    if (ROTAS_DO_SUPORTE.has(rota)) return;
    const id = Number(String(window.Sessao?.token() || '').replace('local-', ''));
    const conta = db.contas.find((c) => c.id === id);
    if (conta?.perfil === 'suporte' || window.Nuvem?.acesso?.() === 'suporte') throw negado('O crachá de suporte só acompanha os tickets: não dá para alterar nada.');
  }

  async function chamar(rota, corpo = {}) {
    if (!rotas[rota]) return { ok: false, status: 404, dados: { erro: 'Rota desconhecida.' } };
    // banco online (js/nuvem.js): antes de gravar, puxa o que os outros computadores mudaram
    if (!SO_LEITURA.has(rota)) await window.Nuvem?.antesDeGravar(rota);
    const db = ler();
    try {
      barrarSuporte(db, rota);
      const dados = rotas[rota](db, window.Sessao?.token(), corpo);
      salvar(db);
      // avisa quem salva os arquivos do mês na pasta (js/arquivos.js) que algo mudou
      if (!SO_LEITURA.has(rota)) window.dispatchEvent(new CustomEvent('mutility:dados', { detail: { rota } }));
      if (!LEITURA_PURA.has(rota)) window.Nuvem?.depoisDeGravar(rota);   // e envia o que mudou aqui
      return { ok: true, status: 200, dados };
    } catch (erro) {
      if (!(erro instanceof ErroBanco)) { console.error(erro); return { ok: false, status: 500, dados: { erro: 'Erro inesperado. Veja o console do navegador.' } }; }
      // Mesmo com erro, guarda a auditoria do que já aconteceu (ex.: login)
      return { ok: false, status: erro.status, dados: { erro: erro.message } };
    }
  }

  return { chamar, CHAVE, ler, salvar, liberarModulos };
})();

/** Hash da senha para o login sem internet (SHA-256; a senha em texto nunca fica guardada). */
async function hashSenha(senha) {
  try {
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`mutility:v1:${senha}`));
    return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch { return ''; }   // navegador sem crypto.subtle (página fora de https): fica sem login offline
}

const API = {
  // Contas e acesso
  async login(email, senha) { return Banco.chamar('login', { email, senha, hash: await hashSenha(senha) }); },
  async loginConfiado(email, senha) { return Banco.chamar('loginConfiado', { email, hash: await hashSenha(senha) }); },
  /** Várias gravações seguidas: com o banco online, puxa uma vez antes e envia uma vez no fim. */
  emLote(fn) { return window.Nuvem?.lote ? Nuvem.lote(fn) : fn(); },
  emailDoUsuario(nome) { return Banco.chamar('emailDoUsuario', { nome }); },
  eu() { return Banco.chamar('eu'); },
  salvarHelpy(nome, genero, cor = '', visual = null) { return Banco.chamar('salvarHelpy', { nome, genero, cor, visual }); },
  /** Desafio da Água: o placar da semana (vai para o ranking) e o ranking de todo mundo. */
  salvarAgua(placar) { return Banco.chamar('salvarAgua', placar); },
  rankingAgua() { return Banco.chamar('rankingAgua'); },
  /** Fliperama do Helpy: os recordes (vão para o ranking) e o ranking de todo mundo. */
  salvarJogos(placar) { return Banco.chamar('salvarJogos', placar); },
  rankingJogos() { return Banco.chamar('rankingJogos'); },
  /** Ambiente Virtual: os computadores do escritório e o PIN de cada um. */
  computadores() { return Banco.chamar('computadores'); },
  entrarNoComputador(dono, pin) { return Banco.chamar('entrarNoComputador', { dono, pin }); },
  trocarPinComputador(pin) { return Banco.chamar('trocarPinComputador', { pin }); },
  /** Administrador: liga/desliga o Desafio da Água de um crachá e ajusta XP / MC. */
  aguaAdmin(id, dados) { return Banco.chamar('aguaAdmin', { id, ...dados }); },
  /** Com o banco online, a senha de verdade é a do Supabase: troca lá e aqui (aqui só o hash). */
  async trocarSenha(atual, nova) {
    const [hashAtual, hashNova] = await Promise.all([hashSenha(atual), hashSenha(nova)]);
    if (window.Nuvem?.ligado()) {
      const eu = window.Sessao?.usuario();
      if (String(nova || '').length < 6) return { ok: false, status: 422, dados: { erro: 'A nova senha precisa de pelo menos 6 caracteres.' } };
      const r = await Nuvem.trocarSenha(eu?.email, atual, nova);
      if (r.erro) return { ok: false, status: 422, dados: { erro: r.erro } };
      // o Supabase já conferiu a atual: a rota local grava o hash da nova
      const db = Banco.ler(); const conta = db.contas.find((c) => c.id === eu?.id);
      if (conta) { delete conta.senha; conta.senha_hash = hashAtual; Banco.salvar(db); }
    }
    return Banco.chamar('trocarSenha', { atual, nova, hashAtual, hashNova });
  },
  listarContas() { return Banco.chamar('listarContas'); },
  async criarConta(dados) {
    const r = await Banco.chamar('criarConta', { ...dados, hash: dados.senha ? await hashSenha(dados.senha) : '' });
    if (r.ok && window.Nuvem?.ligado()) {
      window.Efeitos?.toast?.(`Crachá criado ✅ Falta no Supabase: 1) Authentication › Users › Add user com o e-mail ${r.dados.email}; 2) liberar o acesso no SQL Editor (README › Segurança).`, { tipo: 'alerta', duracao: 15000 });
    }
    return r;
  },
  atualizarConta(id, dados) { return Banco.chamar('atualizarConta', { id, ...dados }); },
  redefinirSenha(id, senha) {
    if (window.Nuvem?.ligado()) {
      return Promise.resolve({ ok: false, status: 400, dados: { erro: 'Com o banco online, a senha de outra pessoa é trocada no Supabase (Authentication › Users › ⋯ › Reset password) ou pela própria pessoa em Configurações.' } });
    }
    return hashSenha(senha).then((hash) => Banco.chamar('redefinirSenha', { id, senha, hash }));
  },
  verIcs(pin) { return Banco.chamar('verIcs', { pin }); },
  icsDaConta(id) { return Banco.chamar('icsDaConta', { id }); },
  salvarIcs(id, usuario, senha) { return Banco.chamar('salvarIcs', { id, usuario, senha }); },

  // Volumes
  volumes() { return Banco.chamar('volumes'); },
  volume(numero) { return Banco.chamar('volume', { numero }); },
  /** dados: { tipo, status, local, codigo_caixa, nf?, serie?, cnpj?, cliente_id?, awb?, nota? } */
  inserirVolume(dados) { return Banco.chamar('inserirVolume', dados); },
  atualizarVolume(numero, campos) { return Banco.chamar('atualizarVolume', { numero, ...campos }); },
  excluirVolume(numero) { return Banco.chamar('excluirVolume', { numero }); },
  novoPacote() { return Banco.chamar('novoPacote'); },
  moverParaPacote(numeros, pacote = null) { return Banco.chamar('moverParaPacote', { numeros, pacote }); },
  tirarDaBandeja(numero) { return Banco.chamar('tirarDaBandeja', { numero }); },

  // Clientes
  clientes() { return Banco.chamar('clientes'); },
  emailsCadastro() { return Banco.chamar('emailsCadastro'); },
  salvarEmails(dados) { return Banco.chamar('salvarEmails', dados); },
  salvarCliente(dados) { return Banco.chamar('salvarCliente', dados); },
  removerCliente(id) { return Banco.chamar('removerCliente', { id }); },

  // Administração
  auditoria() { return Banco.chamar('auditoria'); },
  registrarAcao(acao, alvo = '', detalhe = '') { return Banco.chamar('registrarAcao', { acao, alvo, detalhe }); },
  limparVolumes() { return Banco.chamar('limparVolumes'); },
  definirProximoId(numero) { return Banco.chamar('definirProximoId', { numero }); },
  proximoId() { return Banco.chamar('proximoId'); },
  ciclo() { return Banco.chamar('ciclo'); },
  backupCiclo() { return Banco.chamar('backupCiclo'); },
  fecharCiclo(id) { return Banco.chamar('fecharCiclo', { id }); },
  restaurarCiclo(backup) { return Banco.chamar('restaurarCiclo', { backup }); },
  exportar() { return Banco.chamar('exportar'); },
  importarVolumes(volumes) { return Banco.chamar('importarVolumes', { volumes }); },

  // Crossdocking (etiquetas de rota)
  etiquetas(base) { return Banco.chamar('etiquetas', { base }); },
  imprimirEtiquetas(rota, qtd, base) { return Banco.chamar('imprimirEtiquetas', { rota, qtd, base }); },
  reimprimirEtiqueta(id) { return Banco.chamar('reimprimirEtiqueta', { id }); },
  pinEtiqueta(pin) { return Banco.chamar('pinEtiqueta', { pin }); },
  excluirEtiquetas(ids) { return Banco.chamar('excluirEtiquetas', { ids }); },
  definirPinEtiqueta(pin) { return Banco.chamar('definirPinEtiqueta', { pin }); },
  definirProximaEtiqueta(numero, pin, base) { return Banco.chamar('definirProximaEtiqueta', { numero, pin, base }); },

  // Meus lembretes
  lembretes() { return Banco.chamar('lembretes'); },
  salvarLembrete(dados) { return Banco.chamar('salvarLembrete', dados); },
  avisarLembrete(id, adiarPara = null) { return Banco.chamar('avisarLembrete', { id, adiarPara }); },
  concluirLembrete(id, feito = true) { return Banco.chamar('concluirLembrete', { id, feito }); },
  excluirLembrete(id) { return Banco.chamar('excluirLembrete', { id }); },

  // ---------- Utilitários de tela ----------
  escaparHtml(texto) {
    const div = document.createElement('div');
    div.textContent = texto;
    return div.innerHTML;
  },
  formatarHora(iso) {
    return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  },
  /** Classe da etiqueta de status (ver .tag-st-* em css/nc.css). */
  classeStatus(status) { return Catalogo.statusDe(status)?.tag || 'tag-neutra'; },
  lerPreferencia(chave, padrao = '') {
    try { return localStorage.getItem(chave) ?? padrao; } catch { return padrao; }
  },
  salvarPreferencia(chave, valor) {
    try { localStorage.setItem(chave, valor); } catch {}
  },
  mostrarOffline(container) {
    container.hidden = false;
    container.textContent = 'Não foi possível acessar os dados salvos neste navegador.';
  },
};

window.escaparHtml = API.escaparHtml;
window.formatarHora = API.formatarHora;
window.classeStatus = API.classeStatus;
window.lerPreferencia = API.lerPreferencia;
window.salvarPreferencia = API.salvarPreferencia;
window.mostrarOffline = API.mostrarOffline;

window.Banco = Banco;
window.API = API;
