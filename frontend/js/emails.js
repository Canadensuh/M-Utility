/* =========================================================
   emails.js — página Enviar E-mail
   Esquerda: os clientes com tickets em "Enviar e-mail".
   Centro: o cliente escolhido, com a tabela de #ID até STATUS,
   e os passos numa faixa em cima: Criar e-mail · Copiar · Enviado.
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
let passo = 1;          // 1 Criar e-mail · 2 Copiar · 3 Enviado
let falou = false;
let marcando = false;   // gravando "E-mail enviado" (a tela de carregamento está aberta)

const paraEmail = () => volumes.filter((v) => v.status === 'enviar-email' && !Catalogo.saiu(v));
const nomeCliente = (v) => v.cliente_nome || 'Sem cliente';
const doCliente = () => paraEmail().filter((v) => nomeCliente(v) === cliente).sort((a, b) => (a.ciclo || '').localeCompare(b.ciclo || '') || (a.id_ciclo ?? a.numero) - (b.id_ciclo ?? b.numero));
const selecionados = () => doCliente().filter((v) => marcados.has(v.numero));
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
  if (mudou || !marcados.size) { marcados.clear(); passo = 1; if (nome) doCliente().forEach((v) => marcados.add(v.numero)); }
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

function painel(g) {
  elPainel.innerHTML = `
    <header class="email-titulo">
      <b class="cliente-ponto" style="--cor:${g.cor}"></b><h3>${esc(g.nome)}</h3>
      ${g.cnpj ? `<span class="tk-mono">${esc(Catalogo.formatarCnpj(g.cnpj))}</span>` : ''}
      ${Email.botoesCobranca(selecionados())}
      <span class="contador" data-email-conta></span>
    </header>
    <div class="email-tabela-caixa">${Email.tabela(doCliente(), { colunas: Planilha.COLUNAS_EMAIL, marcados })}</div>`;
  atualizarAcoes();
}

function renderizar() {
  const gs = grupos();
  if (cliente && !gs.some((g) => g.nome === cliente)) cliente = null;
  if (!cliente && gs.length) { cliente = gs[0].nome; marcados.clear(); passo = 1; doCliente().forEach((v) => marcados.add(v.numero)); }
  elArea.classList.toggle('vazio', !gs.length);
  if (!gs.length) {
    elLista.innerHTML = '';
    elPassos.innerHTML = '';
    elPainel.innerHTML = `<div class="mesa-vazia mesa-vazia-centro"><span class="mesa-vazia-ico">${ic('envelope')}</span>
      <strong>Nenhum e-mail pendente</strong>
      <span class="mesa-vazia-acoes"><a class="btn btn-primary" href="controle-nc.html">${ic('pacote')} Ir para o Controle NC</a>
      <button type="button" class="btn" data-email-cobrar>${ic('copiar')} Cobrando</button></span></div>`;
    return;
  }
  lista(gs);
  painel(gs.find((x) => x.nome === cliente));
}

function atualizarAcoes() {
  const lista = selecionados();
  elPassos.innerHTML = Email.passos({ lista, passo });
  Email.atualizarCobranca(lista);
  const conta = elPainel.querySelector('[data-email-conta]');
  if (conta) conta.textContent = `${lista.length}/${doCliente().length}`;
}
function irAoPasso(n) { passo = n; atualizarAcoes(); }

elLista.addEventListener('click', (e) => {
  const b = e.target.closest('[data-cliente]');
  if (b) abrir(decodeURIComponent(b.dataset.cliente));
});
elPainel.addEventListener('change', (e) => { if (Email.aoMarcar(e, marcados, doCliente())) atualizarAcoes(); });
elArea.addEventListener('click', async (e) => {
  const ir = e.target.closest('[data-email-passo]');
  if (ir) { irAoPasso(Number(ir.dataset.emailPasso)); return; }
  if (e.target.closest('[data-email-criar]')) {
    const r = Email.criar(selecionados());
    if (!r) return;
    irAoPasso(2);
    helpy.limpar();
    helpy.dizer(Email.falaCriou(r), { humor: 'feliz', atraso: 150 });
    return;
  }
  if (e.target.closest('[data-email-copiar]')) {
    if (await Email.copiar(selecionados(), Planilha.COLUNAS_EMAIL, cliente)) {
      irAoPasso(3);
      helpy.limpar();
      helpy.dizer('Copiado! 📋', { humor: 'feliz', atraso: 150 });
    }
    return;
  }
  const cobrar = e.target.closest('[data-email-cobrar]');
  if (cobrar) {
    const comVolumes = cobrar.dataset.emailCobrar === 'volumes';
    if (await Email.cobrar(selecionados(), comVolumes, Planilha.COLUNAS_EMAIL, cliente || '')) {
      if (comVolumes) irAoPasso(3);
      helpy.limpar();
      helpy.dizer('Cobrança copiada! 📋', { humor: 'feliz', atraso: 150 });
    }
    return;
  }
  const baixar = e.target.closest('[data-email-baixar]');
  if (baixar) {
    const tipo = baixar.dataset.emailBaixar;
    if (await Email.baixar(selecionados(), Planilha.COLUNAS_EMAIL, cliente, tipo)) {
      irAoPasso(3);
      helpy.limpar();
      helpy.dizer(`${tipo === 'imagem' ? 'Imagem baixada' : 'Planilha baixada'}! 📎`, { humor: 'feliz', atraso: 150 });
    }
    return;
  }
  if (e.target.closest('[data-email-enviado]')) {
    if (marcando) return;   // um clique só: o segundo não faz nada enquanto grava
    const lista = selecionados();
    if (!lista.length) return;
    marcando = true;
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
    } finally { tela.fechar(); marcando = false; }
    Efeitos.toast(`${n} ticket${n > 1 ? 's' : ''} de <b>${esc(nome)}</b> em E-mail enviado.`, { icone: ic('enviar'), tipo: 'sucesso' });
    await carregar();
    cliente = null;
    passo = 1;
    marcados.clear();
    renderizar();
    const restam = grupos().length;
    helpy.limpar();
    helpy.dizer(restam
      ? `<p>Pronto, <strong>${esc(nome)}</strong> foi avisado.</p><p>${restam > 1 ? 'Faltam' : 'Falta'} <strong>${restam}</strong> cliente${restam > 1 ? 's' : ''}.</p>`
      : '<p>Todos os e-mails foram enviados. Bom trabalho!</p>', { humor: 'comemorando', atraso: 150 });
  }
});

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
