/* =========================================================
   controle-nf.js — Controle de NF
   Os PDFs das notas fiscais de UMA pasta do computador viram tickets,
   como os do Controle NC. Tudo local: a pasta fica guardada no navegador
   (IndexedDB) e os arquivos são lidos direto dela; nada vai para o banco.
   Só os CLIENTES (cor e logo) vêm do cadastro, para pintar o ticket.

   Igual ao Controle NC: os botões em cima (barra da mesa), os tickets
   (ou a tabela) na mesa, a caixinha para marcar, o X para excluir (o
   Helpy joga na lixeira) e o ticket aberto na própria mesa, com a linha
   do tempo embaixo. Excluir = o PDF vai para a subpasta "Lixeira" da
   pasta das notas (dá para recuperar de lá).

   O que vale é o que está ESCRITO no PDF (js/nf-leitor.js): NF, pedido,
   rastreio, destinatário, cidade e remetente. Assim o nome que o cliente
   dá ao arquivo ("006392.pdf", "etiqueta_01.pdf", "NF_006373_Fulano.pdf"…)
   não importa. O lido fica guardado neste navegador (só lê de novo se o
   arquivo mudar). Sem texto no PDF (nota escaneada), sai o que der do
   nome do arquivo: a chave de acesso (44 dígitos), o número da NF e o cliente.
   ========================================================= */

const usuario = Sessao.exigir(['usuario', 'admin'], { funcao: 'nf' });
const esc = TicketUI.esc;
const elAcao = document.getElementById('acaoNf');
const elPalco = document.getElementById('palcoNf');
const elTitulo = document.getElementById('tituloPagina');

document.getElementById('helpyAvatar').outerHTML = Helpy.avatar('acenando');
const helpy = new Helpy(document.getElementById('helpyRaiz'), document.getElementById('helpyFeed'), { balao: true });
const apelido = usuario ? esc(Helpy.apelido(usuario.nome)) : '';
if (usuario) helpy.viver({ nome: apelido, id: usuario.id });
// engrenagem da mesinha: as medidas da etiqueta da nota (DANFE)
const escritorio = Escritorio.montar({
  config: [{ rotulo: `${ic('etiqueta')} Tamanho da etiqueta da nota`, fn: () => { abrirConfigEtiqueta(); helpy.dizer('Abri o ajuste da etiqueta 📏 O padrão é 100 × 150 mm, o tamanho da etiqueta de DANFE.', { humor: 'feliz', atraso: 200 }); } }],
});

const NOME_PASTA = 'Notas Fiscais';
const LIXEIRA = 'Lixeira';
const CHAVE_VISAO = 'mutility-nf-visao';
const CHAVE_TEMPO = 'mutility-nf-tempo';
const suportado = typeof window.showDirectoryPicker === 'function';
let pasta = null;          // FileSystemDirectoryHandle
let notas = [];            // [{ id, chave, nome, caminho, handle, dir, tamanho, modificado, nf, serie, cnpj, chaveAcesso, emissao, cliente }]
let clientes = [];
let assinatura = '';       // muda quando a pasta muda (lida de tempos em tempos)
let lendo = false;
let visao = lerPreferencia(CHAVE_VISAO, 'tickets') === 'tabela' ? 'tabela' : 'tickets';
let vendo = null;          // chave (caminho + nome) da nota aberta na mesa
const marcados = new Set();   // chaves das notas marcadas
const ids = new Map();     // chave → número fixo (não muda quando a pasta é lida de novo)

/* ---------- A pasta escolhida, guardada no IndexedDB ---------- */
const Guarda = {
  async _idb(modo, fn) {
    const db = await new Promise((ok, falha) => {
      const p = indexedDB.open('mutility-nf', 1);
      p.onupgradeneeded = () => p.result.createObjectStore('config');
      p.onsuccess = () => ok(p.result);
      p.onerror = () => falha(p.error);
      setTimeout(() => falha(new Error('IndexedDB não respondeu')), 1500);
    });
    return new Promise((ok, falha) => {
      const tx = db.transaction('config', modo);
      const req = fn(tx.objectStore('config'));
      tx.oncomplete = () => ok(req?.result);
      tx.onerror = () => falha(tx.error);
    });
  },
  async ler() { try { return (await this._idb('readonly', (s) => s.get('pasta'))) || null; } catch { return null; } },
  async gravar(p) { try { await this._idb('readwrite', (s) => s.put(p, 'pasta')); } catch { /* fica só nesta aba */ } },
};

/** 'sem-suporte' | 'sem-pasta' | 'permitir' (precisa de um clique) | 'ok' */
async function estado() {
  if (!suportado) return 'sem-suporte';
  if (!pasta) return 'sem-pasta';
  try { return (await pasta.queryPermission({ mode: 'read' })) === 'granted' ? 'ok' : 'permitir'; } catch { return 'permitir'; }
}
let estadoAtual = 'sem-pasta';

/* ---------- Linha do tempo de cada nota (fica neste navegador) ---------- */
const Tempo = {
  _ler() { try { return JSON.parse(localStorage.getItem(CHAVE_TEMPO) || '{}') || {}; } catch { return {}; } },
  de(chave) { return this._ler()[chave] || []; },
  anotar(chave, texto) {
    const t = this._ler();
    (t[chave] ||= []).push({ em: new Date().toISOString(), texto, por: usuario?.nome || '' });
    t[chave] = t[chave].slice(-40);
    try { localStorage.setItem(CHAVE_TEMPO, JSON.stringify(t)); } catch { /* sem espaço: segue sem anotar */ }
  },
  /** Primeira vez que a nota aparece na pasta: anota (só uma vez). */
  chegou(chave) { if (!this.de(chave).length) this.anotar(chave, 'Apareceu no Controle de NF'); },
};

/* ---------- Escolher / criar a pasta (sempre dentro de um clique) ---------- */
async function usarPasta(p, { criada = false } = {}) {
  pasta = p;
  await Guarda.gravar(p);
  assinatura = '';
  vendo = null; marcados.clear();
  await ler();
  const n = notas.length;
  helpy.limpar();
  helpy.dizer(criada
    ? `<p>Prontinho! 🎉 Criei a pasta <strong>${esc(p.name)}</strong> e já deixei ela setada.</p><p>Agora é só jogar os PDFs das notas lá dentro que eu monto os tickets sozinho 😉</p>`
    : n
      ? `<p>Achei <strong>${n}</strong> nota${n > 1 ? 's' : ''} na pasta <strong>${esc(p.name)}</strong>! 📄✨</p><p>Clica num ticket pra abrir ou imprimir a nota.</p>`
      : `<p>Pasta <strong>${esc(p.name)}</strong> setada! 📂 Mas ela tá vazinha 📭</p><p>Coloca os PDFs das notas lá que eu vou montando os tickets 😉</p>`,
  { humor: 'comemorando', tipo: 'sucesso', atraso: 200 });
}

function erroPasta(erro, criando) {
  if (erro?.name === 'AbortError') return;
  console.warn(erro);
  helpy.limpar();
  helpy.dizer(criando
    ? `<p>Eita, o navegador não deixou eu criar a pasta aí 😅</p><p>Faz assim: na janela, clica em <strong>Nova pasta</strong>, chama ela de <strong>${NOME_PASTA}</strong> e clica em <strong>Selecionar pasta</strong>. Eu cuido do resto!</p>`
    : '<p>Não consegui abrir essa pasta 😕 Tenta escolher outra?</p>',
  { humor: 'triste', acoes: [{ rotulo: `${ic('pastas')} Tentar de novo`, destaque: true, fn: () => (criando ? criarPasta() : procurarPasta()) }] });
}

/** Já tem a pasta: procura e seleciona. */
async function procurarPasta() {
  try {
    const p = await window.showDirectoryPicker({ id: 'mutility-nf', mode: 'read', startIn: 'desktop' });
    await usarPasta(p);
  } catch (erro) { erroPasta(erro, false); }
}

/** Não tem a pasta: o Helpy cria "Notas Fiscais" onde a pessoa escolher (a Área de Trabalho já vem aberta). */
async function criarPasta() {
  // o picker abre já no clique; o balão aparece junto, explicando o que fazer na janela
  const janela = window.showDirectoryPicker({ id: 'mutility-nf', mode: 'readwrite', startIn: 'desktop' });
  helpy.limpar();
  helpy.dizer(`<p>Abri a sua Área de Trabalho 🖥️ Clica em <strong>Nova pasta</strong>, chama de <strong>${NOME_PASTA}</strong> e depois em <strong>Selecionar pasta</strong>.</p><p>Se escolher outra pasta, eu crio a ${NOME_PASTA} dentro dela 😉</p>`, { humor: 'piscando', atraso: 100 });
  try {
    const onde = await janela;
    // a pasta escolhida já é a das notas (nome de nota ou vazia, recém-criada na janela): usa ela mesma
    let vazia = true;
    for await (const _ of onde.keys()) { vazia = false; break; }
    if (vazia || /nota|nf|danfe/i.test(onde.name)) { await usarPasta(onde, { criada: true }); return; }
    const nova = await onde.getDirectoryHandle(NOME_PASTA, { create: true });
    await usarPasta(nova, { criada: true });
  } catch (erro) { erroPasta(erro, true); }
}

async function permitir() {
  try {
    if ((await pasta.requestPermission({ mode: 'read' })) === 'granted') {
      await ler();
      helpy.limpar();
      helpy.dizer(`<p>Valeu! 😄 Voltei a ler a pasta <strong>${esc(pasta.name)}</strong>: ${notas.length} nota${notas.length === 1 ? '' : 's'} por aqui.</p>`, { humor: 'feliz', atraso: 150 });
    }
  } catch (erro) { erroPasta(erro, false); }
}

/* ---------- O que dá para tirar do nome do arquivo ---------- */
const digitos = (s) => String(s || '').replace(/\D/g, '');
function lerNome(nome) {
  const base = nome.replace(/\.pdf$/i, '');
  const chave = (base.replace(/[\s.\-_]/g, '').match(/\d{44}/) || [])[0] || '';
  if (chave) {
    // chave de acesso: UF(2) AAMM(4) CNPJ(14) modelo(2) série(3) número(9) …
    return {
      chaveAcesso: chave, cnpj: chave.slice(6, 20), serie: String(Number(chave.slice(22, 25))), nf: NfLeitor.numero(chave.slice(25, 34)),
      emissao: `${chave.slice(4, 6)}/20${chave.slice(2, 4)}`,
    };
  }
  const cnpj = (base.match(/\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}/) || [])[0] || '';
  const semCnpj = cnpj ? base.replace(cnpj, ' ') : base;
  // "NF 123456", "NFe-123456", "Nota 123456", "DANFE_123456"… senão, o maior número do nome (3 a 9 dígitos)
  const marcado = semCnpj.match(/(?:nf-?e?|nota(?:\s*fiscal)?|danfe|n[ºo°])[\s._#:-]*(\d{1,9})/i);
  const numeros = (semCnpj.match(/\d{3,9}/g) || []).sort((a, b) => b.length - a.length);
  const serie = (semCnpj.match(/s[ée]rie[\s._#:-]*(\d{1,3})/i) || [])[1] || '';
  return { chaveAcesso: '', cnpj: digitos(cnpj), serie, nf: NfLeitor.numero(marcado ? marcado[1] : numeros[0]), emissao: '' };
}

function clienteDe(info, nome) {
  // o nome do cliente no nome do arquivo ou no remetente da etiqueta
  const n = Busca.normalizar(`${nome} ${info.remetente?.nome || ''}`);
  const peloNome = (lista) => lista.filter((x) => x.nome && n.includes(Busca.normalizar(x.nome)))
    .sort((a, b) => b.nome.length - a.nome.length)[0] || null;
  for (const cnpj of [info.cnpj, ...(info.cnpjs || [])].filter(Boolean)) {
    const donos = Catalogo.donosDoCnpj(clientes, cnpj);
    if (donos.length) return donos.length === 1 ? donos[0] : peloNome(donos);   // mais de um no mesmo CNPJ: só se o nome disser qual
  }
  return peloNome(clientes);
}

/* ---------- O que está escrito dentro do PDF (guardado neste navegador) ---------- */
const Conteudo = {
  CHAVE: 'mutility-nf-conteudo-v1',
  _cache: null,
  _todos() {
    if (!this._cache) { try { this._cache = JSON.parse(localStorage.getItem(this.CHAVE) || '{}') || {}; } catch { this._cache = {}; } }
    return this._cache;
  },
  marca: (n) => `${n.tamanho}:${n.modificado}`,
  /** O lido desta nota, se o arquivo não mudou desde a leitura. */
  de(n) { const c = this._todos()[n.chave]; return c && c.marca === this.marca(n) ? c.info : null; },
  guardar(n, info) {
    const t = this._todos();
    t[n.chave] = { marca: this.marca(n), info, em: Date.now() };
    const chaves = Object.keys(t);
    if (chaves.length > 800) chaves.sort((a, b) => (t[a].em || 0) - (t[b].em || 0)).slice(0, chaves.length - 800).forEach((k) => delete t[k]);
    try { localStorage.setItem(this.CHAVE, JSON.stringify(t)); } catch { /* sem espaço: lê de novo na próxima vez */ }
  },
};

/** Junta o lido do PDF com o que veio do nome do arquivo (o do PDF vale mais). */
function aplicarConteudo(n, c) {
  if (!c) return n;
  if (!c.achou) { n.semTexto = true; return n; }   // PDF sem texto (escaneado): fica o do nome do arquivo
  n.conteudo = c;
  if (c.nf) n.nf = c.nf;
  ['chaveAcesso', 'cnpj', 'serie', 'emissao'].forEach((k) => { if (c[k]) n[k] = c[k]; });
  n.cliente = clienteDe({ ...n, cnpjs: c.cnpjs, remetente: c.remetente }, n.nome) || n.cliente;
  return n;
}

let lendoConteudo = false;
/** Lê, uma de cada vez, o texto dos PDFs que ainda não foram lidos (a mesa vai se atualizando). */
async function lerConteudos() {
  if (lendoConteudo) return;
  const faltam = notas.filter((n) => !n.conteudo && !n.semTexto);
  if (!faltam.length) return;
  lendoConteudo = true;
  let lib;
  try { lib = await carregarPdfJs(); } catch (erro) { console.warn('Sem o leitor de PDF:', erro); lendoConteudo = false; return; }
  let mudou = 0;
  let ultimo = Date.now();
  try {
    for (const n of faltam) {
      if (!notas.includes(n)) continue;   // a pasta foi lida de novo no meio do caminho
      try {
        const bytes = new Uint8Array(await (await n.handle.getFile()).arrayBuffer());
        const info = NfLeitor.ler(await NfLeitor.linhas(lib, bytes));
        Conteudo.guardar(n, info);
        if (info.achou) { aplicarConteudo(n, info); mudou += 1; } else n.semTexto = true;
      } catch (erro) { console.warn('Não li o texto de', n.nome, erro); n.semTexto = true; }
      // vai mostrando aos poucos (sem redesenhar a cada nota)
      if (mudou && Date.now() - ultimo > 700) { ultimo = Date.now(); mudou = 0; redesenharSemPerder(); }
    }
  } finally { lendoConteudo = false; }
  if (mudou) redesenharSemPerder();
}
/** Redesenha a mesa sem atrapalhar quem está digitando na busca ou com um pop-up aberto. */
function redesenharSemPerder() {
  if (document.querySelector('dialog[open]')) { desenharMesa(); return; }
  renderizar();
}

/* ---------- Ler a pasta ---------- */
async function listar(dir, caminho = '', prof = 0, saida = []) {
  for await (const [nome, h] of dir.entries()) {
    if (nome.startsWith('.')) continue;
    if (h.kind === 'directory') {
      if (prof === 0 && nome === LIXEIRA) continue;   // o que foi excluído não aparece
      if (prof < 3) await listar(h, `${caminho}${nome}/`, prof + 1, saida);
    } else if (/\.pdf$/i.test(nome)) saida.push({ nome, caminho, handle: h, dir });
  }
  return saida;
}

async function ler({ silencioso = false } = {}) {
  if (lendo) return;
  estadoAtual = await estado();
  if (estadoAtual !== 'ok') { renderizar(); return; }
  lendo = true;
  try {
    const achados = await listar(pasta);
    const lidos = await Promise.all(achados.map(async (a) => {
      const f = await a.handle.getFile();
      return { ...a, chave: `${a.caminho}${a.nome}`, tamanho: f.size, modificado: f.lastModified };
    }));
    const nova = lidos.map((a) => `${a.chave}:${a.tamanho}:${a.modificado}`).sort().join('|');
    if (silencioso && nova === assinatura) return;
    const antes = new Set(notas.map((n) => n.chave));
    const primeira = !assinatura;
    assinatura = nova;
    notas = lidos.sort((a, b) => b.modificado - a.modificado).map((a) => {
      const info = lerNome(a.nome);
      if (!ids.has(a.chave)) ids.set(a.chave, ids.size + 1);
      Tempo.chegou(a.chave);
      const n = { ...a, ...info, id: ids.get(a.chave), cliente: clienteDe(info, a.nome) };
      return aplicarConteudo(n, Conteudo.de(n));
    });
    // o que sumiu da pasta sai da marcação (e, se estava aberto, volta para a mesa)
    const existe = new Set(notas.map((n) => n.chave));
    [...marcados].forEach((k) => { if (!existe.has(k)) marcados.delete(k); });
    if (vendo && !existe.has(vendo)) vendo = null;
    renderizar();
    lerConteudos();   // o texto de dentro dos PDFs novos (NF, destinatário, rastreio…)
    const novas = primeira ? 0 : notas.filter((n) => !antes.has(n.chave)).length;
    if (silencioso && novas) {
      helpy.limpar();
      helpy.dizer(`<p>${novas > 1 ? 'Chegaram' : 'Chegou'} <strong>${novas}</strong> nota${novas > 1 ? 's' : ''} nova${novas > 1 ? 's' : ''} na pasta! 📬 Já ${novas > 1 ? 'viraram' : 'virou'} ticket 😉</p>`, { humor: 'feliz', atraso: 150 });
    }
  } catch (erro) {
    console.warn('Não leu a pasta:', erro);
    if (!silencioso) Efeitos.toast('Não consegui ler a pasta das notas.', { icone: ic('alerta'), tipo: 'alerta' });
  } finally { lendo = false; }
}

/* ---------- Formatos ---------- */
const tamanhoTexto = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
const dataCurta = (ms) => new Date(ms).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
const dataHora = (ms) => `${new Date(ms).toLocaleDateString('pt-BR')} às ${new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
const semPdf = (nome) => nome.replace(/\.pdf$/i, '');
const pastaDe = (n) => `${pasta?.name || ''}${n.caminho ? `/${n.caminho.replace(/\/$/, '')}` : ''}`;
const notaDe = (chave) => notas.find((n) => n.chave === chave) || null;
const tecla = (classe, atributos, html) => `<button type="button" class="btn ${classe}" ${atributos}>${html}</button>`;

/** O "volume" que o TicketUI entende para cor e logo do cliente. */
function visual(n) {
  const c = n.cliente;
  return {
    cliente_nome: c?.nome || '', cliente_cor: c?.cor || '#8C8577', cliente_cor2: c?.cor2 || '', cliente_estilo: c?.estilo || 'lisa',
    cliente_logo: c?.logo || '', cliente_logo_ajuste: c?.logo_ajuste || null,
  };
}
/* O lido de dentro do PDF (etiqueta): destinatário, cidade, rastreio… */
const dest = (n) => n.conteudo?.destinatario || null;
const lugarDe = (d) => (d?.cidade ? `${d.cidade}${d.uf ? `/${d.uf}` : ''}` : '');
const rastreioDe = (n) => (n.conteudo?.rastreio ? NfLeitor.rastreioBonito(n.conteudo.rastreio) : '');
/** O nome grande do ticket: o destinatário da etiqueta (senão, o nome do arquivo). */
const tituloNota = (n) => dest(n)?.nome || semPdf(n.nome);
/** A linha de baixo: a cidade do destinatário (senão o rastreio ou a subpasta). */
const subtituloNota = (n) => lugarDe(dest(n)) || rastreioDe(n) || (n.caminho ? n.caminho.replace(/\/$/, '') : 'PDF');
const iconePdf = () => `<span class="st-ico nf-pdf" role="img" title="PDF" aria-label="PDF">${ic('documento')}</span>`;

/* ---------- Ticket (na mesa) ---------- */
function ticket(n, i) {
  const v = visual(n);
  const dias = Math.floor((Date.now() - n.modificado) / 86400000);
  const quando = dias <= 0 ? 'hoje' : dias === 1 ? 'ontem' : `há ${dias} dias`;
  const marcado = marcados.has(n.chave);
  return `
    <li class="tkp-item tkp-nf com-caixa ${marcado ? 'marcado' : ''}" style="--i:${Math.min(i, 12)}; --giro:${((n.id * 37) % 5 - 2) * .6}deg" data-nf="${n.id}">
      <div class="tkp-sombra">
        <article class="tkp tkp-v2 ticket pri-cliente" style="${Catalogo.estiloCliente(v)}">
          <header class="tkp-faixa"><span class="tkp-codigo">${n.nf ? `NF ${esc(n.nf)}` : 'NF'}</span>
            <span class="tkp-faixa-dir">${TicketUI.nomeNaFaixa(n.cliente?.nome || 'Nota fiscal')}</span></header>
          <div class="tkp-corpo">
            <div class="tkp-tipo-linha">
              <span class="mini-ico">${ic('documento')}</span>
              <div class="tkp-tipo"><strong title="${esc(`${tituloNota(n)} · arquivo ${n.nome}`)}">${esc(tituloNota(n))}</strong>
                <span class="tk-mono">${esc(subtituloNota(n))}</span></div>
            </div>
            ${TicketUI.logoNoCorpo(v)}
          </div>
          <span class="ticket-picote"></span>
          <footer class="tkp-rodape">
            <span class="tkp-linha-st">${iconePdf()}
              <span class="tkp-quando" title="${esc(`Salva em ${dataHora(n.modificado)}`)}">${esc(`Salva ${dataCurta(n.modificado)} · ${quando} · ${tamanhoTexto(n.tamanho)}`)}</span></span>
          </footer>
        </article>
        <button type="button" class="tkp-abrir" data-ver-nf="${n.id}" aria-label="${esc(`${n.nome}. Abrir`)}"></button>
        <label class="tkp-caixa" title="Marcar para excluir">
          <input type="checkbox" data-marcar-nf="${n.id}" ${marcado ? 'checked' : ''} aria-label="Marcar ${esc(n.nome)}" />
          <span aria-hidden="true">${ic('check')}</span>
        </label>
      </div>
    </li>`;
}

/* ---------- Tabela (e as colunas da planilha / imagem baixada) ---------- */
const COLUNAS = [
  { titulo: 'NOTA FISCAL (NF)', valor: (n) => n.nf || '' },
  { titulo: 'DESTINATÁRIO', valor: (n) => dest(n)?.nome || '' },
  { titulo: 'CIDADE', valor: (n) => lugarDe(dest(n)) },
  { titulo: 'RASTREIO', valor: (n) => rastreioDe(n) },
  { titulo: 'PEDIDO', valor: (n) => n.conteudo?.pedido || '' },
  { titulo: 'ARQUIVO', valor: (n) => n.nome },
  { titulo: 'PASTA', valor: (n) => pastaDe(n) },
  { titulo: 'SALVA EM', valor: (n) => dataHora(n.modificado) },
];
function tabela(lista) {
  const todos = lista.length && lista.every((n) => marcados.has(n.chave));
  return `
    <div class="mesa-tabela">
      <div class="tabela-rolagem">
        <table class="tabela-papel tabela-mesa tabela-nf">
          <thead><tr><th scope="col" class="col-caixa"><label class="email-caixa caixa-tabela" title="Marcar todos"><input type="checkbox" data-marcar-todos-nf ${todos ? 'checked' : ''} aria-label="Marcar todos" /></label></th>
            ${COLUNAS.map((c) => `<th scope="col">${c.titulo}</th>`).join('')}</tr></thead>
          <tbody>${lista.map((n) => `
            <tr data-ver-nf="${n.id}" class="${marcados.has(n.chave) ? 'marcado' : ''}" tabindex="0">
              <td class="col-caixa"><label class="email-caixa caixa-tabela" title="Marcar"><input type="checkbox" data-marcar-nf="${n.id}" ${marcados.has(n.chave) ? 'checked' : ''} aria-label="Marcar ${esc(n.nome)}" /></label></td>
              <td><b class="cliente-ponto" style="--cor:${esc(n.cliente?.cor || '#8C8577')}"></b> <b>${esc(n.nf || '—')}</b></td>
              ${COLUNAS.slice(1).map((c) => `<td class="${/ARQUIVO|PASTA|DESTINAT/.test(c.titulo) ? 'quebra' : ''}">${esc(c.valor(n) || '—')}</td>`).join('')}
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>`;
}

/* ---------- Ticket aberto (na mesa, igual ao Controle NC) ---------- */
function ticketGrande(n) {
  const v = visual(n);
  const c = n.conteudo || {};
  const d = c.destinatario || {};
  const dados = [
    ['Destinatário', esc(d.nome || '')],
    ['Endereço', esc(d.endereco || '')],
    ['CEP · Cidade', esc([d.cep, lugarDe(d)].filter(Boolean).join(' · '))],
    ['Rastreio', esc([rastreioDe(n), c.servico].filter(Boolean).join(' · '))],
    ['Pedido', esc([c.pedido, c.lojaVirtual && `loja virtual ${c.lojaVirtual}`].filter(Boolean).join(' · '))],
    ['Volume', esc(c.volume || '')],
    ['Remetente', esc([c.remetente?.nome, lugarDe(c.remetente)].filter(Boolean).join(' · '))],
    ['Nota fiscal', esc(n.nf || '—')],
    ['Arquivo', esc(n.nome)],
    ['Pasta', esc(pastaDe(n))],
    ['Salva em', `${esc(dataHora(n.modificado))} · ${esc(tamanhoTexto(n.tamanho))}`],
  ].filter(([, x]) => x);
  return `
      <div class="ticket-palco">
        <article class="card ticket tk tk-compacto pri-cliente" style="${Catalogo.estiloCliente(v)}">
          <header class="tk-faixa">
            <span class="tk-marca">M-<b>Utility</b> · Controle de NF</span>
            ${TicketUI.nomeNaFaixa(n.cliente?.nome || 'Nota fiscal')}
            
          </header>
          <div class="tk-cabeca">
            <div class="tk-numero">${n.nf ? esc(n.nf) : 'NF'}</div>
            <div class="tk-tipo">
              <span class="mini-ico">${ic('documento')}</span>
              <div><strong>${esc(dest(n)?.nome || 'Nota fiscal')}</strong><span class="tk-st">${iconePdf()}</span></div>
            </div>
          </div>
          <span class="ticket-picote"></span>
          <dl class="tk-dados">${dados.map(([r, x]) => `<div><dt>${r}</dt><dd>${x}</dd></div>`).join('')}</dl>
          <div class="codigo-barras"></div>
        </article>
      </div>`;
}
function telaVer(n) {
  const historico = [{ em: new Date(n.modificado).toISOString(), texto: 'Salva na pasta', por: '' }, ...Tempo.de(n.chave)];
  return `
    <section class="etapa-tela nc-ver nf-ver">
      ${ticketGrande(n)}
      <details class="nc-tempo-caixa"><summary>${ic('relogio')} Linha do tempo (${historico.length})</summary>${TicketUI.linhaDoTempo({ historico })}</details>
    </section>`;
}

/* ---------- Barra da mesa (botões em cima) ---------- */
/** Pesquisar por: o campo escolhido (a escolha fica guardada neste computador). */
const BUSCA_POR = [
  { id: 'tudo', rotulo: 'Tudo', dica: 'NF, destinatário, cidade, rastreio, pedido, arquivo…' },
  { id: 'nf', rotulo: 'NF', dica: 'Número da NF (ex.: 6947)' },
  { id: 'nome', rotulo: 'Destinatário', dica: 'Nome do destinatário' },
  { id: 'arquivo', rotulo: 'Título do PDF', dica: 'Nome do arquivo PDF' },
  { id: 'cidade', rotulo: 'Cidade / CEP', dica: 'Cidade, UF ou CEP' },
  { id: 'rastreio', rotulo: 'Rastreio', dica: 'Código de rastreio (ex.: AE 301 912 452 BR)' },
  { id: 'pedido', rotulo: 'Pedido', dica: 'Nº do pedido ou da loja virtual' },
];
const CHAVE_BUSCA_POR = 'mutility-nf-busca-por';
let buscaPor = (() => { try { const v = localStorage.getItem(CHAVE_BUSCA_POR); return BUSCA_POR.some((b) => b.id === v) ? v : 'nf'; } catch { return 'nf'; } })();
const elBusca = document.createElement('div');
elBusca.className = 'nf-busca';
elBusca.innerHTML = `<select class="input nf-busca-por" aria-label="Pesquisar por" title="Pesquisar por">${BUSCA_POR.map((b) => `<option value="${b.id}">${b.rotulo}</option>`).join('')}</select>
  <label class="busca-campo busca-mesa">${ic('olho')}<input class="input" id="buscaNf" type="search" autocomplete="off" aria-label="Buscar nota fiscal" /></label>`;
const elInputBusca = elBusca.querySelector('input');
const elBuscaPor = elBusca.querySelector('select');
const dicaBusca = () => { const b = BUSCA_POR.find((x) => x.id === buscaPor); elBuscaPor.value = buscaPor; elInputBusca.placeholder = b.dica; elInputBusca.inputMode = buscaPor === 'nf' ? 'numeric' : 'text'; };
dicaBusca();
elBuscaPor.addEventListener('change', () => {
  buscaPor = elBuscaPor.value;
  try { localStorage.setItem(CHAVE_BUSCA_POR, buscaPor); } catch { /* sem storage */ }
  dicaBusca(); desenharMesa(); elInputBusca.focus();
});
elInputBusca.addEventListener('input', () => desenharMesa());
elInputBusca.addEventListener('keydown', (e) => { if (e.key === 'Escape') { elInputBusca.value = ''; desenharMesa(); } });

function barra() {
  if (estadoAtual !== 'ok') return '';
  const esq = [];
  const dir = [];
  const n = vendo ? notaDe(vendo) : null;
  if (n) {
    esq.push(tecla('btn-voltar', 'data-voltar-nf', '← Voltar para a mesa'));
    dir.push(
      tecla('key--icon', 'data-nf-abrir title="Abrir a nota fiscal (PDF)" aria-label="Abrir a nota fiscal"', ic('documento')),
      tecla('key--icon', 'data-nf-foto title="Baixar a imagem do ticket (PNG)" aria-label="Baixar a imagem do ticket"', ic('download')),
      tecla('key--icon', 'data-nf-imprimir title="Imprimir a nota fiscal (folha A4)" aria-label="Imprimir a nota fiscal"', ic('impressora')),
      tecla('btn-primary nf-btn-etiqueta', `data-nf-etiqueta title="Imprimir a etiqueta da nota (${Etiqueta.texto()})"`, `${ic('etiqueta')} Imprimir etiqueta`),
      tecla('key--red key--icon', 'data-nf-excluir title="Excluir a nota (vai para a Lixeira da pasta)" aria-label="Excluir a nota"', ic('x')),
    );
  } else {
    esq.push('<span data-vaga-busca></span>');
    const k = marcados.size;
    if (notas.length) {
      dir.push(`<span class="nc-visao" role="radiogroup" aria-label="Forma de ver as notas">
        ${tecla(`btn-sm ${visao === 'tickets' ? 'ativo' : ''}`, `data-visao-nf="tickets" role="radio" aria-checked="${visao === 'tickets'}" title="Ver como tickets"`, `${ic('ticket')} Tickets`)}
        ${tecla(`btn-sm ${visao === 'tabela' ? 'ativo' : ''}`, `data-visao-nf="tabela" role="radio" aria-checked="${visao === 'tabela'}" title="Ver como tabela"`, `${ic('documento')} Tabela`)}
      </span>`);
      dir.push(tecla('key--icon btn-baixar-mesa', 'data-baixar-nf aria-label="Baixar a lista das notas como planilha ou imagem" title="Baixar como planilha ou imagem"', ic('baixar-planilha')));
    }
    dir.push(
      tecla('key--icon', 'data-ler-nf title="Ler a pasta de novo" aria-label="Ler a pasta de novo"', ic('atualizar')),
      tecla('nf-pasta-btn', `data-trocar-pasta title="Trocar a pasta das notas (${esc(pasta?.name || '')})"`, `${ic('pasta')} <span>${esc(pasta?.name || '')}</span>`),
    );
    if (notas.length) {
      dir.push(tecla(`key--red btn-excluir-marcados ${k ? 'com-marcados' : ''}`,
        `data-excluir-marcados-nf aria-label="${k ? `Excluir ${k} nota${k > 1 ? 's' : ''} marcada${k > 1 ? 's' : ''}` : 'Excluir notas marcadas'}" title="${k ? 'Excluir as notas marcadas (vão para a Lixeira da pasta)' : 'Marque a caixinha de uma nota para excluir'}"`,
        `${ic('x')}${k ? `<span class="excluir-qtd">${k}</span>` : ''}`));
    }
  }
  return `<div class="acao-lado">${esq.join('')}</div><div class="acao-lado acao-dir">${dir.join('')}</div>`;
}

function desenharBarra() {
  const digitando = document.activeElement === elInputBusca;
  const cursor = digitando ? elInputBusca.selectionStart : null;
  elAcao.innerHTML = barra();
  elAcao.querySelector('[data-vaga-busca]')?.replaceWith(elBusca);
  if (digitando) { elInputBusca.focus(); try { elInputBusca.setSelectionRange(cursor, cursor); } catch { /* ok */ } }
}

/* ---------- Mesa ---------- */
/** A NF bate com o número digitado? Sem os zeros da frente e pelo começo: 6947 acha a 006947 (e não a 006541). */
const semZeros = (s) => digitos(s).replace(/^0+(?=\d)/, '');
const nfBate = (n, numero) => !!numero && !!digitos(n.nf) && semZeros(n.nf).startsWith(semZeros(numero));
const juntos = (s) => Busca.normalizar(s).replace(/\s+/g, '');
function filtradas() {
  const bruto = elInputBusca.value.trim();
  const termos = Busca.normalizar(bruto).split(' ').filter(Boolean);
  if (!termos.length) return notas;
  const contem = (campos) => { const txt = Busca.normalizar(campos.filter(Boolean).join(' ')); return termos.every((t) => txt.includes(t)); };
  // cada número é procurado DENTRO de um campo só (antes os números de todos os campos eram colados num
  // texto só, e a NF 6947 achava o pedido da loja virtual 19108016947283 de outra nota)
  const numeroEm = (campos, t) => campos.some((x) => digitos(x).includes(t));
  const filtro = {
    nf: (n) => nfBate(n, digitos(bruto)),
    nome: (n) => contem([n.conteudo?.destinatario?.nome]),
    arquivo: (n) => contem([n.nome]),
    cidade: (n) => { const d = n.conteudo?.destinatario || {}; return contem([lugarDe(d), d.cidade, d.uf, d.cep]) || (/\d/.test(bruto) && digitos(d.cep).includes(digitos(bruto))); },
    rastreio: (n) => !!n.conteudo?.rastreio && juntos(n.conteudo.rastreio).includes(juntos(bruto)),
    pedido: (n) => !!digitos(bruto) && numeroEm([n.conteudo?.pedido, n.conteudo?.lojaVirtual], digitos(bruto)),
    tudo: (n) => {
      const c = n.conteudo || {};
      const texto = Busca.normalizar([n.nome, n.caminho, n.nf && `nf ${n.nf}`, n.serie, n.chaveAcesso, n.cnpj, n.cliente?.nome,
        c.destinatario?.nome, c.destinatario?.endereco, lugarDe(c.destinatario), c.rastreio, c.pedido, c.servico, c.remetente?.nome].filter(Boolean).join(' '));
      const campos = [n.nf, n.chaveAcesso, n.cnpj, c.pedido, c.lojaVirtual, c.rastreio, c.destinatario?.cep];
      return termos.every((t) => texto.includes(t) || (/^\d+$/.test(t) && (nfBate(n, t) || numeroEm(campos, t))));
    },
  }[buscaPor] || (() => true);
  const lista = notas.filter(filtro);
  // em "Tudo", quem tem a própria NF com esse número vem primeiro
  if (buscaPor === 'tudo' && /^\d+$/.test(bruto)) return [...lista.filter((n) => nfBate(n, bruto)), ...lista.filter((n) => !nfBate(n, bruto))];
  return lista;
}

function desenharMesa() {
  const n = vendo ? notaDe(vendo) : null;
  if (n) { elPalco.innerHTML = telaVer(n); TicketUI.alinharPicotes(elPalco); return; }
  if (!notas.length) {
    elPalco.innerHTML = `<ul class="lista-tickets desktop-tickets vazia"><li class="mesa-vazia mesa-vazia-centro"><span class="mesa-vazia-ico">${ic('pasta')}</span>
      <strong>A pasta ${esc(pasta?.name || '')} está vazia</strong>
      <span>Coloque os PDFs das notas fiscais nela.</span></li></ul>`;
    return;
  }
  const lista = filtradas();
  if (!lista.length) {
    const por = BUSCA_POR.find((b) => b.id === buscaPor);
    const onde = buscaPor === 'tudo' ? '' : ` em <b>${por.rotulo}</b>. Dá para trocar em "Pesquisar por", ao lado da busca`;
    elPalco.innerHTML = `<ul class="lista-tickets desktop-tickets vazia"><li class="vazio">Nenhuma nota com essa busca${onde}.</li></ul>`;
    return;
  }
  elPalco.innerHTML = visao === 'tabela'
    ? tabela(lista)
    : `<ul class="lista-tickets desktop-tickets" id="listaNf">${lista.slice(0, 400).map(ticket).join('')}</ul>`;
}

function renderizar() {
  if (estadoAtual !== 'ok') {
    elAcao.innerHTML = '';
    elPalco.innerHTML = `<ul class="lista-tickets desktop-tickets vazia">${telaPasta(estadoAtual)}</ul>`;
    elTitulo.innerHTML = `${ic('documento')} Controle de NF`;
    return;
  }
  const n = vendo ? notaDe(vendo) : null;
  elTitulo.innerHTML = n ? `${ic('olho')} ${n.nf ? `NF ${esc(n.nf)}` : esc(semPdf(n.nome))}` : `${ic('documento')} Controle de NF`;
  desenharBarra();
  desenharMesa();
}

/** O pedido da pasta, no centro da tela. */
function telaPasta(st) {
  if (st === 'sem-suporte') {
    return `<li class="mesa-vazia mesa-vazia-centro nf-pasta"><span class="mesa-vazia-ico">${ic('alerta')}</span>
      <strong>Abra no Chrome ou no Edge</strong>
      <span>Este navegador não deixa ler uma pasta do computador.</span></li>`;
  }
  if (st === 'permitir') {
    return `<li class="mesa-vazia mesa-vazia-centro nf-pasta"><span class="mesa-vazia-ico">${ic('pasta')}</span>
      <strong>Pasta ${esc(pasta.name)}</strong>
      <span>O navegador pede para liberar o acesso de novo.</span>
      <div class="nf-pasta-acoes">
        <button type="button" class="btn btn-primary" data-pasta="permitir">${ic('check')} Permitir acesso</button>
        <button type="button" class="btn" data-pasta="procurar">${ic('pastas')} Trocar pasta</button>
      </div></li>`;
  }
  return `<li class="mesa-vazia mesa-vazia-centro nf-pasta"><span class="mesa-vazia-ico">${ic('pastas')}</span>
    <strong>Selecione a pasta das notas fiscais</strong>
    <span>Os PDFs dessa pasta viram tickets.</span>
    <div class="nf-pasta-acoes">
      <button type="button" class="btn btn-primary" data-pasta="criar">${ic('mais')} Criar a pasta na Área de Trabalho</button>
      <button type="button" class="btn" data-pasta="procurar">${ic('pastas')} Já tenho a pasta</button>
    </div></li>`;
}

/* ---------- Abrir, imprimir e baixar ---------- */
async function urlDa(n) {
  const f = await n.handle.getFile();
  return URL.createObjectURL(new Blob([f], { type: 'application/pdf' }));
}

async function abrirPdf(n) {
  const janela = window.open('', '_blank');   // abre já no clique (senão o navegador bloqueia)
  try {
    const url = await urlDa(n);
    if (janela) janela.location.href = url; else location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 120000);
    Tempo.anotar(n.chave, 'Abriu a nota');
    if (vendo === n.chave) desenharMesa();
  } catch {
    janela?.close();
    Efeitos.toast('Não consegui abrir o arquivo. Ele ainda está na pasta?', { icone: ic('alerta'), tipo: 'alerta' });
    ler();
  }
}

async function imprimirPdf(n) {
  try {
    const url = await urlDa(n);
    document.getElementById('quadroImprimirNf')?.remove();
    const quadro = document.createElement('iframe');
    quadro.id = 'quadroImprimirNf';
    quadro.className = 'nf-quadro-imprimir';
    quadro.setAttribute('aria-hidden', 'true');
    quadro.onload = () => setTimeout(() => {
      try { quadro.contentWindow.focus(); quadro.contentWindow.print(); }
      catch { window.open(url, '_blank'); }   // sem impressão direta: abre o PDF (Ctrl+P lá)
    }, 400);
    quadro.src = url;
    document.body.appendChild(quadro);
    setTimeout(() => { quadro.remove(); URL.revokeObjectURL(url); }, 600000);
    Tempo.anotar(n.chave, 'Imprimiu a nota');
    if (vendo === n.chave) desenharMesa();
  } catch {
    Efeitos.toast('Não consegui imprimir. O arquivo ainda está na pasta?', { icone: ic('alerta'), tipo: 'alerta' });
    ler();
  }
}

/* ---------- Etiqueta da nota (tamanho de etiqueta de DANFE) ----------
   Monta um PDF NOVO com cada página do tamanho exato da etiqueta (pdf-lib):
   a página da nota entra inteira, em vetor (nítida), encaixada e reta. Um PDF
   não leva cabeçalho/rodapé do navegador (link, data) e o tamanho da página
   vai junto, então a impressora de etiquetas recebe a etiqueta certinha.
   A prévia da engrenagem usa o pdf.js para desenhar a nota. */
const Etiqueta = {
  CHAVE: 'mutility-nf-etiqueta-v3',
  PADRAO: { w: 100, h: 150, m: 0, g: 'nao', c: 'A' },
  /** Que pedaço da folha vira etiqueta: um dos 4 cantos (A B / C D), achar sozinho ou a página inteira. */
  REGIOES: { A: 'Canto A (em cima, à esquerda)', B: 'Canto B (em cima, à direita)', C: 'Canto C (embaixo, à esquerda)', D: 'Canto D (embaixo, à direita)', auto: 'Achar a etiqueta sozinho', pagina: 'Página inteira' },
  quadrante: (c) => (/^[ABCD]$/.test(c) ? c : ''),
  GIROS: { nao: 'Reta (não girar)', sempre: 'Girar 90°', auto: 'Automático (gira se a nota estiver deitada)' },
  TAMANHOS: [
    { w: 100, h: 150, nome: '100 × 150 mm', dica: 'Etiqueta de DANFE · padrão' },
    { w: 100, h: 100, nome: '100 × 100 mm', dica: 'Quadrada' },
    { w: 105, h: 148, nome: '105 × 148 mm', dica: 'A6' },
  ],
  limitar: (x, min, max, padrao) => (Number.isFinite(Number(x)) && String(x ?? '').trim() !== '' ? Math.min(max, Math.max(min, Math.round(Number(x)))) : padrao),
  ler(t) {
    const P = this.PADRAO;
    return { w: this.limitar(t.w, 30, 300, P.w), h: this.limitar(t.h, 30, 300, P.h), m: this.limitar(t.m, 0, 15, P.m), g: this.GIROS[t.g] ? t.g : P.g, c: this.REGIOES[t.c] ? t.c : P.c };
  },
  tamanho() {
    let t = {};
    try { t = JSON.parse(localStorage.getItem(this.CHAVE) || '{}') || {}; } catch { /* padrão */ }
    return this.ler(t);
  },
  salvar(t) {
    const novo = this.ler({ ...this.tamanho(), ...Object.fromEntries(Object.entries(t).filter(([, v]) => v !== undefined)) });
    try { localStorage.setItem(this.CHAVE, JSON.stringify(novo)); } catch { /* fica só agora */ }
    return novo;
  },
  texto(t = this.tamanho()) { return `${t.w} × ${t.h} mm`; },
  /** Gira a página (largura × altura como aparece na tela) nesta etiqueta? */
  gira(pw, ph, t) {
    if (t.g === 'sempre') return true;
    if (t.g !== 'auto' || pw === ph || t.w === t.h) return false;
    return (ph > pw) !== (t.h > t.w);
  },
};

function carregarScript(url, global, ajustar) {
  carregarScript.cache ||= {};
  if (window[global]) return Promise.resolve(window[global]);
  carregarScript.cache[url] ||= new Promise((ok, falha) => {
    const s = document.createElement('script');
    s.src = url;
    s.onload = () => { if (!window[global]) { falha(new Error('O leitor de PDF não carregou.')); return; } ajustar?.(window[global]); ok(window[global]); };
    s.onerror = () => { delete carregarScript.cache[url]; s.remove(); falha(new Error('Não consegui carregar o leitor de PDF. A internet está ok?')); };
    document.head.appendChild(s);
  });
  return carregarScript.cache[url];
}
// leitor (pdf.js 3.11) e montador (pdf-lib 1.17) de PDF guardados no próprio site (vendor/): não dependem de outro servidor
const PDFJS = new URL('vendor/pdfjs/', document.baseURI).href;
const carregarPdfJs = () => carregarScript(`${PDFJS}pdf.min.js`, 'pdfjsLib', (lib) => { lib.GlobalWorkerOptions.workerSrc = `${PDFJS}pdf.worker.min.js`; });
const carregarPdfLib = () => carregarScript(new URL('vendor/pdf-lib.min.js', document.baseURI).href, 'PDFLib');

/**
 * Onde está a etiqueta na página. Muitas notas vêm como uma folha A4 com a
 * etiqueta (DANFE simplificada) pequenininha num canto: o pdf.js desenha a
 * página, as faixas em branco separam os blocos com tinta, e cada bloco de
 * verdade (não um tracinho solto, como a linha de corte) vira uma etiqueta.
 * → [{ pagina, caixa: { left, bottom, right, top } (pontos do PDF) | null, src?, w, h }]
 * Com recortar = false, cada página vai inteira.
 */
async function blocosDoPdf(n, { max = 20, ladoPx = 1400, imagens = false, recortar = true, quadrante = '' } = {}) {
  const lib = await carregarPdfJs();
  const doc = await lib.getDocument({ data: await (await n.handle.getFile()).arrayBuffer() }).promise;
  try {
    const saida = [];
    for (let i = 1; i <= Math.min(doc.numPages, max); i++) {
      const pg = await doc.getPage(i);
      const base = pg.getViewport({ scale: 1 });
      const vp = pg.getViewport({ scale: ladoPx / Math.max(base.width, base.height) });
      const tela = document.createElement('canvas');
      const W = tela.width = Math.ceil(vp.width); const H = tela.height = Math.ceil(vp.height);
      const ctx = tela.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
      await pg.render({ canvasContext: ctx, viewport: vp }).promise;
      pg.cleanup();
      let regioes = [{ x0: 0, y0: 0, x1: W - 1, y1: H - 1 }];
      const px = (quadrante || recortar) ? ctx.getImageData(0, 0, W, H).data : null;
      const tinta = (x, y) => { const k = (y * W + x) * 4; return px[k] * .3 + px[k + 1] * .59 + px[k + 2] * .11 < 200; };
      // folha grande (A4/Carta) impressa pelo navegador: a data/título em cima e o link embaixo não são da etiqueta
      const faixa = Math.max(base.width, base.height) > 700 ? Math.round(H * .035) : 0;
      const folga = Math.round(ladoPx * .004);
      /** Corta o branco em volta, dentro da região (sem a faixa do cabeçalho/rodapé do navegador). */
      const aparar = (r) => {
        let x0 = W; let x1 = -1; let y0 = H; let y1 = -1;
        for (let y = Math.max(r.y0, faixa); y <= Math.min(r.y1, H - 1 - faixa); y++) {
          for (let x = r.x0; x <= r.x1; x++) if (tinta(x, y)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
        }
        if (x1 < 0) return r;   // região em branco: vai como está
        return { x0: Math.max(r.x0, x0 - folga), y0: Math.max(r.y0, y0 - folga), x1: Math.min(r.x1, x1 + folga), y1: Math.min(r.y1, y1 + folga) };
      };
      if (quadrante) {
        // a folha em 4: A B (em cima) / C D (embaixo), como ela aparece na tela; depois corta o branco do canto
        const dir = quadrante === 'B' || quadrante === 'D'; const baixo = quadrante === 'C' || quadrante === 'D';
        const mx = Math.floor(W / 2); const my = Math.floor(H / 2);
        // a etiqueta pode passar um tiquinho do meio da folha: o canto vai 1% além do meio
        const sx = Math.round(W * .01); const sy = Math.round(H * .01);
        regioes = [aparar({ x0: dir ? mx - sx : 0, x1: dir ? W - 1 : mx - 1 + sx, y0: baixo ? my - sy : 0, y1: baixo ? H - 1 : my - 1 + sy })];
      } else if (recortar) {
        const linhas = new Uint32Array(H);
        for (let y = faixa; y < H - faixa; y++) { let c = 0; for (let x = 0; x < W; x++) if (tinta(x, y)) c++; linhas[y] = c; }
        // blocos de linhas com tinta, separados por faixas brancas de ~2,5% da página
        const vao = Math.max(8, Math.round(H * .025));
        const blocos = [];
        let ini = -1; let fim = -1; let soma = 0;
        for (let y = 0; y <= H; y++) {
          const tem = y < H && linhas[y] >= 2;
          if (tem) { if (ini < 0) ini = y; fim = y; soma += linhas[y]; }
          if (ini >= 0 && (y === H || (!tem && y - fim > vao))) { blocos.push({ y0: ini, y1: fim, soma }); ini = -1; soma = 0; }
        }
        const maior = Math.max(0, ...blocos.map((b) => b.soma));
        const bons = blocos.filter((b) => b.soma >= maior * .2 && b.y1 - b.y0 > H * .02);
        if (bons.length) {
          regioes = bons.map((b) => {
            let x0 = W; let x1 = -1;
            for (let y = b.y0; y <= b.y1; y++) for (let x = 0; x < W; x++) if (tinta(x, y)) { if (x < x0) x0 = x; if (x > x1) x1 = x; }
            return { x0: Math.max(0, x0 - folga), y0: Math.max(0, b.y0 - folga), x1: Math.min(W - 1, x1 + folga), y1: Math.min(H - 1, b.y1 + folga) };
          });
        }
      }
      regioes.forEach((r) => {
        const inteira = r.x0 === 0 && r.y0 === 0 && r.x1 === W - 1 && r.y1 === H - 1;
        const a = vp.convertToPdfPoint(r.x0, r.y0); const b = vp.convertToPdfPoint(r.x1 + 1, r.y1 + 1);
        const item = {
          pagina: i - 1, w: r.x1 - r.x0 + 1, h: r.y1 - r.y0 + 1,
          caixa: inteira ? null : { left: Math.min(a[0], b[0]), right: Math.max(a[0], b[0]), bottom: Math.min(a[1], b[1]), top: Math.max(a[1], b[1]) },
        };
        if (imagens) {
          const corte = document.createElement('canvas');
          corte.width = item.w; corte.height = item.h;
          corte.getContext('2d').drawImage(tela, r.x0, r.y0, item.w, item.h, 0, 0, item.w, item.h);
          item.src = corte.toDataURL('image/png');
        }
        saida.push(item);
      });
    }
    return saida;
  } finally { doc.destroy(); }
}

/**
 * Um canto da folha (A B / C D, como aparece na tela) em pontos do PDF, para o pdf-lib.
 * A página pode vir girada (/Rotate): o canto da tela muda de lugar no PDF.
 */
function cantoNoPdf(pagina, canto) {
  const b = pagina.getCropBox();
  const c = canto === 'B' || canto === 'D' ? 1 : 0;        // coluna na tela (0 = esquerda)
  const r = canto === 'C' || canto === 'D' ? 1 : 0;        // linha na tela (0 = em cima)
  const rot = ((pagina.getRotation().angle % 360) + 360) % 360;
  const [ux, uy] = { 0: [c, 1 - r], 90: [r, c], 180: [1 - c, r], 270: [1 - r, 1 - c] }[rot] || [c, 1 - r];
  const left = b.x + ux * b.width / 2; const bottom = b.y + uy * b.height / 2;
  return { left, bottom, right: left + b.width / 2, top: bottom + b.height / 2 };
}

/** O PDF da etiqueta: cada etiqueta da nota numa página do tamanho exato da etiqueta. → { bytes, paginas } */
async function pdfDaEtiqueta(n, t) {
  const { PDFDocument, degrees } = await carregarPdfLib();
  const origem = await PDFDocument.load(await (await n.handle.getFile()).arrayBuffer(), { ignoreEncryption: true });
  // onde está a etiqueta em cada página: o canto escolhido (direto, sem o leitor de PDF), achar sozinho ou a página inteira
  let blocos = null;
  const canto = Etiqueta.quadrante(t.c);
  if (canto) {
    // o canto, já sem o branco em volta (sem o leitor de PDF: o canto inteiro)
    blocos = await blocosDoPdf(n, { quadrante: canto }).catch((erro) => { console.warn('Não cortei o branco do canto:', erro); return null; })
      || origem.getPageIndices().map((p) => ({ pagina: p, caixa: cantoNoPdf(origem.getPage(p), canto) }));
  } else if (t.c === 'auto') blocos = await blocosDoPdf(n).catch((erro) => { console.warn('Não achei a etiqueta na página:', erro); return null; });
  blocos ||= origem.getPageIndices().map((p) => ({ pagina: p, caixa: null }));
  blocos = blocos.slice(0, 30);
  const novo = await PDFDocument.create();
  novo.setTitle(`Etiqueta ${n.nf ? `NF ${n.nf}` : semPdf(n.nome)}`);
  const pt = (mm) => (mm * 72) / 25.4;
  const W = pt(t.w); const H = pt(t.h); const M = pt(t.m);
  const iw = Math.max(1, W - 2 * M); const ih = Math.max(1, H - 2 * M);
  for (const bl of blocos) {
    const original = origem.getPage(bl.pagina);
    const pg = await novo.embedPage(original, bl.caixa || undefined);
    const pw = pg.width; const ph = pg.height;
    const rotPagina = ((original.getRotation().angle % 360) + 360) % 360;   // a nota já pode vir girada (/Rotate)
    const deitadaNaOrigem = rotPagina === 90 || rotPagina === 270;
    const vw = deitadaNaOrigem ? ph : pw; const vh = deitadaNaOrigem ? pw : ph;   // como aparece na tela
    const r = (rotPagina + (Etiqueta.gira(vw, vh, t) ? 90 : 0)) % 360;        // giro final, sentido horário
    const deitada = r === 90 || r === 270;
    const bw = deitada ? ph : pw; const bh = deitada ? pw : ph;               // tamanho depois de girar
    const s = Math.min(iw / bw, ih / bh);
    const esq = M + (iw - bw * s) / 2; const baixo = M + (ih - bh * s) / 2;
    const folha = novo.addPage([W, H]);
    // o pdf-lib gira em volta do canto (x, y): o canto muda conforme o giro
    const pos = { 0: [esq, baixo], 90: [esq, baixo + pw * s], 180: [esq + pw * s, baixo + ph * s], 270: [esq + ph * s, baixo] }[r];
    folha.drawPage(pg, { x: pos[0], y: pos[1], xScale: s, yScale: s, rotate: degrees(-r) });
  }
  return { bytes: await novo.save(), paginas: blocos.length };
}


/* ---------- Direto na Zebra (sem a janela de impressão) ----------
   A etiqueta vira um bitmap de 1 bit do tamanho exato da etiqueta, nos pontos
   da impressora (203 dpi = 8 pontos/mm), e vai em ZPL (^GFA) pelo Zebra Browser
   Print ou pela rede — a mesma configuração de impressora do Controle NC. */

/** ZPL compacto (compressão ASCII da Zebra): repetições viram letras, linha igual à anterior vira ":", zeros no fim viram ",". */
function zplComprimir(linhas) {
  const repete = (n, ch) => {
    let s = '';
    while (n > 400) { s += `z${ch}`; n -= 400; }
    const alto = Math.floor(n / 20); const baixo = n % 20;
    if (alto) s += String.fromCharCode(102 + alto);   // g = 20 … z = 400
    if (baixo) s += String.fromCharCode(70 + baixo);  // G = 1 … Y = 19
    return s + ch;
  };
  let anterior = null;
  return linhas.map((hex) => {
    if (hex === anterior) return ':';
    anterior = hex;
    const util = hex.replace(/0+$/, '');
    if (!util) return ',';
    let s = '';
    for (let i = 0; i < util.length;) {
      let j = i; while (j < util.length && util[j] === util[i]) j++;
      s += (j - i) > 1 ? repete(j - i, util[i]) : util[i];
      i = j;
    }
    return util.length < hex.length ? `${s},` : s;
  }).join('');
}

/** As etiquetas da nota em ZPL, já no tamanho da etiqueta e na resolução da Zebra. → { zpl, etiquetas } */
async function zplDaEtiqueta(n, t, dpi = 203) {
  const lib = await carregarPdfJs();
  const blocos = t.c === 'pagina' ? null : await blocosDoPdf(n, { quadrante: Etiqueta.quadrante(t.c), recortar: t.c === 'auto' }).catch(() => null);
  const doc = await lib.getDocument({ data: await (await n.handle.getFile()).arrayBuffer() }).promise;
  try {
    const lista = blocos || Array.from({ length: Math.min(doc.numPages, 30) }, (_, p) => ({ pagina: p, caixa: null }));
    const k = dpi / 25.4;                                   // pontos por mm
    const W = Math.round(t.w * k); const H = Math.round(t.h * k);
    const bpr = Math.ceil(W / 8);
    const iw = Math.max(1, (t.w - 2 * t.m) * k); const ih = Math.max(1, (t.h - 2 * t.m) * k);
    const partes = [];
    for (const bl of lista.slice(0, 30)) {
      const pg = await doc.getPage(bl.pagina + 1);
      const v1 = pg.getViewport({ scale: 1 });
      const [ax, ay, bx, by] = bl.caixa ? v1.convertToViewportRectangle([bl.caixa.left, bl.caixa.bottom, bl.caixa.right, bl.caixa.top]) : [0, 0, v1.width, v1.height];
      const x0 = Math.min(ax, bx); const y0 = Math.min(ay, by);
      const dw = Math.abs(bx - ax); const dh = Math.abs(by - ay);   // o recorte, como aparece na tela
      const girar = Etiqueta.gira(dw, dh, t);
      const bw = girar ? dh : dw; const bh = girar ? dw : dh;
      const s = Math.min(iw / bw, ih / bh);
      // desenha só o recorte, já na escala da etiqueta
      const vp = pg.getViewport({ scale: s, offsetX: -x0 * s, offsetY: -y0 * s });
      const corte = document.createElement('canvas');
      corte.width = Math.max(1, Math.round(dw * s)); corte.height = Math.max(1, Math.round(dh * s));
      const cc = corte.getContext('2d');
      cc.fillStyle = '#fff'; cc.fillRect(0, 0, corte.width, corte.height);
      await pg.render({ canvasContext: cc, viewport: vp }).promise;
      pg.cleanup();
      // a etiqueta inteira, com o recorte no meio (girado, se for o caso)
      const tela = document.createElement('canvas');
      tela.width = W; tela.height = H;
      const ctx = tela.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
      ctx.translate(W / 2, H / 2);
      if (girar) ctx.rotate(Math.PI / 2);
      ctx.drawImage(corte, -corte.width / 2, -corte.height / 2);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const px = ctx.getImageData(0, 0, W, H).data;
      const linhas = [];
      for (let y = 0; y < H; y++) {
        let hex = '';
        for (let b = 0; b < bpr; b++) {
          let byte = 0;
          for (let bit = 0; bit < 8; bit++) {
            const x = b * 8 + bit;
            if (x < W) { const i = (y * W + x) * 4; if (px[i] * .3 + px[i + 1] * .59 + px[i + 2] * .11 < 150) byte |= 128 >> bit; }
          }
          hex += byte.toString(16).toUpperCase().padStart(2, '0');
        }
        linhas.push(hex);
      }
      const total = bpr * H;
      partes.push(`^XA^CI28^PW${W}^LL${H}^LH0,0^FO0,0^GFA,${total},${total},${bpr},${zplComprimir(linhas)}^FS^PQ1^XZ`);
    }
    return { zpl: partes.join('\n'), etiquetas: partes.length };
  } finally { doc.destroy(); }
}

/**
 * Imprime a etiqueta pelo caminho configurado na impressora (o mesmo do Controle NC):
 * Zebra Browser Print / rede = direto, sem janela; senão, a janela de impressão com o PDF.
 * → { via: 'zebra' | 'rede' | 'janela' | 'nenhum', impressora?, etiquetas }
 */
async function enviarEtiqueta(n, t) {
  const cfg = window.Impressao ? Impressao.config() : { metodo: 'janela', dpi: 203 };
  if (cfg.metodo === 'nenhum') return { via: 'nenhum', etiquetas: 0 };
  if (cfg.metodo !== 'janela' && window.Impressao) {
    const { zpl, etiquetas } = await zplDaEtiqueta(n, t, Number(cfg.dpi) || 203);
    if (cfg.metodo === 'auto' || cfg.metodo === 'browserprint') {
      try {
        const d = await Impressao.enviarZpl(zpl);
        return { via: 'zebra', impressora: d.name || 'Zebra', etiquetas };
      } catch (erro) { if (cfg.metodo === 'browserprint') throw erro; }
    }
    if (cfg.metodo === 'rede' || (cfg.metodo === 'auto' && cfg.ip)) {
      try {
        await Impressao.enviarRede(zpl, cfg.ip);
        return { via: 'rede', impressora: `Zebra (${cfg.ip})`, etiquetas };
      } catch (erro) { if (cfg.metodo === 'rede') throw erro; }
    }
  }
  const etq = await pdfDaEtiqueta(n, t);
  await imprimirPdfEtiqueta(etq.bytes);
  return { via: 'janela', etiquetas: etq.paginas };
}

/** Manda o PDF da etiqueta para a janela de impressão (quadro escondido); sem quadro, abre o PDF numa aba. */
function imprimirPdfEtiqueta(bytes) {
  return new Promise((ok) => {
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    document.getElementById('quadroEtiquetaNf')?.remove();
    const quadro = document.createElement('iframe');
    quadro.id = 'quadroEtiquetaNf';
    quadro.className = 'nf-quadro-imprimir';
    quadro.setAttribute('aria-hidden', 'true');
    quadro.onload = () => setTimeout(() => {
      try { quadro.contentWindow.focus(); quadro.contentWindow.print(); }
      catch { window.open(url, '_blank'); }   // sem impressão direta: abre a etiqueta (Ctrl+P lá)
      ok();
    }, 500);
    quadro.src = url;
    document.body.appendChild(quadro);
    setTimeout(() => { quadro.remove(); URL.revokeObjectURL(url); }, 600000);
  });
}


/** A prévia de uma etiqueta: a página encaixada inteira, girada só se a configuração mandar. u = mm → medida CSS. */
function folhaEtiqueta(p, t, u) {
  const iw = Math.max(1, t.w - 2 * t.m);
  const ih = Math.max(1, t.h - 2 * t.m);
  const girar = !!p && Etiqueta.gira(p.w, p.h, t);
  const img = p ? `<img src="${p.src}" alt="" style="display:block;flex:none;object-fit:contain;width:${u(girar ? ih : iw)};height:${u(girar ? iw : ih)};${girar ? 'transform:rotate(90deg);' : ''}" />` : '';
  return `<div class="nf-folha" style="width:${u(t.w)};height:${u(t.h)};padding:${u(t.m)};box-sizing:border-box;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#fff;">${img}</div>`;
}

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
let imprimindoEtiqueta = false;

/** Imprimir etiqueta: a mesma animação da impressora do Controle NC, e a etiqueta sai do tamanho configurado. */
async function imprimirEtiqueta(n) {
  if (imprimindoEtiqueta) return;
  imprimindoEtiqueta = true;
  const t = Etiqueta.tamanho();
  const nome = n.nf ? `NF ${n.nf}` : semPdf(n.nome);
  helpy.calar();
  elAcao.innerHTML = '';
  elPalco.innerHTML = `
    <section class="etapa-tela entra-dir">
      <div class="envio-cena nf-envio" id="cenaNf">
        <div class="envio-impressao">
          <div class="impressora"><span class="impressora-luz"></span></div>
          <div class="saida-papel">${ticketGrande(n)}</div>
          <p class="envio-status" id="envioStatusNf">Imprimindo a etiqueta…</p>
        </div>
      </div>
    </section>`;
  TicketUI.alinharPicotes(elPalco);
  elPalco.scrollTop = 0;
  const cena = document.getElementById('cenaNf');
  const status = document.getElementById('envioStatusNf');
  helpy.dizer(`Imprimindo a etiqueta da <strong>${esc(nome)}</strong> (${Etiqueta.texto(t)})… <i class="ic ic-impressora" aria-hidden="true"></i>`, { humor: 'pensando', atraso: 200 });
  requestAnimationFrame(() => cena.classList.add('imprimindo'));
  setTimeout(() => { status.textContent = `Etiqueta da ${nome} pronta!`; }, 1700);

  await espera(1800);
  status.textContent = 'Mandando a etiqueta para a impressora…';
  cena.classList.add('impresso');   // a janela de impressão não pode reiniciar a animação
  let r = null;
  let deu = false;
  try {
    r = await enviarEtiqueta(n, t);
    deu = r.via !== 'nenhum';
    if (deu) Tempo.anotar(n.chave, `Imprimiu a etiqueta (${Etiqueta.texto(t)}${r.impressora ? ` · ${r.impressora}` : ''})`);
    status.innerHTML = `${ic('check-circulo')} ${r.via === 'nenhum' ? 'Impressão desligada (só a animação).' : 'Etiqueta enviada!'}`;
    if (r.via === 'zebra' || r.via === 'rede') Efeitos.toast(`Etiqueta da <b>${esc(nome)}</b> enviada para a <b>${esc(r.impressora)}</b>`, { icone: ic('impressora'), tipo: 'sucesso' });
  } catch (erro) {
    console.warn('Não imprimiu a etiqueta:', erro);
    const msg = erro?.message || '';
    Efeitos.toast(esc(/carregar|Zebra|ZT410|impressora|IP/.test(msg) ? msg : 'Não consegui ler o PDF da nota. Ele está protegido ou corrompido?'), { icone: ic('alerta'), tipo: 'alerta', duracao: 9000 });
  }
  await espera(700);
  imprimindoEtiqueta = false;
  if (!notaDe(n.chave)) vendo = null;
  renderizar();
  helpy.limpar();
  if (deu) {
    const folhas = r.etiquetas;
    const direto = r.via === 'zebra' || r.via === 'rede';
    helpy.dizer(direto
      ? `<p>Etiqueta da <strong>${esc(nome)}</strong> saiu direto na Zebra! 🏷️✨</p><p>${folhas > 1 ? `Foram <strong>${folhas}</strong> etiquetas.` : `Tamanho <strong>${Etiqueta.texto(t)}</strong>.`} Se ficar torta ou cortada, ajusta na engrenagem da minha mesinha 😉</p>`
      : `<p>Etiqueta da <strong>${esc(nome)}</strong> pronta! 🏷️ A página já vai com <strong>${Etiqueta.texto(t)}</strong>.</p><p>Na janela de impressão, confere em <strong>Mais definições</strong>:<br>📄 Tamanho do papel: <strong>${Etiqueta.texto(t)}</strong><br>🔍 Escala: <strong>Ajustar à área de impressão</strong><br>Se o papel estiver em outro tamanho (tipo a etiqueta pequena do NC), ela sai encolhida ou de lado 😉</p>`,
    { humor: 'comemorando', tipo: 'sucesso', atraso: 150 });
  } else if (r?.via === 'nenhum') {
    helpy.dizer('A impressão tá desligada na configuração da impressora, então foi só a animação 😉', { humor: 'piscando', atraso: 150 });
  } else {
    helpy.dizer('Eita, a etiqueta não saiu 😕 Tenta de novo?', { humor: 'triste', atraso: 150, acoes: [{ rotulo: `${ic('etiqueta')} Tentar de novo`, destaque: true, fn: () => { const x = notaDe(n.chave); if (x) imprimirEtiqueta(x); } }] });
  }
}

/* ---------- Configurar a etiqueta (engrenagem do Helpy) ---------- */
const modalEtq = document.getElementById('modalEtiquetaNf');
const previas = new Map();   // chave da nota → 1ª página em tamanho de prévia
let previaPedida = 0;
function abrirConfigEtiqueta() {
  if (!modalEtq) { Efeitos.toast('Recarregue a página (Ctrl+F5) para ajustar a etiqueta.', { icone: ic('alerta') }); return; }
  const t = Etiqueta.tamanho();
  document.getElementById('etqLargura').value = t.w;
  document.getElementById('etqAltura').value = t.h;
  document.getElementById('etqMargem').value = t.m;
  document.getElementById('etqGiro').value = t.g;
  modalEtq.querySelectorAll('[data-etq-regiao]').forEach((b) => { const sim = b.dataset.etqRegiao === t.c; b.classList.toggle('ativo', sim); b.setAttribute('aria-pressed', String(sim)); });
  desenharTamanhosEtq();
  previaEtiqueta();
  if (!modalEtq.open) modalEtq.showModal();
}
function desenharTamanhosEtq() {
  const t = Etiqueta.tamanho();
  const igual = (x) => x.w === t.w && x.h === t.h;
  const outro = !Etiqueta.TAMANHOS.some(igual);
  document.getElementById('etqTamanhos').innerHTML = [
    ...Etiqueta.TAMANHOS.map((x) => `<button type="button" class="nf-etq-tam ${igual(x) ? 'ativo' : ''}" data-etq-tam="${x.w}x${x.h}" aria-pressed="${igual(x)}">
      <span class="nf-etq-forma" style="--a:${(x.h / x.w).toFixed(3)}"></span><b>${x.nome}</b><small>${x.dica}</small></button>`),
    `<button type="button" class="nf-etq-tam ${outro ? 'ativo' : ''}" data-etq-tam="outro" aria-pressed="${outro}"><span class="nf-etq-forma nf-etq-livre"></span><b>Personalizado</b><small>Largura × altura em mm</small></button>`,
  ].join('');
}
async function previaEtiqueta() {
  const t = Etiqueta.tamanho();
  const k = Math.min(300 / t.w, 300 / t.h);
  const px = (mm) => `${(mm * k).toFixed(1)}px`;
  const caixa = document.getElementById('etqPrevia');
  const n = (vendo && notaDe(vendo)) || filtradas()[0] || null;
  document.getElementById('etqLegenda').textContent = `${Etiqueta.texto(t)} · ${Etiqueta.REGIOES[t.c]} · margem ${t.m} mm · ${t.g === 'nao' ? 'reta' : t.g === 'sempre' ? 'girada 90°' : 'giro automático'}${t.w === Etiqueta.PADRAO.w && t.h === Etiqueta.PADRAO.h ? ' · padrão' : ''}${n ? ` · prévia: ${n.nf ? `NF ${n.nf}` : semPdf(n.nome)}` : ''}`;
  const chavePrevia = n ? `${n.chave}|${t.c}` : '';
  const p = n ? previas.get(chavePrevia) : null;
  caixa.innerHTML = folhaEtiqueta(p, t, px);
  if (!n || p) return;
  caixa.firstElementChild.insertAdjacentHTML('beforeend', `<span class="nf-etq-carregando">${ic('relogio')} Lendo a nota…</span>`);
  const pedido = ++previaPedida;
  try {
    const [pg] = await blocosDoPdf(n, { max: 1, ladoPx: 1000, imagens: true, recortar: t.c === 'auto', quadrante: Etiqueta.quadrante(t.c) });
    previas.set(chavePrevia, pg);
  } catch (erro) {
    console.warn('Prévia da etiqueta:', erro);
    previas.set(chavePrevia, null);
    if (pedido === previaPedida) caixa.querySelector('.nf-etq-carregando')?.replaceChildren(document.createTextNode('Sem prévia da nota (o tamanho vale igual).'));
    return;
  }
  if (pedido === previaPedida && modalEtq.open) previaEtiqueta();
}
modalEtq?.addEventListener('click', (e) => {
  if (e.target === modalEtq || e.target.closest('[data-fechar-etq]')) { modalEtq.close(); return; }
  const regiao = e.target.closest('[data-etq-regiao]');
  if (regiao) { Etiqueta.salvar({ c: regiao.dataset.etqRegiao }); abrirConfigEtiqueta(); return; }
  const tam = e.target.closest('[data-etq-tam]');
  if (tam) {
    if (tam.dataset.etqTam === 'outro') {
      modalEtq.querySelectorAll('.nf-etq-tam').forEach((b) => { b.classList.toggle('ativo', b === tam); b.setAttribute('aria-pressed', String(b === tam)); });
      document.getElementById('etqLargura').focus();
      return;
    }
    const [w, h] = tam.dataset.etqTam.split('x').map(Number);
    Etiqueta.salvar({ w, h });
    abrirConfigEtiqueta();
    return;
  }
  if (e.target.closest('#etqPadrao')) {
    try { localStorage.removeItem(Etiqueta.CHAVE); } catch { /* ok */ }
    abrirConfigEtiqueta();
    Efeitos.toast(`Etiqueta de volta ao padrão: ${Etiqueta.texto()}.`, { icone: ic('check'), tipo: 'sucesso' });
  }
});
['etqLargura', 'etqAltura', 'etqMargem', 'etqGiro'].forEach((id) => document.getElementById(id)?.addEventListener('change', () => {
  Etiqueta.salvar({ w: document.getElementById('etqLargura').value, h: document.getElementById('etqAltura').value, m: document.getElementById('etqMargem').value, g: document.getElementById('etqGiro')?.value });
  abrirConfigEtiqueta();
}));
modalEtq?.addEventListener('close', () => { if (estadoAtual === 'ok' && !imprimindoEtiqueta) desenharBarra(); });   // o título da tecla mostra o tamanho

async function baixarFoto(botao, n) {
  const el = elPalco.querySelector('.nf-ver .ticket-palco .tk');
  if (!el) return;
  botao.disabled = true;
  try {
    await Foto.baixar(el, `Nota ${n.nf ? `NF ${n.nf}` : semPdf(n.nome)}`);
    Tempo.anotar(n.chave, 'Baixou a imagem do ticket');
    desenharMesa();
    Efeitos.toast('Imagem do ticket baixada.', { icone: ic('download'), tipo: 'sucesso' });
  } catch (erro) {
    Efeitos.toast(esc(erro.message || 'Não consegui gerar a imagem.'), { icone: ic('alerta'), tipo: 'alerta' });
  } finally { botao.disabled = false; }
}

/** Baixar a ficha inteira das notas (as da busca): planilha (.xlsx) ou imagem (.png). */
function baixarLista(botao) {
  const baixar = async (tipo) => {
    const lista = filtradas();
    if (!lista.length) { Efeitos.toast('Nada para baixar.', { icone: ic('alerta') }); return; }
    const nome = await Planilha.exportar(tipo, { volumes: lista, colunas: COLUNAS, prefixo: 'mutility-controle-nf', titulo: `M-Utility · Controle de NF · ${pasta.name}`, aba: 'Controle de NF' });
    Efeitos.toast(`${tipo === 'imagem' ? 'Imagem' : 'Planilha'} baixada: <b>${esc(nome)}</b> (${lista.length} nota${lista.length > 1 ? 's' : ''})`, { icone: ic('download'), tipo: 'sucesso' });
  };
  Planilha.menuBaixar(botao, { planilha: () => baixar('planilha'), imagem: () => baixar('imagem') });
}

/* ---------- Excluir: o PDF vai para a Lixeira da pasta e o Helpy joga no lixo ---------- */
function perguntar({ titulo, texto, sim }) {
  return new Promise((resolver) => {
    const d = document.createElement('dialog');
    d.className = 'modal modal-pergunta';
    d.innerHTML = `
      <div class="modal-conteudo">
        <h2>${titulo}</h2>
        <p>${texto}</p>
        <div class="modal-acoes">
          <button type="button" class="btn" data-resposta="nao">Manter</button>
          <button type="button" class="btn key--red" data-resposta="sim">${ic('x')} ${sim}</button>
        </div>
      </div>`;
    let feito = false;
    const responder = (v) => { if (feito) return; feito = true; d.close(); d.remove(); resolver(v); };
    d.addEventListener('click', (e) => { const b = e.target.closest('[data-resposta]'); if (b) responder(b.dataset.resposta === 'sim'); });
    d.addEventListener('cancel', (e) => { e.preventDefault(); responder(false); });
    document.body.appendChild(d);
    d.showModal();
    d.querySelector('[data-resposta="nao"]').focus();
  });
}

async function moverParaLixeira(n, lixeira) {
  let nome = n.nome;
  for (let i = 2; ; i++) {   // já tem um com esse nome na Lixeira: "nota (2).pdf"
    try { await lixeira.getFileHandle(nome); nome = n.nome.replace(/(\.pdf)$/i, ` (${i})$1`); } catch { break; }
  }
  if (typeof n.handle.move === 'function') {
    try { await n.handle.move(lixeira, nome); return; } catch { /* sem "move": copia e apaga */ }
  }
  const novo = await lixeira.getFileHandle(nome, { create: true });
  const w = await novo.createWritable();
  await w.write(await n.handle.getFile());
  await w.close();
  await n.dir.removeEntry(n.nome);
}

async function excluir(lista) {
  if (!lista.length) return;
  const um = lista.length === 1;
  const sim = await perguntar({
    titulo: um ? 'Excluir esta nota?' : `Excluir ${lista.length} notas?`,
    texto: `${um ? `<b>${esc(lista[0].nome)}</b> vai` : `As <b>${lista.length}</b> notas vão`} para a pasta <b>${LIXEIRA}</b>, dentro de <b>${esc(pasta.name)}</b>. Se precisar, é só tirar de lá.`,
    sim: um ? 'Excluir nota' : `Excluir ${lista.length} notas`,
  });
  if (!sim) return;
  try {
    if ((await pasta.requestPermission({ mode: 'readwrite' })) !== 'granted') {
      Efeitos.toast('Sem permissão para mexer na pasta, não excluí nada.', { icone: ic('alerta'), tipo: 'alerta' });
      return;
    }
  } catch { Efeitos.toast('O navegador não liberou mexer na pasta.', { icone: ic('alerta'), tipo: 'alerta' }); return; }
  // os tickets na tela voam até o Helpy antes de sumir
  const elementos = lista.map((n) => elPalco.querySelector(`.nf-ver .tk, [data-nf="${n.id}"] .tkp, tr[data-ver-nf="${n.id}"]`)).filter(Boolean);
  const lixo = escritorio.jogarNoLixo(elementos, um ? (lista[0].nf ? `NF ${lista[0].nf}` : 'NF') : `${lista.length} notas`);
  let feitos = 0;
  try {
    const lixeira = await pasta.getDirectoryHandle(LIXEIRA, { create: true });
    for (const n of lista) {
      try { await moverParaLixeira(n, lixeira); feitos += 1; marcados.delete(n.chave); } catch (erro) { console.warn('Não excluiu', n.nome, erro); }
    }
  } catch (erro) { console.warn(erro); }
  await lixo;
  if (vendo && lista.some((n) => n.chave === vendo)) vendo = null;
  assinatura = '';
  await ler();
  if (!feitos) { Efeitos.toast('Não consegui excluir. O arquivo está aberto em outro programa?', { icone: ic('alerta'), tipo: 'alerta' }); return; }
  helpy.limpar();
  helpy.dizer(`<p>Joguei na lixeira! 🗑️ ${feitos > 1 ? `As <strong>${feitos}</strong> notas foram` : 'A nota foi'} pra pasta <strong>${LIXEIRA}</strong>.</p><p>Se precisar de volta, é só tirar de lá 😉</p>`, { humor: 'piscando', atraso: 150 });
  if (feitos < lista.length) Efeitos.toast(lista.length - feitos > 1 ? `${lista.length - feitos} notas não saíram: estão abertas em outro programa?` : '1 nota não saiu: está aberta em outro programa?', { icone: ic('alerta'), tipo: 'alerta' });
}

/* ---------- Cliques ---------- */
const porId = (id) => notas.find((n) => n.id === Number(id)) || null;

elPalco.addEventListener('click', (e) => {
  const b = e.target.closest('[data-pasta]');
  if (b) { ({ criar: criarPasta, procurar: procurarPasta, permitir })[b.dataset.pasta](); return; }
  if (e.target.closest('.tkp-caixa, .email-caixa')) return;   // a caixinha marca (veja "change")
  const t = e.target.closest('[data-ver-nf]');
  const n = t && porId(t.dataset.verNf);
  if (n) { vendo = n.chave; renderizar(); elPalco.scrollTop = 0; }
});
elPalco.addEventListener('keydown', (e) => {
  const tr = e.target.closest?.('tr[data-ver-nf]');
  if (tr && e.key === 'Enter') tr.click();
});
elPalco.addEventListener('change', (e) => {
  const todos = e.target.closest('[data-marcar-todos-nf]');
  if (todos) {
    filtradas().forEach((n) => (todos.checked ? marcados.add(n.chave) : marcados.delete(n.chave)));
    renderizar();
    return;
  }
  const caixa = e.target.closest('[data-marcar-nf]');
  const n = caixa && porId(caixa.dataset.marcarNf);
  if (!n) return;
  if (caixa.checked) marcados.add(n.chave); else marcados.delete(n.chave);
  caixa.closest('.tkp-item, tr')?.classList.toggle('marcado', caixa.checked);
  desenharBarra();
});

elAcao.addEventListener('click', (e) => {
  const alvo = (s) => e.target.closest(s);
  const n = vendo ? notaDe(vendo) : null;
  if (alvo('[data-voltar-nf]')) { vendo = null; renderizar(); return; }
  if (alvo('[data-visao-nf]')) {
    visao = alvo('[data-visao-nf]').dataset.visaoNf;
    salvarPreferencia(CHAVE_VISAO, visao);
    renderizar();
    return;
  }
  if (alvo('[data-baixar-nf]')) { baixarLista(alvo('[data-baixar-nf]')); return; }
  if (alvo('[data-ler-nf]')) {
    assinatura = '';
    ler().then(() => Efeitos.toast(`Li a pasta de novo: ${notas.length} nota${notas.length === 1 ? '' : 's'}.`, { icone: ic('check'), tipo: 'sucesso' }));
    return;
  }
  if (alvo('[data-trocar-pasta]')) { procurarPasta(); return; }
  if (alvo('[data-excluir-marcados-nf]')) {
    const lista = notas.filter((x) => marcados.has(x.chave));
    if (!lista.length) { helpy.dizer('Marca a caixinha de uma nota pra eu jogar na lixeira 🗑️', { humor: 'piscando', atraso: 150 }); return; }
    excluir(lista);
    return;
  }
  if (!n) return;
  if (alvo('[data-nf-abrir]')) abrirPdf(n);
  else if (alvo('[data-nf-imprimir]')) imprimirPdf(n);
  else if (alvo('[data-nf-etiqueta]')) imprimirEtiqueta(n);
  else if (alvo('[data-nf-foto]')) baixarFoto(alvo('[data-nf-foto]'), n);
  else if (alvo('[data-nf-excluir]')) excluir([n]);
});

// a pasta é lida de novo a cada 10 s (e ao voltar para a aba): nota nova vira ticket sozinha
const ocupado = () => document.hidden || imprimindoEtiqueta || !!document.querySelector('dialog[open]') || !!document.querySelector('.menu-baixar');
setInterval(() => { if (!ocupado()) ler({ silencioso: true }); }, 10000);
document.addEventListener('visibilitychange', () => { if (!ocupado()) ler({ silencioso: true }); });

/* ---------- Começo ---------- */
async function iniciar() {
  Sessao.montarMenu(usuario);
  const r = await API.clientes();
  clientes = r.ok ? r.dados : [];
  pasta = suportado ? await Guarda.ler() : null;
  estadoAtual = await estado();
  if (estadoAtual === 'ok') await ler(); else renderizar();
  const oi = `<p>${helpy.oi(apelido)}</p>`;
  if (estadoAtual === 'sem-suporte') {
    helpy.dizer(`${oi}<p>Esse navegador não me deixa ler pastas do computador 😕 Abre o M-Utility no <strong>Chrome</strong> ou no <strong>Edge</strong> que eu consigo!</p>`, { humor: 'triste' });
  } else if (estadoAtual === 'sem-pasta') {
    helpy.dizer(`${oi}<p>Pra eu montar os tickets das notas fiscais, preciso de uma pasta com os PDFs 📂</p><p>Quer que eu crie a pasta <strong>${NOME_PASTA}</strong> na sua Área de Trabalho?</p>`, {
      humor: 'acenando', layout: 'coluna',
      acoes: [
        { rotulo: `${ic('mais')} Pode criar!`, destaque: true, fn: () => criarPasta() },
        { rotulo: `${ic('pastas')} Já tenho uma pasta`, fn: () => procurarPasta() },
      ],
    });
  } else if (estadoAtual === 'permitir') {
    helpy.dizer(`${oi}<p>O navegador pediu pra liberar a pasta <strong>${esc(pasta.name)}</strong> de novo 🔐 É só um clique!</p>`, {
      humor: 'piscando', acoes: [{ rotulo: `${ic('check')} Permitir acesso`, destaque: true, fn: () => permitir() }],
    });
  } else {
    helpy.dizer(`${oi}<p>Tem <strong>${notas.length}</strong> nota${notas.length === 1 ? '' : 's'} na pasta <strong>${esc(pasta.name)}</strong> 📄 Eu leio o que tá escrito dentro de cada nota, então pesquisa pela NF, destinatário, cidade, rastreio ou pedido que eu acho pra você 😉</p>`, { humor: 'feliz' });
  }
}

if (usuario) iniciar();
