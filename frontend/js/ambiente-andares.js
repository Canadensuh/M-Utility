/* =========================================================
   ambiente-andares.js — os outros cômodos do Ambiente Virtual
   - ESTOQUE: descendo pelo corredor largo da sala dos sofás e virando à direita. Pallets (de fora
     e de dentro), a prateleira, o computador do setor NC (abre o Controle de NC) e as caixas com
     tickets (abre o Histórico de Tickets).
   - ELEVADOR: no canto esquerdo do escritório. Um andar por vez: para cima a COBERTURA
     (churrasqueira, mesas, piscina com escada e trampolim; à esquerda, a quadra de vôlei e o jardim,
     no js/ambiente-quadra.js), para baixo o TÉRREO (a porta do
     prédio, a calçada e a rua, onde o entregador de moto deixa o pedido).
   - O telefone (perto da mesa do mapa) e os potinhos do gato (no canto direito da sala dos sofás, perto do vaso).
   Os andares ficam no mesmo mapa, bem longe um do outro: a câmera só mostra o andar de quem joga.
   Aqui só tem o desenho e as medidas; quem anda e usa é o js/fliperama-salao.js.
   ========================================================= */

const AmbAndares = (() => {
  const ESC = window.AmbEscritorio;
  const TEMPO = window.AmbTempo;
  const TINTA = '#23291B';
  const traco = (l = 4) => `stroke="${TINTA}" stroke-width="${l}" stroke-linejoin="round" stroke-linecap="round"`;

  // ---------- medidas ----------
  const EST = { x0: 1350, xc: 1700, x1: 3100, y0: 1160, yp: 1390, y1: 1960 };   // corredor (x0..xc), o estoque (xc..x1); a parede vai até yp
  // xv: onde começa a vista da esquerda · xg: a grade de vidro da esquerda (entre xg e x0, o jardim e a quadra de vôlei: js/ambiente-quadra.js)
  const COB = { x0: 1900, x1: 3900, y0: 2300, yp: 2540, y1: 3560, deckX: 3340, deckY: 3270, xv: 200, xg: 540 };
  const TER = { x0: 1900, x1: 3700, y0: 3700, yp: 4020, y1: 5000, porta: 2800 };
  const ALTURA = TER.y1;      // a altura do mapa inteiro
  const CEU = 2160;           // até onde vai o céu em volta do andar do salão
  const rua = { y0: 618, y1: 990 };   // a rua do térreo (medida a partir de TER.y0)

  /** A piscina: a água, por onde se nada (pés), a escada e o trampolim. */
  const PISCINA = {
    x0: 2400, y0: 2700, x1: 3220, y1: 3140,
    nado: [2440, 2760, 3180, 3130],
    escada: { x: 3140, fora: 2662, dentro: 2790 },
    trampolim: { x: 2300, y: 2925, ponta: 2496, cai: 2690 },
  };
  /** De noite a cobertura acende: as luminárias (x, y da base), as arandelas da parede (x) e as luzes dentro da piscina. */
  const LUMINARIAS = [[1972, 2940], [2290, 2640], [2240, 3262], [2800, 3262], [3318, 2820], [3250, 3262]];
  const ARANDELAS = [2900, 3080, 3260];
  const naPiscina = (x, y) => x > PISCINA.nado[0] && x < PISCINA.nado[2] && y > PISCINA.nado[1] && y < PISCINA.nado[3];

  /** Onde dá para andar em cada cômodo (pela altura dos pés). */
  const AREAS = [
    [1385, 1100, 1660, EST.y1 - 26],                     // o corredor que desce da sala dos sofás
    [1385, EST.yp + 50, EST.x1 - 40, EST.y1 - 26],
    [COB.x0 + 45, COB.yp + 40, COB.deckX - 45, COB.deckY - 25],
    [TER.x0 + 90, TER.yp + 25, TER.x1 - 90, TER.y0 + 580],
  ];
  /** O pedaço do mapa que a câmera mostra nos andares de cima e de baixo (null = o andar do salão). */
  function camera(x, y) {
    if (y > TER.y0 - 100) return [TER.x0, TER.y0, TER.x1, TER.y1];
    if (y > COB.y0 - 100) return [COB.xv, COB.y0, COB.x1, COB.y1];
    return null;
  }
  /** Os lugares de fora (lá a chuva, a neve e a noite caem por cima de tudo). */
  //  De noite o escuro tem buracos onde as luzes iluminam (js/ambiente-tempo.js: furos): quem passa na luz fica com as
  //  cores dele (nada de tinta por cima). Medidas a partir do canto de cada lugar.
  const FUROS_COB = [
    ['r', 0, 240, COB.deckX - COB.x0, COB.deckY - COB.yp, 0.3],    // o deck inteiro um pouco mais claro
    ['r', 0, 40, COB.deckX - COB.x0, 90, 0.3],                      // o pisca-pisca
    ['r', 480, 380, 860, 480, 0.75],                                // a piscina
    ['e', 530, 230, 170, 110, 0.5],                                 // a brasa da churrasqueira
    ...LUMINARIAS.map(([x, y]) => ['e', x - COB.x0, y - COB.y0 - 70, 300, 210, 0.8]),
    ...ARANDELAS.map((x) => ['e', x - COB.x0, 230, 170, 120, 0.55]),
  ];
  const FUROS_TER = [
    ['r', 60, 132, 700, 160, 0.7], ['r', 1040, 132, 700, 160, 0.7],      // as vitrines
    ['e', 410, 360, 430, 110, 0.55], ['e', 1390, 360, 430, 110, 0.55],   // a luz delas na calçada
    ['r', 750, 108, 300, 214, 0.7], ['e', 900, 380, 290, 100, 0.7],      // a porta e o chão na frente dela
    ['e', 700, 150, 90, 70, 0.5], ['e', 1100, 150, 90, 70, 0.5],         // as lâmpadas da porta
    ...[151, 1691].map((x) => ['e', x, 470, 240, 210, 0.75]),           // os postes
  ];
  const FORA = [
    [COB.x0, COB.y0, COB.x1 - COB.x0, COB.y1 - COB.y0, 'tempo-cob', TEMPO.furos(COB.x1 - COB.x0, COB.y1 - COB.y0, FUROS_COB)],
    [TER.x0, TER.y0, TER.x1 - TER.x0, TER.y1 - TER.y0, 'tempo-ter', TEMPO.furos(TER.x1 - TER.x0, TER.y1 - TER.y0, FUROS_TER)],
  ];

  /** O elevador, um andar por vez: base = o chão da porta · dentro = os pés lá dentro · porta = onde se sai. */
  const ANDARES = [{ id: 'cobertura', nome: 'Cobertura' }, { id: 'escritorio', nome: 'Escritório' }, { id: 'terreo', nome: 'Térreo' }];
  const ELEVADORES = Object.fromEntries([['escritorio', 2070, 262, 56], ['cobertura', 2070, COB.yp + 2, 66], ['terreo', TER.porta, TER.yp + 2, 72]]
    .map(([id, x, base, sai]) => [id, { x, base, dentro: base - 10, porta: base + sai }]));

  /** O entregador vem pela rua (rua = a faixa perto da calçada) e sobe na calçada em frente à porta. */
  const MOTO = { x: TER.porta, y: TER.y0 + 548, rua: TER.y0 + 662, vem: TER.x1 + 160, vai: TER.x1 + 220 };
  const TELEFONE = { x: 2800, y: 1066 };
  /** O computador do NC, no estoque (x do meio e y da base, como as mesas do escritório). */
  const NC = { x: 2840, y: 1610, tela: 'nc', cor: '#E5645E', nome: 'Controle de NC' };
  const GATO = { caixa: [1380, 300, 3480, 1120], tapete: { x: 3335, y: 684 }, comer: { x: 1666, y: 318, vista: 'direita' } };

  // o que dá para pegar (entra junto com o café e o cookie); "so: 'sala'" = só dá para comer na mesinha da sala dos sofás
  Object.assign(ESC.COMIDAS, {
    espetinho: { rotulo: 'Pegar espetinho', usar: 'Comer espetinho', emoji: '🍢', fala: '*Comendo espetinho*', svg: `<path d="M6 40L40 6" stroke="#C9A06E" stroke-width="3.5" stroke-linecap="round"/><path d="M6 40L40 6" ${traco(1)}/>${[[14, 32, '#8A4A2A'], [21, 25, '#5E9C45'], [28, 18, '#8A4A2A'], [35, 11, '#E5645E']].map(([x, y, c]) => `<rect x="${x - 6}" y="${y - 6}" width="12" height="12" rx="3" fill="${c}" ${traco(2.5)}/>`).join('')}` },
    refri: { rotulo: 'Pegar refri', usar: 'Tomar refri', emoji: '🥤', fala: '*Tomando refri*', bebida: true, svg: `<path d="M27 12l6-11" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M27 12l6-11" ${traco(1.5)}/><path d="M11 12h22l-3 28H14z" fill="#E5645E" ${traco(3)}/><path d="M12.5 22h19l-1 8h-17z" fill="#FFF8EE"/><rect x="9" y="9" width="26" height="6" rx="2" fill="#FFF8EE" ${traco(2.5)}/>` },
    pedido: { rotulo: 'Pegar pedido', usar: 'Comer pizza', emoji: '🍕', fala: '*Comendo pizza*', so: 'sala', svg: `<path d="M3 22h40v14H3z" fill="#D9A56E" ${traco(3)}/><path d="M3 22l6-8h40l-6 8z" fill="#F2D9A8" ${traco(3)}/><circle cx="23" cy="29" r="4.5" fill="#E5645E" ${traco(2)}/>` },
  });

  const PONTOS = [
    { tipo: 'elevador', id: 'escritorio', x: 2070, y: 306, raio: 84, topo: 22, rotulo: 'Elevador' },
    { tipo: 'elevador', id: 'cobertura', x: 2070, y: ELEVADORES.cobertura.porta - 10, raio: 84, topo: COB.yp - 214, rotulo: 'Elevador' },
    { tipo: 'elevador', id: 'terreo', x: TER.porta, y: ELEVADORES.terreo.porta - 10, raio: 96, topo: TER.yp - 242, rotulo: 'Entrar' },
    { tipo: 'modulo', id: 'historico.html', x: 3000, y: 1830, raio: 84, larg: 110, topo: 1652, rotulo: 'Histórico de Tickets' },
    { tipo: 'pegar', id: 'espetinho', x: 2430, y: 2602, raio: 72, topo: COB.yp - 268, rotulo: 'Pegar espetinho' },
    { tipo: 'pegar', id: 'refri', x: 2840, y: 2634, raio: 54, topo: 2470, rotulo: 'Pegar refri' },
    { tipo: 'escada', id: 'piscina', x: PISCINA.escada.x, y: PISCINA.escada.fora, raio: 60, topo: 2500, rotulo: 'Descer' },
    { tipo: 'trampolim', id: 'piscina', x: PISCINA.trampolim.x, y: PISCINA.trampolim.y, raio: 60, topo: 2770, rotulo: 'Trampolim' },
    { tipo: 'telefone', id: 'pizza', x: TELEFONE.x, y: TELEFONE.y, raio: 70, topo: 958, rotulo: 'Pedir comida' },
  ];

  /** Lugares para sentar (como os do salão): as mesas da cobertura e os bancos da calçada. */
  const MESAS = [{ x: 2080, y: 2800 }, { x: 2080, y: 3080 }];
  const LUGARES = [
    // nas mesas da cobertura ele senta no banco de trás, mais alto que o tampo (o rosto fica à mostra)
    ...MESAS.flatMap((m) => [m.x - 50, m.x + 50].map((x) => ({ x, y: m.y - 100, z: m.y - 88, sx: x, sy: m.y - 140 }))),
    ...[2260, 2340, 3260, 3340].map((x) => ({ x, y: TER.yp + 62, z: TER.yp + 80, sx: x, sy: TER.yp + 132 })),
    // o computador do NC (igual aos do escritório): sentou, E abre o Controle de NC
    { x: NC.x + ESC.DX, y: NC.y - 73, z: NC.y - 1, sx: NC.x + ESC.DX, sy: NC.y - 118, raio: 84, tela: NC.tela, modulo: 'controle-nc.html', rotulo: NC.nome },
  ];

  const PAREDES = [
    // escritório: o telefone e os potinhos do gato
    [2752, 1086, 96, 46], [1694, 300, 90, 30],
    // estoque
    [1720, 1380, 290, 64],                     // prateleira
    [1876, 1690, 208, 62], [2226, 1690, 208, 62],   // pallets
    [NC.x - 138, NC.y - 108, 276, 108],        // o computador do NC
    [2900, 1760, 200, 140],                    // caixas com tickets
    [2542, 1874, 116, 34],                     // paleteira
    // cobertura
    [2318, 2480, 224, 92], [2552, 2490, 216, 76], [2800, 2560, 80, 40],   // churrasqueira, bancada e caixa térmica
    [2286, 2902, 46, 30],   // o pé do trampolim
    ...LUMINARIAS.filter(([x, y]) => x < COB.deckX - 45 && y < COB.deckY - 25).map(([x, y]) => [x - 12, y - 20, 24, 20]),   // as luminárias do meio do deck
    [PISCINA.x0 - 8, PISCINA.y0 - 14, PISCINA.x1 - PISCINA.x0 + 16, PISCINA.y1 - PISCINA.y0 + 14],   // a piscina (para quem está fora)
    ...MESAS.map((m) => [m.x - 115, m.y - 95, 230, 95]),
    [2065, 3195, 70, 50], [3255, 2570, 70, 50],   // vasos (o da frente fica longe da passagem para a quadra)
    // térreo
    [2585, TER.yp + 25, 70, 50], [2945, TER.yp + 25, 70, 50],   // vasos da porta
    [2210, TER.yp + 25, 180, 60], [3210, TER.yp + 25, 180, 60],   // bancos
    ...[2150, 2500, 3100, 3450].map((x) => [x - 30, TER.y0 + 560, 60, 40]),   // árvores
    [2018, TER.y0 + 572, 24, 25], [3558, TER.y0 + 572, 24, 25],   // postes
  ];

  // ---------- pecinhas ----------
  const caixa = (x, y, w, h, cor = '#D9A56E') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${cor}" ${traco(3.5)}/><path d="M${x + w / 2 - 6} ${y + 2}h12v${h - 4}h-12z" fill="#F2D9A8" opacity=".85"/>`;
  const etiqueta = (x, y) => `<rect x="${x}" y="${y}" width="36" height="22" rx="2" fill="#FFF8EE" ${traco(2)}/><path d="M${x + 5} ${y + 5}v9m3-9v9m4-9v9m2-9v9m4-9v9m3-9v9m4-9v9" stroke="${TINTA}" stroke-width="1.6"/><path d="M${x + 5} ${y + 18}h26" stroke="#E5645E" stroke-width="2.5"/>`;
  const planta = `<ellipse cx="45" cy="112" rx="34" ry="8" fill="rgba(0,0,0,.25)"/><path d="M45 78Q10 66 6 28q32 6 39 44Q40 26 62 4q17 30-8 68 6-30 34-32-4 30-43 38z" fill="#5E9C45" ${traco(3.5)}/><path d="M22 74h46l-6 38H28z" fill="#C97F52" ${traco()}/><path d="M19 70h52v12H19z" fill="#D9956A" ${traco()}/>`;
  const nuvem = (x, y, s, n) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="esc-nuvem n${n}" d="M20 40q-20 0-18-16t20-14Q30-10 52-6t28 18q26-4 26 14t-22 14z" fill="#fff"/></g>`;
  const passaro = (x, y, n, s) => `<g transform="translate(${x} ${y})"><g class="esc-voa v${n}"><g transform="scale(${s})"><path class="esc-asa" d="M-18-9Q-8-14 0 0 8-14 18-9" fill="none" stroke="#33505F" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></g></g></g>`;
  const arvore = `<ellipse cx="100" cy="288" rx="62" ry="9" fill="rgba(0,0,0,.25)"/><rect x="64" y="272" width="72" height="20" rx="4" fill="#8B8F86" ${traco(3.5)}/><path d="M74 282h52" stroke="#6B7068" stroke-width="3"/><path d="M92 284V170q0-10 8-10t8 10v114z" fill="#8A6038" ${traco(3.5)}/>
    ${[[56, 142, 46, '#5E9C45'], [146, 140, 48, '#528B3B'], [100, 112, 66, '#6FA956'], [100, 58, 46, '#7FB765']].map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="#3F6B34" stroke-width="4"/>`).join('')}<path d="M70 92q20-26 50-16M124 40q14 4 18 16" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="7" stroke-linecap="round"/>`;
  const carro = (cor, van) => `<ellipse cx="48" cy="33" rx="50" ry="6" fill="rgba(0,0,0,.25)"/>${van ? `<path d="M2 28V-12q0-6 6-6h56q5 0 5 5v5h12q5 0 8 6l7 13v17z" fill="${cor}" ${traco(3.5)}/><path d="M71-2h11l7 13H71z" fill="#CDEBF3" ${traco(2.5)}/><path d="M4 8h62" stroke="#5B9BE0" stroke-width="7"/>` : `<path d="M2 28V14q0-8 12-9l12-15q3-4 8-4h26q5 0 8 4l12 15 14 4q5 2 5 7v12z" fill="${cor}" ${traco(3.5)}/><path d="M32 4l8-10h20l9 10z" fill="#CDEBF3" ${traco(2.5)}/>`}<circle cx="24" cy="29" r="9" fill="#2D3227" ${traco(3)}/><circle cx="76" cy="29" r="9" fill="#2D3227" ${traco(3)}/><circle cx="24" cy="29" r="3" fill="#C9D8DC"/><circle cx="76" cy="29" r="3" fill="#C9D8DC"/><circle class="tempo-farol" cx="94" cy="16" r="4" fill="#FFE07A"/>`;
  /** Uma grade de vidro de frente, com um poste a cada ~200. */
  function grade(w) {
    const n = Math.max(2, Math.round(w / 200));
    const postes = Array.from({ length: n + 1 }, (_, i) => 8 + i * ((w - 16) / n));
    return `<rect x="8" y="14" width="${w - 16}" height="70" fill="#DDF3FA" opacity=".34"/><path d="${postes.slice(0, -1).map((x) => `M${x + 40} 74l34-50M${x + 66} 74l34-50`).join('')}" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".55"/>${postes.map((x) => `<path d="M${x} 10v76" stroke="${TINTA}" stroke-width="10" stroke-linecap="round"/>`).join('')}<path d="M6 10h${w - 12}" stroke="${TINTA}" stroke-width="16" stroke-linecap="round"/><path d="M6 10h${w - 12}" stroke="#7C8C90" stroke-width="7" stroke-linecap="round"/><path d="M6 85h${w - 12}" stroke="${TINTA}" stroke-width="9" stroke-linecap="round"/>`;
  }
  /** A parede de fora do prédio é de vidro (dá para ver o céu). */
  const vidroFora = (d) => `<path d="${d}" fill="none" stroke="${TINTA}" stroke-width="20"/><path d="${d}" fill="none" stroke="#BFE3F0" stroke-width="11"/><path d="${d}" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="30 90" opacity=".8"/>`;
  /** As portas que abrem para os lados (o elevador e a porta do prédio). */
  function portas(id, x, y, w, h, vidro) {
    const m = w / 2;
    const folha = (lado, px) => `<g class="amb-porta" style="--abre:${lado * (m - 4)}px"><rect x="${px}" y="${y}" width="${m}" height="${h}" fill="${vidro ? '#BFE6F5' : '#C9D8DC'}" ${vidro ? 'fill-opacity=".8"' : ''} ${traco(3)}/><path d="M${px + 13} ${y + 14}v${h - 30}" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/>${vidro ? `<path d="M${lado < 0 ? px + m - 16 : px + 16} ${y + h * 0.42}v28" ${traco(5)}/>` : ''}</g>`;
    return `<clipPath id="ambPorta-${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath><g clip-path="url(#ambPorta-${id})">${folha(-1, x)}${folha(1, x + m)}</g>`;
  }
  // o elevador em duas partes: o fundo da cabine (atrás de quem entra) e a moldura com as portas (na frente)
  const cabine = `<rect x="20" y="38" width="130" height="160" fill="#3C4334"/><rect x="28" y="46" width="114" height="112" rx="4" fill="#4A5245"/><path d="M30 128h110" stroke="#9AA5A8" stroke-width="5" stroke-linecap="round"/><rect x="55" y="40" width="60" height="6" rx="3" fill="#FFF3C4"/><path d="M20 168h130v30H20z" fill="#2D3227"/>`;
  const moldura = (id) => `<path d="M4 22h162v176H4zM20 38v160h130V38z" fill="#7C8C90" fill-rule="evenodd" ${traco(5)}/>${portas(id, 20, 38, 130, 160, false)}<rect x="20" y="38" width="130" height="160" fill="none" ${traco(3)}/>
    <rect x="50" y="2" width="70" height="18" rx="5" fill="${TINTA}" ${traco(3)}/><path d="M66 15l6-8 6 8z" fill="#9FE870"/><path d="M92 7l6 8 6-8z" fill="#9FE870"/>
    <rect x="172" y="96" width="22" height="48" rx="6" fill="#C9D8DC" ${traco(3)}/><circle cx="183" cy="110" r="5" fill="#FFE07A" ${traco(2)}/><circle cx="183" cy="130" r="5" fill="#FFF8EE" ${traco(2)}/>`;
  const elevador = (id, movel) => {
    const e = ELEVADORES[id];
    return movel(e.x + 15, e.base, 200, 200, cabine, e.base - 40) + movel(e.x + 15, e.base, 200, 200, moldura(id), e.base - 4, `amb-elevador amb-ele-${id}`);
  };

  // ---------- o escritório: o telefone e os potinhos do gato ----------
  const mesaTelefone = `<ellipse cx="60" cy="124" rx="46" ry="6" fill="rgba(0,0,0,.25)"/><path d="M30 80l-6 42M90 80l6 42M60 86v36" ${traco(6)}/><ellipse cx="60" cy="80" rx="54" ry="17" fill="#A9774A" ${traco(4)}/><ellipse cx="60" cy="74" rx="54" ry="17" fill="#D9A56E" ${traco(4)}/>
    <rect x="76" y="64" width="26" height="14" rx="2" fill="#FFF8EE" ${traco(2)} transform="rotate(8 89 71)"/><path d="M80 70h16" stroke="#9A927C" stroke-width="2" transform="rotate(8 89 71)"/>
    <path d="M24 72q2-26 30-26t30 26z" fill="#E5645E" ${traco(3.5)}/><circle cx="54" cy="60" r="10" fill="#FFF8EE" ${traco(3)}/>${Array.from({ length: 7 }, (_, i) => `<circle cx="${(54 + Math.cos(i * 0.8 - 2.2) * 6.4).toFixed(1)}" cy="${(60 + Math.sin(i * 0.8 - 2.2) * 6.4).toFixed(1)}" r="1.5" fill="${TINTA}"/>`).join('')}
    <g class="amb-fone"><path d="M22 40q32-18 64 0" fill="none" stroke="${TINTA}" stroke-width="15" stroke-linecap="round"/><path d="M22 40q32-18 64 0" fill="none" stroke="#E5645E" stroke-width="8" stroke-linecap="round"/></g><path d="M86 62q14 6 6 18t6 18" fill="none" ${traco(2)}/>`;
  const potes = `<ellipse cx="60" cy="34" rx="56" ry="6" fill="rgba(0,0,0,.2)"/><rect x="4" y="14" width="112" height="22" rx="10" fill="#F7A8B8" opacity=".55"/>
    <path d="M10 18h40l-5 14H15z" fill="#E5645E" ${traco(3)}/><ellipse cx="30" cy="18" rx="20" ry="5" fill="#A9774A" ${traco(2.5)}/>${[[22, 17], [30, 15], [37, 18], [27, 20]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#7A4A22"/>`).join('')}
    <path d="M66 18h44l-5 14H71z" fill="#5B9BE0" ${traco(3)}/><ellipse cx="88" cy="18" rx="22" ry="5" fill="#BDE6F7" ${traco(2.5)}/><path d="M80 17q4-2 8 0" stroke="#fff" stroke-width="2" fill="none"/>`;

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
      <g transform="translate(${2620 - EST.x0} 112)"><rect x="-26" y="-14" width="52" height="96" rx="6" fill="#FFF8EE" ${traco(3)}/><rect x="-13" y="6" width="26" height="62" rx="9" fill="#D8443A" ${traco(3.5)}/><path d="M-6 6V-2h12v8M6 0h10v20" fill="none" ${traco(3)}/><rect x="-9" y="24" width="18" height="16" rx="2" fill="#FFF8EE"/></g>
      <rect x="${2660 - EST.x0}" y="${p + 10}" width="${EST.x1 - 2660 - 12}" height="330" rx="10" fill="rgba(229,100,94,.16)" stroke="#E5645E" stroke-width="6" stroke-dasharray="22 12"/>
      ${faixa(1860 - EST.x0, 1610 - EST.y0, 240, 172)}${faixa(2210 - EST.x0, 1610 - EST.y0, 240, 172)}
      <path d="M${c / 2} 40V${p + 120}q0 46 46 46H${c + 90}" fill="none" stroke="#F2C14E" stroke-width="18" stroke-linecap="round" stroke-linejoin="round" opacity=".75"/><path d="M${c + 78} ${p + 144}l40 22-40 22z" fill="#F2C14E" opacity=".75"/>
      ${vidroFora(`M8 0V${h - 8}H${w - 8}V0`)}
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
  const caixasTickets = () => `<ellipse cx="100" cy="212" rx="94" ry="8" fill="rgba(0,0,0,.28)"/>
    ${caixa(6, 140, 90, 70)}${caixa(100, 146, 94, 64, '#C98B5A')}${caixa(18, 80, 84, 60, '#C98B5A')}${caixa(106, 96, 80, 50)}${caixa(46, 30, 72, 50)}
    ${etiqueta(14, 176)}${etiqueta(148, 178)}${etiqueta(26, 112)}${etiqueta(140, 116)}${etiqueta(74, 52)}`;
  const paleteira = () => `<ellipse cx="74" cy="74" rx="70" ry="6" fill="rgba(0,0,0,.25)"/><rect x="40" y="40" width="104" height="12" rx="3" fill="#E5645E" ${traco(3)}/><rect x="40" y="58" width="104" height="12" rx="3" fill="#E5645E" ${traco(3)}/><rect x="24" y="34" width="26" height="40" rx="5" fill="#D8443A" ${traco(3.5)}/><path d="M36 36L14 4" ${traco(7)}/><path d="M6 6h16" ${traco(7)}/><circle cx="30" cy="72" r="6" fill="#2D3227" ${traco(2.5)}/>`;

  // ---------- a cobertura ----------
  function fundoCobertura() {
    const w = COB.x1 - COB.x0; const h = COB.y1 - COB.y0; const d = COB.deckX - COB.x0; const p = COB.yp - COB.y0; const b = COB.deckY - COB.y0;
    const P = { x0: PISCINA.x0 - COB.x0, y0: PISCINA.y0 - COB.y0, x1: PISCINA.x1 - COB.x0, y1: PISCINA.y1 - COB.y0 };
    const pw = P.x1 - P.x0; const ph = P.y1 - P.y0;
    const horizonte = 860;
    let telhados = '';
    for (let i = 0; i < 130; i++) {
      const x = ((i * 0.6180339887) % 1) * w; const y = horizonte + 30 + ((i * 0.7548776662) % 1) * (h - horizonte - 40);
      const s = 0.5 + (y - horizonte) / (h - horizonte);
      telhados += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${((18 + (i % 4) * 8) * s).toFixed(0)}" height="${((12 + (i % 3) * 6) * s).toFixed(0)}" rx="2" fill="${['#D9C9B0', '#C7B8A4', '#A9BFC9', '#E0D6C2', '#B7C7A6'][i % 5]}"/>`;
    }
    let tabuas = '';
    for (let y = p + 44, i = 0; y < b; y += 44, i++) tabuas += `M0 ${y}H${d}M${60 + ((i * 263) % (d - 120))} ${y}v44M${(300 + i * 151) % d} ${y}v44`;
    let ladrilhos = '';
    for (let x = P.x0 - 40; x <= P.x1 + 40; x += 45) ladrilhos += `M${x} ${P.y0 - 40}v${ph + 80}`;
    for (let y = P.y0 - 40; y <= P.y1 + 40; y += 45) ladrilhos += `M${P.x0 - 40} ${y}h${pw + 80}`;
    const luzes = Array.from({ length: 19 }, (_, i) => `<circle class="sal-luz l${i % 4}" cx="${40 + i * 74}" cy="${(70 + Math.sin(i * 1.4) * 6).toFixed(1)}" r="7" fill="${['#FFE07A', '#7FD6FF', '#9FE870', '#FF8A8A'][i % 4]}" ${traco(2.5)}/>`).join('');
    const ex = PISCINA.escada.x - COB.x0;
    const spots = [0.12, 0.37, 0.63, 0.88].flatMap((t) => [[P.x0 + pw * t, P.y0 + 18], [P.x0 + pw * t, P.y1 - 16]]);   // as luzes dentro da piscina
    return `<svg class="sal-fundo" style="left:${COB.x0}px;top:${COB.y0}px" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">
      <defs><linearGradient id="cobCeu" x1="0" y1="0" x2="0" y2="1"><stop class="ceu-a" offset="0" stop-color="#3F9FE0"/><stop class="ceu-b" offset=".7" stop-color="#A8DCF5"/><stop class="ceu-c" offset="1" stop-color="#E9F7FC"/></linearGradient>
      <linearGradient id="cobNevoa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9F7FC"/><stop offset="1" stop-color="#E9F7FC" stop-opacity="0"/></linearGradient>
      <linearGradient id="cobParede" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EFE6D2"/><stop offset="1" stop-color="#DACDB2"/></linearGradient>
      <linearGradient id="cobAgua" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3FA9DA"/><stop offset="1" stop-color="#6CCDEE"/></linearGradient>
      <radialGradient id="cobNC"><stop offset="0" stop-color="#FFE7A0" stop-opacity=".5"/><stop offset=".6" stop-color="#FFD25E" stop-opacity=".16"/><stop offset="1" stop-color="#FFD25E" stop-opacity="0"/></radialGradient>
      <radialGradient id="cobNP"><stop offset="0" stop-color="#E6FCFF" stop-opacity=".75"/><stop offset=".4" stop-color="#8FEAFF" stop-opacity=".3"/><stop offset="1" stop-color="#8FEAFF" stop-opacity="0"/></radialGradient></defs>
      <rect width="${w}" height="${h}" fill="url(#cobCeu)"/>${TEMPO.astros(1700, 200, w, horizonte)}
      <path d="M0 ${horizonte}q90-50 200-24t220-30 260 18 240-34 300 26 260-20 320 30 200-10V${horizonte}z" fill="#9FC1D6"/>
      <rect y="${horizonte}" width="${w}" height="${h - horizonte}" fill="#BCD6C2"/><path d="M0 ${horizonte + 130}H${w}M0 ${horizonte + 270}H${w}M300 ${horizonte}l-90 ${h - horizonte}M900 ${horizonte}v${h - horizonte}M1500 ${horizonte}l110 ${h - horizonte}" stroke="#E6EDE8" stroke-width="5" opacity=".8"/>
      <g opacity=".85">${telhados}</g><rect y="${horizonte}" width="${w}" height="120" fill="url(#cobNevoa)" opacity=".85"/>
      ${nuvem(1470, 100, 1.2, 1)}${nuvem(1600, 400, 0.9, 2)}${nuvem(1450, 640, 1.4, 3)}${nuvem(1760, 740, 1, 1)}${nuvem(160, 1060, 1.5, 2)}${nuvem(700, 1120, 1.1, 3)}${nuvem(1180, 1040, 0.9, 2)}
      ${passaro(1400, 250, 1, 1.5)}${passaro(1400, 290, 2, 1.1)}${passaro(1400, 222, 3, 1.2)}${passaro(1400, 520, 4, 1)}${passaro(1400, 552, 5, 0.85)}
      <path d="M-40 ${b + 30}h${d + 14}l-40 46H-40z" fill="rgba(30,45,60,.22)"/><rect x="-40" y="${b - 4}" width="${d + 62}" height="34" rx="5" fill="#7A5230" ${traco(5)}/><rect x="${d}" y="${p}" width="22" height="${b - p + 20}" fill="#7A5230" ${traco(5)}/>
      <rect y="${p}" width="${d}" height="${b - p}" fill="#D9B88E"/><path d="${tabuas}" stroke="rgba(60,30,10,.25)" stroke-width="3" fill="none"/>
      <rect x="${P.x0 - 40}" y="${P.y0 - 40}" width="${pw + 80}" height="${ph + 80}" rx="24" fill="#EAF4F4" ${traco()}/><path d="${ladrilhos}" stroke="#C9DCDC" stroke-width="3"/>
      <rect x="${P.x0}" y="${P.y0}" width="${pw}" height="${ph}" rx="16" fill="url(#cobAgua)" ${traco(5)}/><path d="M${P.x0 + 2} ${P.y0 + 2}h${pw - 4}v28H${P.x0 + 2}z" fill="#2E8FC0" opacity=".7"/>
      <path d="M${P.x0 + 30} ${P.y0 + 60}h${pw - 60}M${P.x0 + 30} ${P.y1 - 30}h${pw - 60}" stroke="#fff" stroke-width="3" opacity=".25" stroke-dasharray="40 30"/>
      <g class="amb-agua" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"><path d="M${P.x0 + 50} ${P.y0 + 100}q20-12 40 0t40 0M${P.x0 + 300} ${P.y0 + 80}q20-12 40 0t40 0M${P.x0 + 170} ${P.y0 + 250}q20-12 40 0t40 0M${P.x0 + 480} ${P.y0 + 300}q20-12 40 0t40 0M${P.x0 + 640} ${P.y0 + 170}q16-10 32 0M${P.x0 + 420} ${P.y0 + 380}q20-12 40 0t40 0"/></g>
      <g class="amb-agua a2" fill="none" stroke="#BDEBFA" stroke-width="4" stroke-linecap="round" opacity=".7"><path d="M${P.x0 + 90} ${P.y0 + 190}q14-8 28 0M${P.x0 + 360} ${P.y0 + 200}q14-8 28 0M${P.x0 + 260} ${P.y0 + 360}q14-8 28 0M${P.x0 + 600} ${P.y0 + 270}q14-8 28 0M${P.x0 + 700} ${P.y0 + 380}q14-8 28 0"/></g>
      <g class="amb-boia"><circle cx="${P.x0 + 560}" cy="${P.y0 + 160}" r="30" fill="#F7A8B8" ${traco(4)}/><circle cx="${P.x0 + 560}" cy="${P.y0 + 160}" r="12" fill="#4FB9E3" ${traco(3)}/><path d="M${P.x0 + 534} ${P.y0 + 146}l12 6M${P.x0 + 580} ${P.y0 + 136}l-6 12M${P.x0 + 586} ${P.y0 + 174}l-12-4M${P.x0 + 542} ${P.y0 + 182}l8-10" stroke="#fff" stroke-width="6" stroke-linecap="round"/></g>
      <g class="amb-boia b2"><circle cx="${P.x0 + 300}" cy="${P.y0 + 330}" r="20" fill="#fff" ${traco(3.5)}/><path d="M${P.x0 + 282} ${P.y0 + 322}q18 6 36 0M${P.x0 + 286} ${P.y0 + 342}q14-30 28 0" fill="none" stroke="#E5645E" stroke-width="6"/><path d="M${P.x0 + 291} ${P.y0 + 314}q9 30 18 0" fill="none" stroke="#5B9BE0" stroke-width="6"/></g>
      <path d="M${ex - 14} ${P.y0 + 90}V${P.y0 - 22}q0-18-18-18M${ex + 14} ${P.y0 + 90}V${P.y0 - 22}q0-18-18-18" fill="none" stroke="${TINTA}" stroke-width="11" stroke-linecap="round"/><path d="M${ex - 14} ${P.y0 + 90}V${P.y0 - 22}q0-18-18-18M${ex + 14} ${P.y0 + 90}V${P.y0 - 22}q0-18-18-18" fill="none" stroke="#D5DEE0" stroke-width="5" stroke-linecap="round"/><path d="M${ex - 14} ${P.y0 + 34}h28M${ex - 14} ${P.y0 + 64}h28" stroke="#D5DEE0" stroke-width="5" opacity=".75"/>
      ${spots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="#DDF6FF" ${traco(2.5)}/>`).join('')}
      <g class="amb-acende"><rect x="${P.x0}" y="${P.y0}" width="${pw}" height="${ph}" rx="16" fill="#8FEAFF" opacity=".16"/>${spots.map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="140" ry="86" fill="url(#cobNP)"/>`).join('')}
        ${LUMINARIAS.map(([x, y]) => `<ellipse cx="${x - COB.x0}" cy="${y - COB.y0 - 10}" rx="220" ry="96" fill="url(#cobNC)"/>`).join('')}${ARANDELAS.map((x) => `<ellipse cx="${x - COB.x0}" cy="${p + 30}" rx="150" ry="60" fill="url(#cobNC)"/>`).join('')}</g>
      <rect width="${d}" height="${p}" fill="url(#cobParede)"/><rect y="120" width="${d}" height="${p - 144}" fill="#B98A5C"/><path d="${Array.from({ length: Math.ceil(d / 34) }, (_, i) => `M${i * 34} 120v${p - 144}`).join('')}" stroke="rgba(60,30,10,.25)" stroke-width="3"/><path d="M0 120H${d}" ${traco(4)}/>
      ${ARANDELAS.map((x) => `<g transform="translate(${x - COB.x0} 128)"><rect x="-8" y="0" width="16" height="34" rx="5" fill="#3C4334" ${traco(3)}/><path d="M-15 6h30l-5 22h-20z" fill="#FFE9A8" ${traco(3)}/><path d="M-17 5h34" ${traco(5)}/></g>`).join('')}
      <rect y="${p - 24}" width="${d}" height="24" fill="#BFB29A"/><path d="M0 ${p - 24}H${d}" ${traco(3)}/>
      <path d="M0 62q350 26 700 0t740 0" fill="none" ${traco(2.5)}/>${luzes}
      <path d="M0 ${p}H${d}" ${traco(6)}/><rect x="${d - 16}" width="16" height="${p}" fill="rgba(0,0,0,.2)"/><path d="M${d} 0V${p}" ${traco(6)}/>
    </svg>`;
  }
  const churrasqueira = `<ellipse cx="120" cy="282" rx="112" ry="8" fill="rgba(0,0,0,.28)"/>
    <g class="amb-fumaca"><circle class="f1" cx="120" cy="-6" r="12"/><circle class="f2" cx="112" cy="-30" r="16"/><circle class="f3" cx="128" cy="-58" r="20"/></g>
    <rect x="82" y="16" width="76" height="120" fill="#B5533C" ${traco(4)}/><path d="M82 40h76M82 64h76M82 88h76M82 112h76M120 16v24M100 40v24M140 40v24M120 64v24M100 88v24M140 88v24M120 112v24" stroke="#8E3E2C" stroke-width="2.5"/>
    <rect x="72" y="4" width="96" height="16" rx="3" fill="#7C8C90" ${traco(4)}/>
    <rect x="12" y="130" width="216" height="148" rx="6" fill="#C2654A" ${traco(5)}/><path d="M12 150h216M12 222h216M12 244h216M12 266h216M50 130v20M100 130v20M150 130v20M200 130v20M40 222v22M90 222v22M140 222v22M190 222v22M64 244v22M114 244v22M164 244v22" stroke="#9A4A35" stroke-width="2.5"/>
    <rect x="30" y="152" width="180" height="58" rx="5" fill="#2D3227" ${traco(4)}/><path class="amb-brasa" d="M40 204q10-14 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0v4H40z" fill="#F0A640"/>
    <path d="M38 176h164M38 188h164" stroke="#9AA5A8" stroke-width="3"/>
    ${[[60, 172], [120, 170], [176, 174]].map(([x, y]) => `<path d="M${x - 26} ${y + 4}l52-8" stroke="#C9A06E" stroke-width="3"/>${[-14, 0, 14].map((d, i) => `<rect x="${x + d - 6}" y="${y - 5 - i * 1.2}" width="12" height="11" rx="3" fill="${i === 1 ? '#5E9C45' : '#8A4A2A'}" ${traco(2)}/>`).join('')}`).join('')}
    <rect x="4" y="210" width="232" height="16" rx="4" fill="#E4DCCB" ${traco(4)}/>`;
  const bancada = `<ellipse cx="115" cy="104" rx="108" ry="6" fill="rgba(0,0,0,.25)"/><rect x="8" y="40" width="214" height="62" rx="4" fill="#8A6038" ${traco(4)}/><path d="M80 46v50M150 46v50" ${traco(3)}/><path d="M66 66v10M94 66v10M164 66v10" ${traco(4)}/>
    <rect x="2" y="28" width="226" height="18" rx="6" fill="#E4DCCB" ${traco(4)}/><rect x="24" y="12" width="78" height="18" rx="4" fill="#D9A56E" ${traco(3)}/><circle cx="44" cy="16" r="6" fill="#E5645E" ${traco(2)}/><circle cx="60" cy="18" r="5" fill="#E5645E" ${traco(2)}/><path d="M74 20h22" ${traco(3)}/>
    <ellipse cx="146" cy="24" rx="26" ry="9" fill="#FFF8EE" ${traco(3)}/><ellipse cx="146" cy="21" rx="18" ry="4" fill="#E3C567"/><rect x="188" y="-8" width="16" height="38" rx="5" fill="#5E9C45" ${traco(3)}/><rect x="192" y="-16" width="8" height="10" rx="2" fill="#E5645E" ${traco(2)}/>`;
  const caixaTermica = `<ellipse cx="50" cy="74" rx="44" ry="5" fill="rgba(0,0,0,.25)"/><rect x="8" y="26" width="84" height="46" rx="8" fill="#5B9BE0" ${traco(4)}/><path d="M16 50h68" stroke="rgba(255,255,255,.35)" stroke-width="5" stroke-linecap="round"/><rect x="4" y="14" width="92" height="18" rx="6" fill="#FFF8EE" ${traco(4)}/><path d="M36 14v-8h28v8" fill="none" ${traco(4)}/>`;
  const mesaComer = `<ellipse cx="125" cy="144" rx="118" ry="7" fill="rgba(0,0,0,.25)"/><path d="M30 70v70M220 70v70" ${traco(9)}/>
    <rect x="6" y="14" width="238" height="46" rx="8" fill="#D9A56E" ${traco(4)}/><path d="M12 30h226M12 44h226" stroke="rgba(0,0,0,.14)" stroke-width="3"/><rect x="6" y="52" width="238" height="16" rx="4" fill="#A9774A" ${traco(4)}/>
    ${[66, 184].map((x) => `<ellipse cx="${x}" cy="34" rx="22" ry="9" fill="#FFF8EE" ${traco(2.5)}/><circle cx="${x - 6}" cy="32" r="5" fill="#8A4A2A"/><circle cx="${x + 6}" cy="34" r="4" fill="#5E9C45"/>`).join('')}
    <ellipse cx="125" cy="30" rx="20" ry="9" fill="#FFF8EE" ${traco(2.5)}/><circle cx="119" cy="27" r="5" fill="#6FBF52"/><circle cx="130" cy="28" r="5" fill="#E5645E"/>
    ${[[96, '#E5645E'], [154, '#5B9BE0']].map(([x, c]) => `<path d="M${x - 7} 20h14l-2 18h-10z" fill="${c}" ${traco(2.5)}/>`).join('')}
    <rect x="16" y="102" width="218" height="16" rx="6" fill="#C98B5A" ${traco(4)}/><path d="M36 118v22M214 118v22" ${traco(7)}/>`;
  const bancoMesa = `<rect x="16" y="6" width="218" height="16" rx="6" fill="#C98B5A" ${traco(4)}/><path d="M36 22v14M214 22v14" ${traco(7)}/>`;
  const trampolim = `<ellipse cx="34" cy="76" rx="32" ry="5" fill="rgba(0,0,0,.25)"/><rect x="6" y="30" width="54" height="46" rx="6" fill="#7C8C90" ${traco(4)}/><path d="M14 44h38M14 58h38" stroke="#5F7378" stroke-width="3"/>
    <g class="amb-prancha"><rect x="20" y="42" width="232" height="22" rx="8" fill="#5B9BE0" ${traco(4)}/><rect x="20" y="58" width="232" height="10" rx="4" fill="#3E7CC0" ${traco(3)}/><path d="M34 50h204" stroke="#fff" stroke-width="3" stroke-dasharray="18 12" opacity=".6"/></g>`;

  // ---------- o térreo ----------
  function fundoTerreo() {
    const w = TER.x1 - TER.x0; const h = TER.y1 - TER.y0; const f = TER.yp - TER.y0; const px = TER.porta - TER.x0;
    const meio = (rua.y0 + rua.y1) / 2;
    let piso = '';
    for (let x = 0; x < w; x += 65) piso += `M${x} ${f}V600`;
    for (let y = f + 65; y < 600; y += 65) piso += `M0 ${y}H${w}`;
    const vitrine = (x0, x1) => {
      const n = Math.round((x1 - x0) / 140);
      return `<rect x="${x0}" y="132" width="${x1 - x0}" height="160" fill="#A8DDF2" ${traco(5)}/><path d="${Array.from({ length: n - 1 }, (_, i) => `M${x0 + (i + 1) * ((x1 - x0) / n)} 132v160`).join('')}" ${traco(5)}/><path d="${Array.from({ length: n }, (_, i) => `M${x0 + 24 + i * 140} 280l50-136M${x0 + 56 + i * 140} 280l30-80`).join('')}" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".4"/>`;
    };
    const janelas = Array.from({ length: 12 }, (_, i) => (i === 5 || i === 6 ? '' : `<rect x="${i * 150 + 30}" y="16" width="90" height="62" rx="4" fill="#9AD6F2" ${traco(4)}/><path d="M${i * 150 + 75} 16v62" ${traco(3)}/><path d="M${i * 150 + 40} 66l22-40" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/>`)).join('');
    const faixaPedestre = Array.from({ length: 8 }, (_, i) => `<rect x="1380" y="${rua.y0 + 22 + i * 44}" width="150" height="26" fill="#F4F4EE"/>`).join('');
    const ESCALA = 2.2;
    const pista = (y, inv, carros) => carros.map(([cor, van, k]) => `<g transform="translate(${inv ? w + 260 : -260} ${y}) scale(${inv ? -ESCALA : ESCALA} ${ESCALA})"><g class="amb-carro ${k}">${carro(cor, van)}</g></g>`).join('');
    return `<svg class="sal-fundo" style="left:${TER.x0}px;top:${TER.y0}px" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">
      <defs><linearGradient id="terFachada" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9E2D0"/><stop offset="1" stop-color="#D6CCB6"/></linearGradient>
      <radialGradient id="terNC"><stop offset="0" stop-color="#FFE7A0" stop-opacity=".5"/><stop offset=".6" stop-color="#FFD25E" stop-opacity=".16"/><stop offset="1" stop-color="#FFD25E" stop-opacity="0"/></radialGradient>
      <linearGradient id="terNV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".62"/><stop offset="1" stop-color="#FFC96B" stop-opacity=".38"/></linearGradient></defs>
      <rect width="${w}" height="${f}" fill="url(#terFachada)"/>${janelas}<rect y="96" width="${w}" height="16" fill="#3C4334"/>
      ${vitrine(60, px - 140)}${vitrine(px + 140, w - 60)}<rect y="${f - 28}" width="${w}" height="28" fill="#8B8F86"/><path d="M0 ${f - 28}H${w}" ${traco(4)}/>
      <g transform="translate(${px} 52)"><rect x="-150" y="-40" width="300" height="80" rx="14" fill="#2E3A22" ${traco(5)}/><image href="assets/logo.png" x="-138" y="-31" width="76" height="62"/><text x="34" y="13" text-anchor="middle" class="amb-marca">M-<tspan class="b">Utility</tspan></text></g>
      ${[-200, 200].map((dx) => `<g transform="translate(${px + dx} 128)"><rect x="-12" y="-6" width="24" height="18" rx="4" fill="#3C4334" ${traco(3)}/><circle cy="18" r="9" fill="#FFE07A" ${traco(2.5)}/></g>`).join('')}
      <rect y="${f}" width="${w}" height="${600 - f}" fill="#CFCAC0"/><path d="${piso}" stroke="rgba(0,0,0,.08)" stroke-width="3"/><rect x="${px - 110}" y="${f + 8}" width="220" height="44" rx="8" fill="#5E674F" ${traco(3.5)}/><path d="M${px - 92} ${f + 22}h184M${px - 92} ${f + 38}h184" stroke="#768163" stroke-width="5" stroke-dasharray="14 9"/>
      <rect y="566" width="${w}" height="12" fill="#F2C14E" opacity=".8"/>
      <path d="M0 ${f}H${w}" ${traco(6)}/>
      <rect y="600" width="${w}" height="${rua.y0 - 600}" fill="#A49F92" ${traco(4)}/>
      <rect y="${rua.y0}" width="${w}" height="${rua.y1 - rua.y0}" fill="#5E666A"/><path d="M0 ${rua.y0 + 16}H${w}M0 ${rua.y1 - 16}H${w}" stroke="#E8E8E0" stroke-width="7"/><path d="M0 ${meio}H${w}" stroke="#FFE07A" stroke-width="7" stroke-dasharray="56 36"/>${faixaPedestre}
      ${pista(meio - 100, false, [['#F0A640', 0, 'k1'], ['#FFF8EE', 1, 'k2'], ['#5B9BE0', 0, 'k3']])}${pista(meio + 82, true, [['#8A63C9', 0, 'k4'], ['#E5645E', 0, 'k5'], ['#6FBF52', 1, 'k6']])}
      <rect y="${rua.y1}" width="${w}" height="16" fill="#A49F92" ${traco(4)}/><rect y="${rua.y1 + 16}" width="${w}" height="94" fill="#CFCAC0"/><rect y="${rua.y1 + 110}" width="${w}" height="${h - rua.y1 - 110}" fill="#A9D08E"/>
      <path d="M0 ${rua.y1 + 132}H${w}" stroke="#8A6038" stroke-width="6"/><path d="${Array.from({ length: 46 }, (_, i) => `M${i * 40 + 10} ${rua.y1 + 118}v34`).join('')}" stroke="#8A6038" stroke-width="7" stroke-linecap="round"/>
      ${Array.from({ length: 15 }, (_, i) => { const x = 60 + i * 120 + ((i * 37) % 30); return `<ellipse cx="${x}" cy="${rua.y1 + 96}" rx="46" ry="26" fill="${i % 2 ? '#5E9C45' : '#6FA956'}" stroke="#3F6B34" stroke-width="4"/><ellipse cx="${x - 14}" cy="${rua.y1 + 88}" rx="16" ry="8" fill="#83BD69"/>${i % 3 === 1 ? `<circle cx="${x + 18}" cy="${rua.y1 + 84}" r="6" fill="#F7A8B8" ${traco(2)}/><circle cx="${x - 4}" cy="${rua.y1 + 104}" r="6" fill="#FFE07A" ${traco(2)}/>` : ''}`; }).join('')}
      ${[[140, 1180], [430, 1240], [980, 1210], [1290, 1260], [1660, 1190]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="70" ry="38" fill="#6FA956" stroke="#3F6B34" stroke-width="4"/><ellipse cx="${x - 20}" cy="${y - 10}" rx="26" ry="12" fill="#83BD69"/>`).join('')}
      <g class="amb-acende"><rect x="64" y="136" width="${px - 208}" height="152" fill="url(#terNV)"/><rect x="${px + 144}" y="136" width="${w - px - 208}" height="152" fill="url(#terNV)"/>
        <ellipse cx="${px}" cy="${f + 50}" rx="260" ry="60" fill="url(#terNC)"/>${[-490, 490].map((dx) => `<ellipse cx="${px + dx}" cy="${f + 36}" rx="330" ry="56" fill="url(#terNC)" opacity=".7"/>`).join('')}
        ${[2030, 3570].map((x) => `<ellipse cx="${x + 21 - TER.x0}" cy="560" rx="230" ry="80" fill="url(#terNC)"/>`).join('')}</g>
    </svg>`;
  }
  /** De tarde e de noite, por cima do escuro: as janelas acesas, as lâmpadas da porta e dos postes e os faróis dos carros
      (andam junto com eles). A luz das vitrines e a do chão ficam no fundo, embaixo de quem passa (fundoTerreo), com os
      buracos no escuro (FUROS_TER). */
  function luzesTerreo() {
    const w = TER.x1 - TER.x0; const px = TER.porta - TER.x0; const meio = (rua.y0 + rua.y1) / 2;
    const janelas = (m) => Array.from({ length: 12 }, (_, i) => (i === 5 || i === 6 ? '' : `<rect x="${i * 150 + 34 - m}" y="${20 - m}" width="${82 + m * 2}" height="${54 + m * 2}" rx="${3 + m}"/>`)).join('');
    const postes = [2030, 3570].map((x) => x + 21 - TER.x0);
    const pista = (y, inv, ks) => ks.map((k) => `<g transform="translate(${inv ? w + 260 : -260} ${y}) scale(${inv ? -2.2 : 2.2} 2.2)"><g class="amb-carro ${k}">${TEMPO.farol(94, 16, 5, 'terNF', 'terNL', 'terNR')}</g></g>`).join('');
    return `<defs>${TEMPO.gradiente('terNL', '#FFD25E')}${TEMPO.gradiente('terNR', '#FF5A4E')}${TEMPO.gradFarol('terNF')}</defs>
      <g class="amb-acende">
        <g fill="#FFC24A" opacity=".22">${janelas(8)}</g><g fill="#FFEDB0" opacity=".95">${janelas(0)}</g>
        ${[-200, 200].map((dx) => TEMPO.luz(px + dx, 146, 46, 'terNL')).join('')}
        ${postes.map((x) => TEMPO.luz(x, 334, 60, 'terNL')).join('')}
        ${pista(meio - 100, false, ['k1', 'k2', 'k3'])}${pista(meio + 82, true, ['k4', 'k5', 'k6'])}
      </g>`;
  }
  /** A cobertura de noite: o pisca-pisca da parede, as lâmpadas das luminárias e das arandelas, a brasa da churrasqueira e
      a lua (por cima do escuro). A luz no chão e na piscina fica no fundo (fundoCobertura), com os buracos no escuro (FUROS_COB). */
  function luzesCobertura() {
    const w = COB.x1 - COB.x0;
    const ceu = COB.deckX - COB.x0 + 20;   // o céu só aparece à direita do deck (as estrelas não passam por cima do piso)
    const pisca = Array.from({ length: 19 }, (_, i) => `<g class="sal-luz l${i % 4}">${TEMPO.luz(40 + i * 74, (70 + Math.sin(i * 1.4) * 6).toFixed(1), 30, `cobN${i % 4}`)}</g>`).join('');
    return `<defs>${['#FFD25E', '#7FD6FF', '#9FE870', '#FF8A8A'].map((c, i) => TEMPO.gradiente(`cobN${i}`, c)).join('')}${TEMPO.gradiente('cobNB', '#FF8A3D')}${TEMPO.gradiente('cobNL', '#FFD25E')}</defs>
      <g class="amb-acende"><g transform="translate(${ceu} 0)">${TEMPO.astrosNoite(1700 - ceu, 200, w - ceu, 860, 'cobNLua')}</g>${pisca}<ellipse cx="530" cy="186" rx="120" ry="50" fill="url(#cobNB)"/>
        ${LUMINARIAS.map(([x, y]) => TEMPO.luz(x - COB.x0, y - COB.y0 - 198, 64, 'cobNL')).join('')}${ARANDELAS.map((x) => TEMPO.luz(x - COB.x0, 145, 40, 'cobNL')).join('')}</g>`;
  }
  const banco = `<ellipse cx="95" cy="94" rx="88" ry="7" fill="rgba(0,0,0,.25)"/><path d="M22 70v24M168 70v24" ${traco(8)}/><rect x="10" y="6" width="170" height="40" rx="8" fill="#A9774A" ${traco(4)}/><path d="M18 20h154M18 33h154" stroke="rgba(0,0,0,.18)" stroke-width="3"/><rect x="4" y="44" width="182" height="28" rx="7" fill="#C98B5A" ${traco(4)}/><path d="M14 56h162" stroke="rgba(255,255,255,.3)" stroke-width="4" stroke-linecap="round"/>`;
  /** A luminária da cobertura (60 × 240, a lanterna em cima). */
  const luminaria = `<ellipse cx="30" cy="234" rx="20" ry="6" fill="rgba(0,0,0,.25)"/><path d="M18 236v-12q0-6 6-6h12q6 0 6 6v12z" fill="#3C4334" ${traco(3)}/><rect x="26.5" y="62" width="7" height="158" fill="#3C4334" ${traco(2.5)}/>
    <path d="M16 26h28l-3 32H19z" fill="#FFE9A8" ${traco(3)}/><path d="M30 28v28M23 30l1.5 26M37 30l-1.5 26" stroke="#E0B850" stroke-width="2"/><path d="M10 26h40l-9-14H19z" fill="#3C4334" ${traco(3)}/><circle cx="30" cy="8" r="4.5" fill="#3C4334" ${traco(2.5)}/><rect x="17" y="56" width="26" height="8" rx="3" fill="#3C4334" ${traco(2.5)}/>`;
  const poste = `<ellipse cx="35" cy="284" rx="18" ry="5" fill="rgba(0,0,0,.25)"/><rect x="24" y="268" width="22" height="16" rx="4" fill="#3C4334" ${traco(3)}/><rect x="31" y="40" width="8" height="230" fill="#3C4334" ${traco(2.5)}/><path d="M35 44q0-24 20-24" fill="none" ${traco(6)}/><path d="M44 20h24l-4 14H48z" fill="#FFE07A" ${traco(3)}/>`;
  const cerca = (h) => `<rect x="10" y="4" width="18" height="${h - 8}" rx="5" fill="#FFF8EE" ${traco(4)}/><path d="${Array.from({ length: Math.floor((h - 30) / 40) }, (_, i) => `M12 ${22 + i * 40}h14v18H12z`).join('')}" fill="#E5645E"/><path d="M4 ${h - 30}l15-40 15 40z" fill="#F0A640" ${traco(3)}/><path d="M10 ${h - 46}h18" stroke="#fff" stroke-width="5"/>`;
  const saguao = `<rect x="22" y="18" width="256" height="196" fill="#4A6670"/><rect x="40" y="120" width="120" height="50" rx="6" fill="#8A6038" ${traco(3)}/><rect x="36" y="112" width="128" height="12" rx="4" fill="#D9A56E" ${traco(3)}/><path d="M22 196h256" stroke="#3C4F57" stroke-width="30"/><rect x="200" y="60" width="60" height="110" rx="4" fill="#7C8C90" ${traco(3)}/><g class="amb-acende"><rect x="22" y="18" width="256" height="196" fill="#FFE2A0" opacity=".38"/></g>`;
  const portaPredio = `<path d="M6 4h288v210H6zM22 18v196h256V18z" fill="#3C4334" fill-rule="evenodd" ${traco(5)}/>${portas('terreo', 22, 18, 256, 196, true)}<rect x="22" y="18" width="256" height="196" fill="none" ${traco(3)}/>`;
  /** A moto do entregador (de lado, virada para a esquerda): atrás (a caixa e o banco) fica atrás de quem pilota, o resto na frente. */
  const moto = { atras: `<ellipse cx="104" cy="128" rx="96" ry="8" fill="rgba(0,0,0,.25)"/>
    <rect x="132" y="10" width="64" height="56" rx="7" fill="#D8443A" ${traco(4)}/><path d="M136 30h56" stroke="#fff" stroke-width="6"/><circle cx="164" cy="48" r="8" fill="#FFF8EE" ${traco(2.5)}/>
    <path d="M146 70h40l-4 10h-36z" fill="#3C4334" ${traco(3)}/><rect x="96" y="60" width="62" height="14" rx="7" fill="#2D3227" ${traco(3)}/>`, frente: `
    ${[44, 160].map((x) => `<circle cx="${x}" cy="104" r="23" fill="#2D3227" ${traco(4)}/><circle cx="${x}" cy="104" r="9" fill="#C9D8DC" ${traco(3)}/>`).join('')}
    <path d="M58 104l20-34h76q22 0 28 20l4 14H122q-8-18-28-18z" fill="#E5645E" ${traco(4)}/><path d="M86 74h60" stroke="#FFF8EE" stroke-width="5" stroke-linecap="round" opacity=".7"/>
    <path d="M46 104L62 52" ${traco(8)}/><path d="M50 50h22" ${traco(8)}/><circle cx="46" cy="66" r="9" fill="#FFE07A" ${traco(3)}/><rect x="168" y="96" width="34" height="9" rx="4" fill="#9AA5A8" ${traco(2.5)}/>` };

  function moveis(movel) {
    return [
      // escritório: o elevador, o telefone e os potinhos do gato
      elevador('escritorio', movel),
      movel(TELEFONE.x, 1134, 120, 130, mesaTelefone, 1134, 'amb-telefone'),
      movel(1738, 334, 120, 40, potes),
      // estoque
      movel(1865, 1446, 300, 270, prateleira()),
      movel(1980, 1756, 220, 230, pallet('PALLET', 'DE FORA', '#E5645E')), movel(2330, 1756, 220, 230, pallet('PALLET', 'DE DENTRO', '#5E9C45')),
      movel(NC.x + ESC.DX, NC.y - 26, 110, 150, ESC.cadeira(NC.cor), NC.y - 3), movel(NC.x, NC.y + 6, 276, 152, ESC.mesa(NC), NC.y),
      movel(3000, 1904, 200, 220, caixasTickets()),
      movel(2600, 1910, 150, 80, paleteira()),
      // cobertura
      elevador('cobertura', movel),
      movel(2430, COB.yp + 32, 240, 290, churrasqueira), movel(2660, COB.yp + 26, 230, 110, bancada), movel(2840, 2602, 100, 80, caixaTermica),
      ...MESAS.flatMap((m) => [movel(m.x, m.y - 80, 250, 40, bancoMesa, m.y - 110), movel(m.x, m.y + 4, 250, 150, mesaComer, m.y)]),
      movel(PISCINA.trampolim.x + 106, PISCINA.trampolim.y + 25, 260, 80, trampolim, PISCINA.trampolim.y - 30, 'amb-trampolim'),
      movel((COB.x0 + COB.x1) / 2, COB.y1, COB.x1 - COB.x0, COB.y1 - COB.y0, luzesCobertura(), 4950, 'amb-noite'),
      movel(2100, 3250, 90, 122, planta), movel(3290, 2625, 90, 122, planta),
      ...LUMINARIAS.map(([x, y]) => movel(x, y, 60, 240, luminaria, y)),
      movel((COB.xg + COB.deckX) / 2, COB.deckY + 8, COB.deckX - COB.xg + 4, 92, grade(COB.deckX - COB.xg + 4), COB.deckY + 10),   // a grade da frente vai do jardim até o fim do deck
      movel(COB.deckX, COB.deckY + 14, 26, COB.deckY - COB.yp + 84, `<rect x="4" y="4" width="18" height="${COB.deckY - COB.yp + 76}" rx="7" fill="#7C8C90" ${traco(5)}/><path d="M13 16v${COB.deckY - COB.yp + 40}" stroke="#CDEBF3" stroke-width="5" stroke-linecap="round"/>`, COB.deckY + 12),
      // térreo
      movel((TER.x0 + TER.x1) / 2, TER.y1, TER.x1 - TER.x0, TER.y1 - TER.y0, luzesTerreo(), 4950, 'amb-noite'),
      movel(TER.porta, TER.yp + 2, 300, 214, saguao, TER.yp - 40), movel(TER.porta, TER.yp + 2, 300, 214, portaPredio, TER.yp - 4, 'amb-elevador amb-ele-terreo'),
      movel(2620, TER.yp + 72, 90, 122, planta), movel(2980, TER.yp + 72, 90, 122, planta),
      movel(2300, TER.yp + 92, 190, 100, banco, TER.yp + 50), movel(3300, TER.yp + 92, 190, 100, banco, TER.yp + 50),
      ...[2150, 2500, 3100, 3450].map((x) => movel(x, TER.y0 + 598, 200, 300, arvore)),
      movel(2030, TER.y0 + 596, 70, 290, poste), movel(3570, TER.y0 + 596, 70, 290, poste),
      movel(1966, TER.y0 + 582, 40, 268, cerca(268)), movel(3634, TER.y0 + 582, 40, 268, cerca(268)),
    ].join('');
  }
  const fundo = () => fundoEstoque() + fundoCobertura() + fundoTerreo();

  return { ALTURA, CEU, AREAS, FORA, ANDARES, ELEVADORES, PONTOS, LUGARES, PAREDES, PISCINA, MOTO, TELEFONE, GATO, COB, naPiscina, camera, fundo, moveis, moto, vidroFora,
    pecas: { TINTA, traco, grade, nuvem, passaro } };   // o js/ambiente-quadra.js desenha com as mesmas peças
})();

window.AmbAndares = AmbAndares;
