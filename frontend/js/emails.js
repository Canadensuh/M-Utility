/* =========================================================
   emails.js — página Enviar E-mail
   Esquerda: a caixa de entrada, com a carta de cada cliente que tem
   tickets em "Enviar e-mail" e as de cobrança (js/carta.js).
   Centro: a mesa, onde a carta puxada abre. Direita: o Helpy.
   ========================================================= */

const usuario = Sessao.exigir(['usuario', 'admin']);
const esc = TicketUI.esc;
const elCaixa = document.getElementById('caixaCartas');
const elPainel = document.getElementById('painelEmail');
const elArea = document.getElementById('areaEmail');
const elOffline = document.getElementById('avisoOffline');

document.getElementById('helpyAvatar').outerHTML = Helpy.avatar('acenando');
const helpy = new Helpy(document.getElementById('helpyRaiz'), document.getElementById('helpyFeed'), { balao: true });
if (usuario) helpy.viver({ nome: esc(Helpy.apelido(usuario.nome)), id: usuario.id });
const escritorio = Escritorio.montar();

let volumes = [];
// Score do setor NC na lateral (js/placar.js)
const placar = Placar.montar({ volumes: () => volumes });
const marcados = new Set();
let falou = false;

const paraEmail = () => volumes.filter((v) => v.status === 'enviar-email' && !Catalogo.saiu(v));
const diasTexto = (d) => (d ? `${d} dia${d > 1 ? 's' : ''}` : 'hoje');

/** Os clientes de cada carta: normal e + Volumes = quem tem e-mail para enviar; Cobrando = quem tem Sem integração no setor. */
function grupos(tipo = 'normal') {
  if (tipo === 'cobrando') return Email.porCliente(Email.paraCobrar(volumes));
  return Email.porCliente(paraEmail()).map((g) => ({ ...g, antigo: Math.max(...g.lista.map((v) => Catalogo.dias(v))) }))
    .map((g) => ({ ...g, info: diasTexto(g.antigo) }))
    .sort((a, b) => b.antigo - a.antigo || b.lista.length - a.lista.length || a.nome.localeCompare(b.nome));
}

const carta = new CartaEmail({
  caixa: () => elCaixa,
  painel: () => elPainel,
  grupos,
  marcados,
  paraMarcar: (l) => l,
  vazio: () => `<div class="mesa-vazia mesa-vazia-centro"><span class="mesa-vazia-ico">${ic('envelope')}</span>
      <strong>Nenhum e-mail pendente</strong>
      <a class="btn btn-primary" href="controle-nc.html">${ic('pacote')} Ir para o Controle NC</a></div>`,
  abriu: (tipo, g) => {
    try { history.replaceState(null, '', location.pathname + (tipo === 'normal' && g ? `?cliente=${encodeURIComponent(g.chave)}` : '')); } catch { /* só lembra o cliente no endereço */ }
  },
  dizer: (html) => { helpy.limpar(); helpy.dizer(html, { humor: 'feliz', atraso: 150 }); },
  enviado: marcarEnviados,
});

function renderizar() {
  if (carta.chave != null && !carta.grupo()) carta.zerar();   // o cliente da carta aberta saiu da lista
  carta.desenhar();
}

elPainel.addEventListener('change', (e) => carta.aoMudar(e));
elArea.addEventListener('click', (e) => carta.aoClicar(e));
carta.ligarArrastar(elArea);

async function marcarEnviados(lista, grupo) {
  const nome = grupo.nome;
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
  carta.guardar();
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
    <p>Puxa a carta da <strong>${esc(gs[0].nome)}</strong> pra mesa, é a mais antiga 📬</p>`, { humor: 'acenando' });
}

if (usuario) {
  Sessao.montarMenu(usuario);
  carregar().then(() => {
    const pedido = new URLSearchParams(location.search).get('cliente');
    if (pedido) carta.abrir('normal', pedido, { animar: false }); else renderizar();
    boasVindas();
  });
  addEventListener('storage', (e) => { if (e.key === Banco.CHAVE) carregar().then(renderizar); });
}
