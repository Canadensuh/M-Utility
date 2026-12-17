/* =========================================================
   emails.js — página Enviar E-mail
   Esquerda: os clientes com tickets em "Enviar e-mail".
   Centro: a carta do cliente escolhido (js/carta.js), com a bandeja
   dos 3 tipos de carta e os passos em cima.
   Direita: o Helpy guiando cada passo.
   ========================================================= */

const usuario = Sessao.exigir(['usuario', 'admin']);
const esc = TicketUI.esc;
const elLista = document.getElementById('listaClientes');
const elPainel = document.getElementById('painelEmail');
const elArea = document.getElementById('areaEmail');
const elPassos = document.getElementById('passosEmail');
const elOffline = document.getElementById('avisoOffline');

document.getElementById('helpyAvatar').outerHTML = Helpy.avatar('acenando');
const helpy = new Helpy(document.getElementById('helpyRaiz'), document.getElementById('helpyFeed'), { balao: true });
if (usuario) helpy.viver({ nome: esc(Helpy.apelido(usuario.nome)), id: usuario.id });
const escritorio = Escritorio.montar();

let volumes = [];
// Score do setor NC na lateral (js/placar.js)
const placar = Placar.montar({ volumes: () => volumes });
let cliente = new URLSearchParams(location.search).get('cliente');   // nome aberto
const marcados = new Set();
let falou = false;

const paraEmail = () => volumes.filter((v) => v.status === 'enviar-email' && !Catalogo.saiu(v));
const nomeCliente = (v) => v.cliente_nome || 'Sem cliente';
const doCliente = () => paraEmail().filter((v) => nomeCliente(v) === cliente).sort((a, b) => (a.ciclo || '').localeCompare(b.ciclo || '') || (a.id_ciclo ?? a.numero) - (b.id_ciclo ?? b.numero));
const diasTexto = (d) => (d ? `há ${d} dia${d > 1 ? 's' : ''}` : 'hoje');

function grupos() {
  const g = new Map();
  paraEmail().forEach((v) => {
    const k = nomeCliente(v);
    if (!g.has(k)) g.set(k, { nome: k, cor: v.cliente_cor || '#A39A7C', cnpj: v.cnpj || '', lista: [] });
    g.get(k).lista.push(v);
  });
  return [...g.values()].map((x) => ({ ...x, antigo: Math.max(...x.lista.map((v) => Catalogo.dias(v))) }))
    .sort((a, b) => b.antigo - a.antigo || b.lista.length - a.lista.length || a.nome.localeCompare(b.nome));
}

function abrir(nome, { falar = true } = {}) {
  const mudou = nome !== cliente;
  cliente = nome;
  if (mudou || !marcados.size) { marcados.clear(); carta.zerar(); if (nome) doCliente().forEach((v) => marcados.add(v.numero)); }
  try { history.replaceState(null, '', location.pathname + (nome ? `?cliente=${encodeURIComponent(nome)}` : '')); } catch { /* só lembra o cliente no endereço */ }
  renderizar();
  if (falar && mudou && nome) {
    const n = doCliente().length;
    helpy.limpar();
    helpy.dizer(`<p><strong>${esc(nome)}</strong>: ${n} ticket${n > 1 ? 's' : ''} para avisar.</p>`, { humor: 'feliz', atraso: 200 });
  }
}

function lista(gs) {
  elLista.innerHTML = `
    <h3 class="email-titulo">Clientes <span class="contador">${gs.length}</span></h3>
    <div class="email-lista-rola">${gs.map((x, i) => `
      <button type="button" class="email-item ${x.nome === cliente ? 'ativo' : ''}" data-cliente="${encodeURIComponent(x.nome)}" style="--cor:${x.cor}; --cor-tinta:${Catalogo.tintaPara(x.cor)}; --i:${i}" ${x.nome === cliente ? 'aria-current="true"' : ''}>
        <span class="email-item-cor" aria-hidden="true"></span>
        <span class="email-item-txt"><strong title="${esc(x.nome)}">${esc(x.nome)}</strong><small>${ic('relogio')} ${diasTexto(x.antigo)}</small></span>
        <span class="email-item-qtd">${x.lista.length}</span>
      </button>`).join('')}</div>`;
}

const carta = new CartaEmail({
  topo: () => elPassos,
  painel: () => elPainel,
  lista: doCliente,
  marcados,
  paraMarcar: (l) => l,
  rotulo: () => cliente || '',
  cabeca: (tipo) => {
    const g = tipo === 'cobrando' ? null : grupos().find((x) => x.nome === cliente);
    return g ? `<b class="cliente-ponto" style="--cor:${g.cor}"></b><h3>${esc(g.nome)}</h3>${g.cnpj ? `<span class="tk-mono">${esc(Catalogo.formatarCnpj(g.cnpj))}</span>` : ''}` : '<h3>Cobrança</h3>';
  },
  vazio: () => `<div class="mesa-vazia mesa-vazia-centro"><span class="mesa-vazia-ico">${ic('envelope')}</span>
      <strong>Nenhum e-mail pendente</strong>
      <a class="btn btn-primary" href="controle-nc.html">${ic('pacote')} Ir para o Controle NC</a></div>`,
  // a cobrança não é de um cliente da lista: a folha fica sozinha
  mudou: (tipo) => elArea.classList.toggle('vazio', tipo === 'cobrando' || !grupos().length),
  dizer: (html) => { helpy.limpar(); helpy.dizer(html, { humor: 'feliz', atraso: 150 }); },
  enviado: marcarEnviados,
});

function renderizar() {
  const gs = grupos();
  if (cliente && !gs.some((g) => g.nome === cliente)) { cliente = null; if (carta.tipo !== 'cobrando') carta.zerar(carta.tipo); }
  if (!cliente && gs.length) { cliente = gs[0].nome; marcados.clear(); doCliente().forEach((v) => marcados.add(v.numero)); }
  if (gs.length) lista(gs); else elLista.innerHTML = '';
  carta.desenhar();
}

elLista.addEventListener('click', (e) => {
  const b = e.target.closest('[data-cliente]');
  if (b) abrir(decodeURIComponent(b.dataset.cliente));
});
elPainel.addEventListener('change', (e) => carta.aoMudar(e));
elArea.addEventListener('click', (e) => carta.aoClicar(e));

async function marcarEnviados(lista) {
  const nome = cliente;
  let n = 0;
  const tela = Efeitos.carregando('Marcando como E-mail enviado', `${nome} · 0 de ${lista.length}`);
  try {
    await API.emLote(async () => {
      for (const [i, v] of lista.entries()) {
        tela.passo(i, lista.length, `${nome} · ${i + 1} de ${lista.length}`);
        const { ok } = await API.atualizarVolume(v.numero, { status: 'email-enviado' });
        if (ok) n += 1;
      }
      tela.passo(lista.length, lista.length, 'Salvando no banco online…');
      await API.registrarAcao('Marcou e-mail enviado', nome, lista.map((v) => v.codigo).join(', '));
    });
  } finally { tela.fechar(); }
  Efeitos.toast(`${n} ticket${n > 1 ? 's' : ''} de <b>${esc(nome)}</b> em E-mail enviado.`, { icone: ic('enviar'), tipo: 'sucesso' });
  await carregar();
  cliente = null;
  marcados.clear();
  carta.zerar();
  renderizar();
  const restam = grupos().length;
  helpy.limpar();
  helpy.dizer(restam
    ? `<p>Pronto, <strong>${esc(nome)}</strong> foi avisado.</p><p>${restam > 1 ? 'Faltam' : 'Falta'} <strong>${restam}</strong> cliente${restam > 1 ? 's' : ''}.</p>`
    : '<p>Todos os e-mails foram enviados. Bom trabalho!</p>', { humor: 'comemorando', atraso: 150 });
}

async function carregar() {
  const [r] = await Promise.all([API.volumes(), Email.carregarCadastro()]);
  if (!r.ok) { if (r.status === 401) Sessao.sair('expirou'); else elOffline.hidden = false; return; }
  elOffline.hidden = true;
  volumes = r.dados;
  placar.atualizar();
}

function boasVindas() {
  if (falou) return;
  falou = true;
  const gs = grupos();
  const total = paraEmail().length;
  if (!gs.length) {
    helpy.dizer(`<p>${helpy.oi(esc(Helpy.apelido(usuario.nome)))}</p><p>Nenhum e-mail pendente agora, tá tudo em dia! 🙌</p>`, { humor: 'acenando' });
    return;
  }
  helpy.dizer(`<p>${helpy.oi(esc(Helpy.apelido(usuario.nome)))}</p><p>Tem <strong>${total}</strong> ticket${total > 1 ? 's' : ''} de <strong>${gs.length}</strong> cliente${gs.length > 1 ? 's' : ''} para avisar.</p>
    <p>Comecei por <strong>${esc(cliente)}</strong>, o mais antigo.</p>`, { humor: 'acenando' });
}

if (usuario) {
  Sessao.montarMenu(usuario);
  carregar().then(() => { renderizar(); boasVindas(); });
  addEventListener('storage', (e) => { if (e.key === Banco.CHAVE) carregar().then(renderizar); });
}
