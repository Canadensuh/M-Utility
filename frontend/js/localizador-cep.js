/* =========================================================
   localizador-cep.js — Localizador de CEP (utilitário do M-Utility)
   O endereço do cliente (e o CEP que ele cadastrou) é digitado numa
   ficha dentro do balão do Helpy (o mapa fica com a mesa toda): o mapa
   mostra onde fica e o Helpy diz o CEP certo, conferindo o do cliente.
   O alfinete verde dá para arrastar (ou clicar no mapa) quando o
   lugar certo é outro: o CEP é refeito para o novo ponto.
   O CEP do cliente, quando é de outro lugar, aparece num alfinete
   vermelho, ligado ao verde por uma linha tracejada.
   Busca: js/cep-busca.js (OpenStreetMap + ViaCEP). Mapa: Leaflet (vendor/).
   ========================================================= */

const usuario = Sessao.exigir(['usuario', 'admin']);
const esc = TicketUI.esc;
const B = CepBusca;

document.getElementById('helpyAvatar').outerHTML = Helpy.avatar('acenando');
const helpy = new Helpy(document.getElementById('helpyRaiz'), document.getElementById('helpyFeed'), { balao: true });
Escritorio.montar();
const apelido = () => esc(Helpy.apelido(usuario?.nome));

const elCerto = document.getElementById('cepCerto');
const elCertoValor = document.getElementById('cepCertoValor');
const elDoCliente = document.getElementById('cepDoCliente');
const elClienteValor = document.getElementById('cepClienteValor');
const elClienteRotulo = document.getElementById('cepClienteRotulo');
const VAZIO = '-----‑---';

/* ---------- Mapa ---------- */
const BRASIL = [[-33.8, -74], [5.3, -34.8]];
// os créditos do OpenStreetMap/Esri (obrigatórios) ficam na barra de cima, não no canto do mapa
const mapa = L.map('cepMapa', { zoomControl: true, attributionControl: false, minZoom: 4, worldCopyJump: true });
mapa.fitBounds(BRASIL);
const CAMADAS = {
  mapa: L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
  }),
  satelite: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 19, maxNativeZoom: 18, attribution: 'Imagens © Esri',
  }),
};
const CREDITOS = {
  mapa: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
  satelite: 'Imagens © <a href="https://www.esri.com" target="_blank" rel="noopener">Esri</a>',
};
let camada = 'mapa';
CAMADAS.mapa.addTo(mapa);
document.querySelectorAll('[data-camada]').forEach((b) => b.addEventListener('click', () => {
  if (b.dataset.camada === camada) return;
  mapa.removeLayer(CAMADAS[camada]);
  camada = b.dataset.camada;
  CAMADAS[camada].addTo(mapa);
  document.querySelectorAll('[data-camada]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.camada === camada)));
  document.getElementById('cepCreditos').innerHTML = CREDITOS[camada];
}));

const pino = (tipo) => L.divIcon({ className: `cep-pino cep-pino-${tipo}`, html: '<span><i></i></span>', iconSize: [34, 46], iconAnchor: [17, 44], tooltipAnchor: [0, -40] });
let alfinete = null;       // o endereço (verde, arrastável)
let alfineteCliente = null; // onde fica o CEP do cliente (vermelho)
let linha = null;

function limparCliente() {
  if (alfineteCliente) { mapa.removeLayer(alfineteCliente); alfineteCliente = null; }
  if (linha) { mapa.removeLayer(linha); linha = null; }
}
function porAlfinete(ponto, rotulo) {
  if (!alfinete) {
    alfinete = L.marker([ponto.lat, ponto.lon], { icon: pino('ok'), draggable: true, keyboard: false, autoPan: true }).addTo(mapa);
    alfinete.on('dragend', () => { const p = alfinete.getLatLng(); refazerNoPonto(p.lat, p.lng); });
  } else alfinete.setLatLng([ponto.lat, ponto.lon]);
  alfinete.unbindTooltip();
  if (rotulo) alfinete.bindTooltip(rotulo, { permanent: true, direction: 'top', className: 'cep-dica cep-dica-ok' }).openTooltip();
}
function porAlfineteCliente(ponto, rotulo) {
  limparCliente();
  if (!ponto) return;
  alfineteCliente = L.marker([ponto.lat, ponto.lon], { icon: pino('cliente'), keyboard: false }).addTo(mapa)
    .bindTooltip(rotulo, { permanent: true, direction: 'top', className: 'cep-dica cep-dica-cliente' });
  if (alfinete) {
    linha = L.polyline([alfinete.getLatLng(), alfineteCliente.getLatLng()], { color: '#C4452C', weight: 3, dashArray: '8 8', opacity: .85 }).addTo(mapa);
    mapa.fitBounds(L.latLngBounds([alfinete.getLatLng(), alfineteCliente.getLatLng()]), { padding: [70, 70], maxZoom: 17 });
  }
}

/* ---------- Placar ---------- */
function placar({ certo = '', cliente = '', status = '' } = {}) {
  elCertoValor.textContent = certo ? B.formatarCep(certo) : VAZIO;
  elCerto.disabled = !certo;
  elCerto.classList.toggle('tem', !!certo);
  if (certo) { elCertoValor.classList.remove('sobe'); void elCertoValor.offsetWidth; elCertoValor.classList.add('sobe'); }
  elClienteValor.textContent = cliente ? B.formatarCep(cliente) : VAZIO;
  elDoCliente.className = `score-item cep-do-cliente ${status ? `st-${status}` : ''}`;
  elClienteRotulo.textContent = { certo: 'do cliente ✓', errado: 'do cliente ✗' }[status] || 'do cliente';
}

async function copiar(cep) {
  const txt = B.soNumeros(cep);   // sem o traço: 06709340
  try { await navigator.clipboard.writeText(txt); } catch {
    const t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); } catch { /* */ } t.remove();
  }
  Efeitos.toast(`CEP <b>${esc(txt)}</b> copiado`, { icone: ic('copiar') });
}
elCerto.addEventListener('click', () => { if (estado.certo) copiar(estado.certo.cep); });

/* ---------- Busca ---------- */
const estado = { lido: null, certo: null, opcoes: [], ponto: null, clienteDigitado: '', geracao: 0 };

/* ---------- A ficha do endereço (dentro do balão do Helpy) ---------- */
const ficha = { rua: '', numero: '', bairro: '', cidade: '', uf: '', cliente: '' };
let fichaAberta = false;
const visor = (id, rotulo, attrs) => `
  <label class="nc-leitor cep-visor cep-visor-${id}">
    <span class="visor-rotulo">${rotulo}</span>
    <input class="nc-leitor-input" data-campo="${id}" type="text" spellcheck="false" autocomplete="off" ${attrs} />
  </label>`;
const FICHA = `
  <form class="cep-ficha" data-ficha novalidate>
    ${visor('rua', 'Rua', 'maxlength="120" placeholder="Rua das Flores"')}
    <div class="cep-ficha-linha">${visor('numero', 'Número', 'maxlength="8" inputmode="numeric" placeholder="123"')}${visor('bairro', 'Bairro', 'maxlength="60" placeholder="Centro"')}</div>
    <div class="cep-ficha-linha cep-ficha-cidade">${visor('cidade', 'Cidade', 'maxlength="60" placeholder="Extrema"')}${visor('uf', 'UF', 'maxlength="2" placeholder="MG"')}</div>
    ${visor('cliente', 'CEP do cliente', 'maxlength="9" inputmode="numeric" placeholder="00000-000"')}
    <div class="cep-ficha-acoes">
      <button type="submit" class="btn btn-primary">${ic('pino')} Localizar</button>
      <button type="button" class="btn" data-limpar>${ic('x')} Limpar</button>
    </div>
  </form>`;
const mascara = {
  cliente: (v) => { const d = B.soNumeros(v).slice(0, 8); return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d; },
  numero: (v) => v.replace(/[^\dA-Za-z]/g, ''),
  uf: (v) => v.replace(/[^A-Za-z]/g, '').toUpperCase(),
};

/** O Helpy abre a ficha no balão (com o que já foi digitado). */
async function abrirFicha({ texto = 'Qual é o endereço do cliente? 🗺️', humor = 'feliz' } = {}) {
  helpy.calar();
  fichaAberta = true;
  const msg = await helpy.dizer(`<p>${texto}</p>${FICHA}`, { humor, atraso: 150, som: false });
  if (!msg?.isConnected) return;
  const form = msg.querySelector('[data-ficha]');
  const campo = (c) => form.querySelector(`[data-campo="${c}"]`);
  Object.keys(ficha).forEach((c) => { campo(c).value = ficha[c]; });
  form.addEventListener('input', (e) => {
    const c = e.target.dataset.campo;
    if (!c) return;
    const v = mascara[c] ? mascara[c](e.target.value) : e.target.value;
    if (v !== e.target.value) e.target.value = v;
    ficha[c] = v;
    e.target.closest('.nc-leitor').classList.remove('erro');
  });
  // colou o endereço inteiro na Rua ("Rua X, 123, Bairro, Cidade - UF, 00000-000"): separa nos campos
  campo('rua').addEventListener('paste', (e) => {
    const txt = e.clipboardData?.getData('text') || '';
    if (!/[,;]|\s-\s/.test(txt)) return;
    const l = B.lerEndereco(txt);
    if (!l.rua || (!l.cidade && !l.numero)) return;
    e.preventDefault();
    const novo = { rua: l.rua, numero: l.numero, bairro: l.bairro, cidade: l.cidade, uf: l.uf, cliente: l.cepNoTexto ? B.formatarCep(l.cepNoTexto) : '' };
    Object.keys(novo).forEach((c) => { if (novo[c] || c === 'rua') { ficha[c] = novo[c]; campo(c).value = novo[c]; } });
  });
  form.querySelector('[data-limpar]').addEventListener('click', () => {
    Object.keys(ficha).forEach((c) => { ficha[c] = ''; campo(c).value = ''; campo(c).closest('.nc-leitor').classList.remove('erro'); });
    campo('rua').focus();
  });
  form.addEventListener('submit', (e) => { e.preventDefault(); buscar(form); });
  campo(Object.keys(ficha).find((c) => c !== 'bairro' && c !== 'numero' && !ficha[c]) || 'rua').focus();
}
document.querySelector('[data-abrir-ficha]').addEventListener('click', () => abrirFicha());
/** As falas de resultado: sempre com o botão de voltar para a ficha. */
const EDITAR = { rotulo: `${ic('caneta')} Editar endereço`, fn: () => abrirFicha() };
/** Com o CEP certo na mão: copiar (só os números) e abrir o ticket de CEP no Controle NC. */
const podeTicket = () => !!usuario && Sessao.podeAbrir(usuario, 'controle-nc.html');
function acoesDoCep(cep, endereco = '') {
  // copiar não encerra a conversa: os botões do balão voltam a funcionar (dá para criar o ticket depois)
  const reativar = () => helpy.feed.querySelectorAll('.helpy-acao').forEach((b) => { b.disabled = false; b.classList.remove('escolhida'); });
  const acoes = [{ rotulo: `${ic('copiar')} Copiar CEP`, fn: () => { copiar(cep); reativar(); } }];
  if (podeTicket()) acoes.push({ rotulo: `${ic('ticket')} Criar ticket de CEP`, fn: () => criarTicket(cep, endereco) });
  return acoes;
}
/** Vai para o Controle NC já no Inserir volume do tipo CEP, com a nota preenchida (o CEP certo e o do cliente). */
function criarTicket(cep, endereco) {
  const partes = [`CEP correto: ${B.soNumeros(cep)}`];
  if (estado.clienteDigitado && estado.clienteDigitado !== B.soNumeros(cep)) partes.push(`CEP do cliente: ${estado.clienteDigitado}`);
  if (endereco) partes.push(endereco);
  try { sessionStorage.setItem('mutility-ticket-cep', JSON.stringify({ nota: partes.join(' · ') })); } catch { /* sem a nota */ }
  location.href = 'controle-nc.html#novo-cep';
}
/** O endereço em texto, para a nota do ticket. */
const enderecoTexto = (certo, numero) => [
  `${certo.logradouro || ficha.rua}${numero ? `, ${numero}` : ''}`,
  certo.bairro || ficha.bairro,
  `${certo.localidade || ficha.cidade}${(certo.uf || ficha.uf) ? `/${certo.uf || ficha.uf}` : ''}`,
].filter(Boolean).join(' - ');
let falouEm = 0;
const fala = (html, o = {}) => { falouEm = Date.now(); return helpy.dizer(html, { ...o, acoes: [...(o.acoes || []), EDITAR] }); };

function ocupado(sim) {
  document.getElementById('tampo').classList.toggle('buscando', sim);
}
const enderecoCurto = (e) => `${esc(e.logradouro || '')}${e.bairro ? `, ${esc(e.bairro)}` : ''} · ${esc(e.localidade)}/${esc(e.uf)}`;
const km = (d) => (d < 1 ? `${Math.round(d * 1000)} m` : `${d.toFixed(d < 10 ? 1 : 0).replace('.', ',')} km`);

async function buscar(form = null) {
  const limpo = (c) => String(ficha[c] || '').trim().replace(/\s+/g, ' ');
  const rua = limpo('rua');
  const bairro = limpo('bairro');
  const cidade = limpo('cidade');
  const uf = limpo('uf').toUpperCase();
  const numero = limpo('numero').replace(/\D/g, '');
  // falta algo: o visor fica vermelho e o cursor vai para ele (a ficha continua no balão)
  const falta = (c) => { const i = form?.querySelector(`[data-campo="${c}"]`); i?.closest('.nc-leitor').classList.add('erro'); i?.focus(); };
  if (!rua) { falta('rua'); return; }
  if (!cidade) { falta('cidade'); return; }
  if (uf && !B.UFS[uf]) { falta('uf'); return; }
  fichaAberta = false;
  const geracao = ++estado.geracao;
  const lido = { rua, numero, bairro, cidade, uf, cepNoTexto: '', limpo: [rua, numero, cidade, uf].filter(Boolean).join(', ') };
  estado.clienteDigitado = B.soNumeros(ficha.cliente);
  estado.lido = lido;
  ocupado(true);
  helpy.calar();
  helpy.dizer('Deixa comigo, tô procurando no mapa 🔎', { humor: 'procurando', atraso: 100, som: false });
  try {
    const lugar = await B.noMapa(lido);
    if (geracao !== estado.geracao) return;
    if (!lugar) { await semLugar(lido); return; }
    await resolver(lugar, { numero: lido.numero || lugar.numero, ruaDigitada: lido.rua, geracao });
  } catch (err) {
    if (geracao !== estado.geracao) return;
    console.warn('Localizador de CEP:', err);
    helpy.calar();
    fala('Ih, não consegui falar com o mapa agora 😕 Confere a internet e tenta de novo?', { humor: 'triste', acoes: [{ rotulo: `${ic('atualizar')} Tentar de novo`, fn: () => buscar() }] });
  } finally {
    if (geracao === estado.geracao) ocupado(false);
  }
}

/** Não achou nem a cidade no mapa: ainda tenta pelo texto (os Correios às vezes acham) e confere o CEP do cliente. */
async function semLugar(lido) {
  const r = lido.cidade && lido.uf ? await B.cepDoLugar({ ruas: [lido.rua], numero: lido.numero, bairro: lido.bairro, cidade: lido.cidade, uf: lido.uf }) : { melhor: null, opcoes: [] };
  if (r.melhor) {
    const ponto = await B.ondeFica(r.melhor).catch(() => null);
    if (ponto) { await resolver(ponto, { numero: lido.numero, ruaDigitada: lido.rua, geracao: estado.geracao }); return; }
    await mostrarResultado({ certo: r.melhor, opcoes: r.opcoes, lugar: null, numero: lido.numero });
    return;
  }
  helpy.calar();
  placar({ cliente: estado.clienteDigitado });
  fala(`<p>Não achei esse endereço 😕</p><p>Confere o nome da rua e da cidade? 🧐</p>`, { humor: 'desconfiado', som: 'confuso' });
}

/** Achou o lugar no mapa: põe o alfinete e descobre o CEP dos Correios. */
async function resolver(lugar, { numero, ruaDigitada, geracao, voar = true }) {
  estado.ponto = lugar;
  limparCliente();
  porAlfinete(lugar);
  if (voar) mapa.flyTo([lugar.lat, lugar.lon], lugar.soCidade ? 13 : 18, { duration: 1.2 });
  const lido = estado.lido;
  const cidade = lugar.cidade || lido.cidade;
  const uf = lugar.uf || lido.uf;
  const r = await B.cepDoLugar({ ruas: [lugar.soCidade ? '' : lugar.rua, ruaDigitada], numero, bairro: [lido.bairro, lugar.bairro], cidade, uf });
  if (geracao !== estado.geracao) return;
  // achou a rua nos Correios mas o mapa só achou a cidade: leva o alfinete para a rua
  if (r.melhor && lugar.soCidade) {
    const naRua = await B.ondeFica(r.melhor).catch(() => null);
    if (geracao !== estado.geracao) return;
    if (naRua) { estado.ponto = { ...naRua, numero }; porAlfinete(naRua); mapa.flyTo([naRua.lat, naRua.lon], 17, { duration: 1 }); }
  }
  await mostrarResultado({ certo: r.melhor, opcoes: r.opcoes, semNumero: r.semNumero, lugar: estado.ponto, numero, cidade, uf });
}

/** Arrastou o alfinete (ou clicou no mapa): refaz o CEP para esse ponto. */
async function refazerNoPonto(lat, lon) {
  const geracao = ++estado.geracao;
  ocupado(true);
  helpy.calar();
  helpy.humor('procurando');
  try {
    const lugar = await B.doPonto(lat, lon);
    if (geracao !== estado.geracao) return;
    if (!lugar || lugar.soCidade) {
      porAlfinete({ lat, lon });
      fala('Aqui não tem rua no mapa 🤔 Põe o alfinete em cima da rua da casa', { humor: 'desconfiado', atraso: 150 });
      return;
    }
    const mesmaRua = estado.ponto && B.parecenca(lugar.rua, estado.ponto.rua) >= 90;
    const numero = lugar.numero || (mesmaRua ? (estado.lido?.numero || '') : '');
    await resolver({ ...lugar, lat, lon }, { numero, ruaDigitada: '', geracao, voar: false });
  } catch (err) {
    console.warn('Localizador de CEP:', err);
    fala('Ih, não consegui falar com o mapa agora 😕 Tenta de novo daqui a pouco?', { humor: 'triste' });
  } finally {
    if (geracao === estado.geracao) ocupado(false);
  }
}

/** Escolheu uma das opções (rua com vários CEPs, sem número). */
async function escolherOpcao(e) {
  await mostrarResultado({ certo: e, opcoes: [e], lugar: estado.ponto, numero: '' });
}

/** Mostra o CEP certo (placar, alfinete) e o Helpy confere o do cliente. */
async function mostrarResultado({ certo, opcoes = [], semNumero = false, lugar, numero, cidade, uf }) {
  const geracao = estado.geracao;
  estado.certo = certo;
  estado.opcoes = opcoes;
  const cliente = estado.clienteDigitado;
  const info = cliente ? await B.consultar(cliente).catch(() => undefined) : null;
  if (geracao !== estado.geracao) return;
  helpy.calar();

  // rua com vários CEPs e sem número: o Helpy pergunta
  if (!certo && opcoes.length) {
    placar({ cliente });
    if (alfinete) alfinete.unbindTooltip();
    const lista = opcoes.slice(0, 8);
    // bairro no botão só quando a rua passa por bairros diferentes
    const bairros = new Set(lista.map((e) => B.norm(e.bairro))).size > 1;
    fala(`<p>A <b>${esc(opcoes[0].logradouro)}</b> tem ${opcoes.length} CEPs, um pra cada trecho 🤔</p>
      <p>${semNumero ? 'Qual é o número da casa? Põe no endereço ou escolhe:' : `O número ${esc(numero)} não bateu com nenhum trecho. Escolhe:`}</p>`, {
      humor: 'pensando', layout: 'coluna',
      acoes: lista.map((e) => ({ rotulo: `${B.formatarCep(e.cep)} · ${B.trechoCurto(e.complemento)}${bairros && e.bairro ? ` · ${e.bairro}` : ''}`, fn: () => escolherOpcao(e) })),
    });
    return;
  }

  // não achou a rua nos Correios
  if (!certo) {
    const doMapa = lugar?.cep?.length === 8 ? lugar.cep : '';
    const geral = info && !info.erro && !info.logradouro && B.norm(info.localidade) === B.norm(cidade || lugar?.cidade);
    if (geral) {
      // cidade de CEP único: o do cliente (o geral da cidade) está certo
      estado.certo = info;
      placar({ certo: info.cep, cliente, status: 'certo' });
      porAlfinete(lugar, B.formatarCep(info.cep));
      fala(`<p>${esc(info.localidade)}/${esc(info.uf)} tem um CEP só pra cidade toda 🏘️</p><p>O do cliente, <b>${esc(B.formatarCep(info.cep))}</b>, tá certo ✅</p>`,
        { humor: 'feliz', acoes: acoesDoCep(info.cep, enderecoTexto(info, '')) });
      return;
    }
    placar({ certo: doMapa, cliente, status: info === null || !doMapa ? '' : soN(info?.cep) === doMapa ? 'certo' : 'errado' });
    if (doMapa) {
      estado.certo = { cep: doMapa };
      porAlfinete(lugar, B.formatarCep(doMapa));
    }
    fala(`<p>Achei o lugar no mapa 📍 mas não achei essa rua no cadastro dos Correios 🤔</p>
      ${doMapa ? `<p>Pelo mapa, o CEP daqui é <b>${B.formatarCep(doMapa)}</b>. Confere antes de usar, tá? 😉</p>` : '<p>Pode ser rua nova, ou cidade de CEP único. Arrasta o alfinete pra casa certa que eu tento de novo 👆</p>'}`,
    { humor: 'desconfiado', acoes: doMapa ? acoesDoCep(doMapa, enderecoTexto({}, numero)) : [] });
    return;
  }

  if (lugar) porAlfinete(lugar, B.formatarCep(certo.cep));
  const onde = `${esc(certo.logradouro)}${numero ? `, ${esc(numero)}` : ''}`;
  const trechoTxt = B.faixa(certo.complemento).todo ? '' : ` (${esc(B.trecho(certo.complemento))})`;
  const acoesCerto = acoesDoCep(certo.cep, enderecoTexto(certo, numero));
  const cepTxt = `<b>${esc(B.formatarCep(certo.cep))}</b>`;

  if (!cliente || info === undefined) {
    placar({ certo: certo.cep, cliente });
    fala(`<p>Achei! 📍 O CEP da <b>${onde}</b> é ${cepTxt}${trechoTxt} 📮</p>`, { humor: 'comemorando', acoes: acoesCerto });
    return;
  }

  const cmp = B.comparar(certo, info, { rua: certo.logradouro, cidade: certo.localidade });
  const cliTxt = `<b>${esc(B.formatarCep(cliente))}</b>`;
  if (cmp.tipo === 'certo') {
    placar({ certo: certo.cep, cliente, status: 'certo' });
    fala(`<p>O CEP do cliente tá certinho ✅ ${cepTxt} é mesmo da <b>${onde}</b>${trechoTxt} 📍</p>
      <p>Se o motorista não achou, deve ser o número ou o complemento 🤔</p>`, { humor: 'feliz', acoes: acoesCerto });
    return;
  }
  placar({ certo: certo.cep, cliente, status: 'errado' });
  const final = `<p>O certo é ${cepTxt} 📮</p>`;
  if (cmp.tipo === 'formato') {
    fala(`<p>O CEP do cliente nem tem 8 números 😅</p>${final}`, { humor: 'piscando', acoes: acoesCerto });
    return;
  }
  if (cmp.tipo === 'nao-existe') {
    fala(`<p>Esse CEP ${cliTxt} nem existe 😅</p>${final}`, { humor: 'surpreso', acoes: acoesCerto });
    return;
  }
  if (cmp.tipo === 'mesma-rua') {
    fala(`<p>Quase! 😅 O ${cliTxt} é da mesma rua, mas do trecho <b>${esc(B.trecho(cmp.info.complemento))}</b>.</p>
      <p>${numero ? `Pro número ${esc(numero)} o certo é` : 'O certo é'} ${cepTxt} 📮</p>`, { humor: 'piscando', acoes: acoesCerto });
    return;
  }
  // de outro lugar: mostra no mapa onde ele cai
  let dist = '';
  const ponto = await B.ondeFica(cmp.info).catch(() => null);
  if (geracao !== estado.geracao) return;
  if (ponto && lugar) {
    porAlfineteCliente(ponto, `${B.formatarCep(cliente)} · do cliente`);
    const d = B.distancia(lugar, ponto);
    if (d !== null && d >= 0.05) dist = `, a <b>${km(d)}</b> daqui`;
  }
  const desc = cmp.tipo === 'outra-cidade' ? `é de <b>${esc(cmp.info.localidade)}/${esc(cmp.info.uf)}</b>, outra cidade 🤯`
    : cmp.tipo === 'geral' ? `é o CEP geral de <b>${esc(cmp.info.localidade)}</b>, não de uma rua 🏙️`
      : `é da <b>${enderecoCurto(cmp.info)}</b>`;
  fala(`<p>O CEP ${cliTxt} ${desc}${dist} 😬</p>${final}`, { humor: 'alerta', acoes: acoesCerto });
}
const soN = (s) => B.soNumeros(s);

/* ---------- Começo ---------- */
if (usuario) {
  Sessao.montarMenu(usuario);
  placar();
  abrirFicha({ texto: `${helpy.oi(apelido())} Qual é o endereço do cliente? 🗺️`, humor: 'acenando' });
  // com a ficha aberta, ele não puxa outro assunto (sumiria com o que foi digitado); depois de um resultado, espera 1 minuto
  helpy.viver({ nome: apelido(), id: usuario.id, podeFalar: () => !fichaAberta && Date.now() - falouEm > 60000 && !document.activeElement?.matches?.('input') });
  setTimeout(() => mapa.invalidateSize(), 300);
}
