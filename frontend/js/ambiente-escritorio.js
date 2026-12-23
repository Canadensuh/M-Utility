/* =========================================================
   ambiente-escritorio.js — o ESCRITÓRIO e a SACADA do Ambiente Virtual
   À direita da sala dos sofás: 4 computadores (um de cada pessoa), café, cookies e os
   PONTOS que abrem um módulo (impressora, gráfico, notas, mapa) ou o Desafio da Água.
   No canto esquerdo fica o elevador (js/ambiente-andares.js). Depois do escritório fica a sacada: um deck pequeno encostado na porta, com a cidade em volta
   (em cima, à direita e embaixo é só paisagem). Aqui só tem o desenho e as medidas;
   quem anda, senta e usa o computador é o js/fliperama-salao.js.
   ========================================================= */

const AmbEscritorio = (() => {
  const X0 = 1900;           // onde a sala começa
  const SACADA = 3120;       // a porta da sacada
  const X1 = 4100;           // e onde a paisagem termina
  const ALTO = 1160;         // a altura do ambiente
  const DECK = { x: 3500, y0: 470, y1: 960 };   // a sacada vai da porta até aqui (o resto é vista)
  const TEMPO = window.AmbTempo;   // o céu e o clima (js/ambiente-tempo.js)
  const TINTA = '#23291B';
  const traco = (l = 4) => `stroke="${TINTA}" stroke-width="${l}" stroke-linejoin="round" stroke-linecap="round"`;

  /** Cada mesa: x do meio e y da base. O Helpy senta atrás dela, de frente para nós. */
  const MESAS = [{ x: 2250, y: 640 }, { x: 2720, y: 640 }, { x: 2250, y: 940 }, { x: 2720, y: 940 }]
    .map((m, i) => ({ ...m, pc: i, cor: ['#5E9C45', '#C58CF0', '#5B9BE0', '#F0A640'][i] }));
  const DX = 30;             // o Helpy fica um pouco à direita do monitor
  // as cadeiras da sacada: uma em cima da outra, do lado da porta, viradas para a vista (y = o chão dela · sy = onde se levanta)
  const CADEIRAS = [{ x: 3212, y: 582, sy: 622, cor: '#5B9BE0' }, { x: 3212, y: 882, sy: 806, cor: '#E5645E' }];
  const LUGARES = [
    ...MESAS.map((m) => ({ x: m.x + DX, y: m.y - 73, z: m.y - 1, sx: m.x + DX, sy: m.y - 118, raio: 84, pc: m.pc })),   // senta por trás da cadeira
    ...CADEIRAS.map((c) => ({ x: c.x, y: c.y - 50, z: c.y - 8, sx: c.x, sy: c.sy, raio: 95, vista: 'direita' })),
  ];
  const NOTAS = { x: 2996, y: 846 };
  const MAPA = { x: 2485, y: 1132 };

  /** O que dá para pegar na bancada (E de novo come ou toma). */
  const COMIDAS = {
    cafe: { rotulo: 'Pegar café', usar: 'Tomar café', emoji: '☕', fala: '*Tomando café*', bebida: true, svg: `<path d="M8 12h24v22q0 6-6 6H14q-6 0-6-6z" fill="#fff" ${traco(3)}/><path d="M32 17q9 1 8 8t-9 6" fill="none" ${traco(3)}/><ellipse cx="20" cy="13" rx="11" ry="4" fill="#6B3F1E" ${traco(2.5)}/>` },
    cookie: { rotulo: 'Pegar cookie', usar: 'Comer cookie', emoji: '🍪', fala: '*Comendo*', svg: `<circle cx="22" cy="24" r="16" fill="#D9A56E" ${traco(3)}/><circle cx="16" cy="19" r="3" fill="#5A3216"/><circle cx="27" cy="21" r="3" fill="#5A3216"/><circle cx="20" cy="31" r="3" fill="#5A3216"/><circle cx="30" cy="30" r="2.4" fill="#5A3216"/>` },
  };
  /** Onde o E abre alguma coisa: (x, y) de quem está em pé · larg = meia largura do móvel · topo = altura da dica. */
  const PONTOS = [
    { tipo: 'pegar', id: 'cafe', x: 2815, y: 392, raio: 70, topo: 128, rotulo: COMIDAS.cafe.rotulo },
    { tipo: 'pegar', id: 'cookie', x: 2954, y: 392, raio: 56, topo: 164, rotulo: COMIDAS.cookie.rotulo },
    { tipo: 'agua', id: 'agua', x: 3048, y: 392, raio: 62, topo: 122, rotulo: 'Desafio da Água' },
    { tipo: 'modulo', id: 'crossdocking.html', x: 2655, y: 376, raio: 74, topo: 142, rotulo: 'Crossdocking' },
    { tipo: 'modulo', id: 'estatisticas.html', x: 2470, y: 330, raio: 92, topo: 58, rotulo: 'Estatísticas' },
    { tipo: 'modulo', id: 'controle-nf.html', x: NOTAS.x, y: 806, raio: 100, larg: 20, topo: 864, rotulo: 'Controle de NF' },
    { tipo: 'modulo', id: 'localizador-cep.html', x: MAPA.x, y: 1034, raio: 62, larg: 190, topo: 1096, rotulo: 'Localizador de CEP' },
  ];

  const PAREDES = [
    [X0 - 14, 250, 28, 312], [X0 - 14, 770, 28, 390],   // a parede de vidro, com a passagem no meio
    ...MESAS.map((m) => [m.x - 138, m.y - 108, 276, 108]),
    [2190, 250, 160, 104],                      // estante
    [2590, 250, 130, 104],                      // impressora
    [2756, 250, 236, 116],                      // bancada do café
    [3012, 250, 70, 116],                       // água
    [3024, 1070, 60, 60],                     // planta
    [NOTAS.x - 80, 756, 160, 78],               // mesinha das notas
    [MAPA.x - 206, 1056, 412, 80],              // mesa do mapa
    [SACADA - 14, 250, 28, 312], [SACADA - 14, 770, 28, 390],   // a porta de vidro da sacada
    [SACADA, 250, X1 - SACADA, DECK.y0 - 240], [DECK.x - 12, 250, X1 - DECK.x + 20, 920], [SACADA - 14, DECK.y1 - 14, X1 - SACADA, 240],   // as grades da sacada
    ...CADEIRAS.map((c) => [c.x - 66, c.y - 52, 128, 52]), [3322, 852, 64, 40],   // cadeiras e a mesinha
    [3434, 520, 48, 34], [3434, 896, 48, 60],   // vasos da sacada
    [2010, 1070, 120, 62],                      // caixas
  ];

  function fundo(A, PAREDE) {
    const w = SACADA - X0;
    let piso = '';
    for (let y = PAREDE, l = 0; y < A; y += 75, l++) for (let x = X0; x < SACADA; x += 75) if ((l + (x - X0) / 75) % 2) piso += `<rect x="${x}" y="${y}" width="${Math.min(75, SACADA - x)}" height="${Math.min(75, A - y)}"/>`;
    const janela = (x, lg) => `<g transform="translate(${x} 48)"><svg width="${lg}" height="132" viewBox="0 0 ${lg} 132">${TEMPO.vidro(lg, 132, '<path class="tempo-predios" d="M4 132V92h20V70h26v28h18V54h28v44h16V80h26v52z"/>')}</svg><rect width="${lg}" height="132" rx="8" fill="none" ${traco(6)}/><path d="M14 40h34M58 26h26" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path d="M${lg / 2} 0v132M0 66h${lg}" ${traco(5)}/><rect x="-8" y="128" width="${lg + 16}" height="13" rx="4" fill="#F4EBD5" ${traco()}/></g>`;
    const recado = (x, y, cor, g) => `<rect x="${x}" y="${y}" width="24" height="24" fill="${cor}" ${traco(2)} transform="rotate(${g} ${x + 12} ${y + 12})"/>`;
    return `<linearGradient id="escParede" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9D8DC"/><stop offset="1" stop-color="#E6EDE8"/></linearGradient>
      <rect x="${X0}" y="${PAREDE}" width="${w}" height="${A - PAREDE}" fill="#8FA3A8"/><g fill="#849A9F">${piso}</g>
      <rect x="${X0}" width="${w}" height="${PAREDE}" fill="url(#escParede)"/>
      <path d="M${X0} ${PAREDE - 18}H${SACADA}" stroke="#5F7378" stroke-width="12"/>
      ${janela(2788, 172)}
      <g transform="translate(2376 104)"><rect width="188" height="122" rx="6" fill="#FFFDF7" ${traco(5)}/><path d="M18 96V62h20v34M46 96V44h20v52M74 96V26h20v70" fill="none" stroke="#5E9C45" stroke-width="5"/><path d="M14 98h88" ${traco(3)}/><path d="M18 52l26-16 24 8 28-26" fill="none" stroke="#E5645E" stroke-width="4" stroke-linecap="round"/>${recado(116, 18, '#FFE07A', -4)}${recado(148, 22, '#F7A8B8', 5)}${recado(118, 54, '#9FE0F2', 3)}<path d="M118 94h54M118 104h34" stroke="#8B836B" stroke-width="4" stroke-linecap="round"/></g>
      <g transform="translate(2654 84)"><circle r="34" fill="#FFF8EE" ${traco(5)}/><path d="M0-25v6M0 19v6M-25 0h6M19 0h6" ${traco(3)}/><path d="M0 0v-17" ${traco(4)}/><path d="M0 0l13 8" ${traco(4)}/><path class="esc-ponteiro" d="M0 6v-28" stroke="#E5645E" stroke-width="2.5" stroke-linecap="round"/><circle r="4" fill="${TINTA}"/></g>
      <g transform="translate(3046 60)"><rect x="-26" width="62" height="82" rx="5" fill="#FFF8EE" ${traco()}/><path d="M-26 18h62" ${traco(3)}/><rect x="-24" y="2" width="58" height="15" fill="#E5645E"/>${[0, 1, 2].map((l) => [0, 1, 2, 3].map((c) => `<rect x="${-18 + c * 13}" y="${27 + l * 17}" width="8" height="8" rx="2" fill="${l === 1 && c === 2 ? '#5E9C45' : '#C9BFA3'}"/>`).join('')).join('')}</g>
      <rect x="2050" y="500" width="870" height="520" rx="34" fill="#5F7D8C" ${traco()}/><rect x="2070" y="520" width="830" height="480" rx="24" fill="none" stroke="#89A8B5" stroke-width="6" stroke-dasharray="20 12"/>
      <filter id="escCinza" color-interpolation-filters="sRGB"><feColorMatrix values="0 0 0 0 .49  0 0 0 0 .61  0 0 0 0 .67  0 0 0 1 0"/></filter><image href="assets/logo.png" x="2310" y="604" width="350" height="284" filter="url(#escCinza)"/>`;
  }

  function mesa(m) {
    return `<ellipse cx="138" cy="146" rx="136" ry="9" fill="rgba(0,0,0,.28)"/>
      <rect x="12" y="76" width="252" height="70" rx="6" fill="#A9774A" ${traco(5)}/><path d="M208 84v56" ${traco(3)}/><path d="M228 104h18M228 126h18" ${traco(4)}/>
      <rect x="2" y="50" width="272" height="34" rx="10" fill="#D9A56E" ${traco(5)}/><path d="M16 59h244" stroke="rgba(255,255,255,.35)" stroke-width="5" stroke-linecap="round"/>
      <path d="M58 40v20M38 63h42" ${traco(9)}/>
      <g class="esc-monitor" data-monitor="${m.tela ?? m.pc}"><rect class="esc-luz" x="4" y="-36" width="110" height="80" rx="12" fill="${m.cor}"/><rect x="8" y="-32" width="102" height="72" rx="9" fill="#3C4334" ${traco(5)}/><rect x="17" y="-23" width="84" height="54" rx="5" fill="#2D3227"/><image href="assets/logo.png" x="30" y="-20" width="58" height="47"/></g>
      <path d="M130 62h66l6 12h-78z" fill="#F4EBD5" ${traco(3)}/><path d="M136 66h56M133 70h60" stroke="#B9AE90" stroke-width="2" stroke-dasharray="6 3"/>
      <path d="M214 52h34l5 9h-36z" fill="#fff" ${traco(2.5)}/><path d="M212 58h34l5 9h-36z" fill="#FFF8EE" ${traco(2.5)}/>
      <rect x="252" y="42" width="15" height="17" rx="3" fill="${m.cor}" ${traco(3)}/><path d="M256 36q3-5 0-9M263 36q3-5 0-9" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="2.5" stroke-linecap="round"/>
      <rect x="22" y="94" width="176" height="38" rx="8" fill="#FFF8EE" ${traco(4)}/><rect x="28" y="100" width="7" height="26" rx="3" fill="${m.cor}"/><text x="116" y="120" text-anchor="middle" class="esc-nome" ${m.nome ? '' : `data-pc="${m.pc}"`}>${m.nome || ''}</text>`;
  }
  const cadeira = (cor) => `<path d="M55 118v20M30 142h50" ${traco(8)}/><rect x="3" y="4" width="104" height="104" rx="26" fill="${cor}" ${traco(5)}/><rect x="17" y="18" width="76" height="64" rx="16" fill="rgba(0,0,0,.16)"/>`;
  const vidro = (h) => `<rect x="3" y="3" width="28" height="${h - 6}" rx="4" fill="#5F7378" ${traco(5)}/><rect x="8" y="10" width="18" height="${h - 64}" rx="3" fill="#CDEBF3" ${traco(3)}/><path d="M14 22v${h - 100}" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`;
  const planta = `<ellipse cx="45" cy="112" rx="34" ry="8" fill="rgba(0,0,0,.25)"/><path d="M45 78Q10 66 6 28q32 6 39 44Q40 26 62 4q17 30-8 68 6-30 34-32-4 30-43 38z" fill="#5E9C45" ${traco(3.5)}/><path d="M22 74h46l-6 38H28z" fill="#F4EBD5" ${traco()}/><path d="M19 70h52v12H19z" fill="#fff" ${traco()}/>`;

  /** A vista: a cidade lá embaixo, o sol, nuvens, pássaros e os carros na avenida (só isso se mexe). */
  const VISTA_BAIXO = 440;   // a continuação da cidade, que só aparece olhando da sacada
  function vista(parte = 'cima', acesas = null) {
    const w = X1 - SACADA; const h = ALTO;
    // acesas: junta, na ordem do desenho, os prédios (com as janelas que ficam acesas de noite) e o que fica
    // na frente deles (árvores, a placa): o js luzesVista usa para nenhuma luz aparecer fora do prédio dela
    const predio = (x, y, lg, base, cor, luz, col, longe = false) => { let j = ''; const jan = []; for (let b = y + 18; b < base - 22; b += 28) for (let a = 0; a < col; a++) if ((a * 7 + b) % 5) { const jx = (x + 11 + a * ((lg - 14) / col)).toFixed(1); const jw = ((lg - 14) / col - 7).toFixed(1); j += `<rect x="${jx}" y="${b}" width="${jw}" height="14" rx="2"/>`; if (acesas && TEMPO.sorte(Math.round(jx * 3 + b * 7)) < 0.62) jan.push([+jx, b, +jw]); } acesas?.push({ predio: [x, y, lg, base], longe, jan }); return `<rect x="${x}" y="${y}" width="${lg}" height="${base - y}" fill="${cor}" stroke="#55788F" stroke-width="3"/><rect x="${x - 4}" y="${y - 7}" width="${lg + 8}" height="11" rx="3" fill="${cor}" stroke="#55788F" stroke-width="3"/><g fill="${luz}">${j}</g>`; };
    const nuvem = (x, y, s, n) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="esc-nuvem n${n}" d="M20 40q-20 0-18-16t20-14Q30-10 52-6t28 18q26-4 26 14t-22 14z" fill="#fff"/></g>`;
    const passaro = (y, n, s) => `<g transform="translate(-50 ${y})"><g class="esc-voa v${n}"><g transform="scale(${s})"><path class="esc-asa" d="M-18-9Q-8-14 0 0 8-14 18-9" fill="none" stroke="#33505F" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></g></g></g>`;
    const copas = (y, r, n, cor, d) => { const cs = Array.from({ length: n }, (_, i) => [i * (w / (n - 1)) + ((i * d) % 17), y + ((i * 13) % 5) * 5, r + ((i * 7) % 4) * 4]); acesas?.push({ copas: cs }); return cs.map(([x, b, rr], i) => `<circle cx="${x.toFixed(0)}" cy="${b}" r="${rr}" fill="${cor[i % cor.length]}" stroke="#3F6B34" stroke-width="3"/><path d="M${(x - r * .45).toFixed(0)} ${b - r * .3}q${r * .4}-${r * .45} ${r * .8}-${r * .1}" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="5" stroke-linecap="round"/>`).join(''); };
    const placa = () => { acesas?.push({ tapa: [772, 588, 92, 48] }); return `<g><rect x="776" y="592" width="84" height="40" rx="5" fill="#5E7A2E" ${traco(3.5)}/><image href="assets/logo.png" x="797" y="595" width="42" height="34"/></g>`; };
    const carro = (y, n, cor, van) => `<g transform="translate(-120 ${y})"><g class="esc-carro c${n}"><ellipse cx="48" cy="33" rx="50" ry="6" fill="rgba(0,0,0,.25)"/>${van ? `<path d="M2 28V-12q0-6 6-6h56q5 0 5 5v5h12q5 0 8 6l7 13v17z" fill="${cor}" ${traco(3.5)}/><path d="M71-2h11l7 13H71z" fill="#CDEBF3" ${traco(2.5)}/><path d="M4 8h62" stroke="#E5645E" stroke-width="7"/>` : `<path d="M2 28V14q0-8 12-9l12-15q3-4 8-4h26q5 0 8 4l12 15 14 4q5 2 5 7v12z" fill="${cor}" ${traco(3.5)}/><path d="M32 4l8-10h20l9 10z" fill="#CDEBF3" ${traco(2.5)}/>`}<circle cx="24" cy="29" r="9" fill="#2D3227" ${traco(3)}/><circle cx="76" cy="29" r="9" fill="#2D3227" ${traco(3)}/><circle cx="24" cy="29" r="3" fill="#C9D8DC"/><circle cx="76" cy="29" r="3" fill="#C9D8DC"/></g></g>`;
    if (parte === 'baixo') {
      const telhado = (x, y, lg, cor) => `<path d="M${x} ${y + 30}l${lg / 2} -30 ${lg / 2} 30z" fill="${cor}" stroke="#55788F" stroke-width="3" stroke-linejoin="round"/><rect x="${x + 6}" y="${y + 30}" width="${lg - 12}" height="46" fill="#F4EBD5" stroke="#55788F" stroke-width="3"/><rect x="${x + lg / 2 - 9}" y="${y + 50}" width="18" height="26" fill="#8A6038"/>`;
      return `<rect width="${w}" height="${VISTA_BAIXO}" fill="#A9D08E"/>
        ${[[14, 66, 96, '#C97F52'], [130, 74, 84, '#B5654A'], [236, 62, 104, '#D9956A'], [364, 72, 90, '#C97F52'], [478, 64, 100, '#B5654A'], [600, 70, 92, '#D9956A'], [716, 62, 104, '#C97F52'], [842, 72, 92, '#B5654A']].map(([x, y, l, c]) => telhado(x, y, l, c)).join('')}
        <path d="M0 186H${w}V292H0z" fill="#6B7478" ${traco(4)}/><path d="M0 196H${w}M0 282H${w}" stroke="#D8DDD8" stroke-width="7"/><path d="M0 239H${w}" stroke="#FFE07A" stroke-width="6" stroke-dasharray="38 26"/>
        ${carro(206, 2, '#E5645E', 0)}${carro(256, 4, '#6FBF52', 1)}
        ${copas(330, 32, 20, ['#6FA956', '#5E9C45', '#83BD69'], 5)}
        ${predio(120, 372, 110, 460, '#C98B7A', '#FFF3C4', 4)}${predio(470, 362, 130, 460, '#7FA9C4', '#E9F6FB', 4)}${predio(790, 380, 120, 460, '#E0C48A', '#FFF8EE', 3)}
        ${copas(-10, 34, 19, ['#5E9C45', '#6FA956', '#528B3B'], 7)}
        <rect x="-4" width="22" height="${VISTA_BAIXO}" fill="#C9D8DC" ${traco(5)}/>`;
    }
    return `<linearGradient id="escCeu" x1="0" y1="0" x2="0" y2="1"><stop class="ceu-a" offset="0" stop-color="#4FA9E6"/><stop class="ceu-b" offset=".62" stop-color="#BFE6F7"/><stop class="ceu-c" offset="1" stop-color="#FFE9C2"/></linearGradient>
      <rect width="${w}" height="${h}" fill="#A9D08E"/><rect width="${w}" height="500" fill="url(#escCeu)"/>
      ${TEMPO.astros(690, 170, w, 470)}
      ${nuvem(70, 90, 1.3, 1)}${nuvem(360, 190, 1, 2)}${nuvem(780, 260, 1.1, 3)}${nuvem(480, 60, .8, 2)}
      <path d="M0 430q110-74 240-26t250-34 240 10 250-30v220H0z" fill="#9CC7B4"/>
      <g opacity=".6">${[[20, 372, 60], [104, 330, 52], [190, 390, 74], [300, 346, 58], [392, 376, 70], [488, 322, 54], [566, 384, 76], [668, 350, 60], [752, 388, 72], [850, 336, 58], [924, 380, 70]].map(([x, y, l]) => predio(x, y, l, 620, '#A9CFE2', '#D8EEF7', 3, true)).join('')}</g>
      ${predio(380, 486, 92, 800, '#8DB7CF', '#FFF3C4', 3)}${predio(494, 438, 84, 800, '#C7A58E', '#FFF3C4', 3)}${predio(602, 500, 108, 800, '#9DB8A2', '#E9F6FB', 4)}<path d="M536 431v-52" stroke="#55788F" stroke-width="5"/><circle class="sal-luz" cx="536" cy="376" r="6" fill="#E5645E"/>${predio(732, 452, 80, 800, '#7FA9C4', '#FFF3C4', 3)}${predio(838, 512, 128, 800, '#D9B79A', '#E9F6FB', 4)}
      ${copas(790, 30, 24, ['#7FB765', '#6FA956'], 9)}
      ${predio(398, 664, 128, 960, '#C98B7A', '#FFF3C4', 4)}${predio(566, 706, 150, 960, '#7FA9C4', '#E9F6FB', 4)}${predio(760, 640, 116, 960, '#E0C48A', '#FFF8EE', 3)}${placa()}${predio(906, 720, 120, 960, '#9DB8A2', '#FFF3C4', 3)}
      ${copas(956, 38, 21, ['#6FA956', '#5E9C45', '#83BD69'], 11)}
      <path d="M0 1006H${w}V1112H0z" fill="#6B7478" ${traco(4)}/><path d="M0 1016H${w}M0 1102H${w}" stroke="#D8DDD8" stroke-width="7"/><path d="M0 1059H${w}" stroke="#FFE07A" stroke-width="6" stroke-dasharray="38 26"/>
      ${carro(1026, 1, '#F0A640', 0)}${carro(1024, 2, '#FFF8EE', 1)}${carro(1076, 3, '#5B9BE0', 0)}${carro(1076, 4, '#8A63C9', 0)}
      ${copas(1150, 34, 19, ['#5E9C45', '#6FA956', '#528B3B'], 7)}
      <path class="esc-nuvem n2 esc-faixa" d="M-20 ${h}V${h - 30}q46-44 100-12 34-44 92-16 46-40 100-8 46-34 100 2 34-44 92-12 56-38 100 0 46-34 92 4 46-38 100-4 56-34 100 8 34-34 100 0 40-30 100 4V${h}z" fill="#fff"/>
      ${passaro(120, 1, 1)}${passaro(152, 2, .75)}${passaro(96, 3, .8)}${passaro(262, 4, .62)}${passaro(290, 5, .55)}
      <rect x="-4" width="22" height="${h}" fill="#C9D8DC" ${traco(5)}/>`;
  }
  /** A luz não passa por cima do deck da sacada (ele fica na frente da vista): o recorte da parte de cima. */
  const corteDeck = (id, parte) => (parte === 'cima' ? `<clipPath id="${id}"><path clip-rule="evenodd" d="M0 0H${X1 - SACADA}V${ALTO}H0zM0 ${DECK.y0 - 92}H${DECK.x - SACADA + 8}V${DECK.y1 + 86}H0z"/></clipPath>` : '');
  /** De noite, por cima do escuro: as janelas acesas dos prédios (num desenho sem nada que se mexa, pronto uma vez só).
      Cada prédio acende só as próprias janelas, com uma máscara que tira o que foi desenhado na frente dele (os prédios,
      as árvores e a placa que vêm depois na ordem do desenho). Assim nenhuma luz fica fora do prédio dela. */
  function janelasVista(parte = 'cima') {
    const ops = [];
    vista(parte, ops);
    const p = parte === 'cima' ? 'escJc' : 'escJb';
    const jan = (l, m) => l.map(([x, y, w]) => `<rect x="${(x - m).toFixed(1)}" y="${y - m}" width="${(w + m * 2).toFixed(1)}" height="${14 + m * 2}" rx="${2 + m}"/>`).join('');
    // o que tapa (na ordem do desenho), com a caixa de cada um para só entrar na máscara de quem ele cobre
    const tapas = [];
    ops.forEach((o, i) => {
      if (o.copas) o.copas.forEach(([x, b, r]) => tapas.push({ i, cx: [x - r - 2, b - r - 2, x + r + 2, b + r + 2], d: `<circle cx="${x.toFixed(0)}" cy="${b}" r="${r + 2}"/>` }));
      else if (o.tapa) { const [x, y, l, a] = o.tapa; tapas.push({ i, cx: [x, y, x + l, y + a], d: `<rect x="${x}" y="${y}" width="${l}" height="${a}"/>` }); }
      else { const [x, y, lg, base] = o.predio; tapas.push({ i, cx: [x - 6, y - 9, x + lg + 6, base + 2], d: `<rect x="${x - 2}" y="${y - 2}" width="${lg + 4}" height="${base - y + 4}"/><rect x="${x - 6}" y="${y - 9}" width="${lg + 12}" height="15"/>` }); }
    });
    const toca = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
    let mascaras = ''; let janelas = '';
    ops.forEach((o, i) => {
      if (!o.predio || !o.jan.length) return;
      const [x, y, lg, base] = o.predio; const cx = [x - 10, y - 12, x + lg + 10, base + 4];
      const luz = o.longe ? `<g fill="#FFE7B0" opacity=".45">${jan(o.jan, 0)}</g>` : `<g fill="#FFC24A" opacity=".14">${jan(o.jan, 8)}</g><g fill="#FFD36B" opacity=".34">${jan(o.jan, 3)}</g><g fill="#FFEFB8">${jan(o.jan, 0)}</g>`;
      const tapam = tapas.filter((t) => t.i > i && toca(t.cx, cx)).map((t) => t.d).join('');
      if (!tapam) { janelas += luz; return; }
      mascaras += `<mask id="${p}M${i}" maskUnits="userSpaceOnUse" x="${cx[0]}" y="${cx[1]}" width="${cx[2] - cx[0]}" height="${cx[3] - cx[1]}"><rect x="${cx[0]}" y="${cx[1]}" width="${cx[2] - cx[0]}" height="${cx[3] - cx[1]}" fill="#fff"/>${tapam}</mask>`;
      janelas += `<g mask="url(#${p}M${i})">${luz}</g>`;
    });
    return `<defs>${corteDeck(`${p}C`, parte)}${mascaras}</defs><g class="amb-acende" ${parte === 'cima' ? `clip-path="url(#${p}C)"` : ''}>${janelas}</g>`;
  }
  /** De noite, por cima do escuro e das janelas: a lua, a luz da antena e os faróis dos carros (andam junto com eles). */
  function luzesVista(parte = 'cima') {
    const p = parte === 'cima' ? 'escNc' : 'escNb';
    const carros = (l) => l.map(([y, n, van]) => `<g transform="translate(-120 ${y})"><g class="esc-carro c${n}">${TEMPO.farol(van ? 92 : 96, 17, 5, `${p}F`, `${p}L`, `${p}R`)}</g></g>`).join('');
    const corte = corteDeck(`${p}C`, parte);
    return `<defs>${TEMPO.gradFarol(`${p}F`)}${TEMPO.gradiente(`${p}L`, '#FFE07A')}${TEMPO.gradiente(`${p}R`, '#FF5A4E')}${corte}</defs><g class="amb-acende" ${corte ? `clip-path="url(#${p}C)"` : ''}>
      ${parte === 'cima' ? TEMPO.astrosNoite(690, 170, X1 - SACADA, 470, `${p}Lua`) : ''}
      ${parte === 'cima' ? `<g class="sal-luz">${TEMPO.luz(536, 376, 22, `${p}R`)}</g>` : ''}
      ${carros(parte === 'cima' ? [[1026, 1, 0], [1024, 2, 1], [1076, 3, 0], [1076, 4, 0]] : [[206, 2, 0], [256, 4, 1]])}</g>`;
  }

  /** O deck: o piso, o tapete e a espessura embaixo (ele "sai" da parede do prédio). */
  function deck() {
    const l = DECK.x - SACADA; const a = DECK.y1 - DECK.y0;
    return `<path d="M20 ${a + 30}h${l - 60}l-60 52H20z" fill="rgba(30,45,30,.28)"/><path d="M14 ${a + 26}h112L14 ${a + 78}z" fill="#5F7378" ${traco(5)}/>
      <rect x="8" y="${a}" width="${l + 12}" height="32" rx="5" fill="#7A5230" ${traco(5)}/><path d="M18 ${a + 17}h${l - 8}" stroke="rgba(255,255,255,.2)" stroke-width="5"/>
      <rect x="14" y="0" width="${l}" height="${a}" fill="#C08F62" ${traco(5)}/><path d="${Array.from({ length: Math.ceil(a / 44) - 1 }, (_, i) => `M16 ${(i + 1) * 44}h${l - 4}M${60 + ((i * 149) % (l - 90))} ${(i + 1) * 44}v44`).join('')}" stroke="rgba(60,30,10,.28)" stroke-width="3" fill="none"/>
      <rect x="78" y="136" width="274" height="156" rx="24" fill="#F4EBD5" ${traco()}/><rect x="94" y="152" width="242" height="124" rx="15" fill="none" stroke="#5B9BE0" stroke-width="8"/><path d="M122 214l22-26 22 26-22 26zM193 214l22-26 22 26-22 26zM264 214l22-26 22 26-22 26z" fill="#F0A640" ${traco(3)}/>`;
  }
  /** Uma grade de vidro de frente (w de largura, 92 de altura). */
  const grade = (w) => `<rect x="8" y="14" width="${w - 16}" height="70" fill="#DDF3FA" opacity=".34"/><path d="M34 74l34-50M58 74l34-50M${w - 96} 74l34-50" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".55"/>${[8, w / 2, w - 8].map((x) => `<path d="M${x} 10v76" stroke="${TINTA}" stroke-width="10" stroke-linecap="round"/>`).join('')}<path d="M6 10h${w - 12}" stroke="${TINTA}" stroke-width="16" stroke-linecap="round"/><path d="M6 10h${w - 12}" stroke="#7C8C90" stroke-width="7" stroke-linecap="round"/><path d="M6 85h${w - 12}" stroke="${TINTA}" stroke-width="9" stroke-linecap="round"/>`;
  const vento = `<g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"><path class="esc-vento" pathLength="100" d="M10 60q150-46 300 0t270-22q46-22 22-40-22-12-32 8"/><path class="esc-vento w2" pathLength="100" d="M60 250q160 40 320 4t250 18"/><path class="esc-vento w3" pathLength="100" d="M0 430q140-40 260-6t230-18q38-16 20-32-18-10-26 8"/></g><g fill="#6FBF52" stroke="#23291B" stroke-width="2"><path class="esc-folha" d="M0 200q12-14 26 0-14 12-26 0z"/><path class="esc-folha f2" d="M0 380q12-14 26 0-14 12-26 0z"/></g>`;
  /** A cadeira da sacada, de lado (encosto à esquerda, virada para a vista). O braço fica na frente do Helpy. */
  const cadeiraLado = (cor) => `<ellipse cx="82" cy="148" rx="70" ry="7" fill="rgba(0,0,0,.28)"/><path d="M36 110l-10 36M122 110l8 36" ${traco(12)}/><path d="M4 22Q1 5 17 5h11q12 0 15 13l17 92H26z" fill="${cor}" ${traco(5)}/><path d="M20 16l19 86" stroke="#FFF8EE" stroke-width="8" stroke-linecap="round"/><rect x="24" y="98" width="116" height="20" rx="9" fill="${cor}" ${traco(5)}/>`;
  const bracoCadeira = `<path d="M108 40v34" ${traco(11)}/><path d="M34 34h82" ${traco(17)}/><path d="M34 34h82" stroke="#D9A56E" stroke-width="8" stroke-linecap="round"/>`;
  const floreira = `<path d="M14 22q-12-16 4-19 8 4 8 19M44 22q-10-18 4-22 12 4 6 22M76 22q-10-14 2-20 12 4 8 20M108 22q-8-18 6-20 10 6 4 20" fill="#5E9C45" ${traco(3)}/>${[[18, 6, '#E5645E'], [48, 2, '#FFE07A'], [80, 5, '#F7A8B8'], [113, 4, '#E5645E'], [64, 12, '#C58CF0'], [96, 12, '#FFE07A']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="7.5" fill="${c}" ${traco(2.5)}/><circle cx="${x}" cy="${y}" r="2.5" fill="#FFF8EE"/>`).join('')}<path d="M4 20h124l-6 28H10z" fill="#C97F52" ${traco()}/>`;
  /** Uma folha de nota fiscal em PDF, deitada na mesa. */
  const pdf = (x, y, g) => `<g transform="translate(${x} ${y}) rotate(${g})"><path d="M0 0h32l12 12v44H0z" fill="#fff" ${traco(3)}/><path d="M32 0v12h12" fill="#E3DCC8" ${traco(2.5)}/><rect x="-5" y="6" width="31" height="14" rx="3" fill="#D8443A" ${traco(2.5)}/><text x="10.5" y="17" text-anchor="middle" class="esc-pdf">PDF</text><path d="M7 28h30M7 35h30M7 42h16" stroke="#9A927C" stroke-width="2.6" stroke-linecap="round"/><rect x="27" y="40" width="11" height="9" fill="#C9D8DC"/></g>`;

  function moveis(movel) {
    const pastas = (y, n) => Array.from({ length: n }, (_, i) => `<rect x="${17 + i * 19}" y="${y + (i % 3) * 4}" width="16" height="${46 - (i % 3) * 4}" rx="2" fill="${['#E5645E', '#5B9BE0', '#F2C14E', '#6FBF52', '#8A63C9'][(i * 2 + y) % 5]}" ${traco(2.5)}/><path d="M${21 + i * 19} ${y + 16}h8" stroke="#fff" stroke-width="4"/>`).join('');
    return [
      movel(X0, 566, 34, 330, vidro(330)), movel(X0, 1158, 34, 390, vidro(390)),
      ...MESAS.flatMap((m) => [movel(m.x + DX, m.y - 26, 110, 150, cadeira(m.cor), m.y - 3), movel(m.x, m.y + 6, 276, 152, mesa(m), m.y)]),
      // a estante de pastas
      movel(2270, 356, 160, 236, `<ellipse cx="80" cy="230" rx="76" ry="7" fill="rgba(0,0,0,.3)"/><rect x="5" y="5" width="150" height="224" rx="8" fill="#8A6038" ${traco(5)}/>${[15, 85, 155].map((y) => `<rect x="14" y="${y}" width="132" height="62" fill="#5E3F22" ${traco(3)}/>`).join('')}${pastas(30, 6)}${pastas(100, 4)}<circle cx="118" cy="133" r="13" fill="#5B9BE0" ${traco(3)}/><path d="M118 146h-9h18" ${traco(3)}/><rect x="22" y="180" width="54" height="36" rx="3" fill="#C98B5A" ${traco(3)}/><path d="M22 192h54M49 180v12" ${traco(2.5)}/><path d="M88 204h48v12H88zM92 192h42v12H92z" fill="#fff" ${traco(2.5)}/>`),
      // a impressora em cima do gaveteiro
      movel(2655, 356, 130, 160, `<ellipse cx="65" cy="154" rx="62" ry="7" fill="rgba(0,0,0,.3)"/><rect x="10" y="70" width="110" height="84" rx="6" fill="#7C8C90" ${traco(5)}/><path d="M10 111h110M54 90h22M54 132h22" ${traco(4)}/><path d="M36 30V4h58v26z" fill="#fff" ${traco(3)}/><path d="M44 12h40M44 20h28" stroke="#B9AE90" stroke-width="3"/><rect x="12" y="26" width="106" height="46" rx="9" fill="#F4EBD5" ${traco(5)}/><rect x="28" y="50" width="74" height="10" rx="3" fill="${TINTA}"/><path class="esc-papel" d="M34 54h62v22H34z" fill="#fff" ${traco(3)}/><circle cx="104" cy="39" r="4" fill="#6FBF52"/>`),
      // a bancada do café
      movel(2874, 368, 236, 176, `<ellipse cx="118" cy="170" rx="114" ry="8" fill="rgba(0,0,0,.3)"/><rect x="8" y="92" width="220" height="78" rx="6" fill="#8A6038" ${traco(5)}/><path d="M82 98v68M156 98v68" ${traco(3)}/><path d="M66 128v12M98 128v12M172 128v12" ${traco(5)}/><rect x="2" y="78" width="232" height="20" rx="7" fill="#F4EBD5" ${traco(5)}/>
        <rect x="20" y="0" width="78" height="80" rx="9" fill="#C8483F" ${traco(5)}/><rect x="31" y="11" width="56" height="17" rx="4" fill="${TINTA}"/><circle cx="41" cy="19.5" r="4" fill="#9FE870"/><path d="M53 20h26" stroke="#F2C14E" stroke-width="4" stroke-linecap="round"/><rect x="33" y="36" width="52" height="36" rx="4" fill="#5A2320" ${traco(3)}/><path d="M59 36v9" ${traco(7)}/><path class="esc-cafe" d="M59 47v11" stroke="#8A5A2E" stroke-width="4"/><path d="M48 56h22v15H48z" fill="#fff" ${traco(3)}/><path class="esc-vapor" d="M54 50q4-6 0-12M65 50q4-6 0-12" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
        ${[[118, 60], [142, 60], [130, 42]].map(([x, y]) => `<path d="M${x} ${y}h18v18h-18z" fill="#fff" ${traco(3)}/><path d="M${x + 18} ${y + 4}q8 5 0 10" fill="none" ${traco(3)}/>`).join('')}<rect x="180" y="38" width="36" height="42" rx="8" fill="#DDF0F7" ${traco()}/><rect x="177" y="30" width="42" height="12" rx="4" fill="#E39B3B" ${traco(3)}/><circle cx="191" cy="66" r="7" fill="#D9A56E" ${traco(2.5)}/><circle cx="205" cy="68" r="7" fill="#B9783F" ${traco(2.5)}/><circle cx="198" cy="55" r="7" fill="#D9A56E" ${traco(2.5)}/>`),
      // o galão de água
      movel(3047, 368, 76, 190, `<ellipse cx="38" cy="184" rx="36" ry="7" fill="rgba(0,0,0,.3)"/><path d="M18 66V18q0-12 12-12h16q12 0 12 12v48z" fill="#9AD6F2" ${traco()}/><path d="M20 34q9-6 18 0t18 0v32H20z" fill="#5B9BE0"/><circle class="esc-bolha" cx="38" cy="58" r="4" fill="#fff"/><rect x="8" y="64" width="60" height="120" rx="8" fill="#F4FAFF" ${traco(5)}/><rect x="18" y="80" width="40" height="34" rx="5" fill="#C9D8DC" ${traco(3)}/><path d="M29 84v9M47 84v9" stroke="#5B9BE0" stroke-width="6"/><path d="M47 84v9" stroke="#E5645E" stroke-width="6"/>`),
      // a mesinha com as notas fiscais em PDF
      movel(NOTAS.x, NOTAS.y, 180, 124, `<ellipse cx="90" cy="116" rx="70" ry="8" fill="rgba(0,0,0,.28)"/><path d="M90 66v46M62 114h56" ${traco(11)}/><ellipse cx="90" cy="52" rx="86" ry="42" fill="#A9774A" ${traco(5)}/><ellipse cx="90" cy="44" rx="86" ry="42" fill="#D9A56E" ${traco(5)}/>${pdf(24, 22, -10)}${pdf(70, 10, 4)}${pdf(122, 24, 13)}`),
      // a mesa do mapa
      movel(MAPA.x, MAPA.y + 6, 420, 150, `<ellipse cx="210" cy="143" rx="200" ry="8" fill="rgba(0,0,0,.28)"/><path d="M26 100v40M394 100v40" ${traco(16)}/><rect x="5" y="22" width="410" height="98" rx="12" fill="#A9774A" ${traco(5)}/><rect x="5" y="8" width="410" height="96" rx="12" fill="#D9A56E" ${traco(5)}/>
        <svg x="40" y="14" width="340" height="84" viewBox="0 0 340 84"><rect width="340" height="84" rx="5" fill="#F7EFD2"/><path d="M0 0h96q-8 26-40 28T0 50zM250 84q4-30 40-34t50-22v56z" fill="#A9D08E"/><path d="M118-4q-14 28 14 40t10 52" fill="none" stroke="#7CC3EA" stroke-width="13"/><path d="M0 62h340M196 0v84M0 22l196 40M196 30h144M270 0v84M60 0v84" fill="none" stroke="#fff" stroke-width="7"/><path d="M0 62h340M196 0v84M0 22l196 40M196 30h144M270 0v84M60 0v84" fill="none" stroke="#C9BFA3" stroke-width="2"/><path d="M60 58h136v-28h74" fill="none" stroke="#E5645E" stroke-width="4" stroke-dasharray="9 6" stroke-linecap="round"/><g fill="#C9BFA3"><rect x="208" y="40" width="20" height="14"/><rect x="234" y="40" width="26" height="14"/><rect x="208" y="6" width="24" height="16"/><rect x="282" y="6" width="30" height="16"/><rect x="78" y="68" width="24" height="12"/><rect x="160" y="68" width="26" height="12"/></g><path d="M85 0v84M170 0v84M255 0v84" stroke="rgba(90,70,30,.2)" stroke-width="2"/></svg><rect x="40" y="14" width="340" height="84" rx="5" fill="none" ${traco(3.5)}/>
        ${[[100, 70, '#E5645E'], [310, 42, '#5E9C45'], [236, 36, '#5B9BE0']].map(([x, y, c]) => `<path d="M${x} ${y}q-13-15-13-25a13 13 0 0 1 26 0q0 10-13 25z" fill="${c}" ${traco(3)}/><circle cx="${x}" cy="${y - 25}" r="4.5" fill="#fff"/>`).join('')}<path d="M362 74l20 18" ${traco(10)}/><circle cx="350" cy="62" r="17" fill="rgba(205,235,243,.75)" ${traco(5)}/>`),
      // caixas para despachar
      movel(2070, 1138, 126, 118, `<ellipse cx="63" cy="112" rx="60" ry="7" fill="rgba(0,0,0,.28)"/><rect x="5" y="54" width="70" height="56" rx="4" fill="#D9A56E" ${traco()}/><path d="M34 54h13v56H34z" fill="#F2D9A8"/><rect x="79" y="66" width="42" height="44" rx="4" fill="#C98B5A" ${traco()}/><path d="M94 66h11v14H94z" fill="#F2D9A8"/><rect x="22" y="10" width="54" height="44" rx="4" fill="#C98B5A" ${traco()}/><path d="M43 10h12v44H43z" fill="#F2D9A8"/><rect x="58" y="34" width="14" height="12" fill="#fff" ${traco(2)}/>`),
      movel(3054, 1132, 90, 122, planta),
      // a sacada
      movel((SACADA + X1) / 2, ALTO, X1 - SACADA, ALTO, vista(), 1, 'esc-vista'),
      movel((SACADA + X1) / 2, ALTO + VISTA_BAIXO, X1 - SACADA, VISTA_BAIXO, vista('baixo'), 1, 'esc-vista esc-vista-baixo'),
      // de noite: as luzes por cima do escuro (tempo-sacada fica em 4900); as janelas num desenho à parte, sem nada que se mexa
      movel((SACADA + X1) / 2, ALTO, X1 - SACADA, ALTO, janelasVista(), 4950, 'esc-vista amb-noite'),
      movel((SACADA + X1) / 2, ALTO + VISTA_BAIXO, X1 - SACADA, VISTA_BAIXO, janelasVista('baixo'), 4950, 'esc-vista esc-vista-baixo amb-noite'),
      movel((SACADA + X1) / 2, ALTO, X1 - SACADA, ALTO, luzesVista(), 4951, 'esc-vista amb-noite'),
      movel((SACADA + X1) / 2, ALTO + VISTA_BAIXO, X1 - SACADA, VISTA_BAIXO, luzesVista('baixo'), 4951, 'esc-vista esc-vista-baixo amb-noite'),
      movel((SACADA + DECK.x) / 2 + 3, DECK.y1 + 82, DECK.x - SACADA + 34, DECK.y1 - DECK.y0 + 82, deck(), 2),
      movel((SACADA + DECK.x) / 2, DECK.y0 + 8, DECK.x - SACADA, 92, grade(DECK.x - SACADA), DECK.y0),
      movel(3330, DECK.y0 + 12, 132, 52, `<g class="esc-brisa">${floreira}</g>`, DECK.y0 + 1),
      movel(SACADA, 566, 34, 330, vidro(330)), movel(SACADA, 1158, 34, 390, vidro(390)),
      movel(DECK.x, DECK.y1 + 6, 26, DECK.y1 - DECK.y0 + 84, `<rect x="4" y="4" width="18" height="${DECK.y1 - DECK.y0 + 76}" rx="7" fill="#7C8C90" ${traco(5)}/><path d="M13 16v${DECK.y1 - DECK.y0 + 40}" stroke="#CDEBF3" stroke-width="5" stroke-linecap="round"/>`),
      movel((SACADA + DECK.x) / 2, DECK.y1 + 6, DECK.x - SACADA, 92, grade(DECK.x - SACADA), DECK.y1 + 8),
      movel(3458, 556, 90, 122, `<g class="esc-brisa">${planta}</g>`), movel(3458, 938, 90, 122, `<g class="esc-brisa">${planta}</g>`),
      ...CADEIRAS.flatMap((c) => [movel(c.x, c.y + 4, 160, 154, cadeiraLado(c.cor), c.y - 50), movel(c.x, c.y - 8, 160, 80, bracoCadeira, c.y)]),
      movel(3354, 896, 84, 88, `<ellipse cx="42" cy="82" rx="34" ry="6" fill="rgba(0,0,0,.28)"/><path d="M42 46v34M24 82h36" ${traco(8)}/><ellipse cx="42" cy="38" rx="38" ry="15" fill="#FFF8EE" ${traco(5)}/><path d="M32 8h20l-3 28H35z" fill="#F0A640" ${traco(3)}/><path d="M44 8l7-12" stroke="#E5645E" stroke-width="4" stroke-linecap="round"/><circle cx="53" cy="11" r="7" fill="#FFE07A" ${traco(2.5)}/>`),
      movel((SACADA + X1) / 2, 900, 760, 560, vento, 6500),
    ].join('');
  }

  return { X0, X1, SACADA, VISTA_BAIXO, MESAS, DX, LUGARES, PAREDES, PONTOS, COMIDAS, fundo, moveis, mesa, cadeira };
})();

window.AmbEscritorio = AmbEscritorio;
