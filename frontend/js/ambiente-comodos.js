/* =========================================================
   ambiente-comodos.js — o BANHEIRO e a COZINHA do Ambiente Virtual
   - BANHEIRO: à esquerda do salão de jogos. A porta (na parede da esquerda, embaixo das máquinas
     de lado) abre e fecha no E; fechada, ninguém passa. E no vaso: o Helpy senta. E no chuveiro:
     ele entra no box (anda lá dentro no WASD; só sai no E) com a skin de verão; saiu, volta a de antes.
   - COZINHA: embaixo do salão, passando pelo tapete. A marmita sai gelada da geladeira e esquenta
     10 segundos no micro-ondas (o tempo aparece no visor). Na fruteira, o E pega uma fruta (de novo:
     troca). Sentado numa das mesas (limpas, só com um vasinho), o E põe o lanche na mesa e o Helpy
     come ali ("Almoçando...").
   Aqui só tem o desenho e as medidas; quem anda e usa é o js/fliperama-salao.js.
   ========================================================= */

const AmbComodos = (() => {
  const ESC = window.AmbEscritorio;
  const TINTA = '#23291B';
  const traco = (l = 4) => `stroke="${TINTA}" stroke-width="${l}" stroke-linejoin="round" stroke-linecap="round"`;

  // ---------- medidas ----------
  /** O banheiro: a parede do fundo vai de y0 a yp; a porta é o vão (y) na parede da esquerda do salão (x1). */
  const BAN = { x0: 60, x1: 420, y0: 600, yp: 820, y1: 1160, porta: [900, 1040] };
  /** A cozinha: a parede do fundo vai de y0 a yp; a porta é o vão (x) dessa parede, embaixo do tapete do salão. */
  const COZ = { x0: 420, x1: 1350, y0: 1160, yp: 1390, y1: 1960, porta: [822, 948] };
  const MESAS = [{ x: 640, y: 1650 }, { x: 1130, y: 1650 }, { x: 885, y: 1860 }];
  const CHUVEIRO = { x: 141, y: 902 };   // onde o Helpy fica dentro do box
  const VASO = { x: 286, y: 874 };
  const GELADEIRA = { x: 1025, y: 1408 };
  const MICRO = { x: 1170, y: 1432, topo: 1186 }; // onde se fica para usar o micro-ondas (em cima da bancada da direita)
  const FRUTEIRA = { x: COZ.x1 - 66, y: COZ.y1 - 20 };
  /** A porta do banheiro: abre para dentro, presa embaixo (no fim do vão). */
  const PORTA = { x: BAN.x1, y0: BAN.porta[0], y1: BAN.porta[1], alto: BAN.porta[1] - BAN.porta[0] + 8 };
  /** Onde a porta barra a passagem: fechada, o vão inteiro; aberta, encostada para dentro, embaixo. */
  /** As lixeiras (x, y da base): banheiro, cozinha, fliperama, escritório, cobertura e térreo. Com algo na mão, o E joga
      fora (js/fliperama-salao.js: jogarNoLixo). O índice vai pela rede: lixeira nova sempre no fim. */
  const LIXEIRAS = [
    { x: 196, y: 1120, cor: '#8FB8C4' },    // banheiro (longe da porta, que abre para dentro)
    { x: 560, y: 1930, cor: '#5E9C45' },    // cozinha
    { x: 560, y: 1112, cor: '#E5645E' },    // fliperama
    { x: 2960, y: 1135, cor: '#5B9BE0' },   // escritório
    { x: 2930, y: 2600, cor: '#7C8C90' },   // cobertura
    { x: 2325, y: 4292, cor: '#5E9C45' },   // térreo (na beira da calçada, entre as árvores)
  ];
  const naPorta = (x, y, aberta) => (aberta
    ? x > PORTA.x - PORTA.alto + 10 - 24 && x < PORTA.x + 32 && y > PORTA.y1 - 18 && y < PORTA.y1 + 16
    : x > PORTA.x - 38 && x < PORTA.x + 38 && y > PORTA.y0 - 4 && y < PORTA.y1 + 12);

  const AREAS = [
    [BAN.x0 + 36, BAN.yp + 30, BAN.x1 - 14, BAN.y1 - 26],                    // o banheiro
    [BAN.x1 - 44, BAN.porta[0] + 16, BAN.x1 + 50, BAN.porta[1] - 6],           // a porta do banheiro
    [COZ.porta[0] + 16, COZ.y0 - 60, COZ.porta[1] - 16, COZ.yp + 60],          // a porta da cozinha
    [COZ.x0 + 40, COZ.yp + 34, COZ.x1 - 40, COZ.y1 - 26],                    // a cozinha
  ];

  /** Lugares (como os do salão; ficam no fim da lista): as cadeiras da cozinha, o vaso e o chuveiro (em pé). */
  const LUGARES = [
    // mesa: onde o lanche fica em cima da mesa (na frente de quem está sentado)
    ...MESAS.flatMap((m) => [m.x - 52, m.x + 52].map((x) => ({ x, y: m.y - 100, z: m.y - 88, sx: x, sy: m.y - 140, cozinha: true, mesa: { x, y: m.y - 90, z: m.y + 2 } }))),
    { x: VASO.x, y: VASO.y - 18, z: VASO.y + 6, sx: VASO.x, sy: VASO.y + 64, raio: 66, vaso: true, acao: 'Usar o vaso' },
    // anda: o retângulo onde ele anda dentro do box (WASD); só sai no E
    { x: CHUVEIRO.x, y: CHUVEIRO.y, z: CHUVEIRO.y + 2, sx: CHUVEIRO.x, sy: CHUVEIRO.y + 70, raio: 70, banho: true, empe: true, anda: [106, 864, 172, 926], acao: 'Tomar banho', sair: 'Sair do banho' },
  ];

  const PONTOS = [
    { tipo: 'pegar', id: 'marmitaFria', x: GELADEIRA.x, y: GELADEIRA.y + 34, raio: 66, topo: GELADEIRA.y - 290, rotulo: 'Pegar marmita' },
    ...LIXEIRAS.map((l, i) => ({ tipo: 'lixo', id: i, x: l.x, y: l.y + 14, raio: 70, larg: 10, topo: l.y - 120, rotulo: 'Jogar no lixo' })),
  ];

  const PAREDES = [
    // banheiro
    [BAN.x0 + 16, BAN.yp, 132, 112],          // o box do chuveiro
    [VASO.x - 34, BAN.yp, 68, 56],            // o vaso
    [BAN.x1 - 84, BAN.yp, 70, 52],            // a pia
    [BAN.x0 + 16, BAN.y1 - 80, 70, 50],       // a planta
    // cozinha
    [COZ.x0 + 20, COZ.yp - 50, 372, 66],      // bancada com pia e fogão
    [GELADEIRA.x - 58, COZ.yp - 60, 116, 76], // geladeira
    [GELADEIRA.x + 74, COZ.yp - 50, 234, 66], // a outra bancada
    ...MESAS.map((m) => [m.x - 115, m.y - 95, 230, 95]),
    [COZ.x0 + 16, COZ.y1 - 78, 70, 50],       // a planta
    [FRUTEIRA.x - 44, FRUTEIRA.y - 40, 88, 30],   // a fruteira
    ...LIXEIRAS.map((l) => [l.x - 22, l.y - 20, 44, 20]),
  ];

  // a marmita sai gelada da geladeira (não dá para comer) e, depois do micro-ondas, só se come numa mesa da cozinha
  const marmita = (tampa, extra) => `<rect x="5" y="19" width="36" height="21" rx="5" fill="#5B9BE0" ${traco(3)}/><path d="M23 20v19" stroke="#3E7CC0" stroke-width="3"/><rect x="3" y="12" width="40" height="10" rx="4" fill="${tampa}" ${traco(3)}/><path d="M17 12V7h12v5" fill="none" ${traco(3)}/>${extra}`;
  /** Uma fruta (44 x 44): o desenho e o nome. */
  const FRUTAS = {
    maca: ['maçã', '🍎', `<path d="M22 13q-9-6-15 2-5 9 2 19 6 8 13 4 7 4 13-4 7-10 2-19-6-8-15-2z" fill="#E5645E" ${traco(3)}/><path d="M22 13q0-6 4-9" fill="none" ${traco(3)}/><path d="M24 8q7-4 11 1-6 4-11-1z" fill="#6FBF52" ${traco(2)}/><path d="M12 18q-2 5 0 9" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>`],
    banana: ['banana', '🍌', `<path d="M8 12q2 20 20 24 9 2 13-4-14 2-21-8T14 9z" fill="#F7D046" ${traco(3)}/><path d="M14 9l-5-3" ${traco(4)}/><path d="M16 22q6 7 16 9" stroke="#D9A82C" stroke-width="2.5" fill="none" stroke-linecap="round"/>`],
    laranja: ['laranja', '🍊', `<circle cx="22" cy="25" r="15" fill="#F29A3A" ${traco(3)}/><path d="M22 10q2-5 7-5" fill="none" ${traco(2.5)}/><path d="M23 10q6-3 9 1-6 3-9-1z" fill="#6FBF52" ${traco(2)}/>${[[16, 20], [27, 22], [20, 31], [29, 31]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3" fill="#C9701F"/>`).join('')}`],
    uva: ['uva', '🍇', `${[[16, 16], [26, 16], [21, 22], [12, 23], [30, 23], [17, 29], [26, 29], [21, 35]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.6" fill="#8E5BC7" ${traco(2.2)}/>`).join('')}<path d="M21 11q1-5 5-7" fill="none" ${traco(2.5)}/><path d="M22 9q-8-6-12 0 7 3 12 0z" fill="#6FBF52" ${traco(2)}/>`],
    pera: ['pera', '🍐', `<path d="M22 9q-6 0-6 9 0 4-4 9-3 7 3 11 7 4 14 0 6-4 3-11-4-5-4-9 0-9-6-9z" fill="#A8D46A" ${traco(3)}/><path d="M22 9q0-4 3-6" fill="none" ${traco(3)}/><path d="M17 26q-2 4 0 7" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>`],
  };
  Object.assign(ESC.COMIDAS, {
    marmitaFria: { rotulo: 'Pegar marmita', emoji: '🧊', fria: true, svg: marmita('#9AD6F2', `<path d="M9 16h4M16 15v3M30 16h4M37 15v3" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><path d="M28 26l6 6M34 26l-6 6M31 25v8M27 29h8" stroke="#DFF4FF" stroke-width="2" stroke-linecap="round"/>`) },
    marmita: { rotulo: 'Pegar marmita', usar: 'Comer marmita', emoji: '🍱', fala: '*Almoçando* 😋', so: 'cozinha', svg: marmita('#E5645E', `<path d="M14 6q-3-3 0-6M23 5q-3-3 0-6M32 6q-3-3 0-6" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".85"/>`) },
    ...Object.fromEntries(Object.entries(FRUTAS).map(([id, [nome, emoji, svg]]) => [id, { rotulo: 'Pegar fruta', usar: `Comer ${nome}`, emoji, fala: `*Comendo ${nome}* 😋`, fruta: true, svg }])),
  });

  // ---------- pecinhas ----------
  const planta = `<ellipse cx="45" cy="112" rx="34" ry="8" fill="rgba(0,0,0,.25)"/><path d="M45 78Q10 66 6 28q32 6 39 44Q40 26 62 4q17 30-8 68 6-30 34-32-4 30-43 38z" fill="#5E9C45" ${traco(3.5)}/><path d="M22 74h46l-6 38H28z" fill="#C97F52" ${traco()}/><path d="M19 70h52v12H19z" fill="#D9956A" ${traco()}/>`;
  /** A ponta de uma parede de lado (de cima: o topo claro e a frente escura embaixo). */
  const ponta = (h, cor = '#B9A6D6', frente = '#8A79A8') => `<rect x="3" y="3" width="24" height="${h - 6}" rx="4" fill="${frente}" ${traco(5)}/><rect x="3" y="3" width="24" height="${h - 58}" rx="4" fill="${cor}" ${traco(4)}/><path d="M11 18v${h - 92}" stroke="rgba(255,255,255,.28)" stroke-width="5" stroke-linecap="round"/>`;
  const vidroFora = (d) => `<path d="${d}" fill="none" stroke="${TINTA}" stroke-width="20"/><path d="${d}" fill="none" stroke="#BFE3F0" stroke-width="11"/><path d="${d}" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="30 90" opacity=".8"/>`;

  // ---------- o banheiro ----------
  function fundoBanheiro() {
    const w = BAN.x1 - BAN.x0; const h = BAN.y1 - BAN.y0; const p = BAN.yp - BAN.y0;
    let azulejos = '';
    for (let x = 30; x < w; x += 30) azulejos += `M${x} 0V${p - 16}`;
    for (let y = 30; y < p - 16; y += 30) azulejos += `M0 ${y}H${w}`;
    let piso = '';
    for (let y = p, l = 0; y < h; y += 40, l++) for (let x = 0; x < w; x += 40) if ((l + x / 40) % 2) piso += `<rect x="${x}" y="${y}" width="40" height="${Math.min(40, h - y)}"/>`;
    const bx = 16; const bw = 132;   // o box
    return `<svg class="sal-fundo" style="left:${BAN.x0}px;top:${BAN.y0}px;overflow:visible" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">
      <rect width="${w}" height="${p}" fill="#DDF0F2"/><path d="${azulejos}" stroke="rgba(70,120,135,.2)" stroke-width="3"/>
      <rect y="${p - 96}" width="${w}" height="22" fill="#7FC4D9"/><path d="M0 ${p - 96}H${w}M0 ${p - 74}H${w}" stroke="rgba(35,41,27,.25)" stroke-width="2"/>
      <rect y="${p - 16}" width="${w}" height="16" fill="#9FC9D3"/><path d="M0 ${p - 16}H${w}" ${traco(3)}/>
      <rect y="${p}" width="${w}" height="${h - p}" fill="#F1F6F4"/><g fill="#DCE9E8">${piso}</g>
      <rect x="${bx}" y="22" width="${bw}" height="${p - 22}" fill="#C4E2EA"/><path d="${Array.from({ length: 4 }, (_, i) => `M${bx + 26 + i * 26} 22v${p - 38}`).join('')}" stroke="rgba(70,120,135,.25)" stroke-width="3"/>
      <rect x="${bx}" y="${p}" width="${bw}" height="112" fill="#B6D8E2" ${traco(3)}/><circle cx="${bx + bw / 2}" cy="${p + 62}" r="9" fill="#9FC9D3" ${traco(2.5)}/><path d="M${bx + bw / 2 - 5} ${p + 62}h10M${bx + bw / 2} ${p + 57}v10" stroke="${TINTA}" stroke-width="1.6"/>
      <path d="M${bx + bw - 22} 30v40q0 10-10 10H${bx + 92}" fill="none" stroke="${TINTA}" stroke-width="9" stroke-linecap="round"/><path d="M${bx + bw - 22} 30v40q0 10-10 10H${bx + 92}" fill="none" stroke="#B8C6CA" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M${bx + 60} 74h40l-6 16H${bx + 66}z" fill="#C9D8DC" ${traco(3)}/>${[0, 1, 2, 3].map((i) => `<circle cx="${bx + 70 + i * 7}" cy="86" r="1.6" fill="${TINTA}"/>`).join('')}
      <circle cx="${bx + bw - 22}" cy="150" r="9" fill="#E5645E" ${traco(2.5)}/><circle cx="${bx + bw - 22}" cy="174" r="9" fill="#5B9BE0" ${traco(2.5)}/>
      <rect x="${bx + 10}" y="${p + 122}" width="${bw - 20}" height="30" rx="12" fill="#F7A8B8" ${traco(3)}/><path d="M${bx + 22} ${p + 132}h${bw - 44}M${bx + 22} ${p + 142}h${bw - 44}" stroke="#fff" stroke-width="3" stroke-dasharray="6 6" opacity=".8"/>
      <g transform="translate(${bx + bw + 14} 96)"><path d="M0 0h44" ${traco(5)}/><path d="M0 0h44" stroke="#C9D8DC" stroke-width="2.5"/><path d="M6 0h32v58q-16 8-32 0z" fill="#8FD0C0" ${traco(3)}/><path d="M6 44q16 6 32 0" stroke="#fff" stroke-width="4" fill="none" opacity=".7"/></g>
      <g transform="translate(${w - 78} 26)"><rect width="62" height="82" rx="12" fill="#CDEBF7" ${traco(5)}/><path d="M12 62l26-38M28 66l18-26" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/></g>
      <path d="M0 0H${w}" ${traco(6)}/>
      <path d="M8 0V${h - 8}H${w}" fill="none" stroke="${TINTA}" stroke-width="16"/><path d="M8 0V${h - 8}H${w}" fill="none" stroke="#A7C3CA" stroke-width="7"/>
    </svg>`;
  }
  /** A frente do box: o vidro (na frente de quem toma banho) e a água, que só cai com alguém lá dentro. */
  const box = (w, h) => `<g class="amb-ducha" fill="none" stroke="#9AD6F2" stroke-width="3" stroke-linecap="round">${[0, 1, 2, 3, 4, 5].map((i) => `<path class="g${i % 3}" d="M${48 + i * 9} 52l${(i - 2.5) * 3} ${h - 96}"/>`).join('')}</g>
    <g class="amb-vapor">${[[30, 70], [80, 50], [110, 90]].map(([x, y], i) => `<circle class="v${i}" cx="${x}" cy="${y}" r="18" fill="#fff"/>`).join('')}</g>
    <rect x="6" y="10" width="${w - 12}" height="${h - 28}" fill="#CFEFFA" opacity=".28"/>
    <path d="M18 ${h - 40}l44-${h - 90}M40 ${h - 40}l26-${h - 140}" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".45"/>
    <path d="M6 ${h - 18}V10H${w - 6}V${h - 18}" fill="none" stroke="${TINTA}" stroke-width="8" stroke-linejoin="round"/><path d="M6 ${h - 18}V10H${w - 6}V${h - 18}" fill="none" stroke="#C9D8DC" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M${w / 2 + 8} 16V${h - 22}" stroke="${TINTA}" stroke-width="5"/><path d="M${w / 2 + 20} ${h * 0.5}v34" stroke="${TINTA}" stroke-width="6" stroke-linecap="round"/>
    <rect x="2" y="${h - 22}" width="${w - 4}" height="14" rx="5" fill="#E4EEF0" ${traco(3.5)}/>`;
  const vasoAtras = `<ellipse cx="40" cy="138" rx="30" ry="6" fill="rgba(0,0,0,.2)"/>
    <rect x="10" y="4" width="60" height="58" rx="10" fill="#FFFFFF" ${traco(4)}/><rect x="6" y="2" width="68" height="14" rx="6" fill="#F4FAFA" ${traco(3.5)}/><rect x="50" y="22" width="12" height="6" rx="3" fill="#C9D8DC" ${traco(2)}/>
    <path d="M24 62h32v16H24z" fill="#F4FAFA" ${traco(3)}/><path d="M26 112q1 14 3 25h22q2-11 3-25" fill="#F4FAFA" ${traco(3.5)}/>
    <ellipse cx="40" cy="98" rx="32" ry="24" fill="#FFFFFF" ${traco(4)}/><ellipse cx="40" cy="95" rx="27" ry="19" fill="#EEF6F8" ${traco(3)}/><path d="M25 90q8-8 20-8" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`;   // a tampa fechada (ele senta em cima)
  const pia = `<ellipse cx="38" cy="126" rx="34" ry="6" fill="rgba(0,0,0,.22)"/><rect x="8" y="60" width="60" height="64" rx="6" fill="#8FB8C4" ${traco(4)}/><path d="M38 64v56" ${traco(3)}/><path d="M30 86v10M46 86v10" ${traco(4)}/>
    <rect x="2" y="46" width="72" height="18" rx="7" fill="#F4FAFA" ${traco(4)}/><ellipse cx="38" cy="52" rx="22" ry="5" fill="#BFE3F0" ${traco(2.5)}/>
    <path d="M38 46V30q0-6 8-6h6" fill="none" ${traco(5)}/><path d="M38 46V30q0-6 8-6h6" fill="none" stroke="#C9D8DC" stroke-width="2"/><rect x="12" y="34" width="10" height="14" rx="3" fill="#F7A8B8" ${traco(2.5)}/>`;

  // ---------- a cozinha ----------
  function fundoCozinha() {
    const w = COZ.x1 - COZ.x0; const h = COZ.y1 - COZ.y0; const p = COZ.yp - COZ.y0;
    const a = COZ.porta[0] - COZ.x0; const b = COZ.porta[1] - COZ.x0;
    let piso = '';
    for (let y = p, l = 0; y < h; y += 62, l++) for (let x = 0; x < w; x += 62) if ((l + x / 62) % 2) piso += `<rect x="${x}" y="${y}" width="62" height="${Math.min(62, h - y)}"/>`;
    let azulejos = '';
    for (const [x0, x1] of [[0, a], [b, w]]) {
      for (let x = x0 + 26; x < x1; x += 26) azulejos += `M${x} ${p - 132}v72`;
      for (let y = p - 132; y <= p - 60; y += 24) azulejos += `M${x0} ${y}H${x1}`;
    }
    const armarios = (x0, x1, y, alto) => { const n = Math.round((x1 - x0) / 64); const l = (x1 - x0) / n; return `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="${alto}" rx="5" fill="#C98B5A" ${traco(4)}/>${Array.from({ length: n }, (_, i) => `<rect x="${(x0 + 6 + i * l).toFixed(1)}" y="${y + 6}" width="${(l - 12).toFixed(1)}" height="${alto - 12}" rx="4" fill="#D9A56E" ${traco(2.5)}/><path d="M${(x0 + l / 2 + i * l).toFixed(1)} ${y + alto - 20}v8" ${traco(4)}/>`).join('')}`; };
    return `<svg class="sal-fundo" style="left:${COZ.x0}px;top:${COZ.y0}px;overflow:visible" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">
      <rect width="${w}" height="${h}" fill="#E9D4AE"/><g fill="#DDC394">${piso}</g>
      <rect width="${a}" height="${p}" fill="#F3E4C4"/><rect x="${b}" width="${w - b}" height="${p}" fill="#F3E4C4"/>
      <path d="${azulejos}" stroke="rgba(60,90,100,.22)" stroke-width="2.5"/><path d="M0 ${p - 132}H${a}M${b} ${p - 132}H${w}" stroke="#7FC4D9" stroke-width="5"/>
      ${armarios(20, 392, 20, 74)}${armarios(642, 912, 20, 74)}<rect x="${GELADEIRA.x - COZ.x0 - 56}" y="4" width="112" height="22" rx="4" fill="#C98B5A" ${traco(3)}/>
      <g transform="translate(${b + 44} 58)"><circle r="24" fill="#FFF8EE" ${traco(4)}/><path d="M0-17v4M0 13v4M-17 0h4M13 0h4" ${traco(2.5)}/><path d="M0 0v-12M0 0l9 5" ${traco(3.5)}/><circle r="3" fill="${TINTA}"/></g>
      <rect y="${p - 16}" width="${a}" height="16" fill="#D9C29A"/><rect x="${b}" y="${p - 16}" width="${w - b}" height="16" fill="#D9C29A"/>
      <path d="M0 0H${a}M${b} 0H${w}" ${traco(6)}/><path d="M${a} 0V${p}M${b} 0V${p}" ${traco(6)}/><path d="M0 ${p}H${a}M${b} ${p}H${w}" ${traco(4)}/>
      <rect x="${a + 12}" y="${p - 34}" width="${b - a - 24}" height="46" rx="10" fill="#5E674F" ${traco(3.5)}/><path d="M${a + 26} ${p - 18}h${b - a - 52}M${a + 26} ${p - 4}h${b - a - 52}" stroke="#768163" stroke-width="5" stroke-dasharray="12 8"/>
      <ellipse cx="${MESAS[2].x - COZ.x0}" cy="${MESAS[2].y - COZ.y0 - 40}" rx="210" ry="96" fill="#C4625A" ${traco()}/><ellipse cx="${MESAS[2].x - COZ.x0}" cy="${MESAS[2].y - COZ.y0 - 40}" rx="180" ry="72" fill="none" stroke="#F2D27A" stroke-width="6" stroke-dasharray="18 10"/>
      ${vidroFora(`M4 0V${h - 8}H${w + 8}`)}
      <rect x="${w - 14}" y="-4" width="28" height="${h}" fill="#B9A6D6" ${traco(4)}/>
    </svg>`;
  }
  const bancada = (w, pecas, n = Math.round((w - 12) / 62), lg = (w - 12) / n) => `<ellipse cx="${w / 2}" cy="152" rx="${w / 2 - 6}" ry="7" fill="rgba(0,0,0,.28)"/>
    <rect x="6" y="56" width="${w - 12}" height="92" rx="5" fill="#A9774A" ${traco(5)}/>${Array.from({ length: n }, (_, i) => `<rect x="${(12 + i * lg).toFixed(1)}" y="64" width="${(lg - 12).toFixed(1)}" height="76" rx="4" fill="#C98B5A" ${traco(2.5)}/><path d="M${(6 + lg / 2 + i * lg).toFixed(1)} 76h14" ${traco(4)}/>`).join('')}
    <rect x="0" y="40" width="${w}" height="20" rx="6" fill="#E4DCCB" ${traco(4)}/><path d="M10 47h${w - 20}" stroke="#fff" stroke-width="3" opacity=".6"/>${pecas}`;
  const comPia = bancada(380, `
    <ellipse cx="96" cy="48" rx="46" ry="9" fill="#9FB7BE" ${traco(3)}/><ellipse cx="96" cy="47" rx="36" ry="5" fill="#7E979E"/>
    <path d="M96 40V18q0-8 9-8h10" fill="none" stroke="${TINTA}" stroke-width="8" stroke-linecap="round"/><path d="M96 40V18q0-8 9-8h10" fill="none" stroke="#C9D8DC" stroke-width="3.5" stroke-linecap="round"/>
    <rect x="140" y="26" width="44" height="16" rx="3" fill="#E9C27A" ${traco(2.5)}/><circle cx="152" cy="30" r="5" fill="#E5645E" ${traco(2)}/><path d="M162 26l10 4-6 6" fill="#6FBF52" ${traco(2)}/>
    <rect x="210" y="34" width="150" height="14" rx="3" fill="#3C4334" ${traco(3)}/>${[236, 282, 330].map((x) => `<ellipse cx="${x}" cy="41" rx="15" ry="4" fill="#2D3227" stroke="#9AA5A8" stroke-width="2"/>`).join('')}
    <g transform="translate(262 -4)"><g class="amb-fumaca"><circle class="f1" cx="20" cy="-6" r="8"/><circle class="f2" cx="14" cy="-22" r="10"/><circle class="f3" cx="24" cy="-40" r="12"/></g><path d="M2 14h36l-4 26H6z" fill="#E5645E" ${traco(3)}/><rect x="0" y="8" width="40" height="8" rx="3" fill="#C8483F" ${traco(2.5)}/><path d="M-6 20h8M38 20h8" ${traco(4)}/></g>
    <rect x="216" y="70" width="138" height="62" rx="6" fill="#3C4334" ${traco(3.5)}/><rect x="230" y="80" width="110" height="34" rx="4" fill="#2D3227"/><path d="M238 120h94" stroke="#9AA5A8" stroke-width="4" stroke-linecap="round"/>`);
  /** O micro-ondas: .liga = esquentando (luz acesa, o prato gira); .pronto = a marmita está lá esperando; o visor mostra o tempo. */
  const micro = `<g class="amb-micro">
    <rect x="6" y="-26" width="132" height="70" rx="8" fill="#E4EEF0" ${traco(4)}/>
    <rect x="14" y="-18" width="82" height="54" rx="5" fill="#2D3227"/><rect class="amb-micro-luz" x="14" y="-18" width="82" height="54" rx="5" fill="#FFC56B"/>
    <g class="amb-micro-dentro"><g class="amb-micro-prato"><ellipse cx="55" cy="30" rx="30" ry="5" fill="#C9D8DC" opacity=".75"/><path d="M33 30h44" stroke="#9AA5A8" stroke-width="2" stroke-dasharray="6 6"/></g>
      <g transform="translate(40 4) scale(.7)">${marmita('#E5645E', '')}</g></g>
    <rect x="14" y="-18" width="82" height="54" rx="5" fill="none" ${traco(3.5)}/><path d="M22 -10l20 0M22 -4l10 0" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".25"/>
    <rect x="102" y="-18" width="30" height="17" rx="3" fill="#18210F" ${traco(2.5)}/><text class="amb-micro-tempo" x="117" y="-5.5" text-anchor="middle" textLength="24" lengthAdjust="spacingAndGlyphs"></text>
    ${[[110, 8], [124, 8], [110, 21], [124, 21]].map(([x, y]) => `<rect x="${x - 5}" y="${y - 4}" width="10" height="8" rx="2" fill="#C9D8DC" ${traco(2)}/>`).join('')}<rect x="104" y="29" width="26" height="8" rx="3" fill="#6FBF52" ${traco(2)}/></g>`;
  const comMicro = bancada(236, `${micro}
    <rect x="152" y="8" width="22" height="34" rx="4" fill="#FFF8EE" ${traco(3)}/><path d="M158 8V2h10v6M152 20h22" ${traco(2.5)}/>
    <rect x="196" y="16" width="26" height="28" rx="5" fill="#C8483F" ${traco(3)}/><rect x="200" y="10" width="18" height="8" rx="2" fill="#3C4334" ${traco(2)}/>`);
  /** A porta do banheiro (de cima, como as paredes de lado): presa embaixo; aberta, vira para dentro do banheiro. */
  const porta = (h) => `<rect x="4" y="2" width="22" height="${h - 4}" rx="4" fill="#C98B5A" ${traco(4)}/><path d="M15 16V${h - 22}" stroke="#A9774A" stroke-width="5" stroke-linecap="round"/>
    <circle cx="2" cy="24" r="4.5" fill="#F2C14E" ${traco(2)}/><circle cx="28" cy="24" r="4.5" fill="#F2C14E" ${traco(2)}/><circle cx="15" cy="${h - 10}" r="4" fill="#5A3B22"/>`;
  /** A fruteira: uma mesinha redonda com a fruteira cheia (no E, pega uma fruta). */
  /** A lixeira (52 × 72): a tampa abre quando alguém joga algo fora (css: .amb-lixo.abre). */
  const lixeira = (cor) => `<ellipse cx="26" cy="67" rx="22" ry="5" fill="rgba(0,0,0,.25)"/><path d="M9 24h34l-4 43H13z" fill="${cor}" ${traco(4)}/><path d="M18 32v27M26 32v27M34 32v27" stroke="rgba(0,0,0,.2)" stroke-width="3" stroke-linecap="round"/><path d="M31 67l8 3" ${traco(4)}/>
    <g class="amb-lixo-tampa"><rect x="5" y="14" width="42" height="11" rx="5" fill="${cor}" ${traco(4)}/><path d="M19 14q7-8 14 0" fill="none" ${traco(3.5)}/><path d="M11 18h22" stroke="rgba(255,255,255,.35)" stroke-width="3" stroke-linecap="round"/></g>`;
  const fruteira = `<ellipse cx="60" cy="134" rx="40" ry="6" fill="rgba(0,0,0,.25)"/><path d="M60 80v50" ${traco(10)}/><path d="M60 80v50" stroke="#A9774A" stroke-width="5"/><ellipse cx="60" cy="130" rx="24" ry="6" fill="#A9774A" ${traco(3.5)}/>
    <ellipse cx="60" cy="80" rx="54" ry="13" fill="#C98B5A" ${traco(4)}/><ellipse cx="60" cy="77" rx="46" ry="8" fill="#D9A56E"/>
    ${Object.values(FRUTAS).map(([, , svg], i) => `<g transform="translate(${[14, 48, 74, 30, 56][i]} ${[34, 26, 38, 44, 46][i]}) scale(.62)">${svg}</g>`).join('')}
    <path d="M16 58q44 34 88 0z" fill="#E9C27A" ${traco(3.5)}/><path d="M28 66q32 16 64 0" fill="none" stroke="#C99A4E" stroke-width="3" stroke-dasharray="7 6"/>`;
  const geladeira = `<ellipse cx="59" cy="250" rx="54" ry="7" fill="rgba(0,0,0,.28)"/>
    <rect x="6" y="6" width="106" height="240" rx="12" fill="#E4EEF0" ${traco(5)}/><path d="M6 86h106" ${traco(4)}/>
    <path d="M94 30v34M94 104v58" stroke="${TINTA}" stroke-width="8" stroke-linecap="round"/><path d="M94 30v34M94 104v58" stroke="#9AA5A8" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M18 16v58" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"/><path d="M18 98v130" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"/>
    <rect x="34" y="112" width="26" height="30" rx="2" fill="#FFF8EE" ${traco(2)} transform="rotate(-6 47 127)"/><path d="M40 122h14M40 130h10" stroke="#9A927C" stroke-width="2" transform="rotate(-6 47 127)"/>
    <circle cx="44" cy="40" r="7" fill="#E5645E" ${traco(2)}/><circle cx="64" cy="54" r="6" fill="#5B9BE0" ${traco(2)}/><rect x="40" y="168" width="20" height="16" rx="4" fill="#F2C14E" ${traco(2)}/>
    <rect x="16" y="236" width="86" height="8" rx="3" fill="#9AA5A8"/>`;
  const mesa = `<ellipse cx="125" cy="144" rx="118" ry="7" fill="rgba(0,0,0,.25)"/><path d="M30 64v76M220 64v76" ${traco(9)}/><path d="M30 64v76M220 64v76" stroke="#A9774A" stroke-width="4"/>
    <rect x="6" y="14" width="238" height="48" rx="10" fill="#FFF8EE" ${traco(4)}/>
    <path d="${Array.from({ length: 9 }, (_, i) => `M${30 + i * 24} 16v44`).join('')}" stroke="#E5645E" stroke-width="7" opacity=".55"/><path d="M8 30h234M8 46h234" stroke="#E5645E" stroke-width="7" opacity=".55"/>
    <path d="M6 54h238v14q-119 10-238 0z" fill="#F4EBD5" ${traco(4)}/>
    <path d="M125 34q-3-12-11-18M125 34q0-14 4-21M125 34q5-10 12-13" fill="none" stroke="#5E9C45" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="114" cy="15" r="5" fill="#F49AC1" ${traco(2)}/><circle cx="129" cy="11" r="5" fill="#F2C14E" ${traco(2)}/><circle cx="138" cy="20" r="4.5" fill="#E5645E" ${traco(2)}/>
    <path d="M118 30h14l-2 18h-10z" fill="#9AD6F2" ${traco(2.5)}/>`;   // limpa: só o vasinho (o lanche de quem senta fica aqui)
  const cadeira = `<path d="M10 70v38M60 70v38" ${traco(7)}/><path d="M10 70v38M60 70v38" stroke="#A9774A" stroke-width="3"/>
    <rect x="4" y="4" width="62" height="56" rx="12" fill="#C98B5A" ${traco(4)}/><path d="M16 18h38M16 32h38" stroke="#A9774A" stroke-width="5" stroke-linecap="round"/><rect x="2" y="58" width="66" height="16" rx="6" fill="#D9A56E" ${traco(4)}/>`;

  function moveis(movel) {
    return [
      // banheiro: o box (o vidro fica na frente de quem está lá dentro), o vaso e a pia
      movel(BAN.x0 + 82, BAN.yp + 114, 140, 292, box(140, 292), BAN.yp + 114, 'amb-chuveiro'),
      movel(VASO.x, VASO.y + 10, 80, 146, vasoAtras, VASO.y - 14),
      movel(BAN.x1 - 49, BAN.yp + 56, 76, 132, pia, BAN.yp + 52),
      movel(BAN.x0 + 51, BAN.y1 - 24, 90, 122, planta),
      // a parede entre o salão e o banheiro (o vão é a porta)
      movel(BAN.x1, BAN.porta[0] + 4, 30, BAN.porta[0] - BAN.y0 + 18, ponta(BAN.porta[0] - BAN.y0 + 18)),
      movel(BAN.x1, BAN.y1 + 4, 30, BAN.y1 - BAN.porta[1] + 18, ponta(BAN.y1 - BAN.porta[1] + 18)),
      movel(PORTA.x, PORTA.y1 + 4, 30, PORTA.alto, porta(PORTA.alto), PORTA.y1 + 4, 'amb-porta-ban'),
      // cozinha
      movel(COZ.x0 + 206, COZ.yp + 18, 380, 160, comPia, COZ.yp + 10),
      movel(GELADEIRA.x, GELADEIRA.y + 6, 118, 256, geladeira, GELADEIRA.y),
      movel(GELADEIRA.x + 191, COZ.yp + 18, 236, 160, comMicro, COZ.yp + 10),
      ...MESAS.flatMap((m) => [...[m.x - 52, m.x + 52].map((x) => movel(x, m.y - 64, 70, 110, cadeira, m.y - 110)), movel(m.x, m.y + 4, 250, 150, mesa, m.y)]),
      movel(COZ.x0 + 51, COZ.y1 - 22, 90, 122, planta),
      movel(FRUTEIRA.x, FRUTEIRA.y, 120, 140, fruteira, FRUTEIRA.y),
      ...LIXEIRAS.map((l) => movel(l.x, l.y, 52, 72, lixeira(l.cor), l.y, 'amb-lixo')),
    ].join('');
  }
  const fundo = () => fundoBanheiro() + fundoCozinha();

  return { BAN, COZ, MICRO, FRUTEIRA, PORTA, LIXEIRAS, FRUTAS: Object.keys(FRUTAS), naPorta, AREAS, LUGARES, PONTOS, PAREDES, fundo, moveis };
})();

window.AmbComodos = AmbComodos;
