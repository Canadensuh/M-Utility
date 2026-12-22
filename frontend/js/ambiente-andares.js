/* =========================================================
   ambiente-andares.js — os outros cômodos do Ambiente Virtual
   - ESTOQUE: descendo pelo corredor da sala dos sofás e virando à direita. Pallets (de fora
     e de dentro), a prateleira, o computador do setor NC (abre o Controle de NC) e as caixas
     com tickets (abre o Histórico de Tickets).
   - ELEVADOR: no canto esquerdo do escritório. Sobe para a COBERTURA (festa, piscina e a
     borda de vidro com o céu) e desce para o TÉRREO (a porta do prédio e a rua).
   Os andares ficam no mesmo mapa, bem longe um do outro: a câmera só mostra o andar de quem joga.
   Aqui só tem o desenho e as medidas; quem anda e usa é o js/fliperama-salao.js.
   ========================================================= */

const AmbAndares = (() => {
  const ESC = window.AmbEscritorio;
  const TINTA = '#23291B';
  const traco = (l = 4) => `stroke="${TINTA}" stroke-width="${l}" stroke-linejoin="round" stroke-linecap="round"`;
  const ALTURA = 4560;       // a altura do mapa inteiro

  // ---------- medidas ----------
  const EST = { x0: 1350, xc: 1530, x1: 2900, y0: 1160, yp: 1390, y1: 1960 };   // corredor (x0..xc) e o estoque (xc..x1); a parede vai até yp
  const COB = { x0: 1900, x1: 3700, y0: 2100, yp: 2360, y1: 3260, deckX: 3100, deckY: 2980 };
  const TER = { x0: 1900, x1: 3700, y0: 3400, yp: 3720, y1: 4560, porta: 2800 };

  /** Onde dá para andar em cada cômodo (pela altura dos pés). */
  const AREAS = [
    [1380, 1100, 1500, EST.y1 - 26],           // o corredor que desce da sala dos sofás
    [1380, EST.yp + 50, EST.x1 - 40, EST.y1 - 26],
    [COB.x0 + 45, COB.yp + 40, COB.deckX - 60, COB.deckY - 25],
    [TER.x0 + 90, TER.yp + 25, TER.x1 - 90, 3955],
  ];
  /** O pedaço do mapa que a câmera mostra (null = o andar do salão). */
  function camera(x, y) {
    if (y > TER.y0 - 100) return [TER.x0, TER.y0, TER.x1, TER.y1];
    if (y > COB.y0 - 100) return [COB.x0, COB.y0, COB.x1, COB.y1];
    if (y > EST.y0 + 10) return [EST.x0, EST.y0 - 80, EST.x1, EST.y1];
    return null;
  }

  /** O elevador: x, y de quem sai dele (a porta do prédio também leva até ele). */
  const ANDARES = [{ id: 'cobertura', nome: 'Cobertura' }, { id: 'escritorio', nome: 'Escritório' }, { id: 'terreo', nome: 'Térreo' }];
  const ELEVADORES = { escritorio: { x: 2070, y: 318 }, cobertura: { x: 2070, y: 2428 }, terreo: { x: TER.porta, y: 3792 } };

  // o que dá para pegar na mesa da festa (entra junto com o café e o cookie)
  Object.assign(ESC.COMIDAS, {
    bolo: { rotulo: 'Pegar bolo', usar: 'Comer bolo', emoji: '🍰', fala: '*Comendo bolo*', svg: `<path d="M6 24h32v14H6z" fill="#F2D9A8" ${traco(3)}/><path d="M6 30h32" stroke="#E5645E" stroke-width="3"/><path d="M5 25q4-10 17-10t17 10z" fill="#F7A8B8" ${traco(3)}/><circle cx="22" cy="11" r="5" fill="#E5645E" ${traco(2.5)}/>` },
    refri: { rotulo: 'Pegar refri', usar: 'Tomar refri', emoji: '🥤', fala: '*Tomando refri*', svg: `<path d="M27 12l6-11" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M27 12l6-11" ${traco(1.5)}/><path d="M11 12h22l-3 28H14z" fill="#E5645E" ${traco(3)}/><path d="M12.5 22h19l-1 8h-17z" fill="#FFF8EE"/><rect x="9" y="9" width="26" height="6" rx="2" fill="#FFF8EE" ${traco(2.5)}/>` },
  });

  const PONTOS = [
    { tipo: 'elevador', id: 'escritorio', x: 2070, y: 306, raio: 84, topo: 22, rotulo: 'Elevador' },
    { tipo: 'elevador', id: 'cobertura', x: 2070, y: 2416, raio: 84, topo: 2126, rotulo: 'Elevador' },
    { tipo: 'elevador', id: 'terreo', x: TER.porta, y: 3780, raio: 96, topo: 3478, rotulo: 'Entrar' },
    { tipo: 'modulo', id: 'controle-nc.html', x: 2620, y: 1534, raio: 92, topo: 1262, rotulo: 'Controle de NC' },
    { tipo: 'modulo', id: 'historico.html', x: 2770, y: 1830, raio: 84, larg: 110, topo: 1652, rotulo: 'Histórico de Tickets' },
    { tipo: 'pegar', id: 'bolo', x: 2948, y: 2512, raio: 50, topo: 2316, rotulo: 'Pegar bolo' },
    { tipo: 'pegar', id: 'refri', x: 3030, y: 2512, raio: 44, topo: 2316, rotulo: 'Pegar refri' },
  ];

  /** Lugares para sentar (como os do salão): espreguiçadeiras da cobertura e os bancos da calçada. */
  const LUGARES = [
    ...[2040, 2170].map((x) => ({ x, y: 2884, z: 2890, sx: x, sy: 2808 })),
    ...[2260, 2340, 3260, 3340].map((x) => ({ x, y: 3782, z: 3800, sx: x, sy: 3852 })),
  ];

  const PAREDES = [
    // estoque
    [1580, 1380, 290, 64],                     // prateleira
    [1696, 1690, 208, 62], [2046, 1690, 208, 62],   // pallets
    [2484, 1400, 272, 92],                     // mesa do NC
    [2680, 1760, 200, 140],                    // caixas com tickets
    [2322, 1874, 116, 34],                     // paleteira
    // cobertura
    [2282, 2380, 96, 34],                      // caixa de som
    [2356, 2520, 548, 316],                    // piscina
    [2850, 2420, 220, 64],                     // mesa da festa
    [1992, 2840, 96, 90], [2122, 2840, 96, 90],   // espreguiçadeiras
    [1920, 2420, 70, 50], [3005, 2905, 70, 50],   // vasos
    // térreo
    [2585, 3745, 70, 50], [2945, 3745, 70, 50],   // vasos da porta
    [2210, 3745, 180, 60], [3210, 3745, 180, 60],  // bancos
    ...[2150, 2500, 3100, 3450].map((x) => [x - 30, 3935, 60, 40]),   // árvores
    [2018, 3950, 24, 25], [3558, 3950, 24, 25],   // postes
  ];

  // ---------- pecinhas ----------
  const caixa = (x, y, w, h, cor = '#D9A56E') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${cor}" ${traco(3.5)}/><path d="M${x + w / 2 - 6} ${y + 2}h12v${h - 4}h-12z" fill="#F2D9A8" opacity=".85"/>`;
  const etiqueta = (x, y) => `<rect x="${x}" y="${y}" width="36" height="22" rx="2" fill="#FFF8EE" ${traco(2)}/><path d="M${x + 5} ${y + 5}v9m3-9v9m4-9v9m2-9v9m4-9v9m3-9v9m4-9v9" stroke="${TINTA}" stroke-width="1.6"/><path d="M${x + 5} ${y + 18}h26" stroke="#E5645E" stroke-width="2.5"/>`;
  const planta = `<ellipse cx="45" cy="112" rx="34" ry="8" fill="rgba(0,0,0,.25)"/><path d="M45 78Q10 66 6 28q32 6 39 44Q40 26 62 4q17 30-8 68 6-30 34-32-4 30-43 38z" fill="#5E9C45" ${traco(3.5)}/><path d="M22 74h46l-6 38H28z" fill="#C97F52" ${traco()}/><path d="M19 70h52v12H19z" fill="#D9956A" ${traco()}/>`;
  const nuvem = (x, y, s, n) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="esc-nuvem n${n}" d="M20 40q-20 0-18-16t20-14Q30-10 52-6t28 18q26-4 26 14t-22 14z" fill="#fff"/></g>`;
  const passaro = (x, y, n, s) => `<g transform="translate(${x} ${y})"><g class="esc-voa v${n}"><g transform="scale(${s})"><path class="esc-asa" d="M-18-9Q-8-14 0 0 8-14 18-9" fill="none" stroke="#33505F" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></g></g></g>`;
  const arvore = `<ellipse cx="100" cy="288" rx="62" ry="9" fill="rgba(0,0,0,.25)"/><rect x="64" y="272" width="72" height="20" rx="4" fill="#8B8F86" ${traco(3.5)}/><path d="M74 282h52" stroke="#6B7068" stroke-width="3"/><path d="M92 284V170q0-10 8-10t8 10v114z" fill="#8A6038" ${traco(3.5)}/>
    ${[[56, 142, 46, '#5E9C45'], [146, 140, 48, '#528B3B'], [100, 112, 66, '#6FA956'], [100, 58, 46, '#7FB765']].map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="#3F6B34" stroke-width="4"/>`).join('')}<path d="M70 92q20-26 50-16M124 40q14 4 18 16" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="7" stroke-linecap="round"/>`;
  const carro = (cor, van) => `<ellipse cx="48" cy="33" rx="50" ry="6" fill="rgba(0,0,0,.25)"/>${van ? `<path d="M2 28V-12q0-6 6-6h56q5 0 5 5v5h12q5 0 8 6l7 13v17z" fill="${cor}" ${traco(3.5)}/><path d="M71-2h11l7 13H71z" fill="#CDEBF3" ${traco(2.5)}/><path d="M4 8h62" stroke="#5B9BE0" stroke-width="7"/>` : `<path d="M2 28V14q0-8 12-9l12-15q3-4 8-4h26q5 0 8 4l12 15 14 4q5 2 5 7v12z" fill="${cor}" ${traco(3.5)}/><path d="M32 4l8-10h20l9 10z" fill="#CDEBF3" ${traco(2.5)}/>`}<circle cx="24" cy="29" r="9" fill="#2D3227" ${traco(3)}/><circle cx="76" cy="29" r="9" fill="#2D3227" ${traco(3)}/><circle cx="24" cy="29" r="3" fill="#C9D8DC"/><circle cx="76" cy="29" r="3" fill="#C9D8DC"/>`;
  /** Uma grade de vidro de frente, com um poste a cada ~200. */
  function grade(w) {
    const n = Math.max(2, Math.round(w / 200));
    const postes = Array.from({ length: n + 1 }, (_, i) => 8 + i * ((w - 16) / n));
    return `<rect x="8" y="14" width="${w - 16}" height="70" fill="#DDF3FA" opacity=".34"/><path d="${postes.slice(0, -1).map((x) => `M${x + 40} 74l34-50M${x + 66} 74l34-50`).join('')}" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".55"/>${postes.map((x) => `<path d="M${x} 10v76" stroke="${TINTA}" stroke-width="10" stroke-linecap="round"/>`).join('')}<path d="M6 10h${w - 12}" stroke="${TINTA}" stroke-width="16" stroke-linecap="round"/><path d="M6 10h${w - 12}" stroke="#7C8C90" stroke-width="7" stroke-linecap="round"/><path d="M6 85h${w - 12}" stroke="${TINTA}" stroke-width="9" stroke-linecap="round"/>`;
  }
  /** As portas que abrem para os lados (o elevador e a porta do prédio). */
  function portas(id, x, y, w, h, vidro) {
    const m = w / 2;
    const folha = (lado, px) => `<g class="amb-porta" style="--abre:${lado * (m - 4)}px"><rect x="${px}" y="${y}" width="${m}" height="${h}" fill="${vidro ? '#BFE6F5' : '#C9D8DC'}" ${vidro ? 'fill-opacity=".85"' : ''} ${traco(3)}/><path d="M${px + 13} ${y + 14}v${h - 30}" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/>${vidro ? `<path d="M${lado < 0 ? px + m - 16 : px + 16} ${y + h * .42}v28" ${traco(5)}/>` : ''}</g>`;
    return `<clipPath id="ambPorta-${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath><g clip-path="url(#ambPorta-${id})">${folha(-1, x)}${folha(1, x + m)}</g>`;
  }
  const elevador = (id) => `<rect x="4" y="22" width="162" height="176" rx="8" fill="#7C8C90" ${traco(5)}/><rect x="20" y="38" width="130" height="160" fill="#2D3227" ${traco(3)}/><path d="M24 196h122" stroke="#5F7378" stroke-width="8"/>${portas(id, 20, 38, 130, 160, false)}<rect x="20" y="38" width="130" height="160" fill="none" ${traco(3)}/>
    <rect x="50" y="2" width="70" height="18" rx="5" fill="${TINTA}" ${traco(3)}/><path d="M66 15l6-8 6 8z" fill="#9FE870"/><path d="M92 7l6 8 6-8z" fill="#9FE870"/>
    <rect x="172" y="96" width="22" height="48" rx="6" fill="#C9D8DC" ${traco(3)}/><circle cx="183" cy="110" r="5" fill="#FFE07A" ${traco(2)}/><circle cx="183" cy="130" r="5" fill="#FFF8EE" ${traco(2)}/>`;

  // ---------- o estoque ----------
  function fundoEstoque() {
    const w = EST.x1 - EST.x0; const h = EST.y1 - EST.y0; const c = EST.xc - EST.x0; const p = EST.yp - EST.y0;
    let juntas = '';
    for (let x = 110; x < w; x += 110) juntas += `M${x} ${x < c ? 0 : p}V${h}`;
    for (let y = p + 110; y < h; y += 110) juntas += `M0 ${y}H${w}`;
    for (let y = 110; y < p; y += 110) juntas += `M0 ${y}H${c}`;
    let listras = '';
    for (let x = c; x < w; x += 28) listras += `M${x} ${p}l14-22h12l-14 22z`;
    const faixa = (x, y, lg, al) => `<rect x="${x}" y="${y}" width="${lg}" height="${al}" rx="6" fill="none" stroke="#F2C14E" stroke-width="6" stroke-dasharray="26 14" opacity=".9"/>`;
    return `<svg class="sal-fundo" style="left:${EST.x0}px;top:${EST.y0}px" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">
      <defs><linearGradient id="estParede" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#AEB8A6"/><stop offset="1" stop-color="#CBD1BF"/></linearGradient></defs>
      <rect width="${w}" height="${h}" fill="#A9A595"/><path d="${juntas}" stroke="rgba(0,0,0,.09)" stroke-width="3"/>
      <rect x="${c}" width="${w - c}" height="${p}" fill="url(#estParede)"/>
      <path d="${Array.from({ length: Math.ceil((w - c) / 68) }, (_, i) => `M${c + 34 + i * 68} 0v${p - 26}`).join('')}" stroke="rgba(0,0,0,.08)" stroke-width="4"/>
      <rect x="${c}" y="${p - 24}" width="${w - c}" height="24" fill="#F2C14E"/><path d="${listras}" fill="${TINTA}" opacity=".85"/>
      <path d="M${c} ${p}H${w}" ${traco(6)}/><rect x="${c}" width="16" height="${p}" fill="rgba(0,0,0,.18)"/><path d="M${c} 0V${p}" ${traco(6)}/>
      <g transform="translate(${2200 - EST.x0} 64)"><rect x="-140" y="-30" width="280" height="60" rx="10" fill="#2E3A22" ${traco(5)}/><text y="11" text-anchor="middle" class="esc-placa">ESTOQUE</text></g>
      <g transform="translate(${2620 - EST.x0} 50)"><rect x="-122" y="-26" width="244" height="52" rx="10" fill="#C8483F" ${traco(5)}/><text y="10" text-anchor="middle" class="esc-placa">SETOR NC</text></g>
      <g transform="translate(${2410 - EST.x0} 112)"><rect x="-26" y="-14" width="52" height="96" rx="6" fill="#FFF8EE" ${traco(3)}/><rect x="-13" y="6" width="26" height="62" rx="9" fill="#D8443A" ${traco(3.5)}/><path d="M-6 6V-2h12v8M6 0h10v20" fill="none" ${traco(3)}/><rect x="-9" y="24" width="18" height="16" rx="2" fill="#FFF8EE"/></g>
      <rect x="${2440 - EST.x0}" y="${p + 10}" width="${EST.x1 - 2440 - 12}" height="330" rx="10" fill="rgba(229,100,94,.16)" stroke="#E5645E" stroke-width="6" stroke-dasharray="22 12"/>
      ${faixa(1680 - EST.x0, 1610 - EST.y0, 240, 172)}${faixa(2030 - EST.x0, 1610 - EST.y0, 240, 172)}
      <path d="M${c / 2} 40V${p + 120}q0 46 46 46H${c + 70}" fill="none" stroke="#F2C14E" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" opacity=".75"/><path d="M${c + 58} ${p + 146}l36 20-36 20z" fill="#F2C14E" opacity=".75"/>
      <path d="M4 0V${h}M0 ${h - 4}H${w}M${w - 4} 0V${h}" ${traco(9)}/>
    </svg>`;
  }
  const prateleira = () => `<ellipse cx="150" cy="262" rx="146" ry="7" fill="rgba(0,0,0,.3)"/>
    ${[6, 142, 278].map((x) => `<rect x="${x}" y="6" width="16" height="256" rx="3" fill="#4F86C6" ${traco(4)}/>`).join('')}
    ${caixa(26, 32, 54, 52)}${caixa(84, 46, 54, 38, '#C98B5A')}${caixa(162, 24, 50, 60, '#C98B5A')}${caixa(216, 40, 58, 44)}
    ${caixa(28, 120, 108, 48)}${caixa(160, 108, 50, 60)}${caixa(214, 128, 60, 40, '#C98B5A')}
    ${caixa(26, 196, 60, 56, '#C98B5A')}${caixa(90, 210, 48, 42)}${caixa(162, 200, 112, 52)}
    ${[84, 168, 252].map((y) => `<rect x="4" y="${y}" width="292" height="12" rx="3" fill="#E39B3B" ${traco(4)}/>`).join('')}`;
  function pallet(l1, l2, cor) {
    return `<ellipse cx="110" cy="222" rx="104" ry="8" fill="rgba(0,0,0,.3)"/>
      <rect x="8" y="186" width="204" height="32" rx="3" fill="#C98B5A" ${traco(4)}/>${[22, 96, 170].map((x) => `<rect x="${x}" y="198" width="28" height="14" fill="#6B4527"/>`).join('')}<path d="M10 194h200" stroke="rgba(0,0,0,.2)" stroke-width="3"/>
      ${caixa(16, 126, 62, 60)}${caixa(80, 126, 62, 60, '#C98B5A')}${caixa(144, 126, 62, 60)}${caixa(24, 70, 84, 56, '#C98B5A')}${caixa(112, 70, 86, 56)}${caixa(54, 26, 104, 44, '#C98B5A')}
      <path d="M14 186V68q0-6 6-6h30V22h112v40h38q6 0 6 6v118z" fill="#DDF3FA" fill-opacity=".3" stroke="#fff" stroke-opacity=".6" stroke-width="3"/><path d="M30 180l40-60M120 180l60-90M60 68l26-40" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".45"/>
      <rect x="34" y="122" width="152" height="58" rx="7" fill="#FFF8EE" ${traco(4)}/><rect x="34" y="122" width="12" height="58" rx="5" fill="${cor}"/><text x="118" y="142" text-anchor="middle" class="amb-rotulo">${l1}</text><text x="118" y="168" text-anchor="middle" class="amb-rotulo grande">${l2}</text>`;
  }
  const mesaNc = () => `<ellipse cx="140" cy="194" rx="134" ry="8" fill="rgba(0,0,0,.28)"/>
    <rect x="12" y="118" width="256" height="76" rx="6" fill="#7C8C90" ${traco(5)}/><path d="M190 124v64M206 146h20M206 170h20" ${traco(3.5)}/>
    <rect x="2" y="96" width="276" height="28" rx="9" fill="#C9D8DC" ${traco(5)}/><path d="M16 104h248" stroke="rgba(255,255,255,.45)" stroke-width="5" stroke-linecap="round"/>
    <path d="M92 72v26M70 99h44" ${traco(9)}/><rect x="24" y="-6" width="136" height="82" rx="14" fill="#E5645E" opacity=".55"/><rect x="30" y="0" width="124" height="76" rx="10" fill="#3C4334" ${traco(5)}/><rect x="40" y="10" width="104" height="54" rx="4" fill="#2D3227"/><text x="92" y="47" text-anchor="middle" class="amb-nc">NC</text><path d="M50 56h22M112 56h22" stroke="#E5645E" stroke-width="3" stroke-linecap="round"/>
    <path d="M112 99h64l5 10h-74z" fill="#F4EBD5" ${traco(3)}/><rect x="198" y="58" width="62" height="42" rx="4" fill="#E5645E" ${traco(4)}/><path d="M223 60h12v38h-12z" fill="#F7A8B8"/><rect x="206" y="68" width="22" height="14" rx="2" fill="#FFF8EE" ${traco(2)}/>`;
  const caixasTickets = () => `<ellipse cx="100" cy="212" rx="94" ry="8" fill="rgba(0,0,0,.28)"/>
    ${caixa(6, 140, 90, 70)}${caixa(100, 146, 94, 64, '#C98B5A')}${caixa(18, 80, 84, 60, '#C98B5A')}${caixa(106, 96, 80, 50)}${caixa(46, 30, 72, 50)}
    ${etiqueta(14, 176)}${etiqueta(148, 178)}${etiqueta(26, 112)}${etiqueta(140, 116)}${etiqueta(74, 52)}`;
  const paleteira = () => `<ellipse cx="74" cy="74" rx="70" ry="6" fill="rgba(0,0,0,.25)"/><rect x="40" y="40" width="104" height="12" rx="3" fill="#E5645E" ${traco(3)}/><rect x="40" y="58" width="104" height="12" rx="3" fill="#E5645E" ${traco(3)}/><rect x="24" y="34" width="26" height="40" rx="5" fill="#D8443A" ${traco(3.5)}/><path d="M36 36L14 4" ${traco(7)}/><path d="M6 6h16" ${traco(7)}/><circle cx="30" cy="72" r="6" fill="#2D3227" ${traco(2.5)}/>`;

  // ---------- a cobertura ----------
  function fundoCobertura() {
    const w = COB.x1 - COB.x0; const h = COB.y1 - COB.y0; const d = COB.deckX - COB.x0; const p = COB.yp - COB.y0; const b = COB.deckY - COB.y0;
    const horizonte = 840;
    let telhados = '';
    for (let i = 0; i < 120; i++) {
      const x = ((i * 0.6180339887) % 1) * w; const y = horizonte + 30 + ((i * 0.7548776662) % 1) * (h - horizonte - 40);
      const s = 0.5 + (y - horizonte) / (h - horizonte);   // mais perto, maior
      telhados += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${(18 + (i % 4) * 8) * s}" height="${(12 + (i % 3) * 6) * s}" rx="2" fill="${['#D9C9B0', '#C7B8A4', '#A9BFC9', '#E0D6C2', '#B7C7A6'][i % 5]}"/>`;
    }
    const bandeiras = Array.from({ length: 20 }, (_, i) => `<path d="M${30 + i * 58} ${34 + Math.sin(i * 0.9) * 4}l24 0-12 26z" fill="${['#E5645E', '#FFE07A', '#5B9BE0', '#6FBF52', '#C58CF0'][i % 5]}" ${traco(2.5)}/>`).join('');
    let tabuas = '';
    for (let y = p + 44, i = 0; y < b; y += 44, i++) tabuas += `M0 ${y}H${d}M${60 + ((i * 263) % (d - 120))} ${y}v44M${(300 + i * 151) % d} ${y}v44`;
    return `<svg class="sal-fundo" style="left:${COB.x0}px;top:${COB.y0}px" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">
      <defs><linearGradient id="cobCeu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3F9FE0"/><stop offset=".7" stop-color="#A8DCF5"/><stop offset="1" stop-color="#E9F7FC"/></linearGradient>
      <linearGradient id="cobNevoa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9F7FC"/><stop offset="1" stop-color="#E9F7FC" stop-opacity="0"/></linearGradient>
      <linearGradient id="cobParede" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3B2A5C"/><stop offset="1" stop-color="#5C3F86"/></linearGradient></defs>
      <rect width="${w}" height="${h}" fill="url(#cobCeu)"/>
      <path d="M0 ${horizonte}q90-50 200-24t220-30 260 18 240-34 300 26 260-20 320 30V${horizonte}z" fill="#9FC1D6"/>
      <rect y="${horizonte}" width="${w}" height="${h - horizonte}" fill="#BCD6C2"/><path d="M0 ${horizonte + 130}H${w}M0 ${horizonte + 250}H${w}M300 ${horizonte}l-90 ${h - horizonte}M900 ${horizonte}v${h - horizonte}M1500 ${horizonte}l110 ${h - horizonte}" stroke="#E6EDE8" stroke-width="5" opacity=".8"/>
      <g opacity=".85">${telhados}</g><rect y="${horizonte}" width="${w}" height="120" fill="url(#cobNevoa)" opacity=".85"/>
      <circle cx="1540" cy="190" r="104" fill="#FFF1B0" opacity=".45"/><g transform="translate(1540 190)"><g class="esc-raios">${Array.from({ length: 12 }, (_, i) => `<path d="M0-72v-22" stroke="#FFD75E" stroke-width="8" stroke-linecap="round" transform="rotate(${i * 30})"/>`).join('')}</g></g><circle cx="1540" cy="190" r="57" fill="#FFD75E" stroke="#E9AE3C" stroke-width="4"/>
      ${nuvem(1230, 90, 1.2, 1)}${nuvem(1420, 380, .9, 2)}${nuvem(1260, 600, 1.4, 3)}${nuvem(1560, 700, 1, 1)}${nuvem(120, 1000, 1.5, 2)}${nuvem(660, 1060, 1.1, 3)}${nuvem(1080, 980, .9, 2)}
      ${passaro(1160, 250, 1, 1.5)}${passaro(1160, 290, 2, 1.1)}${passaro(1160, 222, 3, 1.2)}${passaro(1160, 520, 4, 1)}${passaro(1160, 552, 5, .85)}
      <path d="M14 ${b + 30}h${d - 40}l-40 46H14z" fill="rgba(30,45,60,.22)"/><rect x="0" y="${b - 4}" width="${d + 22}" height="34" rx="5" fill="#7A5230" ${traco(5)}/><rect x="${d}" y="${p}" width="22" height="${b - p + 20}" fill="#7A5230" ${traco(5)}/>
      <rect y="${p}" width="${d}" height="${b - p}" fill="#D9B88E"/><path d="${tabuas}" stroke="rgba(60,30,10,.25)" stroke-width="3" fill="none"/>
      <rect x="440" y="400" width="580" height="360" rx="22" fill="#EAF4F4" ${traco()}/><path d="${Array.from({ length: 13 }, (_, i) => `M${484 + i * 44} 402v356`).join('')}${Array.from({ length: 7 }, (_, i) => `M442 ${444 + i * 44}h576`).join('')}" stroke="#C9DCDC" stroke-width="3"/>
      <rect x="480" y="440" width="500" height="280" rx="14" fill="#4FB9E3" ${traco(5)}/><path d="M482 442h496v26H482z" fill="#3A9BC6"/>
      <g class="amb-agua" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"><path d="M520 520q20-12 40 0t40 0M700 500q20-12 40 0t40 0M600 620q20-12 40 0t40 0M800 650q20-12 40 0t40 0M860 560q16-10 32 0"/></g>
      <g class="amb-agua a2" fill="none" stroke="#BDEBFA" stroke-width="4" stroke-linecap="round" opacity=".7"><path d="M560 580q14-8 28 0M740 590q14-8 28 0M660 690q14-8 28 0M520 670q14-8 28 0"/></g>
      <g class="amb-boia"><circle cx="630" cy="600" r="30" fill="#F7A8B8" ${traco(4)}/><circle cx="630" cy="600" r="12" fill="#4FB9E3" ${traco(3)}/><path d="M604 586l12 6M650 576l-6 12M656 614l-12-4M612 622l8-10" stroke="#fff" stroke-width="6" stroke-linecap="round"/></g>
      <g class="amb-boia b2"><circle cx="860" cy="600" r="20" fill="#fff" ${traco(3.5)}/><path d="M842 592q18 6 36 0M846 612q14-30 28 0" fill="none" stroke="#E5645E" stroke-width="6"/><path d="M851 584q9 30 18 0" fill="none" stroke="#5B9BE0" stroke-width="6"/></g>
      <path d="M920 430v60M950 430v60M920 450h30M920 472h30" stroke="#C9D8DC" stroke-width="7" stroke-linecap="round"/><path d="M920 430v60M950 430v60" ${traco(2)}/>
      <rect x="130" y="${b - 120}" width="90" height="60" rx="8" fill="#5B9BE0" transform="rotate(-8 175 ${b - 90})"/><path d="M140 ${b - 112}h70M138 ${b - 96}h70" stroke="#fff" stroke-width="5" transform="rotate(-8 175 ${b - 90})"/>
      <rect width="${d}" height="${p}" fill="url(#cobParede)"/><rect y="${p - 24}" width="${d}" height="24" fill="#2A1E47"/>
      <path d="M0 22q300 26 600 0t600 0" fill="none" ${traco(3)}/>${bandeiras}
      ${Array.from({ length: 16 }, (_, i) => `<circle class="sal-luz l${i % 4}" cx="${44 + i * 74}" cy="${110 + Math.sin(i * 1.4) * 6}" r="7" fill="${['#F0A640', '#5B9BE0', '#6FBF52', '#E5645E'][i % 4]}" ${traco(2.5)}/>`).join('')}<path d="M0 104q300 22 600 0t600 0" fill="none" ${traco(2.5)} opacity=".7"/>
      <g transform="translate(760 176)"><rect x="-150" y="-40" width="300" height="80" rx="22" fill="#1B1430" ${traco(5)}/><rect x="-138" y="-29" width="276" height="58" rx="15" fill="none" stroke="#F7A8B8" stroke-width="4" class="amb-neon"/><text y="15" text-anchor="middle" class="amb-neon amb-festa">FESTA</text></g>
      <path d="M0 ${p}H${d}" ${traco(6)}/><rect x="${d - 16}" width="16" height="${p}" fill="rgba(0,0,0,.25)"/><path d="M${d} 0V${p}" ${traco(6)}/>
    </svg>`;
  }
  const caixaSom = `<ellipse cx="60" cy="154" rx="50" ry="6" fill="rgba(0,0,0,.3)"/><rect x="14" y="30" width="92" height="124" rx="10" fill="#2D3227" ${traco(5)}/><circle cx="60" cy="110" r="30" fill="#3C4334" ${traco(4)}/><circle cx="60" cy="110" r="12" fill="#7C8C90" ${traco(3)}/><circle cx="60" cy="58" r="16" fill="#3C4334" ${traco(4)}/><circle cx="60" cy="58" r="6" fill="#7C8C90"/><circle cx="94" cy="40" r="3.5" fill="#9FE870"/>
    ${[[98, 22, '#FFE07A', 1], [70, 8, '#F7A8B8', 2], [28, 18, '#9FE0F2', 3]].map(([x, y, c, n]) => `<g class="amb-nota n${n}"><path d="M${x} ${y}v-16l12-4v16" fill="none" stroke="${c}" stroke-width="4" stroke-linejoin="round"/><circle cx="${x - 4}" cy="${y}" r="5" fill="${c}"/><circle cx="${x + 8}" cy="${y - 4}" r="5" fill="${c}"/></g>`).join('')}`;
  const baloes = (n) => `${Array.from({ length: n }, (_, i) => { const x = 30 + i * (80 / Math.max(1, n - 1)); const y = 40 + (i % 2) * 26; const c = ['#E5645E', '#FFE07A', '#5B9BE0', '#C58CF0', '#6FBF52'][i % 5]; return `<path d="M${x} ${y + 34}Q${x + 8} ${y + 90} 70 196" fill="none" stroke="${TINTA}" stroke-width="2"/><g class="amb-balao" style="animation-delay:${-i * 0.7}s"><ellipse cx="${x}" cy="${y}" rx="24" ry="30" fill="${c}" ${traco(3.5)}/><path d="M${x - 5} ${y + 29}l5 8 5-8z" fill="${c}" ${traco(2.5)}/><path d="M${x - 11} ${y - 14}q4-8 12-9" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/></g>`; }).join('')}`;
  const mesaFesta = `<ellipse cx="115" cy="152" rx="108" ry="8" fill="rgba(0,0,0,.28)"/><path d="M30 110v40M200 110v40" ${traco(9)}/>
    <path d="M6 82h218v40q-18 10-36 0t-36 0-37 0-36 0-36 0-37 0z" fill="#F7A8B8" ${traco(5)}/><rect x="6" y="68" width="218" height="20" rx="8" fill="#FFF8EE" ${traco(5)}/>
    <ellipse cx="66" cy="70" rx="40" ry="8" fill="#fff" ${traco(3)}/><rect x="36" y="42" width="60" height="28" rx="5" fill="#F2D9A8" ${traco(3.5)}/><path d="M36 52h60" stroke="#E5645E" stroke-width="4"/><rect x="48" y="20" width="36" height="24" rx="5" fill="#FFF8EE" ${traco(3.5)}/><path d="M48 30q9 6 18 0t18 0" fill="none" stroke="#F7A8B8" stroke-width="4"/>
    ${[58, 66, 74].map((x) => `<rect x="${x - 2}" y="6" width="4" height="14" fill="#5B9BE0"/><path d="M${x} 6q-4-5 0-10 4 5 0 10z" fill="#FFB347"/>`).join('')}
    ${[[134, '#E5645E'], [164, '#6FBF52'], [194, '#5B9BE0']].map(([x, c]) => `<path d="M${x - 11} 40h22l-3 28h-16z" fill="${c}" ${traco(3)}/><path d="M${x - 9} 50h18" stroke="#fff" stroke-width="4"/><path d="M${x + 4} 40l6-14" ${traco(3)}/>`).join('')}`;
  const espreguicadeira = (cor) => `<ellipse cx="55" cy="184" rx="50" ry="6" fill="rgba(0,0,0,.28)"/><path d="M18 160v22M92 160v22" ${traco(7)}/>
    <rect x="8" y="70" width="94" height="100" rx="12" fill="#FFF8EE" ${traco(5)}/><rect x="16" y="78" width="78" height="84" rx="8" fill="${cor}"/><path d="M16 100h78M16 124h78M16 148h78" stroke="#fff" stroke-width="7"/>
    <path d="M14 74L22 8h66l8 66z" fill="#FFF8EE" ${traco(5)}/><path d="M26 66l6-48h46l6 48z" fill="${cor}"/><path d="M28 42h54" stroke="#fff" stroke-width="7"/>`;
  const guardaSol = `<ellipse cx="110" cy="290" rx="96" ry="20" fill="rgba(0,0,0,.1)"/><ellipse cx="110" cy="292" rx="20" ry="6" fill="#3C4334"/><path d="M110 290V62" stroke="#7C8C90" stroke-width="7" stroke-linecap="round"/><path d="M110 290V62" ${traco(1.5)}/>
    <path d="M8 80Q110-12 212 80q-25-10-51 0t-51 0-51 0-51 0z" fill="#E5645E" ${traco(4)}/><path d="M59 80Q72 20 110 8 148 20 161 80q-25-10-51 0t-51 0z" fill="#FFF8EE" ${traco(3)}/><circle cx="110" cy="8" r="5" fill="#FFE07A" ${traco(2.5)}/>`;

  // ---------- o térreo ----------
  function fundoTerreo() {
    const w = TER.x1 - TER.x0; const h = TER.y1 - TER.y0; const f = TER.yp - TER.y0; const px = TER.porta - TER.x0;
    const rua = [598, 842];
    let piso = '';
    for (let x = 0; x < w; x += 65) piso += `M${x} ${f}V580`;
    for (let y = f + 65; y < 580; y += 65) piso += `M0 ${y}H${w}`;
    const vitrine = (x0, x1) => `<rect x="${x0}" y="132" width="${x1 - x0}" height="160" fill="#A8DDF2" ${traco(5)}/><path d="${Array.from({ length: Math.round((x1 - x0) / 140) - 1 }, (_, i) => `M${x0 + (i + 1) * ((x1 - x0) / Math.round((x1 - x0) / 140))} 132v160`).join('')}" ${traco(5)}/><path d="${Array.from({ length: Math.round((x1 - x0) / 140) }, (_, i) => `M${x0 + 24 + i * 140} 280l50-136M${x0 + 56 + i * 140} 280l30-80`).join('')}" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".4"/>`;
    const janelas = Array.from({ length: 12 }, (_, i) => i === 5 || i === 6 ? '' : `<rect x="${i * 150 + 30}" y="16" width="90" height="62" rx="4" fill="#9AD6F2" ${traco(4)}/><path d="M${i * 150 + 75} 16v62" ${traco(3)}/><path d="M${i * 150 + 40} 66l22-40" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/>`).join('');
    const faixaPedestre = Array.from({ length: 6 }, (_, i) => `<rect x="1380" y="${rua[0] + 18 + i * 38}" width="140" height="22" fill="#F4F4EE"/>`).join('');
    const pista = (y, inv, carros) => carros.map(([cor, van, k]) => `<g transform="translate(${inv ? w + 200 : -200} ${y}) scale(${inv ? -1.3 : 1.3} 1.3)"><g class="amb-carro ${k}">${carro(cor, van)}</g></g>`).join('');
    return `<svg class="sal-fundo" style="left:${TER.x0}px;top:${TER.y0}px" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">
      <defs><linearGradient id="terFachada" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9E2D0"/><stop offset="1" stop-color="#D6CCB6"/></linearGradient></defs>
      <rect width="${w}" height="${f}" fill="url(#terFachada)"/>${janelas}<rect y="96" width="${w}" height="16" fill="#3C4334"/>
      ${vitrine(60, px - 140)}${vitrine(px + 140, w - 60)}<rect y="${f - 28}" width="${w}" height="28" fill="#8B8F86"/><path d="M0 ${f - 28}H${w}" ${traco(4)}/>
      <g transform="translate(${px} 52)"><rect x="-166" y="-40" width="332" height="80" rx="14" fill="#2E3A22" ${traco(5)}/><image href="assets/logo.png" x="-154" y="-31" width="76" height="62"/><text x="44" y="11" text-anchor="middle" class="esc-placa">M-UTILITY</text></g>
      ${[-200, 200].map((dx) => `<g transform="translate(${px + dx} 128)"><rect x="-12" y="-6" width="24" height="18" rx="4" fill="#3C4334" ${traco(3)}/><circle cy="18" r="9" fill="#FFE07A" ${traco(2.5)}/></g>`).join('')}
      <rect y="${f}" width="${w}" height="${580 - f}" fill="#CFCAC0"/><path d="${piso}" stroke="rgba(0,0,0,.08)" stroke-width="3"/><rect x="${px - 110}" y="${f + 8}" width="220" height="44" rx="8" fill="#5E674F" ${traco(3.5)}/><path d="M${px - 92} ${f + 22}h184M${px - 92} ${f + 38}h184" stroke="#768163" stroke-width="5" stroke-dasharray="14 9"/>
      <rect y="548" width="${w}" height="12" fill="#F2C14E" opacity=".8"/>
      <path d="M0 ${f}H${w}" ${traco(6)}/>
      <rect y="580" width="${w}" height="${rua[0] - 580}" fill="#A49F92" ${traco(4)}/>
      <rect y="${rua[0]}" width="${w}" height="${rua[1] - rua[0]}" fill="#5E666A"/><path d="M0 ${rua[0] + 14}H${w}M0 ${rua[1] - 14}H${w}" stroke="#E8E8E0" stroke-width="6"/><path d="M0 ${(rua[0] + rua[1]) / 2}H${w}" stroke="#FFE07A" stroke-width="6" stroke-dasharray="46 30"/>${faixaPedestre}
      ${pista(640, false, [['#F0A640', 0, 'k1'], ['#FFF8EE', 1, 'k2'], ['#5B9BE0', 0, 'k3']])}${pista(744, true, [['#8A63C9', 0, 'k4'], ['#E5645E', 0, 'k5'], ['#6FBF52', 1, 'k6']])}
      <rect y="${rua[1]}" width="${w}" height="16" fill="#A49F92" ${traco(4)}/><rect y="${rua[1] + 16}" width="${w}" height="92" fill="#CFCAC0"/><rect y="${rua[1] + 108}" width="${w}" height="${h - rua[1] - 108}" fill="#A9D08E"/>
      <path d="M0 ${rua[1] + 130}H${w}" stroke="#8A6038" stroke-width="6"/><path d="${Array.from({ length: 46 }, (_, i) => `M${i * 40 + 10} ${rua[1] + 116}v34`).join('')}" stroke="#8A6038" stroke-width="7" stroke-linecap="round"/>
      ${[[140, 1050], [430, 1120], [980, 1090], [1290, 1140], [1660, 1060]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="70" ry="38" fill="#6FA956" stroke="#3F6B34" stroke-width="4"/><ellipse cx="${x - 20}" cy="${y - 10}" rx="26" ry="12" fill="#83BD69"/>`).join('')}
      ${Array.from({ length: 15 }, (_, i) => { const x = 60 + i * 120 + ((i * 37) % 30); return `<ellipse cx="${x}" cy="${rua[1] + 96}" rx="46" ry="26" fill="${i % 2 ? '#5E9C45' : '#6FA956'}" stroke="#3F6B34" stroke-width="4"/><ellipse cx="${x - 14}" cy="${rua[1] + 88}" rx="16" ry="8" fill="#83BD69"/>${i % 3 === 1 ? `<circle cx="${x + 18}" cy="${rua[1] + 84}" r="6" fill="#F7A8B8" ${traco(2)}/><circle cx="${x - 4}" cy="${rua[1] + 104}" r="6" fill="#FFE07A" ${traco(2)}/>` : ''}`; }).join('')}
    </svg>`;
  }
  const banco = `<ellipse cx="95" cy="94" rx="88" ry="7" fill="rgba(0,0,0,.25)"/><path d="M22 70v24M168 70v24" ${traco(8)}/><rect x="10" y="6" width="170" height="40" rx="8" fill="#A9774A" ${traco(4)}/><path d="M18 20h154M18 33h154" stroke="rgba(0,0,0,.18)" stroke-width="3"/><rect x="4" y="44" width="182" height="28" rx="7" fill="#C98B5A" ${traco(4)}/><path d="M14 56h162" stroke="rgba(255,255,255,.3)" stroke-width="4" stroke-linecap="round"/>`;
  const poste = `<ellipse cx="35" cy="284" rx="18" ry="5" fill="rgba(0,0,0,.25)"/><rect x="24" y="268" width="22" height="16" rx="4" fill="#3C4334" ${traco(3)}/><rect x="31" y="40" width="8" height="230" fill="#3C4334" ${traco(2.5)}/><path d="M35 44q0-24 20-24" fill="none" ${traco(6)}/><circle cx="56" cy="32" r="22" fill="#FFE07A" opacity=".3"/><path d="M44 20h24l-4 14H48z" fill="#FFE07A" ${traco(3)}/>`;
  const cerca = (h) => `<rect x="10" y="4" width="18" height="${h - 8}" rx="5" fill="#FFF8EE" ${traco(4)}/><path d="${Array.from({ length: Math.floor((h - 30) / 40) }, (_, i) => `M12 ${22 + i * 40}h14v18H12z`).join('')}" fill="#E5645E"/><path d="M4 ${h - 30}l15-40 15 40z" fill="#F0A640" ${traco(3)}/><path d="M10 ${h - 46}h18" stroke="#fff" stroke-width="5"/>`;
  const portaPredio = `<rect x="6" y="4" width="288" height="210" rx="6" fill="#3C4334" ${traco(5)}/><rect x="22" y="18" width="256" height="196" fill="#4A6670"/>${portas('terreo', 22, 18, 256, 196, true)}<rect x="22" y="18" width="256" height="196" fill="none" ${traco(3)}/>`;

  function moveis(movel) {
    return [
      // escritório: o elevador no canto esquerdo
      movel(2085, 262, 200, 200, elevador('escritorio'), 256, 'amb-elevador amb-ele-escritorio'),
      // estoque
      movel(1725, 1446, 300, 270, prateleira()),
      movel(1800, 1756, 220, 230, pallet('PALLET', 'DE FORA', '#E5645E')), movel(2150, 1756, 220, 230, pallet('PALLET', 'DE DENTRO', '#5E9C45')),
      movel(2620, 1496, 280, 200, mesaNc()),
      movel(2780, 1904, 200, 220, caixasTickets()),
      movel(2380, 1910, 150, 80, paleteira()),
      // cobertura
      movel(2085, COB.yp + 2, 200, 200, elevador('cobertura'), COB.yp - 4, 'amb-elevador amb-ele-cobertura'),
      movel(2330, 2416, 120, 160, caixaSom),
      movel(2560, COB.yp - 30, 140, 200, baloes(4), COB.yp - 40),
      movel(2960, 2486, 230, 160, mesaFesta), movel(2858, 2440, 140, 200, baloes(3), 2441),
      ...[[2040, '#5B9BE0'], [2170, '#F0A640']].map(([x, c]) => movel(x, 2934, 110, 190, espreguicadeira(c), 2860)),
      movel(2105, 2872, 220, 300, guardaSol, 2950),
      movel(1955, 2475, 90, 122, planta), movel(3040, 2960, 90, 122, planta),
      movel((COB.x0 + COB.deckX) / 2, COB.deckY + 8, COB.deckX - COB.x0 + 4, 92, grade(COB.deckX - COB.x0 + 4), COB.deckY + 10),
      movel(COB.deckX, COB.deckY + 14, 26, COB.deckY - COB.yp + 84, `<rect x="4" y="4" width="18" height="${COB.deckY - COB.yp + 76}" rx="7" fill="#7C8C90" ${traco(5)}/><path d="M13 16v${COB.deckY - COB.yp + 40}" stroke="#CDEBF3" stroke-width="5" stroke-linecap="round"/>`, COB.deckY + 12),
      // térreo
      movel(TER.porta, TER.yp + 2, 300, 214, portaPredio, TER.yp - 4, 'amb-elevador amb-ele-terreo'),
      movel(2620, 3792, 90, 122, planta), movel(2980, 3792, 90, 122, planta),
      movel(2300, 3812, 190, 100, banco, 3770), movel(3300, 3812, 190, 100, banco, 3770),
      ...[2150, 2500, 3100, 3450].map((x) => movel(x, 3978, 200, 300, arvore)),
      movel(2030, 3976, 70, 290, poste), movel(3570, 3976, 70, 290, poste),
      movel(1966, 3982, 40, 268, cerca(268)), movel(3634, 3982, 40, 268, cerca(268)),
    ].join('');
  }
  const fundo = () => fundoEstoque() + fundoCobertura() + fundoTerreo();

  return { ALTURA, AREAS, ANDARES, ELEVADORES, PONTOS, LUGARES, PAREDES, camera, fundo, moveis };
})();

window.AmbAndares = AmbAndares;
