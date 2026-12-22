/* =========================================================
   pagina-inicial.js — Página inicial (a casinha do trilho)
   A primeira tela depois do login: o "oi" do dia e TODOS os módulos
   que o crachá vê, em cartões grandes para clicar (os mesmos do
   trilho lateral: js/navegacao.js › Navegacao.modulos).
   Também mostra o resumo do dia: lembretes e o Desafio da Água.
   ========================================================= */

const usuario = Sessao.exigir(['usuario', 'admin', 'suporte'], { funcao: null });
const esc = TicketUI.esc;
const elArea = document.getElementById('areaInicio');

document.getElementById('helpyAvatar').outerHTML = Helpy.avatar('acenando');
const helpy = new Helpy(document.getElementById('helpyRaiz'), document.getElementById('helpyFeed'), { balao: true });
const apelido = usuario ? esc(Helpy.apelido(usuario.nome)) : '';
if (usuario) helpy.viver({ nome: apelido, id: usuario.id });
Escritorio.montar();

/** A cor de cada módulo (o quadradinho do ícone). */
const CORES = {
  'ambiente-virtual.html': '#6B4FA0',
  'controle-nc.html': '#5E7A2E', 'historico.html': '#8A6A2E', 'emails.html': '#3F6FA8', 'estatisticas.html': '#7A4FA8',
  'localizador-awb.html': '#2F8A7A', 'controle-nf.html': '#B5542E', 'crossdocking.html': '#A8842E', 'localizador-cep.html': '#2E6FA8', 'lembretes.html': '#C4452C',
  'clientes.html': '#4E6B8A', 'criar-conta.html': '#6B5530', 'localizar.html': '#3E7A4E', 'console.html': '#2B3322', 'auditoria.html': '#7A3B5E',
};

function cartao(m, i) {
  return `
    <a class="pi-card" href="${m.href}" style="--cor:${CORES[m.href] || '#5E7A2E'}; --i:${i}">
      <span class="pi-ico"><i class="ic ic-${m.ic}" aria-hidden="true"></i></span>
      <span class="pi-txt"><strong>${esc(m.rotulo)}</strong><small>${esc(m.desc)}</small></span>
      <span class="pi-seta" aria-hidden="true">→</span>
    </a>`;
}

/** O cartão do Desafio da Água (abre o jogo aqui mesmo). */
function cartaoAgua(i) {
  const r = helpy.agua?.resumo?.();
  if (!r) return '';
  return `
    <button type="button" class="pi-card pi-card-agua" data-abrir-agua style="--cor:#2F7FC0; --i:${i}">
      <span class="pi-ico"><i class="ic ic-gota" aria-hidden="true"></i></span>
      <span class="pi-txt"><strong>Desafio da Água</strong>
        <small>${r.metaHoje ? 'Meta de hoje batida ✅' : `${r.agua} de ${r.meta} hoje`} · ${esc(r.medalha)} · ${r.pontos} MC</small></span>
      <span class="pi-seta" aria-hidden="true">→</span>
    </button>`;
}

let lembretes = [];
function resumo() {
  const abertos = lembretes.filter((l) => !l.feito).sort((a, b) => String(a.quando).localeCompare(String(b.quando)));
  const passaram = abertos.filter((l) => new Date(l.quando).getTime() <= Date.now()).length;
  const prox = abertos.find((l) => new Date(l.quando).getTime() > Date.now());
  const L = window.Lembretes;
  const partes = [];
  if (prox && L) partes.push(`próximo ${esc(L.quandoTxt(prox.quando))}`);
  if (passaram) partes.push(`<b>${passaram}</b> ${passaram > 1 ? 'já passaram' : 'já passou'}`);
  return `
    <a class="pi-chip" href="lembretes.html"><i class="ic ic-sino" aria-hidden="true"></i>
      ${abertos.length ? `<span><b>${abertos.length}</b> lembrete${abertos.length > 1 ? 's' : ''}${partes.length ? ` · ${partes.join(' · ')}` : ''}</span>` : '<span>Nenhum lembrete marcado</span>'}</a>`;
}

function desenhar() {
  if (!usuario) return;
  const grupos = Navegacao.modulos(usuario);
  const hoje = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const base = Sessao.base();
  let i = 0;
  elArea.innerHTML = `
    <header class="pi-ola">
      <div class="pi-ola-txt">
        <small>${esc(hoje)}${base ? ` · ${esc(base.sigla)}` : ''}</small>
        <h3>${Helpy.saudacao()}, ${esc(usuario.nome.split(' ')[0])}! 👋</h3>
        <p>Escolhe um módulo pra começar. Eles também ficam no trilho da esquerda.</p>
      </div>
      <div class="pi-resumo">${resumo()}</div>
    </header>
    ${Sessao.semAmbiente(usuario) ? '' : `<div class="pi-grade pi-topo">${cartao(Navegacao.AMBIENTE, i++)}</div>`}
    ${grupos.map((g) => `
      <section class="pi-grupo" aria-label="${esc(g.titulo)}">
        <h4>${esc(g.titulo)}</h4>
        <div class="pi-grade">
          ${g.itens.map((m) => cartao(m, i++)).join('')}
          ${g.id === 'pessoal' ? cartaoAgua(i++) : ''}
        </div>
      </section>`).join('')}`;
}

elArea.addEventListener('click', (e) => {
  if (e.target.closest('[data-abrir-agua]')) helpy.agua?.abrirTela();
});
// o jogo da água mexe nos goles: o cartão acompanha
window.addEventListener('mutility:agua', () => desenhar());

async function iniciar() {
  Sessao.montarMenu(usuario);
  desenhar();
  const r = await API.lembretes();
  lembretes = r.ok ? r.dados : [];
  desenhar();
  if (location.hash === '#agua') {   // veio do bebedouro do Ambiente Virtual
    history.replaceState(null, '', location.pathname);
    if (helpy.agua?.abrirTela) { helpy.agua.abrirTela(); return; }
  }
  helpy.dizer(`<p>${helpy.oi(apelido)}</p><p>Essa é a sua <strong>Página inicial</strong> 🏠 Todos os módulos estão aqui, é só clicar!</p>`, { humor: 'acenando' });
}

if (usuario) iniciar();
