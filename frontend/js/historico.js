/* =========================================================
   historico.js — Histórico de Tickets (tela inteira)
   Todos os volumes que passaram pelo setor NC, dentro e fora.
   Nada é apagado daqui (a bandeja "Saíram hoje" só esconde da
   mesa). Duas visões: tickets ou tabela (as colunas da planilha),
   e exportação em CSV.
   ========================================================= */

const usuario = Sessao.exigir(['usuario', 'suporte', 'admin']);
const esc = TicketUI.esc;

/* Crachá de SUPORTE: só acompanha (ver como tickets ou tabela, copiar, baixar planilha ou imagem).
   Editar, imprimir, excluir e mexer em pacote não aparecem, e o clique é barrado aqui. */
const SUPORTE = usuario?.perfil === "suporte";
const SO_EQUIPE = "#excluirMarcados, [data-h-excluir], [data-h-imprimir], [data-imprimir], a[href^=\"controle-nc.html#editar\"], [data-pac-imprimir], [data-pac-editar], [data-pac-excluir], [data-pac-excluir-marcados]";
if (SUPORTE) {
  document.body.classList.add("perfil-suporte");
  document.addEventListener("click", (e) => {
    if (!e.target.closest(SO_EQUIPE)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    Efeitos.toast("Este acesso é só para acompanhar os tickets 👀", { icone: ic("olho") });
  }, true);
}

const elLista = document.getElementById('lista');
const elArea = document.getElementById('areaLista');
const elBusca = document.getElementById('busca');
const elSituacao = document.getElementById('filtroSituacao');
const elTipo = document.getElementById('filtroTipo');
const elStatus = document.getElementById('filtroStatus');
const elCliente = document.getElementById('filtroCliente');
const elOffline = document.getElementById('avisoOffline');

const CHAVE_VISAO = 'mutility-historico-visao';
let visao = lerPreferencia(CHAVE_VISAO, 'tickets') === 'tabela' ? 'tabela' : 'tickets';
let todos = [];
const marcados = new Set();     // volumes marcados (caixinha) para excluir

// Filtro vindo de outra tela (ex.: estatisticas.html?situacao=vencido)
const params = new URLSearchParams(location.search);
if (params.get('situacao')) elSituacao.value = params.get('situacao');

async function carregar() {
  const { ok, status, dados } = await API.volumes();
  if (!ok) {
    if (status === 401) Sessao.sair('expirou');
    else mostrarOffline(elOffline);
    return;
  }
  elOffline.hidden = true;
  todos = dados.slice().sort((a, b) => (b.data_saida || b.data_entrada).localeCompare(a.data_saida || a.data_entrada));
  montarFiltros();
  renderizar();
}

function montarFiltros() {
  const manter = (el, html) => { const v = el.value; el.innerHTML = html; el.value = v; };
  manter(elTipo, `<option value="">Todos os tipos</option>${Catalogo.tipos.map((t) => `<option value="${t.id}">${t.titulo}</option>`).join('')}`);
  manter(elStatus, `<option value="">Todos os status</option>${Catalogo.status.map((s) => `<option value="${s.id}">${s.titulo}</option>`).join('')}`);
  manter(elCliente, TicketUI.opcoes(todos.map((v) => v.cliente_nome), 'Todos os clientes'));
}

const comFiltros = () => TicketUI.filtrar(todos, {
  termo: elBusca.value, situacao: elSituacao.value, tipo: elTipo.value, status: elStatus.value, cliente: elCliente.value,
});
// com "Iguais" ligado, a lista (e o que vai para Copiar, Baixar e Marcar todos) são só os repetidos
const filtrados = () => (soIguais ? unicos(gruposIguais(comFiltros())) : comFiltros());

/* ---------- Iguais: tickets com a mesma DANFE ou AWB ----------
   Um pacote conta como um só (as peças dele dividem a mesma nota de propósito):
   só é "igual" quando o valor aparece em dois tickets/pacotes diferentes. */
let soIguais = false;
const elIguais = document.getElementById('verIguais');
const CAMPOS_IGUAIS = [
  { titulo: 'DANFE', valor: (v) => v.chave || v.pedido },
  { titulo: 'AWB', valor: (v) => v.awb },
];
const normalizar = (s) => String(s ?? '').replace(/\s+/g, '').toUpperCase();
const unicos = (grupos) => [...new Map(grupos.flatMap((g) => g.volumes).map((v) => [v.numero, v])).values()];

/** [{ rotulos: [{ titulo, valor }], volumes }], os mais recentes primeiro. */
function gruposIguais(lista) {
  const porMembros = new Map();   // DANFE e AWB com os mesmos tickets viram um grupo só
  for (const campo of CAMPOS_IGUAIS) {
    const mapa = new Map();
    lista.forEach((v) => { const k = normalizar(campo.valor(v)); if (k) (mapa.get(k) || mapa.set(k, []).get(k)).push(v); });
    for (const volumes of mapa.values()) {
      if (new Set(volumes.map((v) => (v.pacote ? `p${v.pacote}` : `t${v.numero}`))).size < 2) continue;
      const chave = volumes.map((v) => v.numero).sort((a, b) => a - b).join(',');
      const g = porMembros.get(chave) || porMembros.set(chave, { rotulos: [], volumes, ordem: lista.indexOf(volumes[0]) }).get(chave);
      g.rotulos.push({ titulo: campo.titulo, valor: String(campo.valor(volumes[0])).trim() });
    }
  }
  return [...porMembros.values()].sort((a, b) => a.ordem - b.ordem);
}

function cabecaIguais(g) {
  return `${ic('copiar')}<span class="iguais-rotulos">${g.rotulos.map((r) => `<span><b>${r.titulo}</b> <code>${esc(r.valor)}</code></span>`).join('')}</span>
    <small>${g.volumes.length} tickets</small>`;
}

elIguais.addEventListener('click', () => {
  soIguais = !soIguais;
  elIguais.classList.toggle('ativo', soIguais);
  elIguais.setAttribute('aria-pressed', String(soIguais));
  renderizar();
});

function vazio() {
  if (soIguais && todos.length) {
    return `<li class="mesa-vazia mesa-vazia-centro"><span class="mesa-vazia-ico">${ic('copiar')}</span>
      <strong>Nenhum ticket repetido</strong>
      <span>Não achei DANFE nem AWB iguais${comFiltros().length < todos.length ? ' com esses filtros' : ''}. Tudo certinho! ✨</span></li>`;
  }
  return `<li class="mesa-vazia mesa-vazia-centro"><span class="mesa-vazia-ico">${ic('arquivo')}</span>
    <strong>${todos.length ? 'Nada encontrado' : 'O histórico está vazio'}</strong>
    <span>${todos.length ? 'Tente outra busca ou limpe os filtros.' : 'Cada volume inserido no Controle NC aparece aqui.'}</span></li>`;
}

function tabela(lista, { conjunto = marcados, attr = "data-marcar", attrTodos = "data-marcar-todos", grupos = null } = {}) {
  const linha = (v) => `
          <tr data-ver="${v.numero}" class="${conjunto.has(v.numero) ? "marcado" : ""} ${Catalogo.prazo(v) === 'vencido' ? 'linha-vencida' : ''}" tabindex="0">
            <td class="col-caixa"><label class="email-caixa caixa-tabela" title="Marcar"><input type="checkbox" ${attr}="${v.numero}" ${conjunto.has(v.numero) ? "checked" : ""} aria-label="Marcar ${esc(v.codigo)}" /></label></td>
            ${Planilha.COLUNAS.map((c, i) => {
              const valor = esc(c.valor(v));
              if (c.titulo === 'STATUS') return `<td><span class="tag ${classeStatus(v.status)}">${valor}</span></td>`;
              if (c.titulo === '#ID') return `<td><b class="cliente-ponto" style="--cor:${v.cliente_cor || '#A39A7C'}"></b> <b>${valor}</b></td>`;
              return `<td class="${i === 4 || c.titulo === 'AWB' ? 'mono' : ''}">${valor || '—'}</td>`;
            }).join('')}${TicketUI.tdCopiar(v)}
          </tr>`;
  const corpo = grupos
    ? grupos.map((g) => `<tr class="linha-iguais"><td colspan="${Planilha.COLUNAS.length + 2}"><div class="iguais-cabeca">${cabecaIguais(g)}</div></td></tr>${g.volumes.map(linha).join('')}`).join('')
    : lista.map(linha).join('');
  return `
    <div class="tabela-rolagem">
      <table class="tabela-papel tabela-mesa tabela-historico">
        <thead><tr><th scope="col" class="col-caixa"><label class="email-caixa caixa-tabela" title="Marcar todos"><input type="checkbox" ${attrTodos} ${lista.length && lista.every((v) => conjunto.has(v.numero)) ? "checked" : ""} aria-label="Marcar todos" /></label></th>${Planilha.COLUNAS.map((c) => `<th scope="col">${c.titulo}</th>`).join('')}${TicketUI.thCopiar}</tr></thead>
        <tbody>${corpo}
        </tbody>
      </table>
    </div>`;
}

function renderizar() {
  // ticket ou pacote aberto: a tela dele no lugar da lista (os filtros somem, como na Minha Mesa)
  if (aberto) {
    const html = telaAberta();
    if (html) {
      elFiltros.style.display = 'none';
      elArea.classList.add('h-aberto');
      elArea.innerHTML = html;
      TicketUI.alinharPicotes(elArea);
      if (window.Anexos) Anexos.preencher(elArea);
      if (aberto.tipo === 'pacote') ligarPacoteAberto();
      return;
    }
    aberto = null;   // não existe mais (excluído): volta para a lista
  }
  elFiltros.style.display = '';
  elArea.classList.remove('h-aberto');
  const grupos = soIguais ? gruposIguais(comFiltros()) : null;
  const lista = grupos ? unicos(grupos) : comFiltros();
  const contador = document.getElementById('contador');
  if (contador) contador.textContent = lista.length;
  document.querySelectorAll('[data-visao]').forEach((b) => {
    const ativo = b.dataset.visao === visao;
    b.classList.toggle('ativo', ativo);
    b.setAttribute('aria-checked', String(ativo));
  });
  elIguais.title = soIguais
    ? `${grupos.length} grupo${grupos.length === 1 ? '' : 's'} com DANFE ou AWB iguais · clique para ver todos de novo`
    : 'Ver só os tickets com a mesma DANFE ou AWB';
  if (visao === 'tabela') {
    elArea.innerHTML = lista.length ? tabela(lista, { grupos }) : `<ul class="lista-tickets desktop-tickets vazia" id="lista">${vazio()}</ul>`;
    atualizarBotaoExcluir();
    return;
  }
  // as peças do mesmo Registro em sequência aparecem juntas, num pacote de tickets
  let i = 0;
  const cartoes = (vs) => TicketUI.agrupar(vs).map((g) => (g.membros
    ? TicketUI.pacote(g.membros, { i: i++, caixa: true, marcado: g.membros.every((m) => marcados.has(m.numero)) })
    : TicketUI.padrao(g.volume, { i: i++, caixa: 'mesa', marcado: marcados.has(g.volume.numero), classe: 'com-caixa' }))).join('');
  elArea.innerHTML = `<ul class="lista-tickets desktop-tickets ${lista.length ? '' : 'vazia'}" id="lista">${
    !lista.length ? vazio()
      : grupos ? grupos.map((g) => `<li class="iguais-cabeca iguais-grupo">${cabecaIguais(g)}</li>${cartoes(g.volumes)}`).join('')
        : cartoes(lista)}</ul>`;
  atualizarBotaoExcluir();
}

[elBusca, elSituacao, elTipo, elStatus, elCliente].forEach((el) => el.addEventListener('input', renderizar));

document.querySelectorAll('[data-visao]').forEach((b) => b.addEventListener('click', () => {
  visao = b.dataset.visao;
  salvarPreferencia(CHAVE_VISAO, visao);
  renderizar();
}));

/* ---------- Ticket ou pacote aberto NA TELA ----------
   O mesmo layout da Minha Mesa (Controle NC): barra com "← Voltar" à esquerda e
   as teclas à direita; o ticket grande com a linha do tempo, ou o pacote com
   Tickets | Tabela, caixinhas, imprimir e excluir. O que for criado na mesa
   deve aparecer igual aqui. */
let aberto = null;          // { tipo: 'ticket', numero, doPacote } | { tipo: 'pacote', id }
let visaoPacote = 'tickets';
const marcadosPac = new Set();
const elFiltros = document.querySelector('.filtros-barra');
const teclaH = (classe, atributos, html) => `<button type="button" class="btn ${classe}" ${atributos}>${html}</button>`;
// fora: só a parte do pacote que já saiu (true) ou só a que continua na mesa (false); sem ela, todos
const membrosDe = (id, fora = aberto?.id === id ? aberto.fora : undefined) => todos
  .filter((v) => v.pacote === id && (fora === undefined || Catalogo.saiu(v) === fora)).sort(TicketUI.ordemNoPacote);

/* ---------- Editar o pacote inteiro e buscar dentro dele (igual à Minha Mesa) ---------- */
let editandoPac = false;
const buscaPac = PacoteEditar.criarBusca(() => { if (aberto?.tipo === 'pacote') PacoteEditar.filtrar(buscaPac, elArea, membrosDe(aberto.id)); });
function ligarPacoteAberto() {
  const membros = membrosDe(aberto.id);
  const vaga = elArea.querySelector('[data-vaga-busca-pacote]');
  if (vaga) {
    const campo = buscaPac.querySelector('input');
    const estava = document.activeElement === campo;
    vaga.replaceWith(buscaPac);
    if (estava) campo.focus();
  }
  PacoteEditar.filtrar(buscaPac, elArea, membros);
  if (!editandoPac) return;
  PacoteEditar.ligar(elArea, membros, {
    aoFechar: () => { editandoPac = false; renderizar(); },
    aoSalvar: async (atualizados, { trocouStatus }) => {
      editandoPac = false;
      const id = aberto.id;
      await carregar();
      // os tickets podem ter mudado de lado (saíram ou voltaram para a mesa): o pacote abre com eles
      const fora = atualizados.every((d) => Catalogo.saiu(d)) ? true : atualizados.every((d) => !Catalogo.saiu(d)) ? false : undefined;
      aberto = { tipo: 'pacote', id, fora };
      renderizar();
      const codigo = TicketUI.codigoPacote(id);
      const st = [...new Set(atualizados.map((d) => d.status_titulo))].join(' / ');
      Efeitos.toast(fora ? `${esc(codigo)} carimbado como <b>${esc(st)}</b>` : `Pacote <b>${esc(codigo)}</b> atualizado (${atualizados.length} tickets)`, { icone: ic(fora ? 'carimbo' : 'check'), tipo: 'sucesso' });
      if (trocouStatus) await PacoteEditar.oferecerEtiqueta(atualizados);
    },
  });
}

function abrir(numero) {
  const doPacote = aberto?.tipo === 'pacote' ? aberto.id : null;
  aberto = { tipo: 'ticket', numero: Number(numero), doPacote, fora: doPacote ? aberto.fora : undefined };
  renderizar();
  elArea.scrollTop = 0;
}
function abrirPacote(id, fora) {
  if (aberto?.id !== id || aberto?.fora !== fora) {
    visaoPacote = "tickets"; marcadosPac.clear();
    // a busca do histórico entra junto no pacote (se achou algo dentro dele)
    const termo = elBusca.value.trim();
    buscaPac.querySelector("input").value = termo && membrosDe(id, fora).some((v) => Busca.volume(v, termo)) ? termo : "";
  }
  editandoPac = false;
  aberto = { tipo: 'pacote', id, fora };
  renderizar();
  elArea.scrollTop = 0;
}
function voltarH() {
  aberto = aberto?.tipo === 'ticket' && aberto.doPacote && membrosDe(aberto.doPacote, aberto.fora).length
    ? { tipo: 'pacote', id: aberto.doPacote, fora: aberto.fora } : null;
  renderizar();
}

/** HTML do ticket/pacote aberto (ou null, se ele não existe mais). */
function telaAberta() {
  const barra = (esq, dir) => `<div class="desktop-acao h-acao"><div class="acao-lado">${esq}</div><div class="acao-lado acao-dir">${dir}</div></div>`;
  if (aberto.tipo === 'ticket') {
    const v = todos.find((x) => x.numero === aberto.numero);
    if (!v) return null;
    const dir = [
      TicketUI.botaoNota(v, 'data-h-nota'),
      teclaH('key--icon', 'data-h-foto title="Baixar a imagem do ticket (PNG)" aria-label="Baixar a imagem do ticket"', ic('download')),
      teclaH('key--icon', 'data-h-imprimir title="Imprimir a etiqueta de novo (status atual)" aria-label="Imprimir a etiqueta de novo"', ic('impressora')),
      `<a class="btn key--icon" href="controle-nc.html#editar-${v.numero}" title="Editar as informações" aria-label="Editar as informações">${ic('caneta')}</a>`,
      teclaH('key--red key--icon', 'data-h-excluir title="Excluir volume" aria-label="Excluir volume"', ic('x')),
    ].join('');
    return `${barra(teclaH('btn-voltar', 'data-h-voltar', `← Voltar para ${aberto.doPacote ? 'o pacote' : 'o histórico'}`), dir)}
      <div class="nc-ver">${TicketUI.grandeDe(v)}
        ${v.historico?.length ? `<details class="nc-tempo-caixa"><summary>${ic('relogio')} Linha do tempo (${v.historico.length})</summary>${TicketUI.linhaDoTempo(v)}</details>` : ''}
      </div>`;
  }
  const membros = membrosDe(aberto.id);
  if (!membros.length) return null;
  for (const n of [...marcadosPac]) if (!membros.some((m) => m.numero === n)) marcadosPac.delete(n);
  const v = membros[0];
  const n = marcadosPac.size;
  const dir = `
    ${editandoPac ? '' : `    <span class="nc-visao" role="radiogroup" aria-label="Forma de ver o pacote">
      ${teclaH(`btn-sm ${visaoPacote === 'tickets' ? 'ativo' : ''}`, `data-pac-visao="tickets" role="radio" aria-checked="${visaoPacote === 'tickets'}"`, `${ic('ticket')} Tickets`)}
      ${teclaH(`btn-sm ${visaoPacote === 'tabela' ? 'ativo' : ''}`, `data-pac-visao="tabela" role="radio" aria-checked="${visaoPacote === 'tabela'}"`, `${ic('documento')} Tabela`)}
    </span>
`}
    ${teclaH('key--icon', 'data-pac-imprimir title="Imprimir de novo a etiqueta do pacote" aria-label="Imprimir de novo a etiqueta do pacote"', ic('impressora'))}
    ${teclaH('key--icon btn-baixar-mesa', `data-pac-baixar title="Baixar o pacote como planilha ou imagem${visaoPacote === 'tickets' ? ' (abre a Tabela)' : ''}" aria-label="Baixar o pacote como planilha ou imagem"`, ic('baixar-planilha'))}
    ${teclaH(`key--icon ${editandoPac ? 'ativo' : ''}`, `data-pac-editar title="Editar o pacote inteiro (status, tipo, local e nota)" aria-label="Editar o pacote inteiro" aria-pressed="${editandoPac}"`, ic('caneta'))}
    ${n
      ? teclaH('key--red btn-excluir-marcados com-marcados', `data-pac-excluir-marcados title="Excluir os tickets marcados" aria-label="Excluir ${n} ticket${n > 1 ? 's' : ''} marcado${n > 1 ? 's' : ''}"`, `${ic('x')}<span class="excluir-qtd">${n}</span>`)
      : teclaH('key--red key--icon', 'data-pac-excluir title="Excluir o pacote (todos os tickets de dentro)" aria-label="Excluir o pacote"', ic('x'))}`;
  const quem = !v.criado_por || v.criado_por === usuario?.nome ? 'você' : esc(Helpy?.apelido ? Helpy.apelido(v.criado_por) : v.criado_por);
  return `${barra(teclaH('btn-voltar', 'data-h-voltar', '← Voltar para o histórico') + (editandoPac ? '' : '<span data-vaga-busca-pacote></span>'), dir)}
    <div class="etapa-cabeca pacote-cabeca">
      <span class="pacote-cabeca-ico">${ic('pacote')}</span>
      <div>
        <h1><span class="acento">${esc(TicketUI.codigoPacote(aberto.id))}</span> · ${membros.length} tickets</h1>
        <p>${esc(v.tipo_titulo)} · ${esc(TicketUI.faixaCodigos(membros))} · registrado por ${quem} em ${esc(TicketUI.dataHoraBr(v.data_entrada))}</p>
        ${TicketUI.clientesDoPacote(membros)}
      </div>
    </div>
    ${editandoPac ? PacoteEditar.html(membros) : visaoPacote === 'tabela'
      ? `<div class="mesa-tabela pacote-tabela">${tabela(membros, { conjunto: marcadosPac, attr: 'data-pac-marcar', attrTodos: 'data-pac-marcar-todos' })}</div>`
      : `<ul class="lista-tickets desktop-tickets pacote-grade">${membros.map((m, i) => TicketUI.padrao(m, { i, giro: ((m.numero * 37) % 5 - 2) * .6, caixa: 'mesa', marcado: marcadosPac.has(m.numero), classe: 'com-caixa' }).replace(/data-marcar="/g, 'data-pac-marcar="')).join('')}</ul>`}`;
}

// Teclas da tela aberta (ticket ou pacote)
elArea.addEventListener('click', async (e) => {
  if (!aberto) return;
  const alvo = (s) => e.target.closest(s);
  if (alvo('[data-h-voltar]')) { voltarH(); return; }
  if (aberto.tipo === 'ticket') {
    const v = todos.find((x) => x.numero === aberto.numero);
    if (!v) return;
    if (alvo('[data-h-nota]')) TicketUI.lerNota(v.nota, v.codigo, v.anexos);
    else if (alvo('[data-h-foto]')) await baixarFoto(v.numero, alvo('[data-h-foto]'), elArea);
    else if (alvo('[data-h-imprimir]')) await imprimirDeNovo(v.numero, alvo('[data-h-imprimir]'));
    else if (alvo('[data-h-excluir]')) confirmarExclusao([v], () => voltarH());
    return;
  }
  const membros = membrosDe(aberto.id);
  if (alvo('[data-pac-editar]')) { editandoPac = !editandoPac; renderizar(); if (editandoPac) setTimeout(() => elArea.querySelector('.pac-editar')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120); }
  else if (alvo('[data-pac-visao]')) { visaoPacote = alvo('[data-pac-visao]').dataset.pacVisao; renderizar(); }
  else if (alvo('[data-pac-baixar]')) {
    // de dentro do pacote: planilha ou imagem (com tickets marcados, vão só eles)
    if (visaoPacote !== 'tabela') { visaoPacote = 'tabela'; renderizar(); }
    const id = aberto.id;
    const codigo = TicketUI.codigoPacote(id);
    const baixar = async (tipo) => {
      const todosM = membrosDe(id);
      const marc = todosM.filter((m) => marcadosPac.has(m.numero));
      const lista = marc.length ? marc : todosM;
      if (!lista.length) { Efeitos.toast('Nada para baixar.', { icone: ic('alerta') }); return; }
      const nome = await Planilha.exportar(tipo, { volumes: lista, prefixo: `mutility-${codigo.toLowerCase().replace(/ +/g, '-')}`, titulo: `M-Utility · ${codigo}`, aba: codigo });
      await API.registrarAcao(tipo === 'imagem' ? 'Baixou o pacote (imagem)' : 'Baixou o pacote (planilha)', codigo, `${lista.length} ticket(s)`);
      Efeitos.toast(`${tipo === 'imagem' ? 'Imagem' : 'Planilha'} do <b>${esc(codigo)}</b> baixada: <b>${esc(nome)}</b> (${lista.length} ticket${lista.length > 1 ? 's' : ''})`, { icone: ic('download'), tipo: 'sucesso' });
    };
    const botao = elArea.querySelector('[data-pac-baixar]');
    if (botao) Planilha.menuBaixar(botao, { planilha: () => baixar('planilha'), imagem: () => baixar('imagem') });
  }
  else if (alvo('[data-pac-imprimir]')) {
    const b = alvo('[data-pac-imprimir]');
    b.disabled = true;
    const r = await Impressao.imprimirPacote(membros).catch((erro) => ({ ok: false, erro: erro.message }));
    b.disabled = false;
    if (r?.ok && r.via !== 'nenhum') Efeitos.toast(`Etiqueta do pacote <b>${esc(TicketUI.codigoPacote(aberto.id))}</b> enviada para a impressora`, { icone: ic('impressora'), tipo: 'sucesso' });
    else if (!r?.ok) Efeitos.toast(`Não imprimiu o pacote: ${esc(r?.erro || 'impressora indisponível')}`, { icone: ic('alerta'), tipo: 'alerta', duracao: 8000 });
  } else if (alvo('[data-pac-excluir]')) confirmarExclusao(membros, () => renderizar());
  else if (alvo('[data-pac-excluir-marcados]')) confirmarExclusao(membros.filter((m) => marcadosPac.has(m.numero)), () => renderizar());
});
elArea.addEventListener('change', (e) => {
  if (aberto?.tipo !== 'pacote') return;
  const um = e.target.closest('[data-pac-marcar]');
  const todosCx = e.target.closest('[data-pac-marcar-todos]');
  if (um) { if (um.checked) marcadosPac.add(Number(um.dataset.pacMarcar)); else marcadosPac.delete(Number(um.dataset.pacMarcar)); }
  // marcar todos: as linhas que a busca do pacote está mostrando
  if (todosCx) [...todosCx.closest('table').querySelectorAll('tbody tr:not(.apagado) [data-pac-marcar]')].map((c) => Number(c.dataset.pacMarcar))
    .forEach((n) => (todosCx.checked ? marcadosPac.add(n) : marcadosPac.delete(n)));
  if (um || todosCx) renderizar();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && aberto && !document.querySelector('dialog[open]')) {
    if (e.target.closest?.('.busca-pacote')) return;   // Esc na busca só limpa a busca
    if (editandoPac) { editandoPac = false; renderizar(); return; }
    voltarH();
  }
});

/** Baixa o ticket aberto como imagem PNG (igual à mesa). */
async function baixarFoto(numero, botao, modal) {
  const v = todos.find((x) => x.numero === numero);
  const ticket = modal.querySelector('.ticket-palco .tk');
  if (!v || !ticket) return;
  botao.disabled = true;
  try {
    await Foto.baixar(ticket, `Ticket ${v.codigo}${v.ciclo_titulo ? ` (${v.ciclo_titulo})` : ''}`);
    API.registrarAcao('Baixou a imagem do ticket', v.codigo, '');
    Efeitos.toast(`Imagem do ticket <b>${esc(v.codigo)}</b> baixada.`, { icone: ic('download'), tipo: 'sucesso' });
  } catch (erro) {
    Efeitos.toast(esc(erro.message || 'Não consegui gerar a imagem.'), { icone: ic('alerta'), tipo: 'alerta' });
  } finally {
    botao.disabled = false;
  }
}
elArea.addEventListener('click', async (e) => {
  const botaoImprimir = e.target.closest('[data-imprimir]');
  if (botaoImprimir) { await imprimirDeNovo(Number(botaoImprimir.dataset.imprimir), botaoImprimir); return; }
  if (e.target.closest('.caixa-tabela, .tkp-caixa, [data-copiar]')) return;   // caixinha só marca · Copiar só copia
  const pacote = e.target.closest('[data-abrir-pacote]');
  if (pacote) { abrirPacote(pacote.dataset.abrirPacote, pacote.dataset.pacoteFora === '1'); return; }
  const alvo = e.target.closest('[data-ver]');
  if (alvo) abrir(alvo.dataset.ver);
});

elArea.addEventListener('keydown', (e) => {
  const linha = e.target.closest('button, input, label') ? null : e.target.closest('tr[data-ver]');
  if (linha && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); abrir(linha.dataset.ver); }
});

// Baixar: planilha (.xlsx), imagem (.png) ou CSV. No modo Tickets, troca para a Tabela antes (é ela que vai no arquivo).
document.getElementById('exportar').addEventListener('click', (e) => {
  const botao = e.currentTarget;
  if (aberto) { aberto = null; }
  if (visao !== 'tabela') { visao = 'tabela'; salvarPreferencia(CHAVE_VISAO, visao); }
  renderizar();
  const baixar = async (tipo) => {
    const lista = filtrados();
    if (!lista.length) { Efeitos.toast('Nada para baixar com esses filtros.', { icone: ic('alerta') }); return; }
    const nome = await Planilha.exportar(tipo, { volumes: lista, prefixo: 'mutility-historico-nc', titulo: 'M-Utility · Histórico de Tickets', aba: 'Histórico' });
    await API.registrarAcao(`Exportou o histórico (${{ planilha: 'planilha', imagem: 'imagem', csv: 'CSV' }[tipo]})`, '', `${lista.length} volume(s)`);
    Efeitos.toast(`${lista.length} volume${lista.length > 1 ? 's' : ''} em <b>${esc(nome)}</b>`, { icone: ic('download'), tipo: 'sucesso' });
  };
  Planilha.menuBaixar(botao, { planilha: () => baixar('planilha'), imagem: () => baixar('imagem'), csv: () => baixar('csv') });
});

addEventListener('storage', (e) => { if (e.key === Banco.CHAVE) carregar(); });

if (usuario) {
  Sessao.montarMenu(usuario);
  carregar();
}

/** Imprime de novo o ticket com o status atual (botão de impressora na faixa do ticket). */
async function imprimirDeNovo(numero, botao) {
  const { ok, dados: v } = await API.volume(numero);
  if (!ok) return;
  botao.classList.add('imprimindo');
  const r = await Impressao.imprimir(v);
  botao.classList.remove('imprimindo');
  Efeitos.toast(r.ok ? `Ticket ${esc(v.codigo)} enviado para a impressora` : esc(r.erro || 'Não foi possível imprimir.'),
    { icone: ic(r.ok ? 'impressora' : 'alerta'), tipo: r.ok ? 'sucesso' : 'alerta' });
}

// Copiar para a planilha online: as linhas filtradas, nas colunas B a L
document.getElementById('copiarPlanilha').addEventListener('click', async (e) => {
  const lista = filtrados().slice().sort((a, b) => a.numero - b.numero);
  if (!lista.length) { Efeitos.toast('Nada para copiar com esses filtros.', { icone: ic('alerta') }); return; }
  try {
    await Planilha.copiar(lista);
    await API.registrarAcao('Copiou para a planilha', '', `${lista.length} volume(s)`);
    Efeitos.toast(`${lista.length} linha${lista.length > 1 ? 's' : ''} copiada${lista.length > 1 ? 's' : ''}. Na planilha, clique na coluna <b>B</b> da primeira linha vazia e cole (Ctrl+V).`, { icone: ic('copiar'), tipo: 'sucesso', duracao: 7000 });
  } catch {
    Efeitos.toast('O navegador não deixou copiar. Tente de novo clicando no botão.', { icone: ic('alerta'), tipo: 'alerta' });
  }
});

// ---------- Marcar (caixinha) e excluir os marcados ----------
const elExcluir = document.getElementById('excluirMarcados');
function atualizarBotaoExcluir() {
  // quem saiu da lista (filtro/exclusão) deixa de estar marcado
  for (const n of [...marcados]) if (!todos.some((v) => v.numero === n)) marcados.delete(n);
  const n = marcados.size;
  elExcluir.classList.toggle('com-marcados', n > 0);
  elExcluir.innerHTML = `${ic('x')}${n ? `<span class="excluir-qtd">${n}</span>` : ''}`;
  elExcluir.title = n ? `Excluir ${n} volume${n > 1 ? 's' : ''} marcado${n > 1 ? 's' : ''}` : 'Marque a caixinha dos volumes para excluir';
  elExcluir.setAttribute('aria-label', elExcluir.title);
}
elArea.addEventListener('change', (e) => {
  const um = e.target.closest('[data-marcar]');
  const todosCx = e.target.closest('[data-marcar-todos]');
  const pacote = e.target.closest('[data-marcar-pacote]');
  if (pacote) {   // pacote: marca todos os tickets de dentro
    const li = pacote.closest('[data-membros]');
    (li?.dataset.membros || '').split(',').map(Number).filter(Boolean).forEach((n) => (pacote.checked ? marcados.add(n) : marcados.delete(n)));
    li?.classList.toggle('marcado', pacote.checked);
    atualizarBotaoExcluir();
    return;
  }
  if (um) {
    if (um.checked) marcados.add(Number(um.dataset.marcar)); else marcados.delete(Number(um.dataset.marcar));
    um.closest('.tkp-item, tr')?.classList.toggle('marcado', um.checked);
  }
  if (todosCx) {
    filtrados().forEach((v) => (todosCx.checked ? marcados.add(v.numero) : marcados.delete(v.numero)));
    elArea.querySelectorAll('[data-marcar]').forEach((c) => { c.checked = todosCx.checked; c.closest('tr')?.classList.toggle('marcado', todosCx.checked); });
  }
  if (um || todosCx) atualizarBotaoExcluir();
});

elExcluir.addEventListener('click', () => {
  const lista = todos.filter((v) => marcados.has(v.numero));
  if (!lista.length) { Efeitos.toast('Marque a caixinha dos volumes que você quer excluir e clique no X.', { icone: ic('x') }); return; }
  confirmarExclusao(lista);
});

/** Pergunta antes de excluir (marcados ou o ticket aberto). */
function confirmarExclusao(lista, depois = () => {}) {
  if (usuario?.perfil === 'suporte') return;   // o crachá de suporte não exclui tickets
  const d = document.createElement('dialog');
  d.className = 'modal modal-pergunta';
  d.innerHTML = `
    <div class="modal-conteudo">
      <span class="pergunta-ico">${ic('x')}</span>
      <h2>Excluir ${lista.length > 1 ? `${lista.length} volumes` : 'este volume'}?</h2>
      <p>${lista.slice(0, 8).map((v) => `<b>${esc(v.codigo)}</b>`).join(', ')}${lista.length > 8 ? '…' : ''}</p>
      <p>${lista.length > 1 ? 'Eles saem' : 'Ele sai'} do Controle NC e do Histórico de Tickets. A exclusão fica no Registro de Auditoria e não pode ser desfeita.</p>
      <div class="modal-acoes">
        <button type="button" class="btn" data-resposta="nao">Manter</button>
        <button type="button" class="btn key--red" data-resposta="sim">${ic('x')} Excluir ${lista.length > 1 ? `${lista.length} volumes` : 'volume'}</button>
      </div>
    </div>`;
  const fim = () => { d.close(); d.remove(); };
  d.addEventListener('cancel', (e) => { e.preventDefault(); fim(); });
  d.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-resposta]');
    if (!b) return;
    if (b.dataset.resposta !== 'sim') { fim(); return; }
    let n = 0;
    for (const v of lista) {
      const { ok } = await API.excluirVolume(v.numero);
      if (ok) { n += 1; marcados.delete(v.numero); if (v.anexos?.length) Anexos.apagar(v.anexos.map((a) => a.id)); }
    }
    fim();
    await carregar();   // primeiro atualiza a lista (o pop-up do pacote se redesenha com ela)
    depois();
    Efeitos.toast(`${n} volume${n > 1 ? 's' : ''} excluído${n > 1 ? 's' : ''}.`, { icone: ic('x') });

  });
  document.body.appendChild(d);
  d.showModal();
}
