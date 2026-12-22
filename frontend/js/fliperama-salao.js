/* =========================================================
   fliperama-salao.js — as salas do Ambiente Virtual (jogos, sofás e escritório)
   Um lugar visto de cima, onde os Helpys MORAM: quem fecha a tela ou abre outro módulo
   continua onde parou (Nuvem.ambiente guarda o lugar de cada um e as últimas 100 mensagens).
   - Anda com W A S D ou as setas; E interage (joga, senta, usa o computador, abre um módulo,
     pega um café ou um cookie e depois toma ou come). Segurar R abre a roda de emotes.
   - Tempo real pela Nuvem.sala (só repassa mensagens): posição, sofá, quem está jogando,
     chat e desafios. "fora" = a pessoa não está com o ambiente aberto agora.
   - Para não encher a rede, cada um avisa quando MUDA de direção; os outros
     computadores continuam o movimento sozinhos.
   - Os outros cômodos (estoque, cobertura, térreo e o elevador) vêm do js/ambiente-andares.js.
   Uso (js/fliperama.js): const salao = FlipSalao.criar({ ... }); salao.entrar(); salao.montar(el);
   ========================================================= */

const FlipSalao = (() => {
  const ESC = window.AmbEscritorio;   // a sala do escritório (js/ambiente-escritorio.js)
  const AND = window.AmbAndares;      // estoque, cobertura e térreo (js/ambiente-andares.js)
  const L = ESC.X1;          // o tamanho do ambiente
  const L0 = 420;            // onde ele começa: a parede da esquerda (para o salão de jogos crescer, é só diminuir)
  const SALA = ESC.X0;       // onde a sala dos sofás acaba e o escritório começa
  const A = 1160;             // a altura do andar do salão (o mapa inteiro tem AND.ALTURA)
  const PAREDE = 260;
  const VEL = 340;
  const TINTA = '#23291B';
  const CANAL = 'mutility-flip-salao';
  const LIMITE_CHAT = 100;
  const TAM = 112;           // o tamanho do Helpy

  const MAQUINAS = [{ id: 'ritmo', x: 668 }, { id: 'torre', x: 850 }, { id: 'entregador', x: 1032 }, { id: 'subida', x: 1214 }].map((m) => ({ ...m, y: 372 }));
  const RANKING = { x: 1620, y: 300 };

  /** Lugares para sentar: x, y do Helpy · z (na frente do encosto) · onde ele fica quando levanta. */
  const LUGARES = [
    ...[1535, 1620, 1705].map((x) => ({ x, y: 608, z: 626, sx: x, sy: 672 })),
    ...[848, 938].map((y) => ({ x: 1446, y, z: y, sx: 1532, sy: y + 6, vista: 'direita' })),
    ...[848, 938].map((y) => ({ x: 1794, y, z: y, sx: 1708, sy: y + 6, vista: 'esquerda' })),
    { x: 1540, y: 1072, z: 1074, sx: 1540, sy: 1112 }, { x: 1700, y: 1072, z: 1074, sx: 1700, sy: 1112 },
    ...[555, 645].map((x) => ({ x, y: 984, z: 1002, sx: x, sy: 1050 })),
    ...ESC.LUGARES,                            // as cadeiras dos computadores (pc)
    ...AND.LUGARES,                            // sempre no fim: o número de cada lugar fica guardado
  ].map((l, i) => ({ ...l, id: i }));

  // onde não dá para pisar (x, y, largura, altura), pela altura dos pés
  const PAREDES = [
    ...ESC.PAREDES, ...AND.PAREDES,
    ...MAQUINAS.map((m) => [m.x - 78, 250, 156, 122]),
    [L0 + 32, 250, 124, 116],                       // máquina de lanche
    [1336, 250, 28, 312],                      // a meia parede da sala
    [1470, 560, 300, 78],                      // sofá do fundo
    [1376, 742, 118, 224], [1746, 742, 118, 224],   // sofás dos lados
    [1580, 846, 80, 46],                      // mesinha
    [1494, 1034, 92, 40], [1654, 1034, 92, 40],   // pufes
    [495, 938, 210, 76],                       // sofá da entrada
    [515, 640, 290, 120],                      // mesa de hóquei
    [1055, 660, 150, 90],                       // garra
    [1256, 1080, 70, 50], [1390, 280, 60, 50], [1800, 280, 60, 50], [442, 1080, 70, 50],   // plantas
  ];
  const AREAS = [[L0 + 40, 292, L - 40, A - 26], ...AND.AREAS];
  const PONTOS = [...ESC.PONTOS, ...AND.PONTOS];
  const livre = (x, y) => AREAS.some(([a, b, c, d]) => x > a && x < c && y > b && y < d) && !PAREDES.some(([px, py, pw, ph]) => x > px - 24 && x < px + pw + 24 && y > py && y < py + ph + 10);

  const EMOJIS = ['😀', '😂', '🤣', '😅', '😍', '🥰', '😎', '🤩', '🤔', '😴', '😭', '😡', '🤯', '🥳', '😱', '🙈', '👍', '👎', '👏', '🙏', '💪', '👋', '🤝', '✌️', '❤️', '🔥', '⭐', '🎉', '🏆', '🎮', '🎵', '☕', '💧', '🍕', '📦', '🚚', '🤖', '👀', '💤', '💯'];
  const SO_EMOJI = /^(?=.*\p{Extended_Pictographic})(?:\p{Extended_Pictographic}|\p{Emoji_Component}|\s){1,12}$/u;

  /** A roda do R: o emoji sai num balão e o Helpy faz a cara (nada disso vai para o chat). */
  const EMOTES = [
    { e: '👋', nome: 'Oi', humor: 'acenando' }, { e: '😄', nome: 'Feliz', humor: 'alegre' }, { e: '😂', nome: 'Rindo', humor: 'rindo' }, { e: '😍', nome: 'Amei', humor: 'apaixonado' },
    { e: '😉', nome: 'Piscadinha', humor: 'piscando' }, { e: '😜', nome: 'Língua', humor: 'lingua' }, { e: '😳', nome: 'Vergonha', humor: 'vergonha' }, { e: '🤔', nome: 'Pensando', humor: 'pensando' },
    { e: '😱', nome: 'Susto', humor: 'surpreso' }, { e: '😢', nome: 'Triste', humor: 'triste' }, { e: '😡', nome: 'Raiva', humor: 'raiva' }, { e: '😵', nome: 'Tonto', humor: 'tonto' },
  ];
  /** Parado (sem tecla nem mouse): senta com sono e depois dorme. */
  const SONO = [60000, 90000];

  // ---------- o desenho do salão ----------
  const traco = (l = 4) => `stroke="${TINTA}" stroke-width="${l}" stroke-linejoin="round" stroke-linecap="round"`;
  function fundo() {
    const luzes = Array.from({ length: 17 }, (_, i) => { const x = L0 + 18 + i * 56; return `<circle class="sal-luz l${i % 4}" cx="${x}" cy="${16 + Math.sin(i * 1.3) * 6}" r="7" fill="${['#F0A640', '#5B9BE0', '#6FBF52', '#E5645E'][i % 4]}" ${traco(2.5)}/>`; }).join('');
    let tapete = '';
    for (let i = 0; i < 62; i++) {
      const x = L0 + 40 + (((i * 0.6180339887) % 1) * 840); const y = 300 + (((i * 0.7548776662) % 1) * 820); const cor = ['#F0A640', '#5B9BE0', '#6FBF52', '#E5645E', '#C58CF0'][i % 5];
      tapete += i % 3 === 0 ? `<circle cx="${x}" cy="${y}" r="7" fill="none" stroke="${cor}" stroke-width="4"/>` : i % 3 === 1 ? `<path d="M${x} ${y}l11 -13 11 13z" fill="${cor}"/>` : `<path d="M${x} ${y}q8 -11 16 0t16 0" fill="none" stroke="${cor}" stroke-width="4" stroke-linecap="round"/>`;
    }
    let tabuas = '';
    for (let y = PAREDE; y < A; y += 46) tabuas += `<path d="M1350 ${y}H${SALA}M${1450 + ((y * 7) % 300)} ${y}v46M${1700 + ((y * 3) % 160)} ${y}v46" stroke="rgba(60,30,10,.22)" stroke-width="3"/>`;
    return `<svg class="sal-fundo" viewBox="0 0 ${L} ${A}" width="${L}" height="${A}" aria-hidden="true">
      <defs><linearGradient id="salParede" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A1E47"/><stop offset="1" stop-color="#4B3170"/></linearGradient>
      <linearGradient id="salParede2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5D7450"/><stop offset="1" stop-color="#7E9A6A"/></linearGradient></defs>
      <rect x="${L0}" width="${1350 - L0}" height="${A}" y="${PAREDE}" fill="#2B2545"/><g opacity=".34">${tapete}</g>
      <rect x="1350" y="${PAREDE}" width="${SALA - 1350}" height="${A - PAREDE}" fill="#B98A5C"/>${tabuas}
      <rect x="${L0}" width="${1350 - L0}" height="${PAREDE}" fill="url(#salParede)"/><rect x="1350" width="${SALA - 1350}" height="${PAREDE}" fill="url(#salParede2)"/>${ESC.fundo(A, PAREDE)}
      <path d="M${L0} ${PAREDE - 26}H1350" stroke="#E5645E" stroke-width="7" opacity=".8"/><path d="M${L0} ${PAREDE - 13}H1350" stroke="#5B9BE0" stroke-width="5" opacity=".8"/>
      <path d="M1350 ${PAREDE - 18}H${SALA}" stroke="#F4EBD5" stroke-width="12"/>
      <path d="M${L0} ${PAREDE}H${L}" ${traco(6)}/>
      <path d="M${L0} 14q232 20 465 0t465 0" fill="none" ${traco(3)}/>${luzes}
      <g transform="translate(885 74)"><rect x="-130" y="-34" width="260" height="68" rx="20" fill="#1B1430" ${traco(5)}/><rect x="-120" y="-25" width="240" height="50" rx="14" fill="none" stroke="#F0A640" stroke-width="4" class="sal-neon"/><text y="13" text-anchor="middle" class="sal-neon sal-placa">JOGOS</text></g>
      <g transform="translate(1424 60)"><rect width="84" height="112" rx="5" fill="#FFF8EE" ${traco()}/><rect x="9" y="9" width="66" height="66" fill="#5B9BE0"/><path d="M42 18l8 17 18 2-13 12 4 18-17-9-17 9 4-18-13-12 18-2z" fill="#FFE07A" ${traco(2.5)}/><path d="M16 88h52M24 98h36" stroke="${TINTA}" stroke-width="4"/></g>
      <g transform="translate(1756 50)"><rect width="104" height="122" rx="8" fill="#8FD0F2" ${traco(6)}/><path d="M0 84q26-30 52-8t52-10v56H0z" fill="#6FA24A"/><circle cx="76" cy="30" r="13" fill="#FFE07A"/><path d="M52 0v122M0 61h104" ${traco(5)}/></g>
      <ellipse cx="1620" cy="868" rx="208" ry="152" fill="#A5473F" ${traco()}/><ellipse cx="1620" cy="868" rx="176" ry="124" fill="none" stroke="#F2D27A" stroke-width="7"/><ellipse cx="1620" cy="868" rx="140" ry="95" fill="#C4625A"/>
      <g transform="translate(885 1096)"><rect x="-120" y="-22" width="240" height="62" rx="12" fill="#3C4334" ${traco()}/><path d="M-100 -4h200M-100 12h200" stroke="#5D674F" stroke-width="5" stroke-dasharray="14 9"/></g>
      <path d="M${L0} ${A - 4}H1364M1516 ${A - 4}H${L}M${L0 + 4} 0V${A}M${L - 4} ${PAREDE}V${A}" ${traco(9)}/>
    </svg>${AND.fundo()}`;
  }
  /** Um móvel: fica na frente ou atrás dos Helpys conforme a base (y). */
  const movel = (x, base, w, h, svg, z = base, extra = '') => `<svg class="sal-movel ${extra}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="left:${x - w / 2}px;top:${base - h}px;z-index:${Math.round(z)}" aria-hidden="true">${svg}</svg>`;
  function maquina(j, arte) {
    const nome = j.nome.replace(/[!,]/g, '').toUpperCase();
    return `<ellipse cx="80" cy="250" rx="76" ry="9" fill="rgba(0,0,0,.35)"/>
      <path d="M14 42h132v96l10 26v84H4v-84l10-26z" fill="${j.cor}" ${traco(5)}/>
      <path d="M14 42h14v96l-10 26v84H4v-84l10-26z" fill="rgba(0,0,0,.2)"/><path d="M132 42h14v96l10 26v84h-14v-84l-10-26z" fill="rgba(0,0,0,.2)"/>
      <rect x="6" y="6" width="148" height="38" rx="9" fill="#FFF3C4" ${traco(5)}/><rect x="12" y="12" width="136" height="26" rx="5" fill="${j.cor}"/>
      <text x="80" y="30" text-anchor="middle" class="sal-letreiro" ${nome.length > 13 ? 'textLength="126" lengthAdjust="spacingAndGlyphs"' : ''}>${nome}</text>
      <rect x="24" y="50" width="112" height="82" rx="8" fill="#12180D" ${traco(4)}/><svg x="29" y="55" width="102" height="72" viewBox="0 0 120 80" preserveAspectRatio="xMidYMid slice">${arte}</svg>
      <path d="M32 58l34 0-26 64h-8z" fill="rgba(255,255,255,.12)"/>
      <path d="M12 140h136l10 26H2z" fill="#3C4334" ${traco(4)}/>
      <path d="M42 158v-15" ${traco(5)}/><circle cx="42" cy="141" r="8" fill="#E5645E" ${traco(3)}/>
      ${['#F0A640', '#5B9BE0', '#6FBF52'].map((c, i) => `<ellipse cx="${90 + i * 19}" cy="${155 - (i % 2) * 5}" rx="7" ry="5" fill="${c}" ${traco(2.5)}/>`).join('')}
      <rect x="54" y="184" width="52" height="44" rx="5" fill="#2D3227" ${traco(3.5)}/><path d="M68 197v12M92 197v12" stroke="#F2C14E" stroke-width="4" stroke-linecap="round"/><rect x="66" y="216" width="28" height="6" rx="2" fill="#6B7560"/>`;
  }
  const planta = `<ellipse cx="45" cy="112" rx="34" ry="8" fill="rgba(0,0,0,.25)"/><path d="M45 78Q10 66 6 28q32 6 39 44Q40 26 62 4q17 30-8 68 6-30 34-32-4 30-43 38z" fill="#5E9C45" ${traco(3.5)}/><path d="M22 74h46l-6 38H28z" fill="#C97F52" ${traco()}/><path d="M19 70h52v12H19z" fill="#D9956A" ${traco()}/>`;
  const sofa = (w, cor) => `<rect x="4" y="6" width="${w - 8}" height="92" rx="24" fill="${cor}" ${traco()}/><path d="M${w / 2} 14v50" stroke="rgba(0,0,0,.18)" stroke-width="4"/><rect x="26" y="58" width="${w - 52}" height="40" rx="10" fill="#fff" fill-opacity=".22" ${traco(3)}/>`;
  const frente = (w, cor) => `<rect x="24" y="8" width="${w - 48}" height="30" rx="7" fill="${cor}" ${traco()}/><rect x="3" y="-26" width="34" height="64" rx="14" fill="${cor}" ${traco()}/><rect x="${w - 37}" y="-26" width="34" height="64" rx="14" fill="${cor}" ${traco()}/><path d="M34 14h${w - 68}" stroke="rgba(255,255,255,.3)" stroke-width="5" stroke-linecap="round"/>`;
  const sofaLado = (esp) => `<g ${esp ? 'transform="translate(120 0) scale(-1 1)"' : ''}><rect x="4" y="4" width="112" height="236" rx="22" fill="#4F86C6" ${traco()}/><rect x="42" y="34" width="68" height="84" rx="12" fill="#7FAEDF" ${traco(3)}/><rect x="42" y="122" width="68" height="84" rx="12" fill="#7FAEDF" ${traco(3)}/></g>`;
  function moveis(jogos, artes) {
    const de = (id) => jogos.find((j) => j.id === id);
    return [
      ...MAQUINAS.map((m) => movel(m.x, m.y + 6, 160, 262, maquina(de(m.id), artes[m.id]), m.y, 'sal-maquina')),
      // máquina de lanche
      movel(L0 + 94, 370, 128, 236, `<ellipse cx="64" cy="228" rx="60" ry="8" fill="rgba(0,0,0,.35)"/><rect x="5" y="5" width="118" height="222" rx="12" fill="#D9534F" ${traco(5)}/><rect x="15" y="18" width="70" height="146" rx="6" fill="#DDF0F7" ${traco(3.5)}/>${[0, 1, 2, 3].map((l) => `<path d="M16 ${52 + l * 34}h68" ${traco(3)}/>${[0, 1, 2].map((c) => `<rect x="${21 + c * 21}" y="${32 + l * 34}" width="15" height="19" rx="3" fill="${['#F2C14E', '#5E9C45', '#4F86C6', '#E39B3B', '#8A63C9'][(l * 2 + c) % 5]}" ${traco(2)}/>`).join('')}`).join('')}<rect x="93" y="40" width="21" height="32" rx="4" fill="#23291B"/><path d="M97 52h13M97 61h13" stroke="#9FE870" stroke-width="3"/><rect x="22" y="178" width="56" height="26" rx="5" fill="#23291B"/>`),
      // a meia parede entre o salão e a sala
      movel(1350, 566, 34, 330, `<rect x="3" y="3" width="28" height="324" rx="4" fill="#8A6038" ${traco(5)}/><rect x="3" y="3" width="28" height="270" rx="4" fill="#A8794A" ${traco(4)}/><path d="M11 20v236" stroke="rgba(255,255,255,.25)" stroke-width="5" stroke-linecap="round"/>`),
      // o quadro do ranking
      movel(1620, 214, 214, 176, `<rect x="5" y="5" width="204" height="166" rx="12" fill="#8A6038" ${traco(5)}/><rect x="17" y="17" width="180" height="142" rx="6" fill="#2E3A22" ${traco(3)}/><path d="M89 34h36v18a18 18 0 0 1-36 0zM89 38H77q0 18 14 20M125 38h12q0 18-14 20M107 70v10M95 84h24" fill="#F2C14E" ${traco(3.5)}/><rect x="80" y="104" width="54" height="55" fill="#F2C14E" ${traco(3)}/><rect x="28" y="122" width="52" height="37" fill="#C9D5CC" ${traco(3)}/><rect x="134" y="132" width="52" height="27" fill="#E0A078" ${traco(3)}/><text x="107" y="142" class="sal-num">1</text><text x="54" y="150" class="sal-num">2</text><text x="160" y="154" class="sal-num">3</text>`, 262),
      // a sala: sofá do fundo, dos lados, mesinha e pufes
      movel(1620, 640, 300, 104, sofa(300, '#5E9C45'), 600), movel(1620, 646, 300, 40, frente(300, '#5E9C45'), 640, 'sal-frente'),
      movel(1435, 974, 120, 244, sofaLado(false), 743), movel(1805, 974, 120, 244, sofaLado(true), 743),
      movel(1620, 900, 144, 78, `<g transform="scale(.8)"><ellipse cx="90" cy="86" rx="80" ry="8" fill="rgba(0,0,0,.25)"/><path d="M26 50v32M154 50v32" ${traco(9)}/><rect x="5" y="14" width="170" height="46" rx="20" fill="#C98B5A" ${traco()}/><path d="M22 26h136" stroke="rgba(255,255,255,.3)" stroke-width="5" stroke-linecap="round"/><rect x="40" y="16" width="20" height="20" rx="4" fill="#FFF8EE" ${traco(3)}/><path d="M60 21q9 5 0 10" fill="none" ${traco(3)}/><path d="M104 20h38l6 20h-50z" fill="#5B9BE0" ${traco(3)}/></g>`),
      ...[[1540, '#E39B3B'], [1700, '#8A63C9']].map(([x, cor]) => movel(x, 1080, 112, 70, `<ellipse cx="56" cy="60" rx="52" ry="8" fill="rgba(0,0,0,.25)"/><path d="M6 46q2-38 50-38t50 38q0 18-50 18T6 46z" fill="${cor}" ${traco()}/><ellipse cx="56" cy="30" rx="34" ry="13" fill="rgba(0,0,0,.14)"/>`, 1034)),
      // sofá da entrada
      movel(600, 1016, 210, 104, sofa(210, '#E39B3B'), 960), movel(600, 1022, 210, 40, frente(210, '#E39B3B'), 1016, 'sal-frente'),
      // mesa de hóquei de ar
      movel(660, 770, 300, 168, `<ellipse cx="150" cy="156" rx="140" ry="10" fill="rgba(0,0,0,.3)"/><path d="M32 100v52M268 100v52" ${traco(16)}/><rect x="5" y="30" width="290" height="96" rx="18" fill="#4F86C6" ${traco(5)}/><rect x="5" y="8" width="290" height="96" rx="18" fill="#3A6AA6" ${traco(5)}/><rect x="18" y="19" width="264" height="74" rx="10" fill="#F4FAFF" ${traco(3)}/><path d="M150 19v74" stroke="#E5645E" stroke-width="4"/><circle cx="150" cy="56" r="17" fill="none" stroke="#5B9BE0" stroke-width="4"/><circle cx="60" cy="56" r="13" fill="#E5645E" ${traco(3)}/><circle cx="238" cy="46" r="13" fill="#6FBF52" ${traco(3)}/><circle class="sal-disco" cx="120" cy="66" r="8" fill="#23291B"/>`),
      // a máquina de garra
      movel(1130, 758, 156, 246, `<ellipse cx="78" cy="238" rx="72" ry="8" fill="rgba(0,0,0,.35)"/><rect x="6" y="6" width="144" height="230" rx="12" fill="#C58CF0" ${traco(5)}/><rect x="17" y="36" width="122" height="112" rx="6" fill="#E8F6FC" ${traco()}/><path d="M18 128q30-20 60-6t60-6v32H18z" fill="#F2D27A"/>${[[36, 124, '#E5645E'], [62, 132, '#5B9BE0'], [90, 126, '#6FBF52'], [118, 132, '#F0A640']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="13" fill="${c}" ${traco(3)}/><circle cx="${x - 4}" cy="${y - 2}" r="2" fill="${TINTA}"/><circle cx="${x + 4}" cy="${y - 2}" r="2" fill="${TINTA}"/>`).join('')}<g class="sal-garra"><path d="M78 38v30M78 68l-13 10v11M78 68l13 10v11" fill="none" ${traco(4)}/></g><text x="78" y="28" text-anchor="middle" class="sal-letreiro">PELÚCIAS</text><path d="M12 154h132v24H12z" fill="#3C4334" ${traco()}/><path d="M44 166v-13" ${traco(5)}/><circle cx="44" cy="152" r="7" fill="#E5645E" ${traco(3)}/><circle cx="104" cy="166" r="7" fill="#9FE870" ${traco(3)}/><rect x="28" y="192" width="44" height="30" rx="5" fill="#23291B"/>`),
      ESC.moveis(movel), AND.moveis(movel),
      ...[[1290, 1136], [1420, 336], [1830, 336], [476, 1136]].map(([x, y]) => movel(x, y, 90, 122, planta)),
    ].join('');
  }

  // =========================================================
  function criar(dep) {
    const { esc, icone, som, artes, jogos } = dep;
    const sid = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    const meu = dep.eu();
    const eu = { sid, uid: meu.uid, x: 885 + Math.random() * 120 - 60, y: 980 + Math.random() * 50, dx: 0, dy: 0, sentado: -1, jogo: '', espera: '', item: '' };
    const gente = new Map();   // sid → pessoa
    let presentes = new Set();
    const ignorados = new Set();   // eu mesmo, em outra aba
    let conversa = [];         // { id, uid, nome, txt, sistema }
    let lembrado = false;      // já sei onde eu tinha ficado (antes disso não guarda nada)
    let mexi = false;          // já andei ou sentei depois de entrar
    let guardado = '';         // o último lugar que foi para o banco
    let esperaGuardar = 0;
    let donos = new Map();     // cadeira → quem está sentado nela
    let rede = null;
    let estadoRede = 'ligando';
    let raiz = null;           // onde está montado
    let mundo = null;
    let quadro = 0;
    let ultimo = 0;
    let limpeza = 0;
    let ultimoEnvio = 0;
    let ultimoChat = 0;
    let perto = null;
    const teclas = new Set();
    const figuras = new Map(); // sid → { corpo, rotulo }
    let camera = null;         // { x, y, caixa, ate }: anda suave quando muda de cômodo
    let elevador = null;       // o painel aberto: { de, sel }
    let viajando = false;
    let desafio = null;        // o que eu mandei: { mid, sid, jogo }
    let convite = null;        // o que chegou: { mid, sid, jogo }

    // ---------- rede ----------
    const estado = () => ({ x: Math.round(eu.x), y: Math.round(eu.y), dx: eu.dx, dy: eu.dy, s: eu.sentado, j: eu.jogo, w: eu.espera, i: eu.item, z: eu.sono || 0 });
    const comida = (id) => (Object.hasOwn(ESC.COMIDAS, id) ? ESC.COMIDAS[id] : null);
    const enviar = (msg) => rede?.enviar({ ...msg, de: sid });
    function avisar() {
      ultimoEnvio = performance.now(); enviar({ t: 'pos', ...estado() });
      clearTimeout(esperaGuardar);
      if (!eu.dx && !eu.dy) esperaGuardar = setTimeout(guardarLugar, 700);
    }

    // ---------- o lugar de cada um fica guardado ----------
    const K_LUGAR = `mutility-ambiente-lugar-${meu.uid || 'local'}`;
    function guardarLugar() {
      clearTimeout(esperaGuardar);
      if (!lembrado && !mexi) return;
      const { nome, helpy, perfil } = dep.eu();
      const dados = { nome, helpy, perfil, x: Math.round(eu.x), y: Math.round(eu.y), s: eu.sentado };
      const agora = JSON.stringify(dados);
      if (agora === guardado) return;
      guardado = agora;
      dados.em = new Date().toISOString();
      try { localStorage.setItem(K_LUGAR, JSON.stringify(dados)); } catch { /* sem storage */ }
      window.Nuvem?.ambiente?.guardar(meu.uid, dados);
    }
    /** Volta para onde eu estava (só se ainda dá para pisar ali). */
    function voltarAoLugar(d) {
      if (!d || !Number.isFinite(d.x) || !Number.isFinite(d.y)) return;
      eu.sentado = LUGARES[d.s] ? d.s : -1;
      if (eu.sentado >= 0) { eu.x = LUGARES[d.s].sx; eu.y = LUGARES[d.s].sy; } else if (livre(d.x, d.y)) { eu.x = d.x; eu.y = d.y; }
    }
    async function lembrar() {
      let daqui = null;
      try { daqui = JSON.parse(localStorage.getItem(K_LUGAR) || 'null'); } catch { /* sem storage */ }
      voltarAoLugar(daqui);
      const [g, contas] = await Promise.all([window.Nuvem?.ambiente?.ler?.(), dep.contas()]);
      if (!vivo) return;
      const minha = g?.gente.find((p) => p.uid === meu.uid);
      if (minha && !mexi && String(minha.em || '') > String(daqui?.em || '')) { voltarAoLugar(minha); avisar(); }
      if (!minha && !daqui && !mexi) { const i = dep.mesas().findIndex((m) => m?.id === meu.uid); if (i >= 0) { voltarAoLugar({ x: 0, y: 0, s: LUGARES.findIndex((l) => l.pc === i) }); avisar(); } }
      lembrado = true;
      guardarLugar();
      // quem já esteve aqui fica onde parou; os donos dos computadores começam na mesa deles
      const ficam = (g?.gente || []).filter((p) => p.uid && p.uid !== meu.uid);
      dep.mesas().forEach((m, i) => { if (m && m.id !== meu.uid && !ficam.some((p) => p.uid === m.id)) ficam.push({ uid: m.id, nome: m.nome, s: LUGARES.findIndex((l) => l.pc === i), em: '' }); });
      ficam.forEach((d) => {
        if ([...gente.values()].some((p) => p.uid === d.uid)) return;
        const conta = contas.find((c) => c.id === d.uid);
        if (!conta && contas.length > 1) return;   // crachá suspenso ou apagado
        const p = { sid: `u${d.uid}`, fora: true, em: String(d.em || ''), ...limpo({ ...d, helpy: conta?.helpy || d.helpy, perfil: conta?.perfil || d.perfil }) };
        const l = LUGARES[d.s] || (livre(d.x, d.y) ? null : { sx: 780 + (d.uid % 5) * 60, sy: 1040 });   // onde parou não existe mais: na entrada
        mover(p, { x: l ? l.sx : d.x, y: l ? l.sy : d.y, s: d.s });
        gente.set(p.sid, p);
      });
      if (g) {
        const novas = conversa.filter((m) => !g.chat.some((x) => x.id === m.id));
        conversa = [...g.chat.map((m) => ({ id: texto(m.id, 40), uid: Number(m.uid) || 0, nome: texto(m.nome, 24) || 'Helpy BOT', txt: texto(m.txt, 160), em: texto(m.em, 30) })).filter((m) => m.txt), ...novas].slice(-LIMITE_CHAT);
        pintarConversa();
      }
      pintarGente(); pintarPlacas(); dep.aoMudar();
    }
    let vivo = true;
    /** Fechou a tela: o Helpy fica parado onde está. */
    function ausentar(k) {
      const p = gente.get(k);
      if (!p || p.fora) return;
      if (!p.uid) { tirar(k); return; }
      tirar(k, true);
      Object.assign(p, { sid: `u${p.uid}`, fora: true, dx: 0, dy: 0, ex: 0, ey: 0, jogo: '', espera: '', item: '', fala: null, em: new Date().toISOString() });
      gente.set(p.sid, p);
      registrar({ sistema: true, txt: `${nomeDe(p)} saiu da tela` });
      pintarGente(); dep.aoMudar();
    }
    const naTela = () => [...gente.values()].filter((p) => !p.fora);
    /** Uma cadeira é de quem está na tela; quem está fora só fica nela se ninguém quiser usar. */
    function verDonos() {
      donos = new Map();
      [...gente.values()].filter((p) => p.sentado >= 0).sort((a, b) => (a.fora ? 1 : 0) - (b.fora ? 1 : 0) || String(b.em || '').localeCompare(String(a.em || ''))).forEach((p) => { if (!donos.has(p.sentado)) donos.set(p.sentado, p); });
      if (eu.sentado >= 0) donos.set(eu.sentado, eu);
    }
    function pintarPlacas() {
      if (!mundo) return;
      dep.mesas().forEach((m, i) => {
        const t = mundo.querySelector(`.esc-nome[data-pc="${i}"]`);
        if (!t) return;
        const nome = m ? dep.nick(m) : `PC ${i + 1}`;
        t.textContent = nome;
        if (nome.length > 13) { t.setAttribute('textLength', '146'); t.setAttribute('lengthAdjust', 'spacingAndGlyphs'); } else t.removeAttribute('textLength');
      });
    }
    const apresentar = (responde) => enviar({ t: 'oi', eu: dep.eu(), ...estado(), r: responde ? 1 : 0, r2: responde ? 0 : 1 });   // r2: já estava aqui
    const texto = (v, n) => String(v ?? '').slice(0, n);
    const jogoValido = (id) => (jogos.some((j) => j.id === id) ? id : '');

    /** O que chega de fora sempre passa por aqui (nada vai para a tela sem conferir). */
    function limpo(p) {
      const h = p?.helpy && typeof p.helpy === 'object' ? p.helpy : {};
      return { uid: Number(p?.uid) || 0, nome: texto(p?.nome, 24) || 'Alguém', perfil: Object.hasOwn(Avatar.ICONES, p?.perfil) ? p.perfil : 'usuario', helpy: { nome: texto(h.nome, 24), genero: h.genero === 'f' ? 'f' : 'm', cor: texto(h.cor, 24), skin: texto(h.skin, 24), visual: h.visual && typeof h.visual === 'object' ? h.visual : {} } };
    }
    const cracha = (p) => `<i class="sal-cracha" title="${Sessao.ROTULOS[p.perfil] || ''}">${icone(Avatar.ICONES[p.perfil] || Avatar.ICONES.usuario)}</i>`;   // o tipo de crachá, ao lado do nick
    function mover(p, d) {
      const num = (v, a, b, padrao) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : padrao);
      const x = num(d.x, L0 + 41, L, p.x); const y = num(d.y, 0, AND.ALTURA, p.y);
      // a correção é suave (se estava longe, vai direto)
      const longe = p.x === undefined || Math.hypot(p.x - x, p.y - y) > 260;
      p.ex = longe ? 0 : (p.x + (p.ex || 0)) - x; p.ey = longe ? 0 : (p.y + (p.ey || 0)) - y;
      p.x = x; p.y = y;
      p.dx = num(d.dx, -1, 1, 0); p.dy = num(d.dy, -1, 1, 0);
      p.sentado = LUGARES[d.s] ? d.s : -1;
      p.jogo = jogoValido(d.j); p.espera = jogoValido(d.w);
      p.item = comida(d.i) ? d.i : '';
      p.sono = d.z === 1 || d.z === 2 ? d.z : 0;
      p.visto = performance.now();
    }
    function receber(d) {
      const de = texto(d.de, 40);
      if (!de || de === sid || ignorados.has(de)) return;
      if (d.t === 'oi') {
        const novo = !gente.has(de);
        const p = gente.get(de) || { sid: de };
        Object.assign(p, limpo(d.eu));
        mover(p, d);
        if (p.uid && p.uid === meu.uid) { ignorados.add(de); return; }
        if (!mexi && eu.sentado >= 0 && p.sentado === eu.sentado) { const l = LUGARES[eu.sentado]; eu.sentado = -1; eu.x = l.sx; eu.y = l.sy; avisar(); }   // sentaram no meu lugar enquanto eu estava fora
        // a pessoa recarregou a tela: a figura antiga sai
        for (const [k, q] of gente) if (k !== de && q.uid && q.uid === p.uid) tirar(k, true);
        gente.set(de, p);
        figuras.get(de)?.corpo.remove(); figuras.get(de)?.rotulo.remove(); figuras.delete(de);
        if (novo && !d.r2) { registrar({ sistema: true, txt: `${nomeDe(p)} entrou` }); if (raiz) som.chat(); }
        if (d.r) apresentar(false);
        pintarGente(); dep.aoMudar();
        return;
      }
      const p = gente.get(de);
      if (!p) { if (d.t === 'pos' || d.t === 'chat') enviar({ t: 'quem', para: de }); return; }
      p.visto = performance.now();
      if (d.t === 'pos') { const antes = p.jogo + p.espera; mover(p, d); if (antes !== p.jogo + p.espera) { pintarGente(); dep.aoMudar(); } }
      else if (d.t === 'chat') {
        const txt = texto(d.txt, 160).trim();
        if (!txt || performance.now() - (p.falou || 0) < 250) return;
        p.falou = performance.now();
        const id = texto(d.id, 40);
        if (id && conversa.some((m) => m.id === id)) return;
        dizer(p, txt); registrar({ id, uid: p.uid, nome: nomeDe(p), txt, em: new Date().toISOString() }); if (raiz) som.chat();
      } else if (d.t === 'acao') { if (comida(d.a)) { p.item = ''; dizer(p, comida(d.a).fala); } }
      else if (d.t === 'emote') { if (EMOTES[d.e] && performance.now() - (p.reagiu || 0) > 250) { p.reagiu = performance.now(); reagir(p, EMOTES[d.e]); if (raiz) som.ponto(); } }
      else if (d.t === 'tchau') ausentar(de);
      else if (d.para !== sid) { /* não é para mim */ }
      else if (d.t === 'quem') apresentar(false);
      else if (d.t === 'convite') chegouConvite(p, d);
      else if (d.t === 'sim' && desafio?.mid === d.mid) { const j = desafio.jogo; desafio = null; dep.aoDuelo({ mid: d.mid, jogo: j, rival: p }); }
      else if (d.t === 'nao' && desafio?.mid === d.mid) { desafio = null; dep.toast(`${esc(nomeDe(p))} não pode agora`, 'x'); dep.aoMudar(); }
      else if (d.t === 'cancela' && convite?.mid === d.mid) { convite = null; pintarConvite(); }
    }
    function tirar(k, quieto) {
      const p = gente.get(k);
      if (!p) return;
      gente.delete(k);
      figuras.get(k)?.corpo.remove(); figuras.get(k)?.rotulo.remove(); figuras.delete(k);
      if (!quieto) registrar({ sistema: true, txt: `${nomeDe(p)} saiu` });
      if (desafio?.sid === k) desafio = null;
      if (convite?.sid === k) { convite = null; pintarConvite(); }
      pintarGente(); dep.aoMudar();
    }
    const nomeDe = (p) => p.helpy?.nome || 'Helpy BOT';   // só o nick do Helpy

    // ---------- desafios ----------
    function desafiar(quem, jogo) {
      const p = gente.get(quem);
      if (!p || p.jogo || p.fora) return;
      if (desafio) cancelar();
      desafio = { mid: `${sid.slice(-6)}${Date.now().toString(36)}`, sid: quem, jogo };
      const { mid } = desafio;
      enviar({ t: 'convite', para: quem, mid, jogo });
      setTimeout(() => { if (desafio?.mid === mid) { cancelar(); dep.toast(`${esc(nomeDe(p))} não respondeu`, 'relogio'); dep.aoMudar(); } }, 25000);
      dep.aoMudar();
    }
    function cancelar() { if (!desafio) return; enviar({ t: 'cancela', para: desafio.sid, mid: desafio.mid }); desafio = null; }
    function chegouConvite(p, d) {
      const jogo = jogoValido(d.jogo);
      const mid = texto(d.mid, 40);
      if (!jogo || !/^[a-z0-9]{6,40}$/.test(mid)) return;
      if (dep.ocupado()) { enviar({ t: 'nao', para: p.sid, mid }); return; }
      // os dois se desafiaram ao mesmo tempo: vale o menor código
      if (desafio?.sid === p.sid) { if (desafio.mid < mid) return; desafio = null; aceitar({ mid, sid: p.sid, jogo }); return; }
      if (eu.espera === jogo) { aceitar({ mid, sid: p.sid, jogo }); return; }
      if (convite) enviar({ t: 'nao', para: convite.sid, mid: convite.mid });
      convite = { mid, sid: p.sid, jogo };
      som.poder();
      pintarConvite();
      setTimeout(() => { if (convite?.mid === mid) { convite = null; pintarConvite(); } }, 24000);
    }
    function aceitar(c) {
      const p = gente.get(c.sid);
      convite = null; pintarConvite();
      if (!p) return;
      cancelar();
      enviar({ t: 'sim', para: c.sid, mid: c.mid });
      dep.aoDuelo({ mid: c.mid, jogo: c.jogo, rival: p });
    }
    function pintarConvite() {
      const caixa = dep.avisos();
      caixa?.querySelector('.flip-convite')?.remove();
      const p = convite && gente.get(convite.sid);
      if (!caixa || !p) return;
      const j = jogos.find((x) => x.id === convite.jogo);
      const n = document.createElement('div');
      n.className = 'flip-convite';
      n.innerHTML = `${dep.avatar(p)}<span><b>${esc(nomeDe(p))}</b><small style="--jc:${j.cor}">${esc(j.nome)}</small></span>
        <button type="button" class="btn btn-primary btn-sm" data-convite="sim">${icone('check')} Aceitar</button><button type="button" class="btn key--red key--icon btn-sm" data-convite="nao" aria-label="Recusar" title="Recusar">${icone('x')}</button>`;
      n.addEventListener('click', (e) => {
        const b = e.target.closest('[data-convite]');
        if (!b || !convite) return;
        if (b.dataset.convite === 'sim') aceitar(convite);
        else { enviar({ t: 'nao', para: convite.sid, mid: convite.mid }); convite = null; pintarConvite(); }
      });
      caixa.append(n);
    }

    // ---------- chat ----------
    function registrar(m) { conversa.push({ em: new Date().toISOString(), ...m }); if (conversa.length > LIMITE_CHAT) conversa = conversa.slice(-LIMITE_CHAT); pintarConversa(); }
    function falar(txt) {
      const t = texto(txt, 160).trim();
      if (!t || performance.now() - ultimoChat < 500) return false;
      ultimoChat = performance.now();
      const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
      const nome = nomeDe(dep.eu());
      const em = new Date().toISOString();
      enviar({ t: 'chat', id, txt: t });
      window.Nuvem?.ambiente?.falar(id, { uid: meu.uid, nome, txt: t, em });
      dizer(eu, t); registrar({ id, uid: meu.uid, nome, txt: t, em });
      return true;
    }
    function dizer(p, txt) { p.fala = { txt, ate: performance.now() + 4200 + txt.length * 45, novo: true }; }
    // ---------- a roda de emotes (segurar R) ----------
    let ultimoEmote = 0;
    const roda = () => raiz?.querySelector('.sal-roda');
    const reagir = (p, em) => { p.fala = { txt: em.e, ate: performance.now() + 3600, novo: true }; p.humor = { nome: em.humor, ate: performance.now() + 3600 }; };
    function abrirRoda(sim) { const r = roda(); if (r) r.hidden = !sim; }
    function emote(i) {
      abrirRoda(false);
      if (!EMOTES[i] || performance.now() - ultimoEmote < 500) return;
      ultimoEmote = performance.now();
      reagir(eu, EMOTES[i]); som.ponto(); enviar({ t: 'emote', e: i });
    }
    const linha = (m) => (m.sistema ? `<li class="sistema">${esc(m.txt)}</li>` : `<li class="${m.uid === meu.uid ? 'eu' : ''}"><b>${esc(m.nome)}</b><span class="${SO_EMOJI.test(m.txt) ? 'grande' : ''}">${esc(m.txt)}</span>${horaDe(m.em) ? `<time>${horaDe(m.em)}</time>` : ''}</li>`);
    const dataDe = (em) => { const d = new Date(em || NaN); return Number.isNaN(+d) ? null : d; };
    const horaDe = (em) => dataDe(em)?.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) || '';
    function nomeDoDia(d) {
      const dias = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 86400000);
      return dias === 0 ? 'Hoje' : dias === 1 ? 'Ontem' : d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' });
    }
    /** As mensagens, com uma linha cortando quando o dia muda. */
    function htmlConversa() {
      const hoje = new Date().toDateString();
      let dia = null;
      return conversa.map((m) => {
        const d = dataDe(m.em);
        const este = d?.toDateString() || dia;
        const corte = d && este !== dia && (dia !== null || este !== hoje) ? `<li class="dia"><span>${nomeDoDia(d)}</span></li>` : '';
        dia = este;
        return corte + linha(m);
      }).join('');
    }
    function pintarConversa() {
      const ul = raiz?.querySelector('.sal-conversa');
      if (!ul) return;
      ul.innerHTML = htmlConversa();
      ul.scrollTop = ul.scrollHeight;
    }
    function pintarGente() {
      const el = raiz?.querySelector('.sal-gente');
      if (!el) return;
      const todos = [{ ...dep.eu(), eu: true, jogo: '' }, ...[...gente.values()].sort((a, b) => (a.fora ? 1 : 0) - (b.fora ? 1 : 0))];
      raiz.querySelector('.sal-quantos').textContent = todos.filter((p) => !p.fora).length;
      const w = raiz.querySelector('.sal-rede');
      w.innerHTML = icone(estadoRede === 'ligada' ? 'wifi' : 'wifi-off');
      w.dataset.estado = estadoRede;
      w.title = estadoRede === 'ligada' ? 'Ao vivo' : estadoRede === 'ligando' ? 'Conectando…' : 'Sem conexão';
      el.innerHTML = todos.map((p) => { const j = jogos.find((x) => x.id === (p.jogo || p.espera)); return `<li class="${p.eu ? 'eu' : ''} ${p.fora ? 'fora' : ''}">${dep.avatar(p)}<span><b>${cracha(p)}${esc(nomeDe(p))}</b>${j ? `<small style="--jc:${j.cor}">${icone(p.jogo ? 'play' : 'relogio')} ${esc(j.nome)}</small>` : ''}</span></li>`; }).join('');
    }

    // ---------- as figuras ----------
    function figura(p) {
      let f = figuras.get(p.sid);
      if (f) return f;
      const quem = p === eu ? dep.eu() : p;
      const corpo = document.createElement('div');
      corpo.className = `sal-p ${p === eu ? 'eu' : ''}`;
      corpo.innerHTML = `<div class="sal-p-in">${dep.desenho(quem, 'feliz', true)}</div>`;
      const rotulo = document.createElement('div');
      rotulo.className = 'sal-rotulo';
      rotulo.innerHTML = `<div class="sal-fala" hidden></div><span class="sal-nome ${p === eu ? 'eu' : ''} ${p.fora ? 'fora' : ''}">${cracha(quem)}${esc(nomeDe(quem))}</span>`;
      mundo.append(corpo, rotulo);
      f = { corpo, rotulo, bot: corpo.querySelector('.helpy-avatar'), fala: rotulo.querySelector('.sal-fala'), nome: rotulo.querySelector('.sal-nome') };
      figuras.set(p.sid, f);
      return f;
    }
    function andar(p, dt) {
      const m = Math.hypot(p.dx, p.dy);
      if (!m || p.sentado >= 0 || (p === eu && viajando)) return;
      const nx = p.x + (p.dx / m) * VEL * dt; const ny = p.y + (p.dy / m) * VEL * dt;
      if (livre(nx, p.y)) p.x = nx;
      if (livre(p.x, ny)) p.y = ny;
    }
    /** Para onde ele olha: a última direção apertada; parado, fica como estava. */
    function vistaDe(p, l) {
      const [ax, ay] = [p.vx || 0, p.vy || 0];
      p.vx = p.dx; p.vy = p.dy;
      if (l) { p.vista = 'frente'; return l.vista || 'frente'; }
      const deLado = (p.dx && p.dx !== ax) || !p.dy ? true : (p.dy !== ay ? false : p.eixo);
      if (p.dx || p.dy) { p.eixo = !!p.dx && deLado; p.vista = p.eixo ? (p.dx > 0 ? 'direita' : 'esquerda') : (p.dy > 0 ? 'frente' : 'costas'); }
      return p.vista || 'frente';
    }
    /** Só mexe no boneco quando algo mudou. */
    function vestir(f, novo) {
      if (f.vista !== novo.vista) { f.vista = novo.vista; f.bot.dataset.vista = novo.vista; }
      ['anda', 'sentado', 'afk'].forEach((c) => { if (!!f[c] !== novo[c]) { f[c] = novo[c]; f.bot.classList.toggle(c, novo[c]); } });
      if (f.humor !== novo.humor) { f.humor = novo.humor; f.bot.classList.remove(...Helpy.HUMORES); f.bot.classList.add(novo.humor); }
    }
    function desenhar(p) {
      const f = figura(p);
      const l = donos.get(p.sentado) === p ? LUGARES[p.sentado] : null;
      const x = l ? l.x : p.x + (p.ex || 0); const y = l ? l.y : p.y + (p.ey || 0);
      const anda = !l && (p.dx || p.dy);
      f.corpo.style.transform = `translate(${x}px, ${y}px)`;
      f.corpo.style.zIndex = Math.round(l ? l.z : y);
      f.corpo.classList.toggle('sentado', !!l);
      f.corpo.classList.toggle('digita', l?.pc >= 0);
      const humor = p.humor && performance.now() < p.humor.ate ? p.humor.nome : '';
      const sono = anda || p.jogo ? 0 : p.sono || 0;
      let vista = vistaDe(p, l);
      if (vista === 'costas' && !anda && (humor || sono)) vista = p.vista = 'frente';   // de costas ninguém vê a cara dele
      vestir(f, { vista, anda: !!anda, sentado: !!l, afk: sono > 0, humor: humor || ['feliz', 'sonolento', 'dormindo'][sono] });
      f.rotulo.style.transform = `translate(${x}px, ${y - TAM - 2}px)`;
      f.rotulo.style.zIndex = 5000 + Math.round(y);
      f.corpo.classList.toggle('jogando', !!p.jogo);
      if ((f.item || '') !== (p.item || '')) { f.item = p.item; f.bot.segurar(comida(p.item)?.svg); }
      if (p.fala?.item && p.fala.item !== p.item) { p.fala = null; f.fala.hidden = true; }
      if (!p.fala && p.item) p.fala = { txt: comida(p.item).emoji, ate: Infinity, novo: true, item: p.item };   // com o lanche na mão, o emoji fica em cima da cabeça
      if (p.fala?.novo) { p.fala.novo = false; f.fala.textContent = p.fala.txt; f.fala.classList.toggle('grande', SO_EMOJI.test(p.fala.txt)); f.fala.hidden = false; f.fala.style.animation = 'none'; void f.fala.offsetWidth; f.fala.style.animation = ''; }
      if (p.fala && performance.now() > p.fala.ate) { p.fala = null; f.fala.hidden = true; }
    }

    // ---------- interagir ----------
    function acharPerto() {
      const l0 = LUGARES[eu.sentado] || eu;
      const lanche = eu.item ? { tipo: 'consumir', id: eu.item, x: l0.x, y: l0.y - TAM - 142, rotulo: comida(eu.item).usar } : null;
      if (lanche && eu.sentado >= 0) return lanche;
      if (eu.sentado >= 0 && LUGARES[eu.sentado].pc >= 0) { const l = LUGARES[eu.sentado]; return { tipo: 'pc', id: l.pc, x: l.x, y: l.y - TAM - 76, rotulo: 'Usar computador' }; }
      if (eu.sentado >= 0) return { tipo: 'levantar', x: LUGARES[eu.sentado].x, y: LUGARES[eu.sentado].y - TAM - 78, rotulo: 'Levantar' };
      const opcoes = MAQUINAS.map((m) => ({ tipo: 'jogo', id: m.id, dist: Math.hypot(eu.x - m.x, (eu.y - 415) * 1.1), raio: 100, x: m.x, y: m.y - 282, rotulo: jogos.find((j) => j.id === m.id).nome }));
      opcoes.push({ tipo: 'ranking', dist: Math.hypot(eu.x - RANKING.x, eu.y - RANKING.y), raio: 120, x: RANKING.x, y: 34, rotulo: 'Ranking' });
      PONTOS.forEach((p) => { if (!(lanche && p.tipo === 'pegar')) opcoes.push({ tipo: p.tipo, id: p.id, dist: Math.hypot(Math.max(0, Math.abs(eu.x - p.x) - (p.larg || 0)), eu.y - p.y), raio: p.raio, x: p.x, y: p.topo, rotulo: p.rotulo }); });
      const ocupados = new Set(naTela().map((p) => p.sentado));
      LUGARES.forEach((l) => { if (!ocupados.has(l.id)) opcoes.push({ tipo: 'sentar', id: l.id, dist: Math.hypot(eu.x - l.sx, eu.y - l.sy), raio: l.raio || 74, x: l.x, y: l.y - 74, rotulo: 'Sentar' }); });
      return opcoes.filter((o) => o.dist < o.raio).sort((a, b) => a.dist - b.dist)[0] || lanche;
    }
    function interagir() {
      const p = perto;
      if (!p) return;
      mexi = true;
      if (p.tipo === 'pc') { parar(); dep.aoComputador(p.id); return; }
      if (p.tipo === 'pegar') { eu.item = p.id; eu.fala = null; som.pulo(); avisar(); return; }
      if (p.tipo === 'consumir') { eu.item = ''; dizer(eu, comida(p.id).fala); enviar({ t: 'acao', a: p.id }); som.baque(); return; }
      if (p.tipo === 'modulo') { parar(); dep.aoModulo(p.id, p.rotulo); return; }
      if (p.tipo === 'agua') { parar(); dep.aoAgua(); return; }
      if (p.tipo === 'elevador') { abrirElevador(p.id); return; }
      if (p.tipo === 'levantar') { const l = LUGARES[eu.sentado]; eu.sentado = -1; eu.x = l.sx; eu.y = l.sy; avisar(); }
      else if (p.tipo === 'sentar') { eu.sentado = p.id; eu.dx = 0; eu.dy = 0; eu.x = LUGARES[p.id].sx; eu.y = LUGARES[p.id].sy; som.baque(); avisar(); }
      else if (p.tipo === 'jogo') { parar(); dep.aoMaquina(p.id); } else if (p.tipo === 'ranking') { parar(); dep.aoRanking(); }
    }
    // ---------- o elevador ----------
    const destinos = () => AND.ANDARES.filter((a) => a.id !== elevador?.de);
    const painel = () => raiz?.querySelector('.sal-elevador');
    function abrirElevador(de) { parar(); elevador = { de, sel: 0 }; pintarElevador(); }
    function fecharPainel() { if (!elevador) return false; elevador = null; pintarElevador(); return true; }
    function pintarElevador() {
      const p = painel();
      if (!p) return;
      p.hidden = !elevador;
      if (!elevador) { p.innerHTML = ''; return; }
      const aqui = AND.ANDARES.findIndex((a) => a.id === elevador.de);
      p.innerHTML = destinos().map((a, i) => `<button type="button" class="btn btn-sm ${i === elevador.sel ? 'btn-primary' : ''}" data-andar="${a.id}">${icone(AND.ANDARES.indexOf(a) < aqui ? 'seta-cima' : 'seta-baixo')} ${a.nome}</button>`).join('');
    }
    const portas = (id, sim) => mundo?.querySelector(`.amb-ele-${id}`)?.classList.toggle('aberto', sim);
    function viajar(para) {
      const de = elevador?.de;
      fecharPainel();
      const a = AND.ELEVADORES[de]; const b = AND.ELEVADORES[para];
      if (!a || !b || viajando || !raiz) return;
      viajando = true; mexi = true;
      eu.sentado = -1; eu.dx = 0; eu.dy = 0; eu.x = a.x; eu.y = a.y - 30; eu.vista = 'costas';
      portas(de, true); som.pulo(); avisar();
      const v = raiz.querySelector('.sal-visao');
      setTimeout(() => v?.classList.add('sal-viaja'), 320);
      setTimeout(() => {
        portas(de, false);
        eu.x = b.x; eu.y = b.y; eu.vista = 'frente'; camera = null;
        avisar(); portas(para, true); som.poder();
        v?.classList.remove('sal-viaja');
        setTimeout(() => { portas(para, false); viajando = false; }, 700);
      }, 760);
    }
    const DIRECAO = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
    function rumo() {
      let dx = 0; let dy = 0;
      teclas.forEach((k) => { dx += DIRECAO[k][0]; dy += DIRECAO[k][1]; });
      dx = Math.sign(dx); dy = Math.sign(dy);
      if (dx === eu.dx && dy === eu.dy) return;
      if (dx || dy) mexi = true;
      if ((dx || dy) && eu.sentado >= 0) { const l = LUGARES[eu.sentado]; eu.sentado = -1; eu.x = l.sx; eu.y = l.sy; }
      eu.dx = dx; eu.dy = dy;
      avisar();
    }
    // ---------- parado muito tempo: senta e dorme (os outros também veem) ----------
    let ultimoGesto = performance.now();
    function gesto() { ultimoGesto = performance.now(); if (eu.sono) { eu.sono = 0; avisar(); } }
    function verSono(agora) {
      const t = eu.jogo || eu.dx || eu.dy ? 0 : agora - ultimoGesto;
      const sono = t > SONO[1] ? 2 : t > SONO[0] ? 1 : 0;
      if (sono > (eu.sono || 0)) { eu.sono = sono; abrirRoda(false); avisar(); }
    }
    const GESTOS = ['keydown', 'pointerdown', 'pointermove', 'wheel'];
    function parar() { abrirRoda(false); teclas.clear(); rumo(); }
    /** Devolve true quando a tecla era do salão. */
    function tecla(e, solto) {
      if (elevador) {
        if (solto) return !!DIRECAO[e.code];
        const n = destinos().length;
        if (['KeyW', 'ArrowUp'].includes(e.code)) { elevador.sel = (elevador.sel + n - 1) % n; pintarElevador(); return true; }
        if (['KeyS', 'ArrowDown'].includes(e.code)) { elevador.sel = (elevador.sel + 1) % n; pintarElevador(); return true; }
        if (['KeyE', 'Enter', 'Space'].includes(e.code)) { if (!e.repeat) viajar(destinos()[elevador.sel].id); return true; }
        if (DIRECAO[e.code]) { fecharPainel(); } else return e.code === 'KeyR';
      }
      if (DIRECAO[e.code]) { if (solto) teclas.delete(e.code); else teclas.add(e.code); rumo(); return true; }
      if (e.code === 'KeyR') { if (solto || !e.repeat) abrirRoda(!solto); return true; }
      if (solto) return false;
      if (e.code === 'KeyE') { if (!e.repeat) interagir(); return true; }
      if (e.key === 'Enter') { parar(); raiz?.querySelector('.sal-campo')?.focus(); return true; }
      return false;
    }

    // ---------- o laço ----------
    function laco(agora) {
      if (!raiz) return;
      const dt = Math.min(0.1, (agora - ultimo) / 1000);
      ultimo = agora;
      andar(eu, dt);
      verSono(agora);
      if ((eu.dx || eu.dy) && agora - ultimoEnvio > 1000) avisar();
      verDonos();
      mundo.querySelectorAll('.esc-monitor').forEach((m) => { const i = LUGARES.findIndex((l) => l.pc === +m.dataset.monitor); m.classList.toggle('ligado', donos.has(i)); });
      gente.forEach((p) => {
        if ((p.dx || p.dy) && agora - p.visto > 2600) { p.dx = 0; p.dy = 0; }   // parou de avisar
        andar(p, dt);
        const f = Math.max(0, 1 - dt * 9); p.ex = (p.ex || 0) * f; p.ey = (p.ey || 0) * f;
        desenhar(p);
      });
      desenhar(eu);
      // a câmera acompanha
      const v = raiz.querySelector('.sal-visao');
      const w = v.clientWidth; const h = v.clientHeight;
      const l = LUGARES[eu.sentado] || eu;
      const s = Math.max(0.62, Math.min(1.25, h / 700));
      const caixa = AND.camera(l.x, l.y) || [L0, 0, L, A];
      const [x0, y0, x1, y1] = caixa;
      const alvoX = (x1 - x0) * s < w ? (x0 + x1) / 2 * s - w / 2 : Math.max(x0 * s, Math.min(x1 * s - w, l.x * s - w / 2));
      const alvoY = (y1 - y0) * s < h ? (y0 + y1) / 2 * s - h / 2 : Math.max(y0 * s, Math.min(y1 * s - h, (l.y - 60) * s - h / 2));
      if (!camera || Math.hypot(alvoX - camera.x, alvoY - camera.y) > 1400 * s) camera = { x: alvoX, y: alvoY, caixa: String(caixa), ate: 0 };
      if (camera.caixa !== String(caixa)) { camera.caixa = String(caixa); camera.ate = agora + 700; }   // mudou de cômodo: vai deslizando
      const k = agora < camera.ate ? Math.min(1, dt * 7) : 1;
      camera.x += (alvoX - camera.x) * k; camera.y += (alvoY - camera.y) * k;
      const cx = camera.x; const cy = camera.y;
      mundo.style.transform = `translate3d(${-cx}px, ${-cy}px, 0) scale(${s})`;
      const r = roda();
      if (!r.hidden) { const m = 192; r.style.transform = `translate(${Math.max(m, Math.min(w - m, l.x * s - cx))}px, ${Math.max(m, Math.min(h - m, (l.y - 58) * s - cy))}px)`; }
      const novo = acharPerto();
      const dica = mundo.querySelector('.sal-dica');
      if (novo?.tipo !== perto?.tipo || novo?.id !== perto?.id) { dica.hidden = !novo; if (novo) dica.innerHTML = `<kbd>E</kbd> ${esc(novo.rotulo)}`; }
      perto = novo;
      if (novo) dica.style.transform = `translate(${novo.x}px, ${novo.y}px) translate(-50%, 0)`;
      quadro = requestAnimationFrame(laco);
    }

    // ---------- entrar, montar, sair ----------
    function entrar() {
      lembrar();
      rede = window.Nuvem?.sala?.(CANAL, {
        chave: sid,
        aoReceber: receber,
        aoPresenca(lista) { presentes = new Set(lista.map((p) => texto(p?.sid, 40))); },
        aoEstado(e) { estadoRede = e; if (e === 'ligada') apresentar(true); pintarGente(); pintarCampo(); },
      }) || null;
      if (!rede) estadoRede = 'fora';
      rede?.presenca({ sid });
      // quem sumiu sem dar tchau (fechou o navegador)
      limpeza = setInterval(() => { const t = performance.now(); gente.forEach((p, k) => { if (!p.fora && !presentes.has(k) && t - p.visto > 10000) ausentar(k); }); }, 3000);
      window.addEventListener('pagehide', tchau);
    }
    const tchau = () => { eu.dx = 0; eu.dy = 0; guardarLugar(); enviar({ t: 'pos', ...estado() }); enviar({ t: 'tchau' }); };
    function sair() {
      desmontar(); cancelar(); tchau(); vivo = false;
      clearInterval(limpeza);
      window.removeEventListener('pagehide', tchau);
      const r = rede; rede = null;
      setTimeout(() => r?.sair(), 250);   // dá tempo de o tchau sair
      gente.clear();
    }
    function pintarCampo() {
      const c = raiz?.querySelector('.sal-campo');
      if (!c) return;
      const fora = estadoRede === 'fora';
      c.disabled = fora; c.placeholder = fora ? 'Sem conexão' : 'Mensagem';
    }
    function montar(el) {
      raiz = el;
      raiz.innerHTML = `<div class="sal">
        <div class="sal-visao"><div class="sal-mundo" style="width:${L}px;height:${AND.ALTURA}px">${fundo()}${moveis(jogos, artes)}<button type="button" class="sal-dica" tabindex="-1" hidden></button></div>
          <div class="sal-elevador" hidden></div>
          <div class="sal-roda" role="menu" aria-label="Emotes" hidden>${EMOTES.map((m, i) => `<button type="button" role="menuitem" tabindex="-1" data-emote="${i}" style="--a:${i * 360 / EMOTES.length}deg" aria-label="${m.nome}" title="${m.nome}"><span class="skin-mini">${dep.desenho(dep.eu(), m.humor)}</span></button>`).join('')}</div></div>
        <aside class="sal-lado">
          <header class="sal-cab">${icone('equipe')} No ambiente <b class="sal-quantos">1</b><span class="sal-rede"></span></header>
          <ul class="sal-gente"></ul>
          <ol class="sal-conversa" aria-live="polite"></ol>
          <div class="sal-emojis" hidden>${EMOJIS.map((e) => `<button type="button" data-emoji="${e}">${e}</button>`).join('')}</div>
          <form class="sal-form"><button type="button" class="btn key--icon btn-sm" data-sal="emojis" aria-label="Emojis" title="Emojis">${icone('sorriso')}</button>
            <input class="sal-campo" type="text" maxlength="160" autocomplete="off" aria-label="Mensagem" data-livre />
            <button type="submit" class="btn btn-primary key--icon btn-sm" aria-label="Enviar" title="Enviar">${icone('enviar')}</button></form>
        </aside></div>`;
      mundo = raiz.querySelector('.sal-mundo');
      figuras.clear();
      perto = null; camera = null; elevador = null; viajando = false;
      const campo = raiz.querySelector('.sal-campo');
      const emojis = raiz.querySelector('.sal-emojis');
      raiz.querySelector('.sal-form').addEventListener('submit', (e) => {
        e.preventDefault();
        if (!campo.value.trim()) { campo.blur(); return; }
        if (falar(campo.value)) { campo.value = ''; emojis.hidden = true; campo.blur(); }
      });
      campo.addEventListener('focus', parar);
      raiz.querySelector('[data-sal="emojis"]').addEventListener('click', (e) => { emojis.hidden = !emojis.hidden; e.currentTarget.blur(); });
      emojis.addEventListener('click', (e) => {
        const b = e.target.closest('[data-emoji]');
        if (!b || campo.disabled) return;
        campo.setRangeText(b.dataset.emoji, campo.selectionStart, campo.selectionEnd, 'end');
        campo.focus();
      });
      raiz.querySelector('.sal-roda').addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-emote]'); if (b) { e.preventDefault(); emote(+b.dataset.emote); } });
      raiz.querySelector('.sal-elevador').addEventListener('click', (e) => { const b = e.target.closest('[data-andar]'); if (b) { b.blur(); viajar(b.dataset.andar); } });
      raiz.querySelector('.sal-dica').addEventListener('click', (e) => { e.currentTarget.blur(); interagir(); });
      pintarGente(); pintarConversa(); pintarCampo(); pintarPlacas();
      ultimo = performance.now();
      gesto();
      GESTOS.forEach((g) => window.addEventListener(g, gesto, { capture: true, passive: true }));
      cancelAnimationFrame(quadro);
      quadro = requestAnimationFrame(laco);
    }
    function desmontar() {
      if (!raiz) return;
      parar();
      GESTOS.forEach((g) => window.removeEventListener(g, gesto, { capture: true }));
      cancelAnimationFrame(quadro);
      raiz = null; mundo = null;
      figuras.clear();
    }

    return {
      sid, entrar, sair, montar, desmontar, tecla, parar, desafiar, nomeDe, fecharPainel,
      gente: naTela, pintarPlacas,
      lugarDe: () => ({ x: eu.x, y: eu.y, s: eu.sentado }),
      desafio: () => desafio,
      cancelar() { cancelar(); dep.aoMudar(); },
      situacao(s) { Object.assign(eu, s); avisar(); },
      espera: () => eu.espera,
      ligada: () => estadoRede === 'ligada',
      eu,
    };
  }

  return { criar };
})();

window.FlipSalao = FlipSalao;
