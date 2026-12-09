/* =========================================================
   meus-lembretes.js — página Meus lembretes
   Os lembretes marcados com o Helpy (um clique nele), cada um num
   ticket igual aos da página inicial. Abas: Próximos · Feitos · Todos.
   Clicar no ticket (ou no lápis) muda o lembrete pelo Helpy;
   ✓ marca como feito e o X apaga.
   ========================================================= */

const usuario = Sessao.exigir(['usuario', 'admin', 'suporte'], { funcao: null });
const esc = TicketUI.esc;
const elBarra = document.getElementById('barraLembretes');
const elArea = document.getElementById('areaLembretes');
const elOffline = document.getElementById('avisoOffline');

document.getElementById('helpyAvatar').outerHTML = Helpy.avatar('acenando');
const helpy = new Helpy(document.getElementById('helpyRaiz'), document.getElementById('helpyFeed'), { balao: true });
if (usuario) helpy.viver({ nome: esc(Helpy.apelido(usuario.nome)), id: usuario.id });
const escritorio = Escritorio.montar();

const L = Lembretes;
const ABAS = [
  { id: 'proximos', rotulo: 'Próximos', ic: 'sino' },
  { id: 'feitos', rotulo: 'Feitos', ic: 'check' },
  { id: 'todos', rotulo: 'Todos', ic: 'documento' },
];
const CHAVE_ABA = 'mutility-lembretes-aba';
let aba = ABAS.some((a) => a.id === API.lerPreferencia(CHAVE_ABA)) ? API.lerPreferencia(CHAVE_ABA) : 'proximos';
let lista = [];

const passou = (l) => new Date(l.quando).getTime() <= Date.now();
const daAba = (id) => {
  if (id === 'feitos') return lista.filter((l) => l.feito).sort((a, b) => String(b.feito_em || b.quando).localeCompare(String(a.feito_em || a.quando)));
  if (id === 'proximos') return lista.filter((l) => !l.feito);   // os que passaram (e não foram feitos) ficam no topo
  return lista;
};

function barra() {
  elBarra.innerHTML = `
    <div class="lb-abas" role="tablist" aria-label="Lembretes">
      ${ABAS.map((a) => `<button type="button" class="btn btn-sm ${aba === a.id ? 'ativo' : ''}" role="tab" aria-selected="${aba === a.id}" data-aba="${a.id}">${ic(a.ic)} ${a.rotulo}<span class="lb-conta">${daAba(a.id).length}</span></button>`).join('')}
    </div>
    <button type="button" class="btn btn-primary" data-novo>${ic('mais')} Novo lembrete</button>`;
}

function etiqueta(l) {
  if (l.feito) return 'Feito';
  if (passou(l)) return 'Passou';
  const n = L.diasDeHoje(l.quando);
  return `${n === 0 ? 'Hoje' : n === 1 ? 'Amanhã' : L.diaTxt(l.quando)} · ${L.horaTxt(l.quando)}`;
}

function ticket(l, i) {
  const atrasado = !l.feito && passou(l);
  const cor = atrasado ? '#C4452C' : L.CORES[i % L.CORES.length];
  const giro = ((i * 37) % 5 - 2) * .4;
  const quando = `${L.quandoTxt(l.quando).replace(/^./, (c) => c.toUpperCase())}`;
  const info = l.feito ? `Feito ✓ · era ${L.quandoTxt(l.quando)}`
    : atrasado ? `<b>Passou:</b> era ${L.quandoTxt(l.quando)}${l.avisado_em ? ' (eu avisei 😉)' : ''}`
      : `<b>${quando}</b> · ${L.faltaTxt(l.quando)}`;
  return `
    <article class="lb-tk ${l.feito ? 'feito' : ''} ${atrasado ? 'atrasado' : ''}" style="--cor:${cor};--rot:${giro}deg;--i:${i}" data-id="${esc(l.id)}">
      <header class="lb-cab"><b>#${String(i + 1).padStart(2, '0')}</b><span class="lb-tag">${esc(etiqueta(l))}</span></header>
      <div class="lb-corpo" role="button" tabindex="0" data-editar title="Mudar o lembrete">
        <span class="lb-ico">${ic(l.feito ? 'check' : atrasado ? 'alerta' : 'sino')}</span>
        <h3>${esc(l.texto)}</h3>
        <p>${info}</p>
      </div>
      <div class="lb-picote"></div>
      <footer class="lb-pe">
        <span class="lb-pe-acoes">
          <button type="button" class="btn key--icon" data-editar title="Mudar o lembrete" aria-label="Mudar o lembrete">${ic('caneta')}</button>
          <button type="button" class="btn key--icon ${l.feito ? '' : 'btn-primary'}" data-feito title="${l.feito ? 'Voltar para os próximos' : 'Marcar como feito'}" aria-label="${l.feito ? 'Desmarcar feito' : 'Marcar como feito'}">${ic(l.feito ? 'atualizar' : 'check')}</button>
          <button type="button" class="btn key--icon key--red" data-apagar title="Apagar o lembrete" aria-label="Apagar o lembrete">${ic('x')}</button>
        </span>
        <span class="lb-barras" aria-hidden="true"></span>
      </footer>
    </article>`;
}

function vazio() {
  const textos = {
    proximos: ['Nenhum lembrete marcado', 'Me clica uma vez (ou em Novo lembrete) que eu anoto e te aviso na hora 😉'],
    feitos: ['Nada feito ainda', 'Quando você marcar um lembrete como feito, ele aparece aqui.'],
    todos: ['Nenhum lembrete por aqui', 'Me clica uma vez (ou em Novo lembrete) que eu anoto e te aviso na hora 😉'],
  }[aba];
  return `<div class="mesa-vazia lb-vazio">
      <span class="mesa-vazia-ico">${ic('sino')}</span>
      <strong>${textos[0]}</strong><span>${textos[1]}</span>
      ${aba !== 'feitos' ? `<button type="button" class="btn btn-primary btn-lg" data-novo>${ic('mais')} Novo lembrete</button>` : ''}
    </div>`;
}

function desenhar() {
  barra();
  const itens = daAba(aba);
  elArea.innerHTML = itens.length ? `<div class="lb-tickets">${itens.map(ticket).join('')}</div>` : vazio();
}

async function carregar() {
  const r = await API.lembretes();
  if (!r.ok) { if (r.status === 401) Sessao.sair('expirou'); else elOffline.hidden = false; return; }
  elOffline.hidden = true;
  lista = r.dados;
  desenhar();
}

const doId = (id) => lista.find((l) => l.id === id);

async function marcarFeito(l, el) {
  const r = await API.concluirLembrete(l.id, !l.feito);
  if (!r.ok) { Efeitos.toast(esc(r.dados?.erro || 'Não deu certo.'), { tipo: 'alerta', icone: ic('alerta') }); return; }
  if (!l.feito) Helpy.som('feliz');
  if (aba !== 'todos') { el?.classList.add('saindo'); await new Promise((ok) => setTimeout(ok, 300)); }
  helpy.dizer(l.feito ? 'Voltou pros próximos! 🔔 Se a hora já passou, muda o horário que eu te aviso de novo.' : Helpy.sortear(['Boa! ✅ Riscado da lista.', 'Mandou bem! ✅ Um a menos 😎']), { humor: l.feito ? 'piscando' : 'comemorando', atraso: 150, som: '' });
  L.avisar('concluiu');
}

function apagar(l, el) {
  helpy.calar();
  helpy.dizer(`<p>Apagar esse lembrete? 🗑️</p><p class="hq-nota">📝 ${esc(l.texto)}</p>`, {
    humor: 'pensando', atraso: 120, layout: 'lado',
    acoes: [
      { rotulo: 'Não', fn: () => helpy.dizer('Ufa, deixei quietinho 😅', { humor: 'feliz', atraso: 150, som: '' }) },
      { rotulo: `${ic('x')} Apagar`, destaque: true, som: '', fn: async () => {
        const r = await API.excluirLembrete(l.id);
        if (!r.ok) { helpy.dizer(esc(r.dados?.erro || 'Não consegui apagar.'), { tipo: 'alerta', humor: 'triste', atraso: 150 }); return; }
        await escritorioLixo(el);
        helpy.dizer('Apaguei! 🗑️', { humor: 'feliz', atraso: 150, som: '' });
        L.avisar('apagou');
      } },
    ],
  });
}
async function escritorioLixo(el) {
  try { await escritorio?.jogarNoLixo?.([el], "lembrete"); } catch { /* sem animação */ }
  await new Promise((ok) => setTimeout(ok, 200));
}

elBarra.addEventListener('click', (e) => {
  const b = e.target.closest('[data-aba]');
  if (b) { aba = b.dataset.aba; API.salvarPreferencia(CHAVE_ABA, aba); desenhar(); return; }
  if (e.target.closest('[data-novo]')) L.escrever();
});
elArea.addEventListener('click', (e) => {
  if (e.target.closest('[data-novo]')) { L.escrever(); return; }
  const tk = e.target.closest('.lb-tk');
  const l = tk && doId(tk.dataset.id);
  if (!l) return;
  if (e.target.closest('[data-feito]')) { marcarFeito(l, tk); return; }
  if (e.target.closest('[data-apagar]')) { apagar(l, tk); return; }
  if (e.target.closest('[data-editar]')) L.escrever({ id: l.id, texto: l.texto, quando: passou(l) ? null : l.quando });
});
elArea.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.lb-corpo')) { e.preventDefault(); e.target.click(); }
});

if (usuario) {
  Sessao.montarMenu(usuario);
  carregar().then(() => {
    const prox = lista.filter((l) => !l.feito && !passou(l));
    helpy.dizer(`<p>${helpy.oi(esc(Helpy.apelido(usuario.nome)))}</p>${prox.length
      ? `<p>Você tem <strong>${prox.length}</strong> lembrete${prox.length > 1 ? 's' : ''} marcado${prox.length > 1 ? 's' : ''} 📌 O próximo é <strong>${L.quandoTxt(prox[0].quando)}</strong>.</p>`
      : '<p>Aqui ficam os seus lembretes 📌 Me clica uma vez que eu anoto um pra você!</p>'}`, { humor: 'acenando', som: '' });
  });
  // mudou (aqui, em outra aba ou em outro computador): desenha de novo
  window.addEventListener('mutility:lembretes', () => carregar());
  window.addEventListener('mutility:nuvem', () => carregar());
  addEventListener('storage', (e) => { if (e.key === Banco.CHAVE) carregar(); });
  setInterval(() => { if (!document.hidden) desenhar(); }, 30000);   // "daqui a 25 min" vai mudando
}
