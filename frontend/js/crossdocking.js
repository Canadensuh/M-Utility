/* =========================================================
   crossdocking.js — Crossdocking: as etiquetas de ROTA
   (a única função do crachá CROSS ETR; o administrador também usa)
   - Mesa: todas as etiquetas que o Helpy pegou (é o histórico),
     vistas como ETIQUETAS ou como TABELA, com busca, caixinha + X
     para excluir e a planilha.
   - Gerar etiqueta: dois cards, Etiqueta Master e Etiqueta de Identificação.
   - Master: a impressora (mesmo desenho da impressora do
     HelpIA) no meio da mesa. A engrenagem em cima dela muda a ROTA
     e a PRÓXIMA etiqueta (com o PIN). As teclas 1 e 4: 1 etiqueta
     ou 4 etiquetas com o MESMO código. Ela sai, vai para a mão do
     Helpy e segue para a Zebra de verdade.
   - O código é progressivo e nunca repete: se a próxima já estiver
     na mesa, pula para a seguinte livre.
   - Identificação: a mesma impressora, com o visor virando um campo. O que
     se escreve sai no meio de uma etiqueta toda preta, com a logo da Total
     no canto (sem código, data nem local). Não vai para a mesa.
   - Administrador: painel com o PIN, a próxima etiqueta e os números.
   O desenho da etiqueta (HTML e ZPL) fica em js/etiqueta-cross.js.
   ========================================================= */

const usuario = Sessao.exigir(['usuario', 'admin'], { funcao: 'crossdocking' });
const esc = TicketUI.esc;
const elPalco = document.getElementById('crossPalco');
const elAcao = document.getElementById('crossAcao');
const elTitulo = document.getElementById('tituloTampo');
const BASE = Sessao.base() || Sessao.BASES[0];
const ADMIN = usuario?.perfil === 'admin';

document.getElementById('helpyAvatar').outerHTML = Helpy.avatar('acenando');
const helpy = new Helpy(document.getElementById('helpyRaiz'), document.getElementById('helpyFeed'), { balao: true });
const escritorio = Escritorio.montar({
  config: [{ rotulo: `${ic('etiqueta')} Tamanho da etiqueta`, fn: () => { abrirConfig(); helpy.dizer('Abri o ajuste da etiqueta 📏 O padrão é 100 × 50 mm, igual à etiqueta de exemplo.', { humor: 'feliz', atraso: 200 }); } }],
});
const apelido = () => esc(Helpy.apelido(usuario?.nome));

const ROTAS = ['SAO', 'ETR', 'TZX'];
const CHAVE_ROTA = `mutility-cross-rota:${usuario?.id || 'anon'}`;
const CHAVE_VISAO = 'mutility-cross-visao';
const CHAVE_ID = `mutility-cross-identificacao:${usuario?.id || 'anon'}`;   // a última identificação escrita
const rotaValida = (r) => /^[A-Z0-9]{2,10}$/.test(String(r || ''));

let etiquetas = [];        // mais novas primeiro
let proximo = null;        // número da próxima etiqueta (já pulando as que existem)
let prefixo = BASE.prefixo || 'etr';
let pinAtual = '';         // só o administrador recebe
let etapa = 'mesa';        // mesa | escolha (os dois cards) | impressora (master) | identificacao | ver
let vista = null;          // id da etiqueta aberta
let imprimindo = false;
let visao = lerPreferencia(CHAVE_VISAO, 'etiquetas') === 'tabela' ? 'tabela' : 'etiquetas';
let mostrar = 48;          // quantas etiquetas aparecem na mesa (o resto em "Mostrar mais")
let rota = (() => { const r = lerPreferencia(CHAVE_ROTA, 'SAO'); return rotaValida(r) ? r : 'SAO'; })();
let idTexto = EtiquetaCross.limparId(lerPreferencia(CHAVE_ID, ''));
const selecionados = new Set();

const tecla = (classe, atributos, html) => `<button type="button" class="btn ${classe}" ${atributos}>${html}</button>`;
const codigoDe = (n) => `${prefixo}${n ?? ''}`;
const mesmoDiaQue = (iso, d = new Date()) => { const x = new Date(iso); return x.getFullYear() === d.getFullYear() && x.getMonth() === d.getMonth() && x.getDate() === d.getDate(); };
const hora = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const copiasDe = (e) => Math.max(1, Number(e.copias) || 1);

/* ---------- Busca (o campo fica sempre o mesmo: não perde o foco ao redesenhar) ---------- */
const elBusca = document.createElement('label');
elBusca.className = 'busca-campo busca-mesa cross-busca';
elBusca.innerHTML = `${ic('olho')}<input class="input" id="crossBusca" type="search" autocomplete="off" placeholder="Buscar código, rota ou quem imprimiu…" aria-label="Buscar etiqueta na mesa" />`;
const elInputBusca = elBusca.querySelector('input');
elInputBusca.addEventListener('input', () => { mostrar = 48; desenharMesa(); });
elInputBusca.addEventListener('keydown', (e) => { if (e.key === 'Escape') { elInputBusca.value = ''; desenharMesa(); } });
const filtradas = () => {
  const b = elInputBusca.value.trim().toLowerCase();
  if (!b) return etiquetas;
  return etiquetas.filter((e) => e.codigo.toLowerCase().includes(b) || e.rota.toLowerCase() === b || String(e.por || '').toLowerCase().includes(b));
};

/* ---------- Dados ---------- */
async function atualizar() {
  const r = await API.etiquetas(BASE.id);
  if (!r.ok) {
    if (r.status === 403) { location.replace(Sessao.destino(usuario)); return; }
    Efeitos.toast(esc(r.dados.erro || 'Não consegui ler as etiquetas.'), { icone: ic('alerta'), tipo: 'alerta' });
    return;
  }
  const assinatura = JSON.stringify([r.dados.proximo, r.dados.pin, r.dados.etiquetas.length, r.dados.etiquetas[0]?.id, r.dados.etiquetas.reduce((t, e) => t + (e.reimpressa || 0), 0)]);
  const mudou = assinatura !== atualizar.ultima;
  if (!imprimindo) atualizar.ultima = assinatura;
  etiquetas = r.dados.etiquetas;
  proximo = r.dados.proximo;
  prefixo = r.dados.prefixo || prefixo;
  pinAtual = r.dados.pin || '';
  const existem = new Set(etiquetas.map((e) => e.id));
  [...selecionados].forEach((id) => { if (!existem.has(id)) selecionados.delete(id); });
  placar();
  if (!mudou || imprimindo) return;
  if (etapa === 'impressora') { atualizarImpressora(); desenharAdmin(); return; }   // não redesenha a impressora
  if (etapa === 'escolha' || etapa === 'identificacao') return;                    // nada da mesa aparece aqui
  desenhar();
}
window.atualizar = atualizar;   // o banco online chama quando outro computador imprime

function placar() {
  Efeitos.contarAte(document.getElementById('crossHoje'), etiquetas.filter((e) => mesmoDiaQue(e.em)).length);
  Efeitos.contarAte(document.getElementById('crossSemana'), etiquetas.filter((e) => Date.now() - new Date(e.em) < 7 * 86400000).length);
  // no SCORE só o final da próxima (etr9502488 → :2488); o código inteiro fica no title
  const elProx = document.getElementById('crossProxima');
  elProx.textContent = proximo ? `:${String(proximo).slice(-4)}` : '—';
  elProx.title = proximo ? codigoDe(proximo) : '';
}
const elScore = document.getElementById('crossScore');
const abrirTabela = () => { visao = 'tabela'; salvarPreferencia(CHAVE_VISAO, visao); irPara('mesa'); };
elScore.addEventListener('click', abrirTabela);
elScore.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrirTabela(); } });

/* ---------- Telas ---------- */
function irPara(nova, { id = null } = {}) {
  if (imprimindo) return;
  if (nova === 'ver') vista = id;
  etapa = nova;
  desenhar();
  elPalco.scrollTop = 0;
}

function cabecalho() {
  const esq = []; const dir = [];
  if (etapa === 'mesa') {
    elTitulo.innerHTML = `${ic('etiqueta')} Crossdocking <span class="titulo-filtro">· ${esc(BASE.titulo)}</span>`;
    if (etiquetas.length) {
      const n = selecionados.size;
      esq.push('<span data-vaga-busca></span>');
      dir.push(`<span class="nc-visao" role="radiogroup" aria-label="Forma de ver a mesa">
          ${tecla(`btn-sm ${visao === 'etiquetas' ? 'ativo' : ''}`, `data-visao="etiquetas" role="radio" aria-checked="${visao === 'etiquetas'}" title="Ver como etiquetas"`, `${ic('etiqueta')} Etiquetas`)}
          ${tecla(`btn-sm ${visao === 'tabela' ? 'ativo' : ''}`, `data-visao="tabela" role="radio" aria-checked="${visao === 'tabela'}" title="Ver como tabela"`, `${ic('documento')} Tabela`)}
        </span>`,
        tecla('btn-primary', 'data-gerar', `${ic('mais')} Gerar etiqueta`),
        tecla('key--icon btn-baixar-mesa', 'data-baixar aria-label="Baixar a planilha das etiquetas" title="Baixar a planilha das etiquetas"', ic('baixar-planilha')),
        tecla(`key--red btn-excluir-marcados ${n ? 'com-marcados' : ''}`,
          `data-excluir-marcados aria-label="${n ? `Excluir ${plural(n, 'etiqueta marcada', 'etiquetas marcadas')}` : 'Excluir etiquetas marcadas'}" title="${n ? 'Excluir as etiquetas marcadas' : 'Marque a caixinha de uma etiqueta para excluir'}"`,
          `${ic('x')}${n ? `<span class="excluir-qtd">${n}</span>` : ''}`));
    }
  } else if (etapa === 'escolha') {
    elTitulo.innerHTML = `${ic('impressora')} Gerar etiqueta <span class="titulo-filtro">· ${esc(BASE.titulo)}</span>`;
    esq.push(tecla('btn-voltar', 'data-ir="mesa"', '← Voltar para a mesa'));
  } else if (etapa === 'impressora' || etapa === 'identificacao') {
    elTitulo.innerHTML = `${ic('impressora')} ${etapa === 'impressora' ? 'Etiqueta Master' : 'Etiqueta de Identificação'} <span class="titulo-filtro">· ${esc(BASE.titulo)}</span>`;
    esq.push(tecla('btn-voltar', 'data-ir="escolha"', '← Voltar'));
  } else if (etapa === 'ver') {
    const e = etiquetas.find((x) => x.id === vista);
    elTitulo.innerHTML = `${ic('etiqueta')} Etiqueta ${esc(e?.codigo || '')}`;
    esq.push(tecla('btn-voltar', 'data-ir="mesa"', '← Voltar para a mesa'));
    // igual ao ticket aberto no NC: só os símbolos
    if (e) dir.push(
      tecla('key--icon', `data-copiar-codigo="${esc(e.codigo)}" title="Copiar o código ${esc(e.codigo)}" aria-label="Copiar o código da etiqueta"`, ic('copiar')),
      tecla('key--icon', `data-foto-etiqueta title="Baixar a imagem da etiqueta (PNG)" aria-label="Baixar a imagem da etiqueta"`, ic('download')),
      tecla('key--icon', `data-reimprimir="${esc(e.id)}" title="Imprimir a etiqueta de novo" aria-label="Imprimir a etiqueta de novo"`, ic('impressora')),
      tecla('key--red key--icon', `data-excluir="${esc(e.id)}" title="Excluir a etiqueta" aria-label="Excluir a etiqueta"`, ic('x')));
  }
  elAcao.innerHTML = esq.length || dir.length ? `<div class="acao-lado">${esq.join('')}</div><div class="acao-lado acao-dir">${dir.join('')}</div>` : '';
  const vaga = elAcao.querySelector('[data-vaga-busca]');
  if (vaga) {
    const digitando = document.activeElement === elInputBusca;
    const cursor = digitando ? elInputBusca.selectionStart : null;
    vaga.replaceWith(elBusca);
    if (digitando) { elInputBusca.focus(); elInputBusca.setSelectionRange(cursor, cursor); }
  }
}

function desenhar() {
  cabecalho();
  document.body.dataset.crossEtapa = etapa;
  if (etapa === 'impressora') desenharImpressora();
  else if (etapa === 'escolha') desenharEscolha();
  else if (etapa === 'identificacao') desenharIdentificacao();
  else if (etapa === 'ver') desenharVer();
  else desenharMesa();
}

/* ---------- Mesa: as etiquetas (cartões ou tabela) ---------- */
function cartao(e, i) {
  const t = EtiquetaCross.tamanho();
  const giro = ((e.numero * 7) % 5) - 2;   // cada etiqueta um pouquinho torta, sempre do mesmo jeito
  const marcado = selecionados.has(e.id);
  return `<li class="cross-item ${marcado ? 'marcado' : ''}" style="--giro:${giro * .6}deg; --i:${Math.min(i, 16)}">
    <label class="tkp-caixa" title="Marcar para excluir">
      <input type="checkbox" data-marcar="${esc(e.id)}" ${marcado ? 'checked' : ''} aria-label="Marcar ${esc(e.codigo)}" />
      <span aria-hidden="true">${ic('check')}</span>
    </label>
    <button type="button" class="cross-cartao" data-ver="${esc(e.id)}" aria-label="Abrir a etiqueta ${esc(e.codigo)}, rota ${esc(e.rota)}">
      ${EtiquetaCross.html(e, { tamanho: t, pxPorMm: 232 / t.w })}
      <span class="cross-cartao-info"><b>${esc(e.codigo)}</b><span>${copiasDe(e) > 1 ? `<i class="cross-copias">×${copiasDe(e)}</i> ` : ''}Rota ${esc(e.rota)} · ${esc(Efeitos.tempoDesde(e.em))}</span></span>
    </button></li>`;
}
function tabela(lista) {
  const todos = lista.length && lista.every((e) => selecionados.has(e.id));
  return `
    <div class="tabela-rolagem">
      <table class="tabela-papel tabela-mesa cross-tabela">
        <thead><tr>
          <th scope="col" class="col-caixa"><label class="email-caixa caixa-tabela" title="Marcar todos"><input type="checkbox" data-marcar-todos ${todos ? 'checked' : ''} aria-label="Marcar todas" /></label></th>
          <th scope="col">Código</th><th scope="col">Rota</th><th scope="col" class="num">Cópias</th><th scope="col">Data</th><th scope="col">Dia</th><th scope="col">Hora</th><th scope="col">Impressa por</th><th scope="col" class="num">Reimpressa</th>
        </tr></thead>
        <tbody>${lista.map((e) => {
          const d = EtiquetaCross.dados(e);
          return `<tr data-ver="${esc(e.id)}" class="${selecionados.has(e.id) ? 'marcado' : ''}" tabindex="0" title="Abrir a etiqueta ${esc(e.codigo)}">
            <td class="col-caixa"><label class="email-caixa caixa-tabela" title="Marcar"><input type="checkbox" data-marcar="${esc(e.id)}" ${selecionados.has(e.id) ? 'checked' : ''} aria-label="Marcar ${esc(e.codigo)}" /></label></td>
            <td class="tk-mono"><b>${esc(e.codigo)}</b></td><td><span class="cross-rota-tag">${esc(e.rota)}</span></td><td class="num">${copiasDe(e)}</td>
            <td>${esc(d.data)}</td><td>${esc(d.dia)}</td><td>${esc(hora(e.em))}</td><td>${esc(e.por || '—')}</td>
            <td class="num">${e.reimpressa ? `${e.reimpressa}×` : '—'}</td></tr>`;
        }).join('')}</tbody>
      </table>
    </div>`;
}
function desenharMesa() {
  if (etapa !== 'mesa') return;
  cabecalho();
  if (!etiquetas.length) {
    // mesa vazia: só o botão no meio
    elPalco.innerHTML = `
      <div class="cross-vazio entra-dir">
        <span class="cross-vazio-ic">${ic('etiqueta')}</span>
        <h3>Nenhuma etiqueta na mesa</h3>
        <p>A primeira vai sair com o código <strong class="tk-mono">${esc(codigoDe(proximo))}</strong>.</p>
        ${tecla('btn-primary btn-lg', 'data-gerar', `${ic('mais')} Gerar etiqueta`)}
      </div>`;
    return;
  }
  const lista = filtradas();
  if (!lista.length) {
    elPalco.innerHTML = `<p class="cross-tabela-vazia">Nenhuma etiqueta com “${esc(elInputBusca.value.trim())}”.</p>`;
    return;
  }
  if (visao === 'tabela') {
    elPalco.innerHTML = `<div class="cross-mesa entra-dir">${tabela(lista.slice(0, 600))}
      <p class="cross-tabela-rodape">${plural(lista.length, 'etiqueta', 'etiquetas')}${lista.length > 600 ? ' · mostrando as 600 mais novas (a planilha traz todas)' : ''}</p></div>`;
    return;
  }
  const parte = lista.slice(0, mostrar);
  elPalco.innerHTML = `
    <div class="cross-mesa entra-dir">
      <ul class="cross-ultimas">${parte.map(cartao).join('')}</ul>
      ${lista.length > parte.length ? `<p class="cross-mais">${tecla('', 'data-mostrar-mais', `${ic('seta-baixo')} Mostrar mais (${lista.length - parte.length})`)}</p>` : ''}
    </div>`;
}

/* ---------- Excluir (caixinha + X) ---------- */
function perguntarExclusao(ids) {
  const lista = etiquetas.filter((e) => ids.includes(e.id));
  if (!lista.length) { Efeitos.toast('Marque a caixinha de uma etiqueta para excluir.', { icone: ic('alerta'), tipo: 'alerta' }); return; }
  const d = document.createElement('dialog');
  d.className = 'modal modal-pergunta';
  d.innerHTML = `
    <div class="modal-conteudo">
      <header class="modal-topo"><h2>${lista.length > 1 ? `Excluir ${lista.length} etiquetas?` : 'Excluir esta etiqueta?'}</h2></header>
      <p class="cross-excluir-lista">${lista.slice(0, 8).map((e) => `<b class="tk-mono">${esc(e.codigo)}</b>`).join(' ')}${lista.length > 8 ? ` e mais ${lista.length - 8}` : ''}</p>
      <p class="excluir-aviso">${lista.length > 1 ? 'Elas saem da mesa. Os códigos ficam livres' : 'Ela sai da mesa. O código fica livre'} de novo.</p>
      <div class="modal-acoes">
        <button type="button" class="btn" data-resposta="nao">Manter</button>
        <button type="button" class="btn key--red" data-resposta="sim">${ic('x')} Excluir</button>
      </div>
    </div>`;
  document.body.appendChild(d);
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-resposta]');
    if (ev.target === d || b?.dataset.resposta === 'nao') { d.close(); return; }
    if (b?.dataset.resposta !== 'sim') return;
    b.disabled = true;
    const r = await API.excluirEtiquetas(lista.map((e) => e.id));
    d.close();
    if (!r.ok) { Efeitos.toast(esc(r.dados.erro), { icone: ic('alerta'), tipo: 'alerta' }); return; }
    const naTela = lista.map((e) => elPalco.querySelector(`[data-ver="${CSS.escape(e.id)}"] .etqx`) || elPalco.querySelector(`.cross-ver .etqx`)).filter(Boolean);
    escritorio.jogarNoLixo(naTela, lista.length > 1 ? `${lista.length} etiquetas` : lista[0].codigo);
    lista.forEach((e) => selecionados.delete(e.id));
    Efeitos.toast(lista.length > 1 ? `${lista.length} etiquetas excluídas.` : `Etiqueta <b>${esc(lista[0].codigo)}</b> excluída.`, { icone: ic('check'), tipo: 'sucesso' });
    etapa = 'mesa';
    await atualizar();
    desenhar();
  });
  d.showModal();
  d.querySelector('[data-resposta="nao"]').focus();
}

/* ---------- A impressora (o mesmo desenho da impressora do HelpIA) ---------- */
const SVG_ENGRENAGEM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
function desenharImpressora() {
  elPalco.innerHTML = `
    <section class="cross-imp entra-dir ${ADMIN ? 'com-admin' : ''}">
      <div class="cross-imp-palco">
        <div class="aparelho aparelho-impressora cross-zebra ${pin.liberado ? 'editavel' : ''}" id="zebra" title="${pin.liberado ? 'Dois cliques para editar a próxima etiqueta' : ''}">
          <div class="imp-papel-entrada" aria-hidden="true"></div>
          <div class="imp-corpo">
            <div class="imp-painel">
              <div class="imp-visor" aria-live="polite">
                <span class="visor-rotulo">Próxima etiqueta</span>
                <b class="cross-visor-codigo" id="visorCodigo">${esc(codigoDe(proximo))}</b>
                <span class="visor-rotulo cross-visor-rota">Rota <b id="visorRota">${esc(rota)}</b> · ${esc(BASE.sigla)}</span>
              </div>
              <div class="imp-botoes cross-botoes" role="group" aria-label="Botões da impressora">
                <span class="cross-leds" aria-hidden="true"><span class="led ok" id="ledOk"></span><span class="led" id="ledImp"></span></span>
                <button type="button" class="imp-tecla cross-tecla cross-tecla-config" id="impConfig" data-imp-config title="Configurações da impressora: rota e próxima etiqueta" aria-label="Configurações da impressora">${SVG_ENGRENAGEM}</button>
                <button type="button" class="imp-tecla cross-tecla" data-imprimir="1" title="1 etiqueta (tecla 1)" aria-label="Imprimir 1 etiqueta">1</button>
                <button type="button" class="imp-tecla cross-tecla" data-imprimir="4" title="4 etiquetas com o mesmo código (tecla 4)" aria-label="Imprimir 4 etiquetas com o mesmo código">4</button>
                <label class="cross-qtd" title="Outra quantidade: digite e aperte Enter (ou a tecla ao lado)"><span class="sr-only">Quantas etiquetas</span><input class="tk-mono" id="impQtd" inputmode="numeric" maxlength="2" placeholder="Qtd" autocomplete="off" /></label>
                <button type="button" class="imp-tecla cross-tecla cross-tecla-qtd" data-imprimir-qtd title="Imprimir a quantidade digitada" aria-label="Imprimir a quantidade digitada">${ic('impressora')}</button>
              </div>
            </div>
            <div class="imp-fenda" aria-hidden="true"></div>
            <span class="aparelho-etiqueta" aria-hidden="true"><small>ROTA</small><b id="adesivoRota">${esc(rota)}</b><i class="barras"></i></span>
          </div>
          <div class="imp-bandeja" aria-hidden="true"><span class="imp-folha"></span></div>
        </div>
        <div class="zebra-saida" id="zebraSaida" aria-hidden="true"></div>
        <p class="zebra-status" id="zebraStatus" aria-live="polite"></p>
      </div>
      ${ADMIN ? '<aside class="cross-admin" id="crossAdmin" aria-label="Painel do administrador"></aside>' : ''}
    </section>`;
  atualizarImpressora();
  desenharAdmin();
}

function atualizarImpressora() {
  const set = (id, valor) => { const el = document.getElementById(id); if (el) el.textContent = valor; };
  if (!imprimindo) set('visorCodigo', codigoDe(proximo));
  set('visorRota', rota); set('adesivoRota', rota); set('helpyProxima', codigoDe(proximo));
}

/** Botão de configurações DA impressora: o balão do Helpy explica e mostra a rota e a próxima etiqueta. */
function oferecerConfigImpressora() {
  if (imprimindo) return;
  helpy.calar();
  helpy.dizer(`<p>${ic('impressora')} <strong>Configurações da impressora</strong></p>
    <div class="cross-cfg">
      <div class="cross-cfg-item">
        <small>Rota da etiqueta</small>
        <b class="cross-cfg-rota" id="helpyRota" data-rota-editar tabindex="0" role="button" title="Dois cliques para trocar a rota">${esc(rota)}</b>
        <span>É a rota que sai grande na etiqueta. Para trocar, <strong>dois cliques</strong> no texto e escreva a nova (até 10 letras ou números).</span>
      </div>
      <div class="cross-cfg-item">
        <small>Próxima etiqueta</small>
        <b class="cross-cfg-codigo tk-mono" id="helpyProxima">${esc(codigoDe(proximo))}</b>
        <span>Sobe sozinha a cada impressão. Para mudar o número, ${ic('caneta')} ${ADMIN ? '' : '(pede o PIN) '}e depois <strong>dois cliques</strong> na impressora.</span>
      </div>
    </div>`, {
    humor: 'piscando', atraso: 150, segurar: true, layout: 'lado',
    acoes: [
      { rotulo: `${ic('caneta')}<span class="sr-only">Editar a próxima etiqueta</span>`, fn: () => pedirPinEtiqueta() },
      { rotulo: `${ic('check')}<span class="sr-only">Pronto</span>`, destaque: true, fn: () => helpy.dizer(`Beleza! Rota <strong>${esc(rota)}</strong>, a próxima sai como <strong>${esc(codigoDe(proximo))}</strong> 👍`, { humor: 'feliz', atraso: 200 }) },
    ],
    aoMostrar: (m) => m.querySelector('.helpy-acoes')?.classList.add('helpy-acoes-icone'),
  });
}

/** Dois cliques na rota do balão: o texto vira um campo (Enter grava, Esc desiste). */
function editarRota(alvo) {
  if (!alvo || alvo.querySelector('input')) return;
  const campo = document.createElement('input');
  campo.className = 'cross-cfg-campo';
  campo.maxLength = 10; campo.value = rota; campo.autocomplete = 'off'; campo.spellcheck = false;
  campo.setAttribute('aria-label', 'Nova rota (até 10 letras ou números)');
  alvo.replaceChildren(campo);
  campo.focus(); campo.select();
  let feito = false;
  const fim = (gravar) => {
    if (feito) return; feito = true;
    if (gravar && !escolherRota(campo.value)) Efeitos.toast('A rota precisa ter de 2 a 10 letras ou números.', { icone: ic('alerta'), tipo: 'alerta' });
    alvo.textContent = rota;
  };
  campo.addEventListener('input', () => { campo.value = campo.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10); });
  campo.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); fim(true); } if (e.key === 'Escape') { e.preventDefault(); fim(false); } });
  campo.addEventListener('blur', () => fim(true));
}

function escolherRota(r) {
  const nova = String(r || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
  if (!rotaValida(nova)) return false;
  rota = nova;
  salvarPreferencia(CHAVE_ROTA, rota);
  atualizarImpressora();
  const el = document.getElementById('helpyRota');
  if (el && !el.querySelector('input')) el.textContent = rota;
  return true;
}

/** A quantidade digitada no campo da impressora (1 a 99, todas com o mesmo código). */
function imprimirQtd() {
  const campo = document.getElementById('impQtd');
  const n = qtdValida(campo?.value);
  if (!n) { helpy.dizer('Digita no campo <strong>Qtd</strong> quantas etiquetas (de 1 a 99) 😉', { humor: 'pensando', atraso: 150 }); campo?.focus(); return; }
  imprimir(n);
}

/** Tecla 1 ou 4: um código novo, impresso 1 ou 4 vezes. Sai da impressora, vai para o Helpy e segue para a Zebra. */
async function imprimir(qtd) {
  if (imprimindo || etapa !== 'impressora') return;
  if (!rotaValida(rota)) { helpy.dizer('Escolhe a rota primeiro no botão de configurações da impressora 😉', { humor: 'pensando' }); return; }
  imprimindo = true;
  const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const zebra = document.getElementById('zebra');
  const saida = document.getElementById('zebraSaida');
  const status = document.getElementById('zebraStatus');
  const travar = (sim) => document.querySelectorAll('[data-imprimir], [data-imprimir-qtd], #impQtd, [data-imp-config], [data-ir]').forEach((b) => { b.disabled = sim; });
  travar(true);
  helpy.calar();
  try {
    const r = await API.imprimirEtiquetas(rota, qtd, BASE.id);
    if (!r.ok) {
      status.innerHTML = `${ic('alerta')} ${esc(r.dados.erro)}`;
      helpy.dizer(esc(r.dados.erro), { humor: 'alerta', tipo: 'alerta' });
      return;
    }
    const e = r.dados.etiqueta;
    proximo = r.dados.proximo;
    etiquetas = [e, ...etiquetas];
    placar();
    // 1) as etiquetas saem da impressora (as 4 com o mesmo código)
    zebra.classList.add('imprimindo');
    document.getElementById('visorCodigo').textContent = e.codigo;
    status.textContent = '';
    const t = EtiquetaCross.tamanho();
    saida.innerHTML = '';
    for (let i = 0; i < Math.min(4, copiasDe(e)); i++) {   // na tela saem no máximo 4 papéis (a Zebra imprime todas)
      const papel = document.createElement('div');
      papel.className = 'zebra-papel';
      papel.style.setProperty('--i', i);
      papel.innerHTML = EtiquetaCross.html(e, { tamanho: t, pxPorMm: 260 / t.w });
      saida.appendChild(papel);
      await espera(copiasDe(e) > 1 ? 520 : 1000);
    }
    zebra.classList.remove('imprimindo');
    await espera(350);
    // 2) jogando para a mão do Helpy
    await entregarAoHelpy(saida, `${ic('etiqueta')} ${esc(e.codigo)}${copiasDe(e) > 1 ? ` ×${copiasDe(e)}` : ''}`);
    document.getElementById('visorCodigo').textContent = codigoDe(proximo);
    // 3) e daí direto para a Zebra
    const resultado = await EtiquetaCross.imprimir([e]).catch((erro) => ({ ok: false, erro: erro.message }));
    avisarResultado(resultado, e, Number(e.numero) !== Number(r.dados.pedido ?? e.numero));
    status.innerHTML = resultado.ok ? '' : `${ic('alerta')} A etiqueta foi salva, mas não saiu na Zebra.`;
    desenharAdmin();
  } finally {
    imprimindo = false;
    travar(false);
    document.getElementById('zebra')?.classList.remove('imprimindo');
  }
}

/** Os papéis que saíram da impressora voam para a mão do Helpy, e ele mostra o que pegou (naMao). */
async function entregarAoHelpy(saida, naMao) {
  const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const escritorioEl = document.querySelector('.escritorio');
  const helpyEl = escritorioEl?.querySelector('.helpy-avatar') || escritorioEl;
  helpy.humor('acenando');
  const papeis = [...saida.querySelectorAll('.zebra-papel')].reverse();
  await Promise.all(papeis.map((p, i) => espera(i * 150).then(async () => {
    if (!helpyEl) return;
    const voo = Efeitos.voar(p.querySelector('.etqx') || p, helpyEl, { duracao: 900, escalaFinal: .16 });
    p.style.visibility = 'hidden';
    await voo;
  })));
  if (escritorioEl) {
    const mao = document.createElement('span');
    mao.className = 'ticket-na-mao';
    mao.innerHTML = naMao;
    escritorioEl.appendChild(mao);
    escritorioEl.classList.remove('pegou'); void escritorioEl.offsetWidth; escritorioEl.classList.add('pegou');
    setTimeout(() => mao.remove(), 2200);
  }
  helpy.humor('comemorando', 1400);
  saida.innerHTML = '';
}

/** Conta como foi a impressão física (Zebra, janela do navegador ou erro). */
function avisarResultado(r, e) {
  const qual = `${copiasDe(e) > 1 ? `as <strong>${copiasDe(e)}</strong> etiquetas` : 'a etiqueta'} <strong>${esc(e.codigo)}</strong>`;
  if (r.ok) {
    if (r.via === 'zebra') Efeitos.toast(`Etiqueta <b>${esc(e.codigo)}</b>${copiasDe(e) > 1 ? ` (×${copiasDe(e)})` : ''} enviada para <b>${esc(r.impressora)}</b>`, { icone: ic('impressora'), tipo: 'sucesso' });
    else if (r.via === 'janela') Efeitos.toast(`Etiqueta <b>${esc(e.codigo)}</b> enviada para a janela de impressão`, { icone: ic('impressora'), tipo: 'sucesso' });
    helpy.dizer(`<p>Peguei ${qual} da rota <strong>${esc(e.rota)}</strong> ✅</p><p>A próxima é a <strong>${esc(codigoDe(proximo))}</strong>.</p>`, { humor: 'feliz', tipo: 'sucesso' });
    return;
  }
  helpy.dizer(`<p>${ic('alerta')} Salvei ${qual} na mesa, mas <strong>não saiu na Zebra</strong>.</p><p>${esc(r.erro || '')}</p>`, {
    humor: 'alerta', tipo: 'alerta', segurar: true,
    acoes: [
      { rotulo: `${ic('impressora')} Tentar de novo`, destaque: true, fn: async () => avisarResultado(await EtiquetaCross.imprimir([e]).catch((erro) => ({ ok: false, erro: erro.message })), e) },
      { rotulo: `${ic('ferramenta')} Ajustar a impressora`, fn: () => abrirConfig() },
    ],
  });
}

/* ---------- Gerar etiqueta: os dois cards (iguais aos do Controle de NC) ---------- */
function desenharEscolha() {
  const t = EtiquetaCross.tamanho();
  const k = 210 / t.w;
  const master = { codigo: codigoDe(proximo), numero: proximo, rota, base: BASE.id, em: new Date().toISOString() };
  elPalco.innerHTML = `
    <section class="cross-escolha entra-dir">
      <div class="etapa-cabeca">
        <span class="saudacao"><span class="mao"><i class="ic ic-aceno" aria-hidden="true"></i></span> Olá, ${apelido()}!</span>
        <h1>Qual <span class="acento">etiqueta</span> você vai imprimir?</h1>
      </div>
      <div class="nc-locais cross-tipos">
        <button type="button" class="nc-local" data-ir="impressora" style="--i:0">
          <span class="nc-local-cena cross-tipo-cena"><span class="cross-tipo-papel">${EtiquetaCross.html(master, { tamanho: t, pxPorMm: k })}</span></span>
          <strong>Imprimir Etiqueta Master</strong>
        </button>
        <button type="button" class="nc-local" data-ir="identificacao" style="--i:1">
          <span class="nc-local-cena cross-tipo-cena"><span class="cross-tipo-papel" id="cardId">${EtiquetaCross.htmlId(idTexto.trim() || 'EXPRESSO', { tamanho: t, pxPorMm: k })}</span></span>
          <strong>Imprimir Etiqueta de Identificação</strong>
        </button>
      </div>
    </section>`;
  // a letra da etiqueta ainda carregando: redesenha a do card quando chegar
  if (!EtiquetaCross.fonteCarregada()) EtiquetaCross.fontePronta().then(() => { const el = document.getElementById('cardId'); if (el && etapa === 'escolha') el.innerHTML = EtiquetaCross.htmlId(idTexto.trim() || 'EXPRESSO', { tamanho: t, pxPorMm: k }); });
}

/* ---------- Etiqueta de identificação: a mesma impressora, o visor vira o campo ---------- */
function desenharIdentificacao() {
  elPalco.innerHTML = `
    <section class="cross-imp cross-id entra-dir">
      <div class="cross-imp-palco">
        <div class="aparelho aparelho-impressora cross-zebra" id="zebra">
          <div class="imp-papel-entrada" aria-hidden="true"></div>
          <div class="imp-corpo">
            <div class="imp-painel">
              <label class="imp-visor cross-id-visor">
                <span class="visor-rotulo">Identificação</span>
                <input class="cross-id-campo" id="idTexto" maxlength="${EtiquetaCross.MAX_ID}" autocomplete="off" spellcheck="false" value="${esc(idTexto)}" aria-label="Identificação: o que sai escrito no meio da etiqueta" />
              </label>
              <div class="imp-botoes cross-botoes" role="group" aria-label="Botões da impressora">
                <span class="cross-leds cross-leds-largo" aria-hidden="true"><span class="led ok"></span><span class="led" id="ledImp"></span></span>
                <button type="button" class="imp-tecla cross-tecla" data-imprimir-id="1" title="1 etiqueta" aria-label="Imprimir 1 etiqueta">1</button>
                <button type="button" class="imp-tecla cross-tecla" data-imprimir-id="4" title="4 etiquetas iguais" aria-label="Imprimir 4 etiquetas iguais">4</button>
                <label class="cross-qtd" title="Outra quantidade: digite e aperte Enter (ou a tecla ao lado)"><span class="sr-only">Quantas etiquetas</span><input class="tk-mono" id="idQtd" inputmode="numeric" maxlength="2" placeholder="Qtd" autocomplete="off" /></label>
                <button type="button" class="imp-tecla cross-tecla cross-tecla-qtd" data-imprimir-id-qtd title="Imprimir a quantidade digitada" aria-label="Imprimir a quantidade digitada">${ic('impressora')}</button>
              </div>
            </div>
            <div class="imp-fenda" aria-hidden="true"></div>
            <span class="aparelho-etiqueta" aria-hidden="true"><small>ETIQUETA</small><b>ID</b><i class="barras"></i></span>
          </div>
          <div class="imp-bandeja" aria-hidden="true"><span class="imp-folha"></span></div>
        </div>
        <div class="zebra-saida" id="zebraSaida" aria-hidden="true"></div>
        <p class="zebra-status" id="zebraStatus" aria-live="polite"></p>
      </div>
    </section>`;
  pintarPreviaId();
  if (!EtiquetaCross.fonteCarregada()) EtiquetaCross.fontePronta().then(pintarPreviaId);
  const campo = document.getElementById('idTexto');
  campo.focus(); campo.setSelectionRange(campo.value.length, campo.value.length);
}

/** A etiqueta como vai sair, embaixo da impressora (muda enquanto escreve). */
function pintarPreviaId() {
  const saida = document.getElementById('zebraSaida');
  if (etapa !== 'identificacao' || imprimindo || !saida) return;
  const t = EtiquetaCross.tamanho();
  saida.innerHTML = `<div class="zebra-papel cross-previa ${idTexto.trim() ? '' : 'vazia'}">${EtiquetaCross.htmlId(idTexto, { tamanho: t, pxPorMm: 260 / t.w })}</div>`;
}
function escreverId(campo) {
  const antes = campo.value;
  const novo = EtiquetaCross.limparId(antes);
  if (novo !== antes) { const pos = Math.max(0, (campo.selectionStart ?? novo.length) - (antes.length - novo.length)); campo.value = novo; campo.setSelectionRange(pos, pos); }
  if (novo === idTexto) return;
  idTexto = novo;
  salvarPreferencia(CHAVE_ID, idTexto);
  pintarPreviaId();
}

function imprimirIdQtd() {
  const campo = document.getElementById('idQtd');
  const n = qtdValida(campo?.value);
  if (!n) { helpy.dizer('Digita no campo <strong>Qtd</strong> quantas etiquetas (de 1 a 99) 😉', { humor: 'pensando', atraso: 150 }); campo?.focus(); return; }
  imprimirId(n);
}

/** Tecla 1 ou 4 (ou a quantidade): sai da impressora, vai para o Helpy e segue para a Zebra. */
async function imprimirId(qtd) {
  if (imprimindo || etapa !== 'identificacao') return;
  const texto = idTexto.trim();
  if (!texto) { helpy.dizer('Escreve no visor da impressora o que vai na etiqueta 😉', { humor: 'pensando', atraso: 150 }); document.getElementById('idTexto')?.focus(); return; }
  imprimindo = true;
  const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const zebra = document.getElementById('zebra');
  const saida = document.getElementById('zebraSaida');
  const status = document.getElementById('zebraStatus');
  const travar = (sim) => document.querySelectorAll('[data-imprimir-id], [data-imprimir-id-qtd], #idQtd, #idTexto, [data-ir]').forEach((b) => { b.disabled = sim; });
  travar(true);
  helpy.calar();
  try {
    await EtiquetaCross.fontePronta();
    zebra.classList.add('imprimindo');
    status.textContent = '';
    const t = EtiquetaCross.tamanho();
    const papelHtml = EtiquetaCross.htmlId(texto, { tamanho: t, pxPorMm: 260 / t.w });
    saida.innerHTML = '';
    for (let i = 0; i < Math.min(4, qtd); i++) {   // na tela saem no máximo 4 papéis (a Zebra imprime todas)
      const papel = document.createElement('div');
      papel.className = 'zebra-papel';
      papel.style.setProperty('--i', i);
      papel.innerHTML = papelHtml;
      saida.appendChild(papel);
      await espera(qtd > 1 ? 520 : 1000);
    }
    zebra.classList.remove('imprimindo');
    await espera(350);
    await entregarAoHelpy(saida, `${ic('etiqueta')} ${esc(texto)}${qtd > 1 ? ` ×${qtd}` : ''}`);
    const resultado = await EtiquetaCross.imprimirId(texto, { copias: qtd }).catch((erro) => ({ ok: false, erro: erro.message }));
    avisarResultadoId(resultado, texto, qtd);
    status.innerHTML = resultado.ok ? '' : `${ic('alerta')} A etiqueta não saiu na Zebra.`;
  } finally {
    imprimindo = false;
    travar(false);
    document.getElementById('zebra')?.classList.remove('imprimindo');
    const q = document.getElementById('idQtd'); if (q) q.value = '';
    pintarPreviaId();
  }
}

function avisarResultadoId(r, texto, qtd) {
  const qual = `${qtd > 1 ? `as <strong>${qtd}</strong> etiquetas` : 'a etiqueta'} de identificação <strong>${esc(texto)}</strong>`;
  if (r.ok) {
    if (r.via === 'zebra') Efeitos.toast(`Etiqueta <b>${esc(texto)}</b>${qtd > 1 ? ` (×${qtd})` : ''} enviada para <b>${esc(r.impressora)}</b>`, { icone: ic('impressora'), tipo: 'sucesso' });
    else if (r.via === 'janela') Efeitos.toast(`Etiqueta <b>${esc(texto)}</b> enviada para a janela de impressão`, { icone: ic('impressora'), tipo: 'sucesso' });
    helpy.dizer(`Peguei ${qual} ✅`, { humor: 'feliz', tipo: 'sucesso' });
    return;
  }
  helpy.dizer(`<p>${ic('alerta')} ${qual.charAt(0).toUpperCase()}${qual.slice(1)} <strong>${qtd > 1 ? 'não saíram' : 'não saiu'} na Zebra</strong>.</p><p>${esc(r.erro || '')}</p>`, {
    humor: 'alerta', tipo: 'alerta', segurar: true,
    acoes: [
      { rotulo: `${ic('impressora')} Tentar de novo`, destaque: true, fn: async () => avisarResultadoId(await EtiquetaCross.imprimirId(texto, { copias: qtd }).catch((erro) => ({ ok: false, erro: erro.message })), texto, qtd) },
      { rotulo: `${ic('ferramenta')} Ajustar a impressora`, fn: () => abrirConfig() },
    ],
  });
}

/* ---------- Painel do administrador (na aba Gerar etiqueta) ---------- */
let pinVisivel = false;
function desenharAdmin() {
  const el = document.getElementById('crossAdmin');
  if (!el || !ADMIN) return;
  const hoje = etiquetas.filter((e) => mesmoDiaQue(e.em));
  const semana = etiquetas.filter((e) => Date.now() - new Date(e.em) < 7 * 86400000);
  const folhas = etiquetas.reduce((t, e) => t + copiasDe(e) + (Number(e.reimpressa) || 0), 0);
  const porRota = Object.entries(etiquetas.reduce((m, e) => { m[e.rota] = (m[e.rota] || 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1]);
  const porPessoa = Object.entries(etiquetas.reduce((m, e) => { m[e.por || '—'] = (m[e.por || '—'] || 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1]);
  const ultima = etiquetas[0];
  const ativo = document.activeElement?.closest?.('#crossAdmin') ? document.activeElement.id : null;
  el.innerHTML = `
    <header class="cross-admin-topo">${ic('coroa')} <strong>Painel do administrador</strong></header>
    <div class="cross-admin-grade">
      <section class="cross-admin-card">
        <h3>PIN das etiquetas</h3>
        <p class="cross-admin-pin"><span class="tk-mono">${pinVisivel ? esc(pinAtual) : '••••'}</span>
          ${tecla('btn-sm', `data-ver-pin aria-pressed="${pinVisivel}"`, pinVisivel ? 'Ocultar' : 'Mostrar')}</p>
        <form class="cross-admin-form" data-form="pin">
          <input class="input tk-mono" id="admNovoPin" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="Novo PIN" aria-label="Novo PIN de 4 dígitos" />
          <button type="submit" class="btn btn-sm btn-primary">${ic('check')} Salvar PIN</button>
        </form>
        <p class="campo-ajuda">Quem não é administrador digita este PIN para editar a próxima etiqueta.</p>
      </section>
      <section class="cross-admin-card">
        <h3>Próxima etiqueta</h3>
        <form class="cross-admin-form" data-form="numero">
          <span class="cross-numero cross-numero-sm"><span class="cross-prefixo">${esc(prefixo)}</span>
            <input class="input tk-mono" id="admNumero" inputmode="numeric" autocomplete="off" value="${esc(String(proximo ?? ''))}" aria-label="Número da próxima etiqueta" /></span>
          <button type="submit" class="btn btn-sm btn-primary">${ic('check')} Salvar</button>
        </form>
        <p class="campo-ajuda">Se o número já estiver na mesa, a impressora pula para o próximo livre.</p>
      </section>
      <section class="cross-admin-card cross-admin-numeros">
        <h3>Números</h3>
        <dl>
          <div><dt>Hoje</dt><dd>${hoje.length}</dd></div>
          <div><dt>7 dias</dt><dd>${semana.length}</dd></div>
          <div><dt>Na mesa</dt><dd>${etiquetas.length}</dd></div>
          <div><dt>Folhas impressas</dt><dd>${folhas}</dd></div>
        </dl>
        ${ultima ? `<p class="campo-ajuda">Última: <b class="tk-mono">${esc(ultima.codigo)}</b> · ${esc(ultima.por || '—')} · ${esc(Efeitos.tempoDesde(ultima.em))}</p>` : ''}
      </section>
      <section class="cross-admin-card">
        <h3>Por rota</h3>
        ${porRota.length ? `<ul class="cross-admin-lista">${porRota.slice(0, 6).map(([r, n]) => `<li><span class="cross-rota-tag">${esc(r)}</span><b>${n}</b></li>`).join('')}</ul>` : '<p class="campo-ajuda">Nada impresso ainda.</p>'}
        ${porPessoa.length ? `<h3>Por crachá</h3><ul class="cross-admin-lista">${porPessoa.slice(0, 4).map(([p, n]) => `<li><span>${esc(p)}</span><b>${n}</b></li>`).join('')}</ul>` : ''}
      </section>
    </div>`;
  if (ativo) document.getElementById(ativo)?.focus();
}
document.addEventListener('submit', async (e) => {
  const form = e.target.closest('.cross-admin-form');
  if (!form) return;
  e.preventDefault();
  if (form.dataset.form === 'pin') {
    const pin = document.getElementById('admNovoPin').value.trim();
    const r = await API.definirPinEtiqueta(pin);
    if (!r.ok) { Efeitos.toast(esc(r.dados.erro), { icone: ic('alerta'), tipo: 'alerta' }); return; }
    pinAtual = r.dados.pin;
    Efeitos.toast('PIN das etiquetas trocado.', { icone: ic('cadeado'), tipo: 'sucesso' });
  } else {
    const numero = document.getElementById('admNumero').value.replace(/\D/g, '');
    const r = await API.definirProximaEtiqueta(numero, '', BASE.id);
    if (!r.ok) { Efeitos.toast(esc(r.dados.erro), { icone: ic('alerta'), tipo: 'alerta' }); return; }
    proximo = r.dados.proximo;
    placar(); atualizarImpressora();
    Efeitos.toast(`A próxima etiqueta agora é <b>${esc(codigoDe(proximo))}</b>`, { icone: ic('check'), tipo: 'sucesso' });
  }
  document.activeElement?.blur();
  await atualizar();
  desenharAdmin();
});

/* ---------- Ver uma etiqueta ---------- */
function desenharVer() {
  const e = etiquetas.find((x) => x.id === vista);
  if (!e) { irPara('mesa'); return; }
  const t = EtiquetaCross.tamanho();
  const d = new Date(e.em);
  elPalco.innerHTML = `
    <section class="cross-ver entra-dir">
      <div class="cross-ver-etiqueta">${EtiquetaCross.html(e, { tamanho: t, pxPorMm: Math.min(520, elPalco.clientWidth - 80) / t.w })}</div>
      <dl class="cross-ver-dados">
        <div><dt>Código</dt><dd class="tk-mono">${esc(e.codigo)}</dd></div>
        <div><dt>Rota</dt><dd>${esc(e.rota)}</dd></div>
        <div><dt>Cópias</dt><dd>${copiasDe(e)}</dd></div>
        <div><dt>Base</dt><dd>${esc(BASE.titulo)}</dd></div>
        <div><dt>Impressa em</dt><dd>${esc(d.toLocaleDateString('pt-BR'))} às ${esc(hora(e.em))}</dd></div>
        <div><dt>Por</dt><dd>${esc(e.por || '—')}</dd></div>
        ${e.reimpressa ? `<div><dt>Reimpressa</dt><dd>${plural(e.reimpressa, 'vez', 'vezes')}</dd></div>` : ''}
      </dl>
    </section>`;
}

const qtdValida = (v) => Math.min(99, Math.max(1, Math.floor(Number(v)) || 0));

/** Imprimir de novo: o Helpy pergunta quantas (1, 4 ou a quantidade digitada). */
function perguntarReimpressao(id) {
  const e = etiquetas.find((x) => x.id === id);
  if (!e) return;
  let msg = null;
  const qtdDigitada = () => qtdValida(msg?.querySelector('.cross-qtd-helpy')?.value);
  helpy.calar();
  helpy.dizer(`<p>${ic('impressora')} Imprimir de novo a <strong>${esc(e.codigo)}</strong>. Quantas?</p>
    <label class="cross-qtd cross-qtd-balao"><span>Outra quantidade</span><input class="cross-qtd-helpy input tk-mono" inputmode="numeric" maxlength="2" placeholder="Qtd" aria-label="Quantas etiquetas imprimir" /></label>`, {
    humor: 'piscando', atraso: 150, segurar: true, layout: 'lado',
    aoMostrar: (m) => {
      msg = m;
      m.querySelector('.helpy-acoes')?.classList.add('helpy-acoes-icone');
      const campo = m.querySelector('.cross-qtd-helpy');
      campo?.addEventListener('keydown', (ev) => { ev.stopPropagation(); if (ev.key === 'Enter') { ev.preventDefault(); m.querySelector('[data-acao-qtd]')?.click(); } });
    },
    acoes: [
      { rotulo: '1', fn: () => reimprimir(e.id, 1) },
      { rotulo: '4', fn: () => reimprimir(e.id, 4) },
      { rotulo: `<span data-acao-qtd>${ic('impressora')}</span><span class="sr-only">Imprimir a quantidade digitada</span>`, destaque: true, fn: () => {
        const n = qtdDigitada();
        if (!n) { helpy.dizer('Digita quantas etiquetas (de 1 a 99) 😉', { humor: 'pensando', atraso: 150 }); return; }
        reimprimir(e.id, n);
      } },
    ],
  });
}
async function reimprimir(id, copias = 1) {
  const r = await API.reimprimirEtiqueta(id);
  if (!r.ok) { Efeitos.toast(esc(r.dados.erro), { icone: ic('alerta'), tipo: 'alerta' }); return; }
  const resultado = await EtiquetaCross.imprimir([r.dados], { copias }).catch((erro) => ({ ok: false, erro: erro.message }));
  if (resultado.ok) {
    Efeitos.toast(`Etiqueta <b>${esc(r.dados.codigo)}</b> impressa de novo${copias > 1 ? ` (×${copias})` : ''}`, { icone: ic('impressora'), tipo: 'sucesso' });
    helpy.dizer(`Pronto! ${copias > 1 ? `${copias} etiquetas` : 'A etiqueta'} <strong>${esc(r.dados.codigo)}</strong> ${copias > 1 ? 'foram' : 'foi'} pra impressora 🖨️`, { humor: 'feliz', atraso: 150 });
  } else avisarResultado(resultado, r.dados);
  await atualizar();
}

/** Copiar o código da etiqueta (etr9502482). */
async function copiarCodigo(botao) {
  const texto = botao.dataset.copiarCodigo;
  let ok = false;
  try { await navigator.clipboard.writeText(texto); ok = true; } catch {
    const t = document.createElement('textarea');
    t.value = texto; t.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.appendChild(t); t.select();
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    t.remove();
  }
  if (!ok) { Efeitos.toast('Não consegui copiar 😕', { icone: ic('alerta'), tipo: 'alerta' }); return; }
  botao.classList.add('copiado');
  botao.innerHTML = ic('check');
  setTimeout(() => { if (botao.isConnected) { botao.innerHTML = ic('copiar'); botao.classList.remove('copiado'); } }, 1500);
  Efeitos.toast(`Código <b>${esc(texto)}</b> copiado.`, { icone: ic('copiar'), tipo: 'sucesso' });
}

/** Baixar a imagem (PNG) da etiqueta aberta. */
async function baixarImagem(botao) {
  const e = etiquetas.find((x) => x.id === vista);
  const el = elPalco.querySelector('.cross-ver-etiqueta .etqx');
  if (!e || !el) return;
  botao.disabled = true;
  try {
    await Foto.baixar(el, `Etiqueta ${e.codigo} (rota ${e.rota})`);
    API.registrarAcao('Baixou a imagem da etiqueta', e.codigo, `Rota ${e.rota}`);
    Efeitos.toast(`Imagem da etiqueta <b>${esc(e.codigo)}</b> baixada.`, { icone: ic('download'), tipo: 'sucesso' });
  } catch (erro) {
    Efeitos.toast(esc(erro.message || 'Não consegui gerar a imagem.'), { icone: ic('alerta'), tipo: 'alerta' });
  } finally { botao.disabled = false; }
}

async function baixarPlanilha() {
  const lista = filtradas();
  if (!lista.length) { Efeitos.toast('Nenhuma etiqueta para baixar.', { icone: ic('alerta'), tipo: 'alerta' }); return; }
  const colunas = [
    { titulo: 'CÓDIGO', valor: (e) => e.codigo },
    { titulo: 'ROTA', valor: (e) => e.rota },
    { titulo: 'CÓPIAS', valor: (e) => String(copiasDe(e)) },
    { titulo: 'BASE', valor: () => BASE.titulo },
    { titulo: 'DATA', valor: (e) => EtiquetaCross.dados(e).data },
    { titulo: 'DIA', valor: (e) => EtiquetaCross.dados(e).dia },
    { titulo: 'HORA', valor: (e) => hora(e.em) },
    { titulo: 'IMPRESSA POR', valor: (e) => e.por || '' },
    { titulo: 'REIMPRESSA', valor: (e) => String(e.reimpressa || 0) },
  ];
  try {
    const nome = await Planilha.exportar('planilha', { volumes: lista, colunas, prefixo: `mutility-etiquetas-${prefixo}`, aba: 'Etiquetas' });
    API.registrarAcao('Baixou a planilha das etiquetas', nome, plural(lista.length, 'etiqueta', 'etiquetas'));
    Efeitos.toast(`Planilha <b>${esc(nome)}</b> baixada.`, { icone: ic('download'), tipo: 'sucesso' });
  } catch (erro) {
    console.error(erro);
    Efeitos.toast('Não consegui gerar a planilha. Tente de novo.', { icone: ic('alerta'), tipo: 'alerta' });
  }
}

/* ---------- Editar o número da próxima etiqueta ----------
   1) O PIN é pedido no balão do Helpy, igualzinho ao PIN do ICS (o administrador não precisa).
   2) Liberado: dois cliques na impressora e o visor vira um campo. Enter crava o número;
      daí em diante ela segue a partir dele, pulando os que já estão na mesa. */
const pin = { valor: '', erros: 0, bloqueadoAte: 0, liberado: ADMIN };
function pedirPinEtiqueta() {
  if (ADMIN || pin.liberado) {
    helpy.dizer(`Pode editar! 🔓 Dá <strong>dois cliques na impressora</strong> e escreve o número da próxima etiqueta.`, { humor: 'piscando', atraso: 150 });
    return;
  }
  helpy.calar();
  if (Date.now() < pin.bloqueadoAte) {
    helpy.dizer(`Opa, foram 3 PINs errados 🙅 Espera ${Math.ceil((pin.bloqueadoAte - Date.now()) / 1000)} segundinhos e tenta de novo.`, { humor: 'desconfiado', atraso: 150 });
    return;
  }
  let msg = null;
  helpy.dizer(`<p>Psiu... 🤫 Quer editar a <strong>próxima etiqueta</strong>?</p><p>Coloca o PIN aqui embaixo:</p>
    <label class="helpy-pin"><input type="password" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="PIN" />
      <span class="pin-pontos" aria-hidden="true"><i></i><i></i><i></i><i></i></span></label>`, {
    humor: 'desconfiado', atraso: 150, layout: 'lado',
    aoMostrar: (m) => {
      msg = m;
      const campo = m.querySelector('.helpy-pin input');
      if (!campo) return;
      const pontos = [...m.querySelectorAll('.pin-pontos i')];
      campo.addEventListener('input', () => {
        campo.value = campo.value.replace(/\D/g, '').slice(0, 4);
        pontos.forEach((p, i) => p.classList.toggle('cheio', i < campo.value.length));
        if (campo.value.length === 4) setTimeout(() => m.querySelector('.helpy-acao-destaque:not(:disabled)')?.click(), 180);
      });
      campo.addEventListener('keydown', (e) => {
        e.stopPropagation();   // as teclas do PIN não imprimem (1 e 4)
        if (e.key === 'Enter') { e.preventDefault(); m.querySelector('.helpy-acao-destaque:not(:disabled)')?.click(); }
      });
      setTimeout(() => campo.focus(), 50);
    },
    acoes: [
      { rotulo: 'Agora não', fn: () => {
        const campo = msg?.querySelector('.helpy-pin input');
        if (campo) { campo.value = ''; campo.disabled = true; }
        helpy.dizer('Tranquilo! O número segue subindo sozinho 👍', { humor: 'feliz', atraso: 200 });
      } },
      { rotulo: `${ic('cadeado-aberto')} Liberar`, destaque: true, fn: () => {
        const campo = msg?.querySelector('.helpy-pin input');
        if (campo) campo.disabled = true;
        conferirPin(campo?.value || '');
      } },
    ],
  });
}
async function conferirPin(valor) {
  const r = await API.pinEtiqueta(valor);
  if (!r.ok) {
    pin.erros += 1;
    if (pin.erros >= 3) {
      pin.erros = 0;
      pin.bloqueadoAte = Date.now() + 60000;
      helpy.dizer('Hmm... 3 PINs errados 🤨 Por segurança vou esperar 1 minutinho antes de deixar tentar de novo.', { humor: 'desconfiado', atraso: 200, som: 'nao' });
      return;
    }
    helpy.dizer('Ih, esse PIN não tá certo 🙅', { humor: 'surpreso', atraso: 200, layout: 'lado', som: 'nao', acoes: [
      { rotulo: 'Deixa pra lá', fn: () => helpy.dizer('Beleza! Quando precisar, é só clicar no botão de configurações da impressora 😉', { humor: 'feliz', atraso: 200 }) },
      { rotulo: `${ic('atualizar')} Tentar de novo`, destaque: true, fn: pedirPinEtiqueta },
    ] });
    return;
  }
  pin.erros = 0; pin.valor = valor; pin.liberado = true;
  document.getElementById('zebra')?.classList.add('editavel');
  helpy.dizer(`PIN certinho ✅ Agora dá <strong>dois cliques na impressora</strong> e escreve o número da próxima etiqueta.`, { humor: 'piscando', atraso: 200, som: 'liberado' });
}

/** Dois cliques na impressora (com o PIN liberado): o código do visor vira um campo. */
function editarNumeroNaImpressora() {
  if (imprimindo || etapa !== 'impressora') return;
  if (!pin.liberado) { pedirPinEtiqueta(); return; }
  const visor = document.getElementById('visorCodigo');
  if (!visor || visor.querySelector('input')) return;
  visor.innerHTML = `<span class="cross-visor-prefixo">${esc(prefixo)}</span><input class="cross-visor-campo" inputmode="numeric" maxlength="9" autocomplete="off" aria-label="Número da próxima etiqueta" value="${esc(String(proximo ?? ''))}" />`;
  const campo = visor.querySelector('input');
  campo.focus(); campo.select();
  let feito = false;
  const fim = async (gravar) => {
    if (feito) return; feito = true;
    const numero = campo.value.replace(/\D/g, '');
    if (gravar && numero && Number(numero) !== Number(proximo)) await salvarNumero(numero);
    visor.textContent = codigoDe(proximo);
  };
  campo.addEventListener('input', () => { campo.value = campo.value.replace(/\D/g, '').slice(0, 9); });
  campo.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); fim(true); } if (e.key === 'Escape') { e.preventDefault(); fim(false); } });
  campo.addEventListener('blur', () => fim(true));
}
async function salvarNumero(numero) {
  const r = await API.definirProximaEtiqueta(numero, pin.valor, BASE.id);
  if (!r.ok) { Efeitos.toast(esc(r.dados.erro || 'Não consegui salvar.'), { icone: ic('alerta'), tipo: 'alerta' }); return; }
  proximo = r.dados.proximo;
  if (!ADMIN) { pin.liberado = false; pin.valor = ''; document.getElementById('zebra')?.classList.remove('editavel'); }   // cravou: tranca de novo
  atualizarImpressora(); placar(); desenharAdmin();
  const pulou = Number(numero) !== Number(proximo);
  Efeitos.toast(`A próxima etiqueta agora é <b>${esc(codigoDe(proximo))}</b>`, { icone: ic('check'), tipo: 'sucesso' });
  helpy.dizer(pulou
    ? `A <strong>${esc(codigoDe(numero))}</strong> já está na mesa, então a próxima vai sair como <strong>${esc(codigoDe(proximo))}</strong> 👍`
    : `Cravado! A próxima etiqueta sai como <strong>${esc(codigoDe(proximo))}</strong> e daí segue subindo 👍`, { humor: 'feliz' });
  await atualizar();
}
document.addEventListener('dblclick', (e) => {
  if (e.target.closest('#zebra') && !e.target.closest('button, input')) { e.preventDefault(); editarNumeroNaImpressora(); return; }
  const rotaEl = e.target.closest('[data-rota-editar]');
  if (rotaEl) { e.preventDefault(); editarRota(rotaEl); }
});

/* ---------- Configurações: tamanho da etiqueta e a impressora ---------- */
const modalCfg = document.getElementById('modalEtiqueta');
function abrirConfig() {
  const $ = (id) => document.getElementById(id);
  const cfg = Impressao.config();
  const t = EtiquetaCross.tamanho();
  $('cfgMetodo').innerHTML = Object.entries(Impressao.METODOS).map(([id, nome]) => `<option value="${id}" ${id === cfg.metodo ? 'selected' : ''}>${esc(nome)}</option>`).join('');
  $('cfgDpi').value = String(cfg.dpi);
  $('cfgIp').value = cfg.ip || '';
  $('cfgLargura').value = t.w; $('cfgAltura').value = t.h;
  desenharTamanhos();
  previaConfig();
  modalCfg.showModal();
  verificarZebra();
}
function desenharTamanhos() {
  const t = EtiquetaCross.tamanho();
  const igual = (x) => x.w === t.w && x.h === t.h;
  const personalizado = !EtiquetaCross.TAMANHOS.some(igual);
  document.getElementById('cfgTamanhos').innerHTML = [
    ...EtiquetaCross.TAMANHOS.map((x) => `<button type="button" class="cross-tam ${igual(x) ? 'ativo' : ''}" data-tam="${x.w}x${x.h}" aria-pressed="${igual(x)}">
      <span class="cross-tam-forma" style="--a:${(x.h / x.w).toFixed(3)}"></span><b>${x.nome}</b><small>${x.dica}</small></button>`),
    `<button type="button" class="cross-tam ${personalizado ? 'ativo' : ''}" data-tam="outro" aria-pressed="${personalizado}"><span class="cross-tam-forma cross-tam-livre"></span><b>Personalizado</b><small>Largura × altura em mm</small></button>`,
  ].join('');
  document.getElementById('cfgMedida').hidden = !personalizado;
}
function previaConfig() {
  const t = EtiquetaCross.tamanho();
  const cfg = Impressao.config();
  const k = Math.min(380 / t.w, 260 / t.h);
  document.getElementById('cfgPrevia').innerHTML = EtiquetaCross.html(EtiquetaCross.exemplo(), { tamanho: t, pxPorMm: k });
  document.getElementById('cfgLegenda').textContent = `${t.w} × ${t.h} mm · ${Math.round(t.w * cfg.dpi / 25.4)} × ${Math.round(t.h * cfg.dpi / 25.4)} pontos a ${cfg.dpi} dpi${t.w === 100 && t.h === 50 ? ' · padrão' : ''}`;
  if (etapa === 'mesa' || etapa === 'ver') desenhar();
}
async function verificarZebra() {
  const el = document.getElementById('cfgStatus');
  el.className = 'impressora-status';
  el.innerHTML = `${ic('relogio')} Procurando a Zebra pelo Browser Print…`;
  const z = await Impressao.impressoraZebra();
  el.className = `impressora-status ${z ? 'ok' : 'erro'}`;
  el.innerHTML = z
    ? `${ic('check-circulo')} Zebra encontrada: <b>${esc(z.name || 'impressora')}</b>`
    : `${ic('alerta')} O Zebra Browser Print não respondeu.${Impressao.config().metodo === 'auto' ? ' As etiquetas vão abrir a janela de impressão.' : ''}`;
}
modalCfg.addEventListener('click', async (e) => {
  if (e.target === modalCfg || e.target.closest('[data-fechar-etiqueta]')) { modalCfg.close(); return; }
  const tam = e.target.closest('[data-tam]');
  if (tam) {
    if (tam.dataset.tam === 'outro') {
      document.querySelectorAll('.cross-tam').forEach((b) => { b.classList.toggle('ativo', b === tam); b.setAttribute('aria-pressed', String(b === tam)); });
      document.getElementById('cfgMedida').hidden = false;
      document.getElementById('cfgLargura').focus();
      return;
    }
    const [w, h] = tam.dataset.tam.split('x').map(Number);
    EtiquetaCross.salvarTamanho({ w, h });
    document.getElementById('cfgLargura').value = w; document.getElementById('cfgAltura').value = h;
    desenharTamanhos(); previaConfig();
    return;
  }
  if (e.target.closest('#cfgPadrao')) {
    EtiquetaCross.salvarTamanho(EtiquetaCross.PADRAO);
    document.getElementById('cfgLargura').value = EtiquetaCross.PADRAO.w; document.getElementById('cfgAltura').value = EtiquetaCross.PADRAO.h;
    desenharTamanhos(); previaConfig();
    Efeitos.toast('Etiqueta de volta ao padrão: 100 × 50 mm.', { icone: ic('check'), tipo: 'sucesso' });
    return;
  }
  if (e.target.closest('#cfgTeste')) {
    modalCfg.close();
    const r = await EtiquetaCross.imprimir([EtiquetaCross.exemplo()], { copias: 1 }).catch((erro) => ({ ok: false, erro: erro.message }));
    Efeitos.toast(r.ok ? (r.via === 'zebra' ? `Etiqueta de teste enviada para <b>${esc(r.impressora)}</b>` : r.via === 'nenhum' ? 'Impressão desligada (só a animação).' : 'Etiqueta de teste enviada para a janela de impressão')
      : esc(r.erro), { icone: ic(r.ok ? 'impressora' : 'alerta'), tipo: r.ok ? 'sucesso' : 'alerta' });
  }
});
['cfgLargura', 'cfgAltura'].forEach((id) => document.getElementById(id).addEventListener('change', () => {
  const w = Number(document.getElementById('cfgLargura').value); const h = Number(document.getElementById('cfgAltura').value);
  if (!w || !h) return;
  EtiquetaCross.salvarTamanho({ w, h });
  const t = EtiquetaCross.tamanho();
  document.getElementById('cfgLargura').value = t.w; document.getElementById('cfgAltura').value = t.h;
  previaConfig();
}));
['cfgMetodo', 'cfgDpi', 'cfgIp'].forEach((id) => document.getElementById(id).addEventListener('change', () => {
  Impressao.salvar({ metodo: document.getElementById('cfgMetodo').value, dpi: Number(document.getElementById('cfgDpi').value), ip: document.getElementById('cfgIp').value.trim() });
  previaConfig();
  if (id === 'cfgMetodo') verificarZebra();
}));

/* ---------- Cliques e teclas ---------- */
document.addEventListener('click', (e) => {
  const alvo = (s) => e.target.closest(s);
  if (alvo('dialog')) return;
  if (alvo('.tkp-caixa, .email-caixa')) return;   // a caixinha (change cuida)
  if (alvo('[data-gerar]')) irPara('escolha');
  else if (alvo('[data-ir]')) irPara(alvo('[data-ir]').dataset.ir);
  else if (alvo('[data-imp-config]')) oferecerConfigImpressora();
  else if (alvo('[data-imprimir-qtd]')) imprimirQtd();
  else if (alvo('[data-imprimir-id-qtd]')) imprimirIdQtd();
  else if (alvo('[data-imprimir-id]')) imprimirId(Number(alvo('[data-imprimir-id]').dataset.imprimirId));
  else if (alvo('[data-imprimir]')) imprimir(Number(alvo('[data-imprimir]').dataset.imprimir));
  else if (alvo('[data-copiar-codigo]')) copiarCodigo(alvo('[data-copiar-codigo]'));
  else if (alvo('[data-foto-etiqueta]')) baixarImagem(alvo('[data-foto-etiqueta]'));
  else if (alvo('[data-ver-pin]')) { pinVisivel = !pinVisivel; desenharAdmin(); }
  else if (alvo('[data-visao]')) { visao = alvo('[data-visao]').dataset.visao; salvarPreferencia(CHAVE_VISAO, visao); desenharMesa(); }
  else if (alvo('[data-mostrar-mais]')) { mostrar += 48; desenharMesa(); }
  else if (alvo('[data-excluir-marcados]')) perguntarExclusao([...selecionados]);
  else if (alvo('[data-excluir]')) perguntarExclusao([alvo('[data-excluir]').dataset.excluir]);
  else if (alvo('[data-reimprimir]')) perguntarReimpressao(alvo('[data-reimprimir]').dataset.reimprimir);
  else if (alvo('[data-baixar]')) baixarPlanilha();
  else if (alvo('[data-ver]')) irPara('ver', { id: alvo('[data-ver]').dataset.ver });
});
document.addEventListener('change', (e) => {
  const caixa = e.target.closest('[data-marcar], [data-marcar-todos]');
  if (!caixa) return;
  if (caixa.matches('[data-marcar-todos]')) {
    filtradas().slice(0, 600).forEach((x) => { if (caixa.checked) selecionados.add(x.id); else selecionados.delete(x.id); });
    desenharMesa();
    return;
  }
  const id = caixa.dataset.marcar;
  if (caixa.checked) selecionados.add(id); else selecionados.delete(id);
  caixa.closest('.cross-item, tr')?.classList.toggle('marcado', caixa.checked);
  const todos = document.querySelector('[data-marcar-todos]');
  if (todos) { const l = filtradas().slice(0, 600); todos.checked = l.length > 0 && l.every((x) => selecionados.has(x.id)); }
  cabecalho();
});
document.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return;
  const digitando = e.target.matches?.('input, textarea, select');
  if (e.key === 'Enter' && e.target.id === 'impQtd') { e.preventDefault(); imprimirQtd(); return; }
  if (e.key === 'Enter' && e.target.id === 'idQtd') { e.preventDefault(); imprimirIdQtd(); return; }
  if (e.key === 'Enter' && e.target.id === 'idTexto') { e.preventDefault(); imprimirIdQtd(); return; }   // Qtd vazio = 1
  if (e.key === 'Escape' && e.target.id === 'idTexto') { e.preventDefault(); e.target.blur(); return; }
  if (etapa === 'impressora' && !digitando && (e.key === '1' || e.key === '4')) { e.preventDefault(); imprimir(Number(e.key)); return; }
  if (e.key === 'Enter' && e.target.matches?.('tr[data-ver]')) irPara('ver', { id: e.target.dataset.ver });
  if (e.key === 'Escape') {
    if (!digitando && etapa !== 'mesa' && !imprimindo) irPara(etapa === 'impressora' || etapa === 'identificacao' ? 'escolha' : 'mesa');
  }
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'idTexto') escreverId(e.target);
  else if (e.target.id === 'impQtd' || e.target.id === 'idQtd' || e.target.matches?.('.cross-qtd-helpy')) e.target.value = e.target.value.replace(/[^0-9]/g, '').slice(0, 2);
  else if (e.target.id === 'admNovoPin') e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4);
  else if (e.target.id === 'admNumero') e.target.value = e.target.value.replace(/\D/g, '').slice(0, 9);
});

/* ---------- Início ---------- */
(async () => {
  if (!usuario) return;
  Sessao.montarMenu(usuario);
  await atualizar();
  desenhar();
  helpy.dizer(`<p>Oi, <strong>${apelido()}</strong>! 👋 Tudo pronto para as etiquetas de rota da <strong>${esc(BASE.titulo)}</strong>.</p>
    <p>A próxima sai como <strong>${esc(codigoDe(proximo))}</strong>.</p>`, {
    humor: 'acenando', atraso: 400,
    acoes: [{ rotulo: `${ic('mais')} Gerar etiqueta`, destaque: true, fn: () => irPara('escolha') }],
  });
  // Jeito de amigo (sem mini jogo nesta tela): horários e lembrete de água
  helpy.viver({ nome: apelido(), id: usuario.id, podeFalar: () => !imprimindo && etapa !== 'impressora' && etapa !== 'identificacao' });
  EtiquetaCross.fontePronta();   // a letra da etiqueta de identificação já fica carregada
  setInterval(() => { if (!document.hidden && !imprimindo) atualizar(); }, 8000);
})();
