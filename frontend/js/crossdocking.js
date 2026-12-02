/* =========================================================
   crossdocking.js — Crossdocking: as etiquetas de ROTA
   (a única função do crachá CROSS ETR; o administrador também usa)
   - Mesa: as últimas etiquetas impressas (no lugar dos tickets).
   - Gerar etiqueta: a impressora Zebra na tela. Escolhe a ROTA
     (SAO, ETR, TZX…) e aperta 1 ou 4: a etiqueta sai da impressora,
     vai para a mão do Helpy e é enviada para a Zebra de verdade.
   - O código é progressivo (etr9502482 → etr9502483…). Para mudar o
     número da próxima, o lápis pede o PIN de 4 dígitos.
   - Histórico de etiquetas: todas as que o Helpy pegou.
   O desenho da etiqueta (HTML e ZPL) fica em js/etiqueta-cross.js.
   ========================================================= */

const usuario = Sessao.exigir(['usuario', 'admin'], { funcao: 'crossdocking' });
const esc = TicketUI.esc;
const elPalco = document.getElementById('crossPalco');
const elAcao = document.getElementById('crossAcao');
const elTitulo = document.getElementById('tituloTampo');
const BASE = Sessao.base() || Sessao.BASES[0];

document.getElementById('helpyAvatar').outerHTML = Helpy.avatar('acenando');
const helpy = new Helpy(document.getElementById('helpyRaiz'), document.getElementById('helpyFeed'), { balao: true });
const escritorio = Escritorio.montar({
  config: [{ rotulo: `${ic('etiqueta')} Tamanho da etiqueta`, fn: () => { abrirConfig(); helpy.dizer('Abri o ajuste da etiqueta 📏 O padrão é 100 × 50 mm, igual à etiqueta de exemplo.', { humor: 'feliz', atraso: 200 }); } }],
});
const apelido = () => esc(Helpy.apelido(usuario?.nome));

const ROTAS = ['SAO', 'ETR', 'TZX'];
const CHAVE_ROTA = `mutility-cross-rota:${usuario?.id || 'anon'}`;
const rotaValida = (r) => /^[A-Z]{2,4}$/.test(String(r || ''));

let etiquetas = [];        // mais novas primeiro
let proximo = null;        // número da próxima etiqueta
let prefixo = BASE.prefixo || 'etr';
let etapa = 'mesa';        // mesa | impressora | ver | historico
let vista = null;          // id da etiqueta aberta
let voltarPara = 'mesa';
let imprimindo = false;
let rota = (() => { const r = lerPreferencia(CHAVE_ROTA, 'SAO'); return rotaValida(r) ? r : 'SAO'; })();
const filtro = { busca: '', rota: 'todas', periodo: '7' };

const tecla = (classe, atributos, html) => `<button type="button" class="btn ${classe}" ${atributos}>${html}</button>`;
const codigoDe = (n) => `${prefixo}${n}`;
const mesmoDiaQue = (iso, d = new Date()) => { const x = new Date(iso); return x.getFullYear() === d.getFullYear() && x.getMonth() === d.getMonth() && x.getDate() === d.getDate(); };
const hora = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
/** A etiqueta que ainda vai sair (para a prévia). */
const proximaFicticia = () => ({ codigo: codigoDe(proximo ?? ''), rota, base: BASE.id, em: new Date().toISOString() });

/* ---------- Dados ---------- */
async function atualizar() {
  const r = await API.etiquetas(BASE.id);
  if (!r.ok) {
    if (r.status === 403) { location.replace(Sessao.destino(usuario)); return; }
    Efeitos.toast(esc(r.dados.erro || 'Não consegui ler as etiquetas.'), { icone: ic('alerta'), tipo: 'alerta' });
    return;
  }
  const assinatura = JSON.stringify([r.dados.proximo, r.dados.etiquetas.length, r.dados.etiquetas[0]?.id, r.dados.etiquetas.reduce((t, e) => t + (e.reimpressa || 0), 0)]);
  const mudou = assinatura !== atualizar.ultima;
  if (!imprimindo) atualizar.ultima = assinatura;
  etiquetas = r.dados.etiquetas;
  proximo = r.dados.proximo;
  prefixo = r.dados.prefixo || prefixo;
  placar();
  if (!mudou || imprimindo) return;
  if (etapa === 'impressora') { atualizarImpressora(); return; }   // não redesenha a impressora (pode estar imprimindo)
  if (document.activeElement?.closest?.('.cross-filtros')) { desenharTabela(); return; }
  desenhar();
}
window.atualizar = atualizar;   // o banco online chama quando outro computador imprime

function placar() {
  const hoje = etiquetas.filter((e) => mesmoDiaQue(e.em)).length;
  const semana = etiquetas.filter((e) => Date.now() - new Date(e.em) < 7 * 86400000).length;
  Efeitos.contarAte(document.getElementById('crossHoje'), hoje);
  Efeitos.contarAte(document.getElementById('crossSemana'), semana);
  document.getElementById('crossProxima').textContent = proximo ? codigoDe(proximo) : '—';
}
const elScore = document.getElementById('crossScore');
elScore.addEventListener('click', () => irPara('historico'));
elScore.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); irPara('historico'); } });

/* ---------- Navegação entre as telas ---------- */
function irPara(nova, { id = null } = {}) {
  if (imprimindo) return;
  if (nova === 'ver') { voltarPara = etapa === 'ver' ? voltarPara : etapa; vista = id; }
  etapa = nova;
  desenhar();
  elPalco.scrollTop = 0;
}

function cabecalho() {
  const esq = []; const dir = [];
  const gerar = tecla('btn-primary', 'data-gerar', `${ic('mais')} Gerar etiqueta`);
  if (etapa === 'mesa') {
    elTitulo.innerHTML = `${ic('etiqueta')} Crossdocking <span class="titulo-filtro">· ${esc(BASE.titulo)}</span>`;
    dir.push(tecla('', 'data-ir="historico"', `${ic('arquivo')} Histórico de etiquetas`), gerar);
  } else if (etapa === 'impressora') {
    elTitulo.innerHTML = `${ic('impressora')} Gerar etiqueta`;
    esq.push(tecla('btn-voltar', 'data-ir="mesa"', '← Voltar para a mesa'));
    dir.push(tecla('key--icon', `data-config title="Tamanho da etiqueta e impressora" aria-label="Tamanho da etiqueta e impressora"`, ic('ferramenta')));
  } else if (etapa === 'historico') {
    elTitulo.innerHTML = `${ic('arquivo')} Histórico de etiquetas`;
    esq.push(tecla('btn-voltar', 'data-ir="mesa"', '← Voltar para a mesa'));
    dir.push(tecla('key--icon', 'data-baixar title="Baixar a planilha do histórico" aria-label="Baixar a planilha do histórico"', ic('baixar-planilha')), gerar);
  } else if (etapa === 'ver') {
    const e = etiquetas.find((x) => x.id === vista);
    elTitulo.innerHTML = `${ic('etiqueta')} Etiqueta ${esc(e?.codigo || '')}`;
    esq.push(tecla('btn-voltar', `data-ir="${voltarPara}"`, voltarPara === 'historico' ? '← Voltar para o histórico' : '← Voltar para a mesa'));
    if (e) dir.push(tecla('btn-primary', `data-reimprimir="${esc(e.id)}"`, `${ic('impressora')} Imprimir de novo`));
  }
  elAcao.innerHTML = `<div class="acao-lado">${esq.join('')}</div><div class="acao-lado acao-dir">${dir.join('')}</div>`;
}

function desenhar() {
  cabecalho();
  document.body.dataset.crossEtapa = etapa;
  if (etapa === 'impressora') desenharImpressora();
  else if (etapa === 'historico') desenharHistorico();
  else if (etapa === 'ver') desenharVer();
  else desenharMesa();
}

/* ---------- Mesa: as últimas etiquetas ---------- */
function cartao(e, i) {
  const t = EtiquetaCross.tamanho();
  const giro = ((e.numero * 7) % 5) - 2;   // cada etiqueta um pouquinho torta, sempre do mesmo jeito
  return `<li style="--giro:${giro * .6}deg; --i:${i}">
    <button type="button" class="cross-cartao" data-ver="${esc(e.id)}" aria-label="Abrir a etiqueta ${esc(e.codigo)}, rota ${esc(e.rota)}">
      ${EtiquetaCross.html(e, { tamanho: t, pxPorMm: 232 / t.w })}
      <span class="cross-cartao-info"><b>${esc(e.codigo)}</b><span>Rota ${esc(e.rota)} · ${esc(Efeitos.tempoDesde(e.em))}</span></span>
    </button></li>`;
}
function desenharMesa() {
  const ultimas = etiquetas.slice(0, 12);
  if (!ultimas.length) {
    elPalco.innerHTML = `
      <div class="cross-vazio entra-dir">
        <span class="cross-vazio-ic">${ic('etiqueta')}</span>
        <h3>Nenhuma etiqueta impressa ainda</h3>
        <p>A primeira vai sair com o código <strong class="tk-mono">${esc(codigoDe(proximo ?? ''))}</strong>.</p>
        ${tecla('btn-primary btn-lg', 'data-gerar', `${ic('mais')} Gerar etiqueta`)}
      </div>`;
    return;
  }
  const hoje = etiquetas.filter((e) => mesmoDiaQue(e.em)).length;
  elPalco.innerHTML = `
    <div class="cross-mesa entra-dir">
      <p class="cross-mesa-legenda">${ic('relogio')} Últimas etiquetas impressas · <strong>${plural(hoje, 'hoje', 'hoje')}</strong></p>
      <ul class="cross-ultimas">${ultimas.map(cartao).join('')}</ul>
      ${etiquetas.length > ultimas.length ? `<p class="cross-mais">${tecla('', 'data-ir="historico"', `${ic('arquivo')} Ver todas as ${etiquetas.length} no histórico`)}</p>` : ''}
    </div>`;
}

/* ---------- A impressora ---------- */
function desenharImpressora() {
  const outra = !ROTAS.includes(rota);
  elPalco.innerHTML = `
    <section class="cross-imp entra-dir">
      <div class="zebra-cena">
        <div class="zebra" id="zebra">
          <div class="zebra-tampa"><span class="zebra-modelo">ZT410</span><span class="zebra-janela" aria-hidden="true"><i></i></span></div>
          <div class="zebra-frente">
            <div class="zebra-visor" aria-live="polite">
              <small>PRÓXIMA</small>
              <b id="visorCodigo">${esc(codigoDe(proximo ?? ''))}</b>
              <small>ROTA <span id="visorRota">${esc(rota)}</span> · ${esc(BASE.sigla)}</small>
            </div>
            <div class="zebra-teclas" role="group" aria-label="Quantas etiquetas imprimir">
              <button type="button" class="zebra-tecla" data-imprimir="1" title="Imprimir 1 etiqueta (tecla 1)"><b>1</b><small>etiqueta</small></button>
              <button type="button" class="zebra-tecla" data-imprimir="4" title="Imprimir 4 etiquetas de uma vez (tecla 4)"><b>4</b><small>etiquetas</small></button>
            </div>
            <span class="zebra-luz" id="zebraLuz" aria-hidden="true"></span>
          </div>
          <div class="zebra-boca" aria-hidden="true"></div>
        </div>
        <div class="zebra-saida" id="zebraSaida" aria-hidden="true"></div>
        <p class="zebra-status" id="zebraStatus" aria-live="polite">Escolha a rota e aperte <b>1</b> ou <b>4</b>.</p>
      </div>

      <div class="cross-painel">
        <div class="cross-bloco">
          <h3>Rota</h3>
          <div class="cross-rotas" role="radiogroup" aria-label="Rota da etiqueta">
            ${ROTAS.map((r) => `<button type="button" class="cross-rota ${r === rota ? 'ativo' : ''}" role="radio" aria-checked="${r === rota}" data-rota="${r}">${r}</button>`).join('')}
            <label class="cross-rota cross-rota-outra ${outra ? 'ativo' : ''}" title="Outra rota (2 a 4 letras)">
              <span class="sr-only">Outra rota</span>
              <input id="rotaOutra" maxlength="4" autocomplete="off" spellcheck="false" placeholder="Outra" value="${outra ? esc(rota) : ''}" />
            </label>
          </div>
        </div>
        <div class="cross-bloco">
          <h3>Próxima etiqueta</h3>
          <div class="cross-proxima">
            <code class="tk-mono" id="painelCodigo">${esc(codigoDe(proximo ?? ''))}</code>
            ${tecla('btn-sm', 'data-editar-numero title="Editar o número (pede o PIN)"', `${ic('caneta')} Editar`)}
          </div>
          <p class="campo-ajuda">O número sobe sozinho a cada etiqueta impressa.</p>
        </div>
        <div class="cross-bloco">
          <h3>Prévia</h3>
          <div class="cross-previa" id="painelPrevia"></div>
          <p class="campo-ajuda" id="painelTamanho"></p>
        </div>
      </div>
    </section>`;
  atualizarImpressora();
}

function atualizarImpressora() {
  const codigo = codigoDe(proximo ?? '');
  const set = (id, valor) => { const el = document.getElementById(id); if (el) el.textContent = valor; };
  set('visorCodigo', codigo); set('painelCodigo', codigo); set('visorRota', rota);
  const previa = document.getElementById('painelPrevia');
  const t = EtiquetaCross.tamanho();
  if (previa) previa.innerHTML = EtiquetaCross.html(proximaFicticia(), { tamanho: t, pxPorMm: 300 / t.w });
  set('painelTamanho', `${t.w} × ${t.h} mm${t.w === 100 && t.h === 50 ? ' (padrão)' : ''} · muda na engrenagem do Helpy`);
  document.querySelectorAll('.cross-rota[data-rota]').forEach((b) => { const ativo = b.dataset.rota === rota; b.classList.toggle('ativo', ativo); b.setAttribute('aria-checked', String(ativo)); });
  document.querySelector('.cross-rota-outra')?.classList.toggle('ativo', !ROTAS.includes(rota));
}

function escolherRota(r) {
  const nova = String(r || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  if (!rotaValida(nova)) return false;
  rota = nova;
  salvarPreferencia(CHAVE_ROTA, rota);
  atualizarImpressora();
  return true;
}

/** Aperta o 1 ou o 4: grava (reserva os códigos), a etiqueta sai, vai para o Helpy e segue para a Zebra. */
async function imprimir(qtd) {
  if (imprimindo || etapa !== 'impressora') return;
  if (!rotaValida(rota)) { helpy.dizer('Escolhe a rota primeiro (SAO, ETR, TZX ou outra) 😉', { humor: 'pensando' }); return; }
  imprimindo = true;
  const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const zebra = document.getElementById('zebra');
  const saida = document.getElementById('zebraSaida');
  const status = document.getElementById('zebraStatus');
  document.querySelectorAll('[data-imprimir], [data-editar-numero], .cross-rota, #rotaOutra, [data-ir]').forEach((b) => { b.disabled = true; });
  helpy.calar();
  try {
    const r = await API.imprimirEtiquetas(rota, qtd, BASE.id);
    if (!r.ok) {
      status.innerHTML = `${ic('alerta')} ${esc(r.dados.erro)}`;
      helpy.dizer(esc(r.dados.erro), { humor: 'alerta', tipo: 'alerta' });
      return;
    }
    const novas = r.dados.etiquetas;
    proximo = r.dados.proximo;
    etiquetas = [...novas.slice().reverse(), ...etiquetas];
    placar();
    // 1) as etiquetas saem da impressora, uma atrás da outra
    zebra.classList.add('imprimindo');
    status.textContent = novas.length > 1 ? `Imprimindo ${novas.length} etiquetas…` : 'Imprimindo a etiqueta…';
    const t = EtiquetaCross.tamanho();
    saida.innerHTML = '';
    for (const [i, e] of novas.entries()) {
      const papel = document.createElement('div');
      papel.className = 'zebra-papel';
      papel.style.setProperty('--i', i);
      papel.innerHTML = EtiquetaCross.html(e, { tamanho: t, pxPorMm: 250 / t.w });
      saida.appendChild(papel);
      document.getElementById('visorCodigo').textContent = e.codigo;
      await espera(novas.length > 1 ? 620 : 1100);
    }
    atualizarImpressora();
    zebra.classList.remove('imprimindo');
    await espera(350);
    // 2) jogando para a mão do Helpy
    status.textContent = novas.length > 1 ? 'Jogando as etiquetas para o Helpy…' : 'Jogando a etiqueta para o Helpy…';
    const escritorioEl = document.querySelector('.escritorio');
    const helpyEl = escritorioEl?.querySelector('.helpy-avatar') || escritorioEl;
    helpy.humor('acenando');
    const papeis = [...saida.querySelectorAll('.zebra-papel')].reverse();
    await Promise.all(papeis.map((p, i) => espera(i * 160).then(async () => {
      if (!helpyEl) return;
      const alvo = p.querySelector('.etqx') || p;
      const voo = Efeitos.voar(alvo, helpyEl, { duracao: 900, escalaFinal: .16 });
      p.style.visibility = 'hidden';
      await voo;
    })));
    if (escritorioEl) {
      const mao = document.createElement('span');
      mao.className = 'ticket-na-mao';
      mao.innerHTML = `${ic('etiqueta')} ${novas.length > 1 ? `${novas.length} etiquetas` : esc(novas[0].codigo)}`;
      escritorioEl.appendChild(mao);
      escritorioEl.classList.remove('pegou'); void escritorioEl.offsetWidth; escritorioEl.classList.add('pegou');
      setTimeout(() => mao.remove(), 2200);
    }
    helpy.humor('comemorando', 1400);
    saida.innerHTML = '';
    // 3) e daí direto para a Zebra
    status.textContent = 'Enviando para a impressora Zebra…';
    const resultado = await EtiquetaCross.imprimir(novas).catch((erro) => ({ ok: false, erro: erro.message }));
    avisarResultado(resultado, novas);
    status.innerHTML = resultado.ok
      ? `${ic('check-circulo')} ${novas.length > 1 ? `${novas.length} etiquetas impressas` : `Etiqueta ${esc(novas[0].codigo)} impressa`}. Pode apertar de novo.`
      : `${ic('alerta')} As etiquetas foram salvas, mas não saíram na Zebra.`;
  } finally {
    imprimindo = false;
    document.querySelectorAll('[data-imprimir], [data-editar-numero], .cross-rota, #rotaOutra, [data-ir]').forEach((b) => { b.disabled = false; });
    document.getElementById('zebra')?.classList.remove('imprimindo');
  }
}

/** Conta como foi a impressão física (Zebra, janela do navegador ou erro). */
function avisarResultado(r, lista) {
  const qual = lista.length > 1 ? `${lista.length} etiquetas` : `a etiqueta <strong>${esc(lista[0].codigo)}</strong>`;
  if (r.ok) {
    if (r.via === 'zebra') Efeitos.toast(`${lista.length > 1 ? `${lista.length} etiquetas enviadas` : `Etiqueta <b>${esc(lista[0].codigo)}</b> enviada`} para <b>${esc(r.impressora)}</b>`, { icone: ic('impressora'), tipo: 'sucesso' });
    else if (r.via === 'janela') Efeitos.toast(`${lista.length > 1 ? 'Etiquetas enviadas' : 'Etiqueta enviada'} para a janela de impressão`, { icone: ic('impressora'), tipo: 'sucesso' });
    helpy.dizer(`<p>Peguei ${qual} da rota <strong>${esc(lista[0].rota)}</strong> ✅</p>${lista.length > 1 ? Helpy.listaTickets(lista.map((e) => ({ codigo: e.codigo }))) : ''}
      <p>A próxima é a <strong>${esc(codigoDe(proximo))}</strong>.</p>`, { humor: 'feliz', tipo: 'sucesso' });
    return;
  }
  helpy.dizer(`<p>${ic('alerta')} Salvei ${qual} no histórico, mas <strong>não saiu na Zebra</strong>.</p><p>${esc(r.erro || '')}</p>`, {
    humor: 'alerta', tipo: 'alerta', segurar: true,
    acoes: [
      { rotulo: `${ic('impressora')} Tentar de novo`, destaque: true, fn: async () => avisarResultado(await EtiquetaCross.imprimir(lista).catch((erro) => ({ ok: false, erro: erro.message })), lista) },
      { rotulo: `${ic('ferramenta')} Ajustar a impressora`, fn: () => abrirConfig() },
    ],
  });
}

/* ---------- Ver uma etiqueta ---------- */
function desenharVer() {
  const e = etiquetas.find((x) => x.id === vista);
  if (!e) { irPara(voltarPara); return; }
  const t = EtiquetaCross.tamanho();
  const d = new Date(e.em);
  elPalco.innerHTML = `
    <section class="cross-ver entra-dir">
      <div class="cross-ver-etiqueta">${EtiquetaCross.html(e, { tamanho: t, pxPorMm: Math.min(520, elPalco.clientWidth - 80) / t.w })}</div>
      <dl class="cross-ver-dados">
        <div><dt>Código</dt><dd class="tk-mono">${esc(e.codigo)}</dd></div>
        <div><dt>Rota</dt><dd>${esc(e.rota)}</dd></div>
        <div><dt>Base</dt><dd>${esc(BASE.titulo)}</dd></div>
        <div><dt>Impressa em</dt><dd>${esc(d.toLocaleDateString('pt-BR'))} às ${esc(hora(e.em))}</dd></div>
        <div><dt>Por</dt><dd>${esc(e.por || '—')}</dd></div>
        ${e.reimpressa ? `<div><dt>Reimpressa</dt><dd>${plural(e.reimpressa, 'vez', 'vezes')}</dd></div>` : ''}
      </dl>
    </section>`;
}

async function reimprimir(id, botao) {
  if (botao) botao.disabled = true;
  try {
    const r = await API.reimprimirEtiqueta(id);
    if (!r.ok) { Efeitos.toast(esc(r.dados.erro), { icone: ic('alerta'), tipo: 'alerta' }); return; }
    const resultado = await EtiquetaCross.imprimir([r.dados]).catch((erro) => ({ ok: false, erro: erro.message }));
    if (resultado.ok) Efeitos.toast(`Etiqueta <b>${esc(r.dados.codigo)}</b> impressa de novo`, { icone: ic('impressora'), tipo: 'sucesso' });
    else avisarResultado(resultado, [r.dados]);
    await atualizar();
  } finally { if (botao) botao.disabled = false; }
}

/* ---------- Histórico de etiquetas ---------- */
const PERIODOS = { hoje: 'Hoje', 7: 'Últimos 7 dias', 30: 'Últimos 30 dias', tudo: 'Tudo' };
function filtradas() {
  const b = filtro.busca.trim().toLowerCase();
  const agora = Date.now();
  return etiquetas.filter((e) => {
    if (filtro.rota !== 'todas' && e.rota !== filtro.rota) return false;
    if (filtro.periodo === 'hoje' && !mesmoDiaQue(e.em)) return false;
    if (/^\d+$/.test(filtro.periodo) && agora - new Date(e.em) > Number(filtro.periodo) * 86400000) return false;
    return !b || e.codigo.toLowerCase().includes(b) || String(e.por || '').toLowerCase().includes(b);
  });
}
function desenharHistorico() {
  const rotas = [...new Set(etiquetas.map((e) => e.rota))].sort();
  if (filtro.rota !== 'todas' && !rotas.includes(filtro.rota)) filtro.rota = 'todas';
  elPalco.innerHTML = `
    <section class="cross-hist entra-dir">
      <div class="cross-filtros" data-livre>
        <label class="busca cross-busca">${ic('olho')}<input type="search" id="histBusca" placeholder="Buscar código ou quem imprimiu" value="${esc(filtro.busca)}" autocomplete="off" aria-label="Buscar no histórico" /></label>
        <label class="cross-filtro">Rota <select class="input" id="histRota"><option value="todas">Todas</option>${rotas.map((r) => `<option ${r === filtro.rota ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select></label>
        <label class="cross-filtro">Período <select class="input" id="histPeriodo">${Object.entries(PERIODOS).map(([v, t]) => `<option value="${v}" ${v === filtro.periodo ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      </div>
      <div class="cross-tabela-caixa" id="histTabela"></div>
    </section>`;
  desenharTabela();
}
function desenharTabela() {
  const caixa = document.getElementById('histTabela');
  if (!caixa) return;
  const lista = filtradas();
  const MAX = 400;
  if (!lista.length) {
    caixa.innerHTML = `<p class="cross-tabela-vazia">${etiquetas.length ? 'Nenhuma etiqueta com esse filtro.' : 'Nenhuma etiqueta impressa ainda.'}</p>`;
    return;
  }
  caixa.innerHTML = `
    <table class="tabela-papel cross-tabela">
      <thead><tr><th>Código</th><th>Rota</th><th>Data</th><th>Dia</th><th>Hora</th><th>Impressa por</th><th class="num">Reimpressa</th></tr></thead>
      <tbody>${lista.slice(0, MAX).map((e) => {
        const d = EtiquetaCross.dados(e);
        return `<tr data-ver="${esc(e.id)}" tabindex="0" title="Abrir a etiqueta ${esc(e.codigo)}">
          <td class="tk-mono"><b>${esc(e.codigo)}</b></td><td><span class="cross-rota-tag">${esc(e.rota)}</span></td>
          <td>${esc(d.data)}</td><td>${esc(d.dia)}</td><td>${esc(hora(e.em))}</td><td>${esc(e.por || '—')}</td>
          <td class="num">${e.reimpressa ? `${e.reimpressa}×` : '—'}</td></tr>`;
      }).join('')}</tbody>
    </table>
    <p class="cross-tabela-rodape">${plural(lista.length, 'etiqueta', 'etiquetas')}${lista.length > MAX ? ` · mostrando as ${MAX} mais novas (a planilha traz todas)` : ''}</p>`;
}

async function baixarHistorico() {
  const lista = filtradas();
  if (!lista.length) { Efeitos.toast('Nenhuma etiqueta para baixar com esse filtro.', { icone: ic('alerta'), tipo: 'alerta' }); return; }
  const colunas = [
    { titulo: 'CÓDIGO', valor: (e) => e.codigo },
    { titulo: 'ROTA', valor: (e) => e.rota },
    { titulo: 'BASE', valor: () => BASE.titulo },
    { titulo: 'DATA', valor: (e) => EtiquetaCross.dados(e).data },
    { titulo: 'DIA', valor: (e) => EtiquetaCross.dados(e).dia },
    { titulo: 'HORA', valor: (e) => hora(e.em) },
    { titulo: 'IMPRESSA POR', valor: (e) => e.por || '' },
    { titulo: 'REIMPRESSA', valor: (e) => String(e.reimpressa || 0) },
  ];
  try {
    const nome = await Planilha.exportar('planilha', { volumes: lista, colunas, prefixo: `mutility-etiquetas-${prefixo}`, aba: 'Etiquetas' });
    API.registrarAcao('Baixou o histórico de etiquetas', nome, plural(lista.length, 'etiqueta', 'etiquetas'));
    Efeitos.toast(`Planilha <b>${esc(nome)}</b> baixada.`, { icone: ic('download'), tipo: 'sucesso' });
  } catch (erro) {
    console.error(erro);
    Efeitos.toast('Não consegui gerar a planilha. Tente de novo.', { icone: ic('alerta'), tipo: 'alerta' });
  }
}

/* ---------- Editar o número da próxima etiqueta (PIN) ---------- */
const modalPin = document.getElementById('modalPin');
const pin = { valor: '', erros: 0, bloqueadoAte: 0, liberado: false };
function abrirPin() {
  const $ = (id) => document.getElementById(id);
  Object.assign(pin, { valor: '', liberado: false });
  $('pinPasso1').hidden = false; $('pinPasso2').hidden = true; $('pinErro').hidden = true;
  $('pinCampo').value = ''; $('pinCampo').disabled = false;
  modalPin.querySelectorAll('.pin-pontos i').forEach((p) => p.classList.remove('cheio'));
  $('pinSalvar').innerHTML = `${ic('cadeado-aberto')} Continuar`;
  $('pinPrefixo').textContent = prefixo;
  modalPin.showModal();
  setTimeout(() => $('pinCampo').focus(), 50);
}
function erroPin(texto) { const el = document.getElementById('pinErro'); el.textContent = texto; el.hidden = false; }
async function conferirPin() {
  const campo = document.getElementById('pinCampo');
  if (Date.now() < pin.bloqueadoAte) { erroPin(`Foram 3 PINs errados. Espere ${Math.ceil((pin.bloqueadoAte - Date.now()) / 1000)} segundos.`); return; }
  if (campo.value.length !== 4) { erroPin('O PIN tem 4 dígitos.'); return; }
  const r = await API.pinEtiqueta(campo.value);
  if (!r.ok) {
    pin.erros += 1;
    if (pin.erros >= 3) { pin.bloqueadoAte = Date.now() + 30000; pin.erros = 0; }
    erroPin(r.status === 403 && Date.now() < pin.bloqueadoAte ? 'PIN errado. Foram 3 tentativas: espere 30 segundos.' : (r.dados.erro || 'PIN errado.'));
    campo.value = '';
    modalPin.querySelectorAll('.pin-pontos i').forEach((p) => p.classList.remove('cheio'));
    campo.focus();
    return;
  }
  pin.erros = 0; pin.valor = campo.value; pin.liberado = true;
  document.getElementById('pinErro').hidden = true;
  document.getElementById('pinPasso1').hidden = true;
  document.getElementById('pinPasso2').hidden = false;
  const numero = document.getElementById('pinNumero');
  numero.value = String(proximo ?? '');
  document.getElementById('pinAtual').textContent = `Hoje a próxima é ${codigoDe(proximo ?? '')}. Só os números: as letras "${prefixo}" são da base.`;
  document.getElementById('pinSalvar').innerHTML = `${ic('check')} Salvar número`;
  setTimeout(() => { numero.focus(); numero.select(); }, 50);
}
async function salvarNumero() {
  const numero = document.getElementById('pinNumero').value.replace(/\D/g, '');
  if (!numero) { erroPin('Digite o número da próxima etiqueta.'); return; }
  const r = await API.definirProximaEtiqueta(numero, pin.valor, BASE.id);
  if (!r.ok) { erroPin(r.dados.erro || 'Não consegui salvar.'); return; }
  modalPin.close();
  proximo = r.dados.proximo;
  atualizarImpressora(); placar();
  Efeitos.toast(`A próxima etiqueta agora é <b>${esc(codigoDe(proximo))}</b>`, { icone: ic('check'), tipo: 'sucesso' });
  helpy.dizer(`Pronto! A próxima etiqueta vai sair como <strong>${esc(codigoDe(proximo))}</strong> e daí segue subindo 👍`, { humor: 'feliz' });
  await atualizar();
}
document.getElementById('pinCampo').addEventListener('input', (e) => {
  const campo = e.target;
  campo.value = campo.value.replace(/\D/g, '').slice(0, 4);
  modalPin.querySelectorAll('.pin-pontos i').forEach((p, i) => p.classList.toggle('cheio', i < campo.value.length));
  if (campo.value.length === 4) setTimeout(conferirPin, 160);   // o 4º dígito já confere sozinho
});
document.getElementById('pinNumero').addEventListener('input', (e) => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 9); });
document.getElementById('formPin').addEventListener('submit', (e) => { e.preventDefault(); if (pin.liberado) salvarNumero(); else conferirPin(); });
modalPin.addEventListener('click', (e) => { if (e.target === modalPin || e.target.closest('[data-fechar-pin]')) modalPin.close(); });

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
  if (etapa === 'impressora') atualizarImpressora();
  else if (etapa === 'mesa' || etapa === 'ver') desenhar();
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
    const r = await EtiquetaCross.imprimir([EtiquetaCross.exemplo()]).catch((erro) => ({ ok: false, erro: erro.message }));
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
  if (alvo('[data-gerar]')) irPara('impressora');
  else if (alvo('[data-ir]')) irPara(alvo('[data-ir]').dataset.ir);
  else if (alvo('[data-imprimir]')) imprimir(Number(alvo('[data-imprimir]').dataset.imprimir));
  else if (alvo('[data-rota]')) escolherRota(alvo('[data-rota]').dataset.rota);
  else if (alvo('[data-editar-numero]')) abrirPin();
  else if (alvo('[data-config]')) abrirConfig();
  else if (alvo('[data-reimprimir]')) reimprimir(alvo('[data-reimprimir]').dataset.reimprimir, alvo('[data-reimprimir]'));
  else if (alvo('[data-baixar]')) baixarHistorico();
  else if (alvo('[data-ver]') && !alvo('dialog')) irPara('ver', { id: alvo('[data-ver]').dataset.ver });
});
document.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return;
  const digitando = e.target.matches?.('input, textarea, select');
  if (etapa === 'impressora' && !digitando && (e.key === '1' || e.key === '4')) { e.preventDefault(); imprimir(Number(e.key)); return; }
  if (e.key === 'Enter' && e.target.matches?.('tr[data-ver]')) irPara('ver', { id: e.target.dataset.ver });
  if (e.key === 'Escape' && !digitando && etapa !== 'mesa' && !imprimindo) irPara(etapa === 'ver' ? voltarPara : 'mesa');
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'rotaOutra') {
    const campo = e.target;
    campo.value = campo.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
    if (rotaValida(campo.value)) escolherRota(campo.value);
  } else if (e.target.id === 'histBusca') { filtro.busca = e.target.value; desenharTabela(); }
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'histRota') { filtro.rota = e.target.value; desenharTabela(); }
  else if (e.target.id === 'histPeriodo') { filtro.periodo = e.target.value; desenharTabela(); }
});
document.addEventListener('focusin', (e) => { if (e.target.id === 'rotaOutra' && rotaValida(e.target.value)) escolherRota(e.target.value); });

/* ---------- Início ---------- */
(async () => {
  if (!usuario) return;
  Sessao.montarMenu(usuario);
  await atualizar();
  desenhar();
  helpy.dizer(`<p>Oi, <strong>${apelido()}</strong>! 👋 Tudo pronto para as etiquetas de rota da <strong>${esc(BASE.titulo)}</strong>.</p>
    <p>A próxima sai como <strong>${esc(codigoDe(proximo ?? ''))}</strong>.</p>`, {
    humor: 'acenando', atraso: 400,
    acoes: [{ rotulo: `${ic('mais')} Gerar etiqueta`, destaque: true, fn: () => irPara('impressora') }],
  });
  // Jeito de amigo (sem mini jogo nesta tela): horários e lembrete de água
  helpy.viver({ nome: apelido(), id: usuario.id, podeFalar: () => !imprimindo && etapa !== 'impressora' });
  setInterval(() => { if (!document.hidden && !imprimindo) atualizar(); }, 8000);
})();
