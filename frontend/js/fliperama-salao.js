/* =========================================================
   fliperama-salao.js — as salas do Ambiente Virtual (jogos, sofás e escritório)
   Um lugar visto de cima, onde os Helpys MORAM: quem fecha a tela ou abre outro módulo
   continua onde parou (Nuvem.ambiente guarda o lugar de cada um e as últimas 100 mensagens).
   - Anda com W A S D ou as setas; E interage (joga, senta, usa o computador, abre um módulo,
     pega um café ou um cookie e depois toma ou come). Segurar R abre a roda de emotes. Espaço pula.
   - Tempo real pela Nuvem.sala (só repassa mensagens): posição, sofá, quem está jogando,
     chat e desafios. "fora" = a pessoa não está com o ambiente aberto agora.
   - O jogo ocupa a mesa toda; o botão do chat (canto de cima, à direita) abre o chat empurrando o
     jogo para o lado. Fechado, o botão mostra quantas mensagens chegaram sem eu ver. Cada um apaga
     as próprias mensagens (some para todos e do banco).
   - Para não encher a rede, cada um avisa quando MUDA de direção; os outros
     computadores continuam o movimento sozinhos.
   - Os outros cômodos (estoque, cobertura, térreo e o elevador) vêm do js/ambiente-andares.js;
     o banheiro (à esquerda do salão) e a cozinha (embaixo, pelo tapete), do js/ambiente-comodos.js.
   - Em cima da cabeça fica o que o Helpy está fazendo (Trabalhando…, Jogando…, Almoçando…, Descansando…).
     No elevador, seta para cima sobe e seta para baixo desce (um andar por vez).
   - O céu e o clima vêm do js/ambiente-tempo.js; o gatinho, do js/ambiente-gato.js.
   - A quadra de vôlei da cobertura vem do js/ambiente-quadra.js (o desenho e a conta da bola): aqui o vôlei
     é jogado com o mouse (a mira, presa nas linhas da quadra; o clique rebate; com a bola na mão, segurar o botão
     enche a barrinha do saque). O E pega a bola do chão (e, com ela na mão, deixa cair). Na quadra, segurar o espaço
     enche a barrinha do pulo; pulando, o clique no 2º ou 3º toque é um corte. O placar conta quem está em cada lado.
   Uso (js/fliperama.js): const salao = FlipSalao.criar({ ... }); salao.entrar(); salao.montar(el);
   ========================================================= */

const FlipSalao = (() => {
  const ESC = window.AmbEscritorio;   // a sala do escritório (js/ambiente-escritorio.js)
  const AND = window.AmbAndares;      // estoque, cobertura e térreo (js/ambiente-andares.js)
  const TEMPO = window.AmbTempo;      // a hora do dia e o clima (js/ambiente-tempo.js)
  const GATO = window.AmbGato;        // o gatinho do escritório (js/ambiente-gato.js)
  const COM = window.AmbComodos;      // o banheiro e a cozinha (js/ambiente-comodos.js)
  const QUA = window.AmbQuadra;       // a quadra de vôlei e o jardim da cobertura (js/ambiente-quadra.js)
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

  /** As máquinas (y = a base): a fileira do fundo (centralizada na parede) e, de lado na parede da esquerda,
      as dos jogos de palavras (só as que estão ligadas no js/fliperama-jogos.js). */
  const MAQUINAS = [
    ...['guitarra', 'ritmo', 'torre', 'entregador', 'subida'].map((id, i) => ({ id, x: (L0 + 1350) / 2 + (i - 2) * 180, y: 372 })),
    ...[{ id: 'termo', y: 620 }, { id: 'conexo', y: 860 }].map((m) => ({ ...m, x: L0 + 65, lado: true })),
  ].filter((m) => window.FlipJogos.JOGOS.some((j) => j.id === m.id));
  /** Onde se fica para jogar (a máquina de lado é usada pela direita). */
  const pertoDaMaquina = (m, x, y) => (m.lado ? Math.hypot(x - (m.x + 100), (y - (m.y - 44)) * 1.1) : Math.hypot(x - m.x, (y - m.y - 43) * 1.1));
  const LANCHES = { x: 1440, y: 370 };   // a máquina de lanche fica na sala dos sofás
  const RANKING = { x: 1620, y: 300 };

  /** Lugares para sentar: x, y do Helpy · z (na frente do encosto) · onde ele fica quando levanta. */
  const LUGARES = [
    ...[1535, 1620, 1705].map((x) => ({ x, y: 608, z: 626, sx: x, sy: 672 })),
    ...[848, 938].map((y) => ({ x: 1446, y, z: y, sx: 1532, sy: y + 6, vista: 'direita' })),
    ...[848, 938].map((y) => ({ x: 1794, y, z: y, sx: 1708, sy: y + 6, vista: 'esquerda' })),
    { x: 1540, y: 1072, z: 1074, sx: 1540, sy: 1112 }, { x: 1700, y: 1072, z: 1074, sx: 1700, sy: 1112 },
    ...[1125, 1215].map((x) => ({ x, y: 984, z: 1002, sx: x, sy: 1050 })),
    ...ESC.LUGARES,                            // as cadeiras dos computadores (pc)
    ...AND.LUGARES,                            // sempre no fim: o número de cada lugar fica guardado
    ...COM.LUGARES,                            // a cozinha, o vaso e o chuveiro
  ].map((l, i) => ({ ...l, id: i }));
  const CHUVEIRO = LUGARES.findIndex((l) => l.banho);

  // onde não dá para pisar (x, y, largura, altura), pela altura dos pés
  const PAREDES = [
    ...ESC.PAREDES, ...AND.PAREDES, ...QUA.PAREDES, ...COM.PAREDES,
    ...MAQUINAS.map((m) => (m.lado ? [L0, m.y - 112, 124, 112] : [m.x - 78, m.y - 122, 156, 122])),
    [LANCHES.x - 62, 250, 124, 116],          // máquina de lanche
    [1336, 250, 28, 312],                      // a meia parede da sala
    [1470, 560, 300, 78],                      // sofá do fundo
    [1376, 742, 118, 224], [1746, 742, 118, 224],   // sofás dos lados
    [1580, 846, 80, 46],                      // mesinha
    [1494, 1034, 92, 40], [1654, 1034, 92, 40],   // pufes
    [1065, 938, 210, 76],                      // sofá da entrada
    [655, 640, 290, 120],                      // mesa de hóquei
    [1055, 660, 150, 90],                       // garra
    [1256, 1080, 70, 50], [1800, 280, 60, 50], [442, 1080, 70, 50],   // plantas
  ];
  const AREAS = [[L0 + 40, 292, L - 40, A - 26], ...AND.AREAS, ...QUA.AREAS, ...COM.AREAS];
  const PONTOS = [...ESC.PONTOS, ...AND.PONTOS, ...COM.PONTOS];
  const X_MIN = COM.BAN.x0;   // a parede da esquerda do banheiro (o mapa começa aqui)
  let portaAberta = false;    // a porta do banheiro (fechada, ninguém passa)
  /** Dá para pisar aqui? (agua: quem está dentro da piscina só nada nela) */
  const livre = (x, y, agua) => (agua ? AND.naPiscina(x, y) : AREAS.some(([a, b, c, d]) => x > a && x < c && y > b && y < d) && !PAREDES.some(([px, py, pw, ph]) => x > px - 24 && x < px + pw + 24 && y > py && y < py + ph + 10) && !COM.naPorta(x, y, portaAberta));
  /** Onde o Helpy fica num lugar: na cadeira fica em pé do lado (sx, sy); no box (anda) fica lá dentro. */
  const ondeFica = (l) => (l.anda ? { x: l.x, y: l.y } : { x: l.sx, y: l.sy });
  const PIS = AND.PISCINA;
  let mapaGato = null;
  const gatoDe = () => (mapaGato ||= GATO.criar({ livre: (x, y) => livre(x, y), ...AND.GATO }));
  /** Quem traz a pizza. */
  const ENTREGADOR = { helpy: { nome: 'Entregador', genero: 'm', cor: 'vermelho', skin: 'padrao' } };
  const MESINHA = { x: 1620, y: 868 };   // a mesinha da sala dos sofás (o pedido se come aqui)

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
      <g transform="translate(1398 12)"><rect width="84" height="112" rx="5" fill="#FFF8EE" ${traco()}/><rect x="9" y="9" width="66" height="66" fill="#5B9BE0"/><path d="M42 18l8 17 18 2-13 12 4 18-17-9-17 9 4-18-13-12 18-2z" fill="#FFE07A" ${traco(2.5)}/><path d="M16 88h52M24 98h36" stroke="${TINTA}" stroke-width="4"/></g>
      <g transform="translate(1756 50)"><svg width="104" height="122" viewBox="0 0 104 122">${TEMPO.vidro(104, 122)}</svg><rect width="104" height="122" rx="8" fill="none" ${traco(6)}/><path d="M52 0v122M0 61h104" ${traco(5)}/></g>
      <ellipse cx="1620" cy="868" rx="208" ry="152" fill="#A5473F" ${traco()}/><ellipse cx="1620" cy="868" rx="176" ry="124" fill="none" stroke="#F2D27A" stroke-width="7"/><ellipse cx="1620" cy="868" rx="140" ry="95" fill="#C4625A"/>
      <g transform="translate(885 1096)"><rect x="-120" y="-22" width="240" height="62" rx="12" fill="#3C4334" ${traco()}/><path d="M-100 -4h200M-100 12h200" stroke="#5D674F" stroke-width="5" stroke-dasharray="14 9"/></g>
      <path d="M1686 ${A - 4}H${L}M${L - 4} ${PAREDE}V${A}" ${traco(9)}/>${AND.vidroFora(`M${L0 + 4} 0V${COM.BAN.y0}`)}
    </svg>${AND.fundo()}${QUA.fundo()}${COM.fundo()}`;
  }
  /** Um móvel: fica na frente ou atrás dos Helpys conforme a base (y). */
  const movel = (x, base, w, h, svg, z = base, extra = '') => `<svg class="sal-movel ${extra}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="left:${x - w / 2}px;top:${base - h}px;z-index:${Math.round(z)}" aria-hidden="true">${svg}</svg>`;
  /** A máquina de lado, encostada na parede da esquerda (a tela fica virada para a direita). */
  function maquinaLado(j, arte) {
    const nome = j.nome.replace(/[!,]/g, '').toUpperCase();
    const tela = (sx, sy) => `<g transform="matrix(.42 .13 ${sx} ${sy} 0 0)">`;
    return `<ellipse cx="64" cy="252" rx="60" ry="8" fill="rgba(0,0,0,.35)"/>
      <path d="M8 6h78q10 0 10 10v34L78 118l40 20v32l-20 8v72H8z" fill="${j.cor}" ${traco(5)}/>
      <path d="M8 6h16v244H8z" fill="rgba(0,0,0,.22)"/><path d="M24 40h56L68 110H24z" fill="rgba(255,255,255,.12)"/>
      <path d="M8 6h78q10 0 10 10v22H8z" fill="#FFF3C4" ${traco(4)}/><path d="M14 12h70q6 0 6 6v14H14z" fill="${j.cor}"/>
      <text x="0" y="0" transform="translate(58 112) rotate(-90)" text-anchor="middle" class="sal-letreiro" ${nome.length > 13 ? 'textLength="128" lengthAdjust="spacingAndGlyphs"' : ''}>${nome}</text>
      <g transform="translate(96 50)">${tela(-0.27, 0.98)}<rect width="62" height="70" fill="#12180D"/><svg width="62" height="70" viewBox="0 0 120 80" preserveAspectRatio="xMidYMid slice">${arte}</svg><rect width="62" height="70" fill="none" ${traco(5)}/></g></g>
      <g transform="translate(96 16)">${tela(0, 1)}<rect width="62" height="22" fill="#FFF3C4" ${traco(5)}/><rect x="6" y="5" width="50" height="12" fill="${j.cor}"/></g></g>
      <path d="M78 118l40 20 12-4-38-19z" fill="#3C4334" ${traco(3.5)}/><path d="M104 128v-14" ${traco(5)}/><circle cx="104" cy="112" r="7" fill="#E5645E" ${traco(3)}/>
      <path d="M98 178l14-4v70l-14 6z" fill="rgba(0,0,0,.3)" ${traco(3)}/><path d="M104 196v14" stroke="#F2C14E" stroke-width="3" stroke-linecap="round"/>
      <rect x="24" y="196" width="50" height="40" rx="6" fill="#2D3227" ${traco(3.5)}/><path d="M38 208v12M60 208v12" stroke="#F2C14E" stroke-width="4" stroke-linecap="round"/>`;
  }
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
      ...MAQUINAS.map((m) => (m.lado ? movel(m.x, m.y + 6, 130, 262, maquinaLado(de(m.id), artes[m.id]), m.y, 'sal-maquina sal-de-lado') : movel(m.x, m.y + 6, 160, 262, maquina(de(m.id), artes[m.id]), m.y, 'sal-maquina'))),
      // máquina de lanche
      movel(LANCHES.x, LANCHES.y, 128, 236, `<ellipse cx="64" cy="228" rx="60" ry="8" fill="rgba(0,0,0,.35)"/><rect x="5" y="5" width="118" height="222" rx="12" fill="#D9534F" ${traco(5)}/><rect x="15" y="18" width="70" height="146" rx="6" fill="#DDF0F7" ${traco(3.5)}/>${[0, 1, 2, 3].map((l) => `<path d="M16 ${52 + l * 34}h68" ${traco(3)}/>${[0, 1, 2].map((c) => `<rect x="${21 + c * 21}" y="${32 + l * 34}" width="15" height="19" rx="3" fill="${['#F2C14E', '#5E9C45', '#4F86C6', '#E39B3B', '#8A63C9'][(l * 2 + c) % 5]}" ${traco(2)}/>`).join('')}`).join('')}<rect x="93" y="40" width="21" height="32" rx="4" fill="#23291B"/><path d="M97 52h13M97 61h13" stroke="#9FE870" stroke-width="3"/><rect x="22" y="178" width="56" height="26" rx="5" fill="#23291B"/>`),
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
      movel(1170, 1016, 210, 104, sofa(210, '#E39B3B'), 960), movel(1170, 1022, 210, 40, frente(210, '#E39B3B'), 1016, 'sal-frente'),
      // mesa de hóquei de ar
      movel(800, 770, 300, 168, `<ellipse cx="150" cy="156" rx="140" ry="10" fill="rgba(0,0,0,.3)"/><path d="M32 100v52M268 100v52" ${traco(16)}/><rect x="5" y="30" width="290" height="96" rx="18" fill="#4F86C6" ${traco(5)}/><rect x="5" y="8" width="290" height="96" rx="18" fill="#3A6AA6" ${traco(5)}/><rect x="18" y="19" width="264" height="74" rx="10" fill="#F4FAFF" ${traco(3)}/><path d="M150 19v74" stroke="#E5645E" stroke-width="4"/><circle cx="150" cy="56" r="17" fill="none" stroke="#5B9BE0" stroke-width="4"/><circle cx="60" cy="56" r="13" fill="#E5645E" ${traco(3)}/><circle cx="238" cy="46" r="13" fill="#6FBF52" ${traco(3)}/><circle class="sal-disco" cx="120" cy="66" r="8" fill="#23291B"/>`),
      // a máquina de garra
      movel(1130, 758, 156, 246, `<ellipse cx="78" cy="238" rx="72" ry="8" fill="rgba(0,0,0,.35)"/><rect x="6" y="6" width="144" height="230" rx="12" fill="#C58CF0" ${traco(5)}/><rect x="17" y="36" width="122" height="112" rx="6" fill="#E8F6FC" ${traco()}/><path d="M18 128q30-20 60-6t60-6v32H18z" fill="#F2D27A"/>${[[36, 124, '#E5645E'], [62, 132, '#5B9BE0'], [90, 126, '#6FBF52'], [118, 132, '#F0A640']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="13" fill="${c}" ${traco(3)}/><circle cx="${x - 4}" cy="${y - 2}" r="2" fill="${TINTA}"/><circle cx="${x + 4}" cy="${y - 2}" r="2" fill="${TINTA}"/>`).join('')}<g class="sal-garra"><path d="M78 38v30M78 68l-13 10v11M78 68l13 10v11" fill="none" ${traco(4)}/></g><text x="78" y="28" text-anchor="middle" class="sal-letreiro">PELÚCIAS</text><path d="M12 154h132v24H12z" fill="#3C4334" ${traco()}/><path d="M44 166v-13" ${traco(5)}/><circle cx="44" cy="152" r="7" fill="#E5645E" ${traco(3)}/><circle cx="104" cy="166" r="7" fill="#9FE870" ${traco(3)}/><rect x="28" y="192" width="44" height="30" rx="5" fill="#23291B"/>`),
      ESC.moveis(movel), AND.moveis(movel), QUA.moveis(movel), COM.moveis(movel),
      ...[[1290, 1136], [1830, 336], [476, 1136]].map(([x, y]) => movel(x, y, 90, 122, planta)),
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
    const barrados = new Set();    // uid dos crachás com o Ambiente Virtual desligado (Crachás › Recursos)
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
    let cabine = null;         // dentro do elevador: { id (o andar), fase: entra | dentro | viaja | sai }
    let pedido = null;         // a pizza pedida no telefone: { chega }
    const motos = new Map();   // sid → { fase: vem | parada | vai, t0, el }: o entregador de quem pediu
    let gatoEl = null;
    let gatoVisto = '';
    let gatoAgora = null;      // onde o gato está neste quadro
    let carinho = 0;           // até quando o gato ganha carinho
    let tempoVisto = 0;
    let desafio = null;        // o que eu mandei: { mid, sid, jogo }
    let convite = null;        // o que chegou: { mid, sid, jogo }
    let micro = null;          // o micro-ondas: { dono (sid), fim (performance.now), avisou }
    let escala = 1;            // o zoom do mundo neste quadro
    // o chat recolhe para o lado: { aberto, visto (o "em" da última mensagem que eu vi) } ficam guardados
    const K_CHAT = `mutility-ambiente-chat-${meu.uid || 'local'}`;
    const chatGuardado = (() => { try { return JSON.parse(localStorage.getItem(K_CHAT) || 'null') || {}; } catch { return {}; } })();
    let chatAberto = chatGuardado.aberto === true;
    let vistoAte = String(chatGuardado.visto || '') || new Date().toISOString();   // na primeira vez, o que já estava lá conta como visto
    const gravando = new Map();   // id → a mensagem ainda indo para o banco (apagar espera ela chegar lá)
    const guardarChat = () => { try { localStorage.setItem(K_CHAT, JSON.stringify({ aberto: chatAberto, visto: vistoAte })); } catch { /* sem storage */ } };

    // ---------- rede ----------
    const estado = () => ({ x: Math.round(eu.x), y: Math.round(eu.y), dx: eu.dx, dy: eu.dy, s: eu.sentado, j: eu.jogo, w: eu.espera, i: eu.item, z: eu.sono || 0, n: eu.agua ? 1 : 0 });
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
    /** Volta para onde eu estava (só se ainda dá para pisar ali, ou nadar: quem parou na água da piscina continua nadando). */
    function voltarAoLugar(d) {
      if (!d || !Number.isFinite(d.x) || !Number.isFinite(d.y)) return;
      eu.sentado = LUGARES[d.s] ? d.s : -1;
      const nada = eu.sentado < 0 && AND.naPiscina(d.x, d.y);
      if (eu.sentado >= 0) { Object.assign(eu, ondeFica(LUGARES[d.s])); eu.agua = false; } else if (nada || livre(d.x, d.y)) { eu.x = d.x; eu.y = d.y; eu.agua = nada; }
    }
    async function lembrar() {
      let daqui = null;
      try { daqui = JSON.parse(localStorage.getItem(K_LUGAR) || 'null'); } catch { /* sem storage */ }
      voltarAoLugar(daqui);
      const [g, contas] = await Promise.all([window.Nuvem?.ambiente?.ler?.(), dep.contas()]);
      if (!vivo) return;
      contas.forEach((c) => { if (c?.semAmbiente) barrados.add(c.id); });
      for (const [k, p] of gente) if (barrados.has(p.uid)) { ignorados.add(k); tirar(k, true); }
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
        if (barrados.has(d.uid)) return;           // o crachá não tem o Ambiente Virtual
        const p = { sid: `u${d.uid}`, fora: true, em: String(d.em || ''), ...limpo({ ...d, helpy: conta?.helpy || d.helpy, perfil: conta?.perfil || d.perfil }) };
        // parou na água da piscina: fica nadando lá (para quem anda a piscina é parede, então o "livre" mandava para a entrada)
        const nada = !LUGARES[d.s] && Number.isFinite(d.x) && Number.isFinite(d.y) && AND.naPiscina(d.x, d.y);
        const l = LUGARES[d.s] || (nada || livre(d.x, d.y) ? null : { sx: 780 + (d.uid % 5) * 60, sy: 1040 });   // onde parou não existe mais: na entrada
        mover(p, { ...(l ? (l.anda ? ondeFica(l) : { x: l.sx, y: l.sy }) : { x: d.x, y: d.y }), s: d.s, n: nada ? 1 : 0 });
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
      if (micro?.dono === k) micro = null;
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
    const apresentar = (responde) => enviar({ t: 'oi', eu: dep.eu(), ...estado(), r: responde ? 1 : 0, r2: responde ? 0 : 1, pb: portaAberta ? 1 : 0 });   // r2: já estava aqui · pb: a porta do banheiro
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
      const x = num(d.x, X_MIN + 36, L, p.x); const y = num(d.y, 0, AND.ALTURA, p.y);
      // a correção é suave (se estava longe, vai direto)
      const longe = p.x === undefined || Math.hypot(p.x - x, p.y - y) > 260;
      p.ex = longe ? 0 : (p.x + (p.ex || 0)) - x; p.ey = longe ? 0 : (p.y + (p.ey || 0)) - y;
      p.x = x; p.y = y;
      p.dx = num(d.dx, -1, 1, 0); p.dy = num(d.dy, -1, 1, 0);
      p.sentado = LUGARES[d.s] ? d.s : -1;
      p.jogo = jogoValido(d.j); p.espera = jogoValido(d.w);
      p.item = comida(d.i) ? d.i : '';
      p.sono = d.z === 1 || d.z === 2 ? d.z : 0;
      p.agua = d.n === 1;
      p.visto = performance.now();
    }
    function receber(d) {
      const de = texto(d.de, 40);
      if (!de || de === sid || ignorados.has(de)) return;
      if (d.t === 'oi') {
        if (barrados.has(Number(d.eu?.uid))) { ignorados.add(de); return; }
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
        if (d.r) { apresentar(false); contarBola(de); }
        if (d.r2 && (d.pb === 0 || d.pb === 1)) trocarPorta(d.pb === 1, true);   // quem já estava aqui conta como está a porta
        pintarGente(); dep.aoMudar();
        return;
      }
      const p = gente.get(de);
      if (!p) { if (d.t === 'pos' || d.t === 'chat') enviar({ t: 'quem', para: de }); return; }
      p.visto = performance.now();
      if (d.t === 'pos') { if (p.rota && !d.dx && !d.dy) p.rota = null; const antes = p.jogo + p.espera; mover(p, d); if (antes !== p.jogo + p.espera) { pintarGente(); dep.aoMudar(); } }
      else if (d.t === 'rota') rotaOutro(p, d);
      else if (d.t === 'puxa') puxado(p, d);
      else if (d.t === 'chat') {
        const txt = texto(d.txt, 160).trim();
        if (!txt || performance.now() - (p.falou || 0) < 250) return;
        p.falou = performance.now();
        const id = texto(d.id, 40);
        if (id && conversa.some((m) => m.id === id)) return;
        dizer(p, txt); registrar({ id, uid: p.uid, nome: nomeDe(p), txt, em: new Date().toISOString() }); if (raiz) som.chat();
      } else if (d.t === 'acao') { if (comida(d.a)) { p.item = ''; dizer(p, comida(d.a).fala); } }
      else if (d.t === 'mesa') { if (comida(d.a)?.usar) porNaMesa(p, d.a); }
      else if (d.t === 'pban') trocarPorta(d.a === 1, true);
      else if (d.t === 'apaga') { const m = conversa.find((x) => x.id === texto(d.id, 40)); if (m && !m.sistema && p.uid && m.uid === p.uid) tirarMensagem(p, m); }   // só quem mandou apaga
      else if (d.t === 'lixo') { if (COM.LIXEIRAS[d.a] && comida(d.i)) jogarNoLixo(p, d.a, d.i); }
      else if (d.t === 'micro') { if (d.a === 1) micro = { dono: de, fim: performance.now() + Math.max(0, Math.min(10000, Number(d.f) || 0)) }; else if (micro?.dono === de) micro = null; }
      else if (d.t === 'emote') { if (EMOTES[d.e] && performance.now() - (p.reagiu || 0) > 250) { p.reagiu = performance.now(); reagir(p, EMOTES[d.e]); if (raiz) som.ponto(); } }
      else if (d.t === 'tchau') ausentar(de);
      else if (d.t === 'pulo') pularOutro(p, d.s);
      else if (d.t === 'salta') saltaOutro(p, d);
      else if (d.t === 'bola') receberBola(p, d, de);
      else if (d.t === 'porta') { if (Object.hasOwn(AND.ELEVADORES, d.id)) abrirPorta(d.id, d.a === 1, true); }
      else if (d.t === 'gato') { if (performance.now() - (p.afagou || 0) > 1500) { p.afagou = performance.now(); afagar(p); } }
      else if (d.t === 'moto') { if (d.a === 1) chegarMoto(de); else partirMoto(de); }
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
      p.prato?.remove();
      if (micro?.dono === k) micro = null;
      if (bola.est === 'mao' && bola.dono === k) QUA.noBanco(bola, QUA.lado(p.x));   // saiu com a bola na mão: ela volta para o banquinho
      tirarMoto(k);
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
      gravando.set(id, Promise.resolve(window.Nuvem?.ambiente?.falar(id, { uid: meu.uid, nome, txt: t, em })).catch(() => {}).finally(() => gravando.delete(id)));
      dizer(eu, t); registrar({ id, uid: meu.uid, nome, txt: t, em });
      return true;
    }
    const podeApagar = (m) => !m.sistema && !!m.id && !!meu.uid && m.uid === meu.uid;
    /** Apaga uma mensagem minha: some aqui, para quem está na sala e do banco. */
    function apagar(id) {
      const m = conversa.find((x) => x.id === id);
      if (!m || !podeApagar(m)) return;
      tirarMensagem(eu, m);
      enviar({ t: 'apaga', id });
      const nuvem = window.Nuvem?.ambiente;
      if (nuvem?.apagar) Promise.resolve(gravando.get(id)).finally(() => nuvem.apagar(id));
    }
    function tirarMensagem(p, m) {
      conversa = conversa.filter((x) => x !== m);
      if (p.fala?.txt === m.txt) p.fala.ate = 0;   // o balão em cima do Helpy some junto
      pintarConversa(true);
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
    const linha = (m) => (m.sistema ? `<li class="sistema">${esc(m.txt)}</li>` : `<li class="${m.uid === meu.uid ? 'eu' : ''}"><b>${esc(m.nome)}</b><span class="${SO_EMOJI.test(m.txt) ? 'grande' : ''}">${esc(m.txt)}</span>${horaDe(m.em) ? `<time>${horaDe(m.em)}</time>` : ''}${podeApagar(m) ? `<button type="button" class="sal-apagar" data-apagar="${esc(m.id)}" aria-label="Apagar mensagem" title="Apagar">${icone('x')}</button>` : ''}</li>`);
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
    /** manter: não desce até o fim (apagou uma mensagem lá em cima). */
    function pintarConversa(manter) {
      const ul = raiz?.querySelector('.sal-conversa');
      if (!ul) return;
      const antes = ul.scrollTop;
      ul.innerHTML = htmlConversa();
      ul.scrollTop = manter ? antes : ul.scrollHeight;
      verLidas();
    }
    /** O número vermelho no botão do chat: as mensagens dos outros que chegaram depois da última que eu vi. */
    function verLidas() {
      if (!raiz) return;
      if (chatAberto) {
        const ultima = conversa.reduce((a, m) => (String(m.em || '') > a ? String(m.em) : a), vistoAte);
        if (ultima !== vistoAte) { vistoAte = ultima; guardarChat(); }
      }
      const n = chatAberto ? 0 : conversa.filter((m) => !m.sistema && m.uid !== meu.uid && String(m.em || '') > vistoAte).length;
      const b = raiz.querySelector('.sal-chat-n');
      if (b.textContent !== String(n) && n) { b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; }   // pula a cada mensagem nova
      b.hidden = !n; b.textContent = n > 99 ? '99+' : String(n);
      raiz.querySelector('.sal-chat-btn').setAttribute('aria-label', n ? `Chat: ${n} ${n === 1 ? 'mensagem nova' : 'mensagens novas'}` : 'Chat');
    }
    /** O botão do chat (canto de cima, à direita): abre empurrando o jogo para o lado; de novo, recolhe. */
    function abrirChat(sim) {
      chatAberto = sim;
      guardarChat();
      const sal = raiz?.querySelector('.sal');
      if (!sal) return;
      const lado = sal.querySelector('.sal-lado');
      sal.classList.toggle('chat-aberto', sim);
      lado.inert = !sim;
      sal.querySelector('.sal-chat-btn').setAttribute('aria-expanded', String(sim));
      if (sim) { const ul = lado.querySelector('.sal-conversa'); ul.scrollTop = ul.scrollHeight; } else lado.querySelector('.sal-emojis').hidden = true;
      verLidas();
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
      rotulo.innerHTML = `<div class="sal-fala" hidden></div><span class="sal-status" hidden></span><span class="sal-nome ${p === eu ? 'eu' : ''} ${p.fora ? 'fora' : ''}">${cracha(quem)}${esc(nomeDe(quem))}</span>`;
      mundo.append(corpo, rotulo);
      f = { corpo, rotulo, dentro: corpo.querySelector('.sal-p-in'), bot: corpo.querySelector('.helpy-avatar'), fala: rotulo.querySelector('.sal-fala'), status: rotulo.querySelector('.sal-status'), nome: rotulo.querySelector('.sal-nome') };
      figuras.set(p.sid, f);
      return f;
    }
    /** O que ele está fazendo (aparece em cima da cabeça, para todo mundo): l = o lugar onde está sentado. */
    function statusDe(p, l) {
      const j = p.jogo && jogos.find((x) => x.id === p.jogo);
      if (j) return `Jogando ${j.nome}...`;
      if (!l) return '';
      if (l.pc >= 0 || l.modulo) return 'Trabalhando...';
      if (l.cozinha) return 'Almoçando...';
      if (l.banho) return 'Tomando banho...';
      if (l.vaso) return 'No banheiro...';
      return 'Descansando...';
    }
    /** No chuveiro ele fica com a skin de verão (e os óculos de sol no lugar do chapéu); saiu, volta tudo como era. */
    function banho(f, sim) {
      if (!!f.banho === sim) return;
      f.banho = sim;
      const c = f.bot.classList;
      const trocar = (de, para) => { if (de) c.remove(de); if (para) c.add(para); };
      if (sim) {
        f.antes = ['skin-', 'm-ch-'].map((k) => [...c].find((x) => x.startsWith(k)) || '');
        trocar(f.antes[1], 'm-ch-verao'); trocar(f.antes[0], 'skin-verao');
      } else { trocar('m-ch-verao', f.antes[1]); trocar('skin-verao', f.antes[0]); }
    }
    function andar(p, dt) {
      if (p.rota) { seguirRota(p, dt); return; }
      const m = Math.hypot(p.dx, p.dy);
      const box = p.sentado >= 0 ? LUGARES[p.sentado]?.anda : null;   // no chuveiro anda só dentro do box
      if (!m || (p.sentado >= 0 && !box) || p.salto || p.saltos) return;
      const v = (p.agua ? VEL * 0.55 : VEL) * dt;   // nadando é mais devagar
      const nx = p.x + (p.dx / m) * v; const ny = p.y + (p.dy / m) * v;
      if (box) { p.x = Math.max(box[0], Math.min(box[2], nx)); p.y = Math.max(box[1], Math.min(box[3], ny)); return; }
      const preso = !livre(p.x, p.y, p.agua);   // ficou preso (fecharam a porta em cima dele): deixa sair
      if (preso || livre(nx, p.y, p.agua)) p.x = nx;
      if (preso || livre(p.x, ny, p.agua)) p.y = ny;
    }
    // ---------- andar sozinho (entrar no elevador, descer a escada da piscina…) ----------
    /** O Helpy vai sozinho pelos pontos (passa por cima das paredes); no fim chama fim(). Um ponto com agua liga ou desliga a piscina.
        Os outros recebem a rota inteira e fazem o mesmo caminho (assim ninguém vê o Helpy andando na parede ou em cima da água). */
    function seguir(pts, vel, fim) {
      teclas.clear();
      eu.sentado = -1;
      eu.rota = { pts: pts.map((q) => ({ ...q })), vel, fim };
      enviar({ t: 'rota', x: Math.round(eu.x), y: Math.round(eu.y), vel, pts: eu.rota.pts.map((q) => [Math.round(q.x), Math.round(q.y), 'agua' in q ? (q.agua ? 1 : 0) : -1]) });
      ultimoEnvio = performance.now();
      mirar(eu);
    }
    /** Vira para o próximo ponto da rota. */
    function mirar(p) {
      const a = p.rota.pts[0];
      const dx = a.x - p.x; const dy = a.y - p.y;
      p.dx = Math.abs(dx) > 2 ? Math.sign(dx) : 0; p.dy = Math.abs(dy) > 2 ? Math.sign(dy) : 0;
    }
    function seguirRota(p, dt) {
      const r = p.rota; const a = r.pts[0];
      const d = Math.hypot(a.x - p.x, a.y - p.y); const passo = r.vel * dt;
      if (d > passo) { p.x += ((a.x - p.x) / d) * passo; p.y += ((a.y - p.y) / d) * passo; return; }
      p.x = a.x; p.y = a.y; r.pts.shift();
      if ('agua' in a) p.agua = a.agua;
      if (r.pts.length) { mirar(p); return; }
      p.rota = null; p.dx = 0; p.dy = 0;
      if (p === eu) { avisar(); r.fim?.(); }
    }
    /** A rota de outra pessoa: sai de onde ela estava e passa pelos mesmos pontos. */
    function rotaOutro(p, d) {
      if (!Array.isArray(d.pts) || !d.pts.length || d.pts.length > 6) return;
      const n = (v, a, b) => Math.max(a, Math.min(b, Number(v) || 0));
      const pts = d.pts.filter(Array.isArray).map((q) => { const o = { x: n(q[0], 0, L), y: n(q[1], 0, AND.ALTURA) }; if (q[2] === 0 || q[2] === 1) o.agua = q[2] === 1; return o; });
      if (!pts.length) return;
      const x = n(d.x, 0, L); const y = n(d.y, 0, AND.ALTURA);
      if (Number.isFinite(d.x) && Number.isFinite(d.y) && Math.hypot(p.x - x, p.y - y) < 260) { p.ex = (p.x + (p.ex || 0)) - x; p.ey = (p.y + (p.ey || 0)) - y; p.x = x; p.y = y; }
      p.sentado = -1; p.salto = null; p.saltos = null;
      p.rota = { pts, vel: n(d.vel, 60, 400) };
      mirar(p);
    }
    const ocupado = () => !!(cabine || eu.rota || eu.salto || eu.saltos);

    // ---------- os pulos na piscina ----------
    /** Uma lista de pulos [x0, y0, x1, y1, duração, altura, giro]: um atrás do outro; o último cai na água. */
    function pular(p, lista) {
      if (!lista.length) return;
      p.saltos = lista.map(([x0, y0, x1, y1, dur, alto, giro]) => ({ x0, y0, x1, y1, dur, alto, giro }));
      p.salto = null; p.dx = 0; p.dy = 0; p.sentado = -1;
      const u = p.saltos[p.saltos.length - 1];
      p.vista = Math.abs(u.x1 - u.x0) > Math.abs(u.y1 - u.y0) ? (u.x1 > u.x0 ? 'direita' : 'esquerda') : (u.y1 > u.y0 ? 'frente' : 'costas');
    }
    function pularOutro(p, s) {
      if (!Array.isArray(s) || !s.length || s.length > 4) return;
      const n = (v, a, b) => Math.max(a, Math.min(b, Number(v) || 0));
      const lista = s.filter(Array.isArray).map((q) => [n(q[0], 0, L), n(q[1], 0, AND.ALTURA), n(q[2], 0, L), n(q[3], 0, AND.ALTURA), n(q[4], 100, 2000), n(q[5], 0, 300), n(q[6], 0, 720)]);
      const u = lista[lista.length - 1];
      if (u && AND.naPiscina(u[2], u[3])) pular(p, lista);
    }
    /** Onde está no pulo: { h (a altura), g (o giro) } ou null. */
    function saltar(p, agora) {
      if (!p.salto && p.saltos?.length) {
        const s = p.saltos.shift();
        p.salto = { ...s, t0: agora }; p.ex = 0; p.ey = 0;
        if (s.x0 === s.x1 && s.y0 === s.y1) quicar();
        else if (raiz && p === eu) som.pulo();
      }
      const s = p.salto;
      if (!s) return null;
      const t = Math.min(1, (agora - s.t0) / s.dur);
      p.x = s.x0 + (s.x1 - s.x0) * t; p.y = s.y0 + (s.y1 - s.y0) * t;
      if (t < 1) return { h: 4 * s.alto * t * (1 - t), g: s.giro * t };
      p.salto = null;
      if (!p.saltos.length) {
        p.saltos = null; p.agua = true;
        respingo(s.x1, s.y1);
        if (p === eu) avisar();
      }
      return null;
    }
    function quicar() {
      const t = mundo?.querySelector('.amb-trampolim');
      if (!t) return;
      t.classList.remove('pula'); void t.getBoundingClientRect(); t.classList.add('pula');
    }
    function respingo(x, y) {
      if (!mundo) return;
      const r = document.createElement('div');
      r.className = 'amb-respingo';
      r.style.transform = `translate(${x}px, ${y}px)`; r.style.zIndex = Math.round(y) + 2;
      r.innerHTML = '<b></b><i></i><i></i><i></i><i></i>';
      mundo.append(r);
      setTimeout(() => r.remove(), 1000);
      som.baque();
    }
    /** A borda da piscina perto de quem está fora: { d (a distância), x, y (onde cai) } ou null. */
    function bordaPerto() {
      const T = PIS.trampolim; const E = PIS.escada;
      if (Math.hypot(eu.x - E.x, eu.y - E.fora) < 90 || Math.hypot(eu.x - T.x, eu.y - T.y) < 90) return null;
      const bx0 = PIS.x0 - 32; const bx1 = PIS.x1 + 32; const by0 = PIS.y0 - 14; const by1 = PIS.y1 + 10;
      const dx = Math.max(bx0 - eu.x, 0, eu.x - bx1); const dy = Math.max(by0 - eu.y, 0, eu.y - by1);
      const d = Math.hypot(dx, dy);
      if (d > 46 || (eu.x < bx0 && Math.abs(eu.y - T.y) < 70)) return null;
      const [n0, m0, n1, m1] = PIS.nado;
      let x = Math.max(n0 + 70, Math.min(n1 - 70, eu.x)); let y = Math.max(m0 + 50, Math.min(m1 - 70, eu.y));
      if (dy >= dx) y = eu.y < by0 ? m0 + 50 : m1 - 70; else x = eu.x < bx0 ? n0 + 110 : n1 - 110;
      return { d, x, y };
    }
    function pularBorda(b) {
      const s = [[Math.round(eu.x), Math.round(eu.y), b.x, b.y, 640, 74, 0]];
      parar(); mexi = true;
      pular(eu, s); enviar({ t: 'pulo', s });
    }
    function trampolim() {
      const T = PIS.trampolim;
      parar(); mexi = true;
      seguir([{ x: T.x, y: T.y }, { x: T.ponta, y: T.y }], 190, () => {
        const s = [[T.ponta, T.y, T.ponta, T.y, 340, 22, 0], [T.ponta, T.y, T.ponta, T.y, 400, 46, 0], [T.ponta, T.y, T.cai, T.y + 12, 1150, 230, 360]];
        pular(eu, s); enviar({ t: 'pulo', s });
      });
    }
    function descer() {
      const E = PIS.escada;
      parar(); mexi = true;
      seguir([{ x: E.x, y: E.fora }, { x: E.x, y: PIS.y0 + 12, agua: true }, { x: E.x, y: E.dentro }], 150, () => { eu.vista = 'frente'; });
    }
    function subir() {
      const E = PIS.escada;
      parar(); mexi = true;
      seguir([{ x: E.x, y: E.dentro }, { x: E.x, y: PIS.y0 + 12, agua: false }, { x: E.x, y: E.fora }], 150, () => { eu.vista = 'frente'; });
    }
    // ---------- o pulo (espaço): em qualquer lugar; na quadra de vôlei, segurar enche a barrinha (cheia: bem alto) ----------
    let impulso = 0;           // segurando o espaço na quadra: desde quando
    const podePular = () => eu.sentado < 0 && !eu.agua && !ocupado() && !eu.pulo;
    /** A barrinha do pulo (de 0 a 1): enche em pouco mais de meio segundo e fica cheia. */
    const forcaPulo = (agora) => Math.min(1, Math.max(0, agora - impulso - 100) / 520);
    /** Pula (f: de 0, um toque, a 1, a barrinha cheia) e conta para os outros. */
    function pularAgora(f) {
      if (!podePular()) return;
      eu.pulo = { t0: performance.now(), dur: Math.round(420 + 300 * f), alto: Math.round(38 + 82 * f), f };
      mexi = true;
      enviar({ t: 'salta', a: eu.pulo.alto, d: eu.pulo.dur });
      if (raiz) (f >= 0.95 ? som.mola : som.pulo)();
    }
    function saltaOutro(p, d) {
      const alto = Number(d.a); const dur = Number(d.d);
      if (!Number.isFinite(alto) || !Number.isFinite(dur) || p.agua || p.sentado >= 0 || p.salto || p.saltos) return;
      p.pulo = { t0: performance.now(), dur: Math.max(200, Math.min(1000, dur)), alto: Math.max(10, Math.min(140, alto)) };
    }
    /** A altura do pulo agora (0: no chão). */
    function alturaPulo(p, agora) {
      const s = p.pulo;
      if (!s) return 0;
      const t = (agora - s.t0) / s.dur;
      if (t >= 1 || p.salto || p.saltos || p.rota || p.sentado >= 0) { p.pulo = null; return 0; }
      return 4 * s.alto * t * (1 - t);
    }
    // ---------- a bola de vôlei (a quadra da cobertura: js/ambiente-quadra.js) ----------
    // Cada computador faz a mesma conta a partir do último lançamento. Pegar e jogar vão pela rede com um número (n):
    // vale o maior (empate: o menor sid). Fora das linhas, parada no chão ou caindo do prédio, ela volta sozinha para um banquinho.
    // Joga-se com o mouse: o clique rebate a bola que chega perto (no tempo certo) para onde a mira está; com a bola na
    // mão, segurar o botão enche a barrinha do saque (cheia: o mais rápido). Até 3 toques de cada lado; pulando, no 2º
    // ou no 3º toque, o golpe para o outro lado é um corte (mais rápido quanto mais alto o pulo).
    // Cada computador também conta os pontos (a mesma conta dá o mesmo ponto); quem joga manda o placar junto.
    const bola = QUA.nova();   // + t0 (quando foi lançada, aqui), k (quantos passos da conta já andou), lk (os toques do lançamento) e corte
    const placar = { e: 0, d: 0 };
    let vazioDesde = 0;        // a quadra ficou sem ninguém: desde quando (5 s depois o placar zera)
    let ponteiro = null;       // o mouse em cima da visão (x, y a partir do canto dela)
    let alvo = null;           // para onde a bola vai (no chão): onde o mouse mira, preso nas linhas na quadra
    let carga = 0;             // segurando o botão com a bola na mão: desde quando (a barrinha sobe e desce)
    let golpe = 0;             // clicou para rebater: até quando a bola que chegar perto é rebatida
    let pegouEm = 0;
    const queda = { l: null, x: 0, y: 0, fora: true };   // onde a bola no ar vai cair (a conta é feita uma vez por lançamento)
    const toque = { sid: '', h: 0, ate: 0 };              // o número ao lado da cabeça de quem tocou
    let bolaEl = null; let sombraEl = null; let miraEl = null; let caiEl = null; let toqueEl = null; let puloEl = null; let placarEl = null;
    let bolaVista = ''; let voleiVisto = null; let placarVisto = '';
    const minhaBola = () => bola.est === 'mao' && bola.dono === sid;
    const livreParaBola = () => !eu.item && eu.sentado < 0 && !eu.agua && !ocupado();
    const naQuadraAgora = () => QUA.naQuadra(eu.x, eu.y) && livreParaBola();
    const podePegar = () => !minhaBola() && livreParaBola() && QUA.distancia(bola, eu.x, eu.y) < QUA.ALCANCE;
    // (3 toques do mesmo lado e ela vai cair: desse lado ninguém rebate mais · quem acabou de bater espera um instante)
    const podeBater = () => livreParaBola() && QUA.alcanca(bola, eu.x, eu.y, eu.hp || 0) && !(bola.lado === QUA.lado(eu.x) && bola.toques >= 3) && !(bola.quem === sid && performance.now() - bola.t0 < 300);
    /** O toque de agora (do meu lado) e se ele é um corte: pulando, no 2º ou 3º toque, para o outro lado. */
    function meuToque(tx) {
      const meu = QUA.lado(eu.x); const mesmo = QUA.lado(tx) === meu;
      const h = minhaBola() ? 1 : bola.lado === meu ? bola.toques + 1 : 1;
      return { meu, mesmo, h, corte: !mesmo && h >= 2 && !minhaBola() && (eu.hp || 0) >= 16 };
    }
    /** A barrinha do saque: sobe e desce rápido enquanto segura o botão (de 0 a 1). */
    const barrinha = () => { const u = (Math.max(0, performance.now() - carga - 120) / 420) % 2; return u < 1 ? u : 2 - u; };
    const nToques = (v) => (Number.isInteger(v) && v >= 0 && v <= 3 ? v : 0);
    const nLado = (v) => (v === 'e' || v === 'd' ? v : '');
    function versao(de) { bola.n += 1; bola.quem = de; }
    /** Onde o mouse mira no chão (na quadra, preso nas linhas); sem mouse, o meio do outro lado. */
    function mira() {
      const linhas = QUA.naQuadra(eu.x, eu.y);
      const Q = QUA.QUADRA;
      if (ponteiro && camera) alvo = QUA.prender((ponteiro.x + camera.x) / escala, (ponteiro.y + camera.y) / escala, linhas);
      else alvo = alvo ? QUA.prender(alvo[0], alvo[1], linhas) : [eu.x < QUA.REDE.x ? (QUA.REDE.x + Q.x1) / 2 : (Q.x0 + QUA.REDE.x) / 2, (Q.y0 + Q.y1) / 2];
      return alvo;
    }
    function apontar(e) { const v = e.currentTarget; const r = v.getBoundingClientRect(); ponteiro = { x: e.clientX - r.left - v.clientLeft, y: e.clientY - r.top - v.clientTop }; }
    function pegarBola() {
      if (!podePegar()) return;
      QUA.segurar(bola, sid); versao(sid);
      enviar({ t: 'bola', a: 'pega', n: bola.n });
      carga = 0; golpe = 0; pegouEm = performance.now(); mexi = true;
      som.pulo();
    }
    /** Lança (l) e conta para os outros: k e ld (quantos toques e de que lado), h (o número ao lado da cabeça),
        v (o lado de quem bateu: vale ponto; '' quando ela só cai da mão) e c (foi um corte). Vai junto o placar. */
    function lancarBola(l, { k = 0, ld = '', h = 0, v = '', c = false } = {}) {
      QUA.lancar(bola, l, v, c); bola.toques = k; bola.lado = ld; bola.lk = [k, ld]; bola.t0 = performance.now(); bola.k = 0; versao(sid);
      enviar({ t: 'bola', a: 'joga', n: bola.n, b: l, k, ld, h, v, c: c ? 1 : 0, p: [placar.e, placar.d] });
      carga = 0; golpe = 0;
      if (h) mostrarToque(sid, h);
    }
    /** Só deixa a bola cair da mão. */
    function soltarBola() { if (minhaBola()) lancarBola(QUA.solta(eu.x + (eu.vista === 'esquerda' ? -14 : 14), eu.y + 2, 60 + (eu.hp || 0))); }
    /** O saque (com a bola na mão): p é a barrinha (num clique só, 0: vai devagar). Para o próprio lado, sobe para mais um toque. */
    function sacar(p) {
      if (!minhaBola()) return;
      const [tx, ty] = mira();
      const [x, y, z] = QUA.mao(eu.x, eu.y, tx, ty);
      const { meu, mesmo } = meuToque(tx);
      const l = QUA.golpe(x, y, z + (eu.hp || 0), tx, ty, mesmo ? QUA.LEVANTA : QUA.tempoSaque(p));
      if (mesmo) lancarBola(l, { k: 1, ld: meu, h: 1, v: meu }); else lancarBola(l, { ld: QUA.lado(tx), v: meu });
      bater(eu, l[3], l[4]); som.baque();
    }
    /** Rebate a bola que chegou: para o outro lado (pulando, no 2º ou 3º toque, é um corte), ou para o próprio (até o 2º toque; no 3º ela cai). */
    function rebater() {
      const [tx, ty] = mira();
      const { meu, mesmo, h, corte } = meuToque(tx);
      if (mesmo && h >= 3) lancarBola(QUA.solta(bola.x, bola.y, bola.z), { k: 3, ld: meu, h: 3, v: meu });
      else if (mesmo) lancarBola(QUA.golpe(bola.x, bola.y, bola.z, tx, ty, QUA.LEVANTA), { k: h, ld: meu, h, v: meu });
      else lancarBola(QUA.golpe(bola.x, bola.y, bola.z, tx, ty, corte ? QUA.tempoCorte(eu.pulo?.f || 0) : QUA.tempoGolpe(bola.x, bola.y, tx, ty), corte), { ld: QUA.lado(tx), h, v: meu, c: corte });
      bater(eu, tx - eu.x, ty - eu.y); som.baque();
      if (corte) som.pulo2();
    }
    /** O botão do mouse na visão: com a bola na mão, segurar enche a barrinha e soltar saca; sem ela, rebate a bola que chegar perto. */
    function clicar(e, solto) {
      if (e.button !== 0) return;
      if (solto) { if (carga) { const p = performance.now() - carga < 170 ? 0 : barrinha(); carga = 0; sacar(p); } return; }
      if (!raiz || e.target.closest('button, input, .sal-roda') || !QUA.perto(eu.x, eu.y) || !livreParaBola()) return;
      apontar(e);
      e.preventDefault();
      if (document.activeElement?.matches?.('input, textarea')) document.activeElement.blur();
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* sem captura, o soltar ainda chega aqui */ }
      if (minhaBola()) { carga = performance.now(); return; }
      golpe = performance.now() + 280;
      if (podeBater()) rebater();
      else { const [tx, ty] = mira(); bater(eu, tx - eu.x, ty - eu.y); }
    }
    /** Quem bateu vira para onde a bola foi e dá um pulinho. */
    function bater(p, dx, dy) {
      if (dx || dy) p.vista = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'direita' : 'esquerda') : (dy > 0 ? 'frente' : 'costas');
      const f = figuras.get(p.sid);
      if (!f) return;
      f.corpo.classList.remove('bate'); void f.corpo.offsetWidth; f.corpo.classList.add('bate');
    }
    /** O número de toques ao lado da cabeça de quem tocou. */
    function mostrarToque(k, h) {
      Object.assign(toque, { sid: k, h, ate: performance.now() + 1700 });
      if (!toqueEl) return;
      toqueEl.firstChild.textContent = h;
      toqueEl.classList.remove('pop'); void toqueEl.offsetWidth; toqueEl.classList.add('pop');
    }
    /** Para quem acabou de chegar: onde está a bola (o lançamento e há quanto tempo). */
    function contarBola(para) {
      if (bola.n) enviar({ t: 'bola', a: 'conta', para, n: bola.n, q: bola.quem, s: bola.est, d: bola.dono, b: bola.lanc, k: bola.lk?.[0] || 0, ld: bola.lk?.[1] || '', v: bola.v || '', c: bola.corte ? 1 : 0, bc: bola.banco || '', p: [placar.e, placar.d], e: Math.round(performance.now() - (bola.t0 || 0)) });
    }
    /** O placar que chegou de fora (nada passa sem conferir). */
    function receberPlacar(v) { if (Array.isArray(v) && v.length === 2 && v.every((x) => Number.isInteger(x) && x >= 0 && x < 1000)) { placar.e = v[0]; placar.d = v[1]; } }
    function receberBola(p, d, de) {
      const n = Number(d.n);
      if (!Number.isInteger(n) || n < 1) return;
      if (d.a === 'conta') {
        if (d.para !== sid || n <= bola.n) return;
        const l = QUA.limpo(d.b);
        if (d.s === 'mao') QUA.segurar(bola, texto(d.d, 40));
        else if (['voa', 'chao', 'cai'].includes(d.s) && l) {
          QUA.lancar(bola, l, nLado(d.v), d.c === 1); bola.toques = nToques(d.k); bola.lado = nLado(d.ld); bola.lk = [bola.toques, bola.lado];
          // já anda até agora: o ponto que ela já fez está no placar de quem contou
          const e = Math.max(0, Math.min(600000, Number(d.e) || 0)); const passos = Math.floor(e / (QUA.PASSO * 1000));
          bola.t0 = performance.now() - e; QUA.avancar(bola, passos); bola.k = passos;
          if (bola.ponto) bola.contou = true;
        } else QUA.noBanco(bola, nLado(d.bc));
        bola.n = n; bola.quem = texto(d.q, 40);
        receberPlacar(d.p);
        return;
      }
      if (n < bola.n || (n === bola.n && !(de < bola.quem))) return;   // vale o maior número (empate: o menor sid)
      if (d.a === 'pega') QUA.segurar(bola, de);
      else if (d.a === 'joga') {
        const l = QUA.limpo(d.b);
        if (!l) return;
        QUA.lancar(bola, l, nLado(d.v), d.c === 1); bola.toques = nToques(d.k); bola.lado = nLado(d.ld); bola.lk = [bola.toques, bola.lado]; bola.t0 = performance.now(); bola.k = 0;
        if (l[3] || l[4]) bater(p, l[3], l[4]);
        if (nToques(d.h)) mostrarToque(de, nToques(d.h));
        receberPlacar(d.p);
      } else return;
      carga = 0; golpe = 0;
      bola.n = n; bola.quem = de;
    }
    /** A cada quadro: anda a conta, rebate (se clicou e a bola chegou), desenha a bola, a sombra, onde ela vai cair, a mira e os toques. */
    function pintarBola(agora) {
      if (bola.est === 'voa' || bola.est === 'chao' || bola.est === 'cai') {
        const alvoN = Math.floor((agora - bola.t0) / (QUA.PASSO * 1000));
        if (alvoN > bola.k) { QUA.avancar(bola, Math.min(alvoN - bola.k, 40000)); bola.k = alvoN; }
      }
      if (bola.ponto && !bola.contou) { bola.contou = true; marcar(bola.ponto); }
      // na mão de quem não está mais aqui: volta para o banquinho
      if (bola.est === 'mao' && bola.dono !== sid) { const q = gente.get(bola.dono); if (q && !q.fora) bola.sem = 0; else if (!bola.sem) bola.sem = agora; else if (agora - bola.sem > 4000) QUA.noBanco(bola, QUA.lado(q ? q.x : bola.x)); }
      if (minhaBola()) {
        if (!QUA.perto(eu.x, eu.y) || !livreParaBola() || (!carga && agora - pegouEm > 30000)) soltarBola();   // saiu da quadra com ela (ou ficou muito tempo sem sacar): cai da mão
      } else if (golpe) {
        if (agora > golpe) golpe = 0;
        else if (podeBater()) rebater();
      }
      if (!bolaEl) {
        sombraEl = document.createElement('div'); sombraEl.className = 'amb-bola-sombra';
        caiEl = document.createElement('div'); caiEl.className = 'amb-bola-cai'; caiEl.hidden = true;
        bolaEl = document.createElement('div'); bolaEl.className = 'amb-bola';
        bolaEl.innerHTML = `<svg viewBox="0 0 44 44" aria-hidden="true">${QUA.SVG_BOLA}</svg>`;
        miraEl = document.createElement('div'); miraEl.className = 'amb-mira'; miraEl.hidden = true;
        miraEl.style.cssText = `left:${QUA.X0}px;top:${QUA.Y0}px`;
        miraEl.innerHTML = `<svg viewBox="0 0 ${QUA.W} ${QUA.H}" width="${QUA.W}" height="${QUA.H}" aria-hidden="true"><path class="amb-mira-arco"/><g class="amb-mira-alvo"><ellipse rx="27" ry="12"/><path d="M-9 0H9M0-5V5"/></g><g class="amb-mira-forca"><rect width="16" height="86" rx="6" fill="#2D3227"/><rect class="cheio" x="4" width="8" rx="3"/></g></svg>`;
        toqueEl = document.createElement('div'); toqueEl.className = 'amb-toque'; toqueEl.hidden = true; toqueEl.innerHTML = '<b></b>';
        puloEl = document.createElement('div'); puloEl.className = 'amb-pulo-forca'; puloEl.hidden = true; puloEl.innerHTML = '<i></i>';
        const P = QUA.PLACAR;
        placarEl = document.createElement('div'); placarEl.className = 'amb-placar';
        placarEl.style.cssText = `left:${P.x - P.w / 2}px;top:${P.y0}px;width:${P.w}px;height:${P.y1 - P.y0}px;z-index:${P.z}`;
        mundo.append(placarEl, caiEl, sombraEl, bolaEl, miraEl, toqueEl, puloEl);
        bolaVista = ''; queda.l = null; placarVisto = '';
        if (toque.h) toqueEl.firstChild.textContent = toque.h;
      }
      const solta = bola.est !== 'mao';
      bolaEl.hidden = !solta; sombraEl.hidden = !solta || bola.est === 'cai' || bola.est === 'suporte';
      if (solta) {
        bolaEl.style.transform = `translate(${bola.x.toFixed(1)}px, ${(bola.y - bola.z).toFixed(1)}px)`;
        bolaEl.style.zIndex = Math.round(bola.y) + 1;
        bolaEl.firstChild.style.transform = `rotate(${Math.round(bola.x * 2.4 + bola.y * 1.3) % 360}deg)`;   // gira conforme anda
        if (!sombraEl.hidden) { const k = Math.max(0.3, 1 - bola.z / 380); sombraEl.style.transform = `translate(${bola.x.toFixed(1)}px, ${bola.y.toFixed(1)}px) scale(${k.toFixed(2)})`; sombraEl.style.opacity = k.toFixed(2); }
      }
      bolaEl.classList.toggle('corte', !!bola.corte && bola.est === 'voa' && !bola.pousou);
      // voltou para o banquinho de um lado sem ninguém (e do outro tem gente): vai para o banquinho do outro lado
      if (bola.est === 'suporte' && bolaVista && bolaVista !== 'suporte') { const t = times(); const o = QUA.outro(bola.banco); if (!t[bola.banco].length && t[o].length) QUA.noBanco(bola, o); }
      if (bolaVista !== bola.est) {   // some caindo do prédio; volta para o banquinho com um pulinho
        bolaEl.classList.toggle('some', bola.est === 'cai');
        if (bola.est === 'suporte' && bolaVista && bolaVista !== 'mao') { bolaEl.classList.remove('nasce'); void bolaEl.offsetWidth; bolaEl.classList.add('nasce'); }
        bolaVista = bola.est;
      }
      // onde ela vai cair (no ar, antes de tocar o chão)
      if (queda.l !== bola.lanc) { queda.l = bola.lanc; if (bola.lanc) Object.assign(queda, QUA.prever(bola.lanc, bola.corte)); }
      const vaiCair = bola.est === 'voa' && !bola.pousou && !queda.fora;
      if (caiEl.hidden === vaiCair) caiEl.hidden = !vaiCair;
      if (vaiCair) caiEl.style.transform = `translate(${queda.x.toFixed(1)}px, ${queda.y.toFixed(1)}px)`;
      // na quadra o mouse vira a mira (e some: fica só a mira, presa nas linhas)
      const linhas = naQuadraAgora();
      if (linhas !== voleiVisto) { voleiVisto = linhas; raiz.querySelector('.sal-visao').classList.toggle('volei', linhas); }
      pintarMira(!!ponteiro && (linhas || minhaBola()), agora);
      // os toques
      const tq = toque.h && agora < toque.ate ? (toque.sid === sid ? eu : gente.get(toque.sid)) : null;
      if (toqueEl.hidden === !!tq) toqueEl.hidden = !tq;
      if (tq) toqueEl.style.transform = `translate(${(tq.x + 50).toFixed(1)}px, ${(tq.y - 92 - (tq.hp || 0)).toFixed(1)}px)`;
      // a barrinha do pulo (segurando o espaço na quadra)
      const enche = !!impulso && agora - impulso > 100;
      if (puloEl.hidden === enche) puloEl.hidden = !enche;
      if (enche) {
        const f = forcaPulo(agora);
        puloEl.style.transform = `translate(${(eu.x - 56).toFixed(1)}px, ${(eu.y - 18).toFixed(1)}px)`;
        puloEl.firstChild.style.height = `${Math.round(4 + 74 * f)}px`;
        puloEl.classList.toggle('cheia', f >= 0.95);
      }
      pintarPlacar(agora);
    }
    // ---------- o placar (pendurado no alambrado, em cima da rede) ----------
    /** Quem está na quadra agora, de cada lado. */
    function times() {
      const t = { e: [], d: [] };
      [eu, ...naTela()].forEach((p) => { if (p.sentado < 0 && QUA.naQuadra(p.x, p.y)) t[QUA.lado(p.x)].push(p); });
      return t;
    }
    /** Um ponto para o lado ld (o número pula; quem está na quadra ouve). */
    function marcar(ld) {
      placar[ld] = Math.min(999, placar[ld] + 1);
      placarVisto = '';
      if (placarEl) placarEl.dataset.pop = ld;
      if (raiz && QUA.naQuadra(eu.x, eu.y)) (QUA.lado(eu.x) === ld ? som.moeda : som.ponto)();
    }
    function pintarPlacar(agora) {
      const t = times();
      // a quadra ficou vazia: depois de 5 s o placar zera (começa a contar de novo quando alguém pisar nela)
      if (t.e.length || t.d.length) vazioDesde = 0;
      else if (!vazioDesde) vazioDesde = agora;
      else if (agora - vazioDesde > 5000 && (placar.e || placar.d)) { placar.e = 0; placar.d = 0; }
      const visto = `${placar.e}:${placar.d}|${t.e.map((p) => p.sid).join(',')}|${t.d.map((p) => p.sid).join(',')}`;
      if (visto === placarVisto) return;
      placarVisto = visto;
      const pop = placarEl.dataset.pop || ''; delete placarEl.dataset.pop;
      const rostos = (l) => l.slice(0, 4).map((p) => `<i class="${p === eu ? 'eu' : ''}">${dep.avatar(p === eu ? dep.eu() : p)}</i>`).join('') + (l.length > 4 ? `<em>+${l.length - 4}</em>` : '');
      placarEl.innerHTML = ['e', 'd'].map((k) => `<div class="amb-placar-lado ${k}"><b class="${pop === k ? 'pop' : ''}">${placar[k]}</b><span>${rostos(t[k])}</span></div>`).join('');
    }
    /** A mira: onde a bola vai cair (no próprio lado, azul: sobe para mais um toque; no 3º, vermelha: cai). Segurando o botão
        com a bola na mão, o caminho dela e a barrinha. */
    function pintarMira(mostrar, agora) {
      if (miraEl.hidden === mostrar) miraEl.hidden = !mostrar;
      if (!mostrar) return;
      const X = QUA.X0; const Y = QUA.Y0;
      const s = miraEl.firstChild;
      const arco = s.querySelector('.amb-mira-arco'); const alvoEl = s.querySelector('.amb-mira-alvo'); const barra = s.querySelector('.amb-mira-forca');
      const [tx, ty] = mira();
      const { mesmo, h, corte } = meuToque(tx);
      alvoEl.setAttribute('transform', `translate(${(tx - X).toFixed(1)} ${(ty - Y).toFixed(1)})`);
      alvoEl.classList.toggle('proprio', mesmo && h < 3); alvoEl.classList.toggle('fora', mesmo && h >= 3); alvoEl.classList.toggle('corte', corte);
      const segura = minhaBola() && carga && agora - carga > 120;
      arco.style.display = barra.style.display = segura ? '' : 'none';
      if (!segura) return;
      const p = barrinha();
      const [x, y, z] = QUA.mao(eu.x, eu.y, tx, ty);
      const r = QUA.prever(QUA.golpe(x, y, z + (eu.hp || 0), tx, ty, mesmo ? QUA.LEVANTA : QUA.tempoSaque(p)));
      arco.setAttribute('d', r.pts.map(([a, b, c], i) => `${i ? 'L' : 'M'}${(a - X).toFixed(1)} ${(b - c - QUA.R - Y).toFixed(1)}`).join(''));
      barra.setAttribute('transform', `translate(${(eu.x - X + 50).toFixed(1)} ${(eu.y - Y - 104 - (eu.hp || 0)).toFixed(1)})`);
      barra.classList.toggle('cheia', p >= 0.95);
      const cheio = barra.querySelector('.cheio'); const alto = Math.max(2, 78 * p);
      cheio.setAttribute('y', (82 - alto).toFixed(1)); cheio.setAttribute('height', alto.toFixed(1));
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
      const fixo = l && !l.anda ? l : null;   // no box ele anda (a posição é a dele)
      const x = fixo ? l.x : p.x + (p.ex || 0); const y = fixo ? l.y : p.y + (p.ey || 0);
      const anda = !fixo && (p.dx || p.dy);
      const ar = p.ar; const hp = fixo ? 0 : p.hp || 0; const h = (ar?.h || 0) + hp; const nada = !!p.agua && !ar && !l;
      f.corpo.style.transform = `translate(${x}px, ${y - h}px)`;
      // no pulo a sombra fica no chão (e diminui lá embaixo)
      if (!!f.pula !== hp > 0) { f.pula = hp > 0; f.corpo.classList.toggle('pula', f.pula); }
      if (hp > 0) { f.corpo.style.setProperty('--h', `${hp.toFixed(1)}px`); f.corpo.style.setProperty('--k', Math.max(0.45, 1 - hp / 160).toFixed(2)); }
      f.corpo.style.zIndex = Math.round(fixo ? l.z : y);
      if (p.prato && !l?.mesa) {   // levantou antes de acabar de comer
        if (p.fala?.prato === p.prato) { p.fala = null; f.fala.hidden = true; }
        p.prato.remove(); p.prato = null;
      }
      const senta = !!l && !l.empe;   // no chuveiro ele fica em pé
      f.corpo.classList.toggle('sentado', senta);
      f.corpo.classList.toggle('no-banho', !!l?.banho);
      f.corpo.classList.toggle('na-agua', nada);
      f.corpo.classList.toggle('no-ar', !!ar);
      const giro = Math.round(ar?.g || 0);
      if ((f.giro || 0) !== giro) { f.giro = giro; f.dentro.style.transform = giro ? `rotate(${giro}deg)` : ''; f.dentro.style.transformOrigin = giro ? '50% 58%' : ''; }
      f.corpo.classList.toggle('digita', l?.pc >= 0 || !!l?.modulo);
      const humor = p.humor && performance.now() < p.humor.ate ? p.humor.nome : '';
      const sono = anda || p.jogo ? 0 : p.sono || 0;
      let vista = vistaDe(p, fixo);
      if (vista === 'costas' && !anda && (humor || sono)) vista = p.vista = 'frente';   // de costas ninguém vê a cara dele
      vestir(f, { vista, anda: !!anda, sentado: senta, afk: sono > 0, humor: humor || ['feliz', 'sonolento', 'dormindo'][sono] });
      banho(f, !!l?.banho);
      const st = statusDe(p, l);
      if (f.st !== st) { f.st = st; f.status.textContent = st; f.status.hidden = !st; }
      f.rotulo.style.transform = `translate(${x}px, ${y - h - TAM - 2 + (nada ? 20 : 0)}px)`;
      f.rotulo.style.zIndex = 5000 + Math.round(y);
      f.corpo.classList.toggle('jogando', !!p.jogo);
      const naMao = p.item || (bola.est === 'mao' && bola.dono === p.sid ? 'bola' : '');
      if ((f.item || '') !== naMao) { f.item = naMao; const c = comida(p.item); f.bot.segurar(naMao === 'bola' ? `<g class="amb-na-mao">${QUA.SVG_BOLA}</g>` : c ? `<g class="amb-na-mao">${c.svg}</g>` : ''); }
      if (p.fala?.item && p.fala.item !== p.item) { p.fala = null; f.fala.hidden = true; }
      if (!p.fala && p.item) p.fala = { txt: comida(p.item).emoji, ate: Infinity, novo: true, item: p.item };   // com o lanche na mão, o emoji fica em cima da cabeça
      if (p.fala?.novo) { p.fala.novo = false; f.fala.textContent = p.fala.txt; f.fala.classList.toggle('grande', SO_EMOJI.test(p.fala.txt)); f.fala.hidden = false; f.fala.style.animation = 'none'; void f.fala.offsetWidth; f.fala.style.animation = ''; }
      if (p.fala && performance.now() > p.fala.ate) { p.fala = null; f.fala.hidden = true; }
    }

    // ---------- interagir ----------
    function acharPerto() {
      if (eu.rota || eu.salto || eu.saltos) return null;
      if (cabine) {
        if (cabine.fase !== 'dentro') return null;
        const e = AND.ELEVADORES[cabine.id]; const i = AND.ANDARES.findIndex((a) => a.id === cabine.id);
        const sobe = AND.ANDARES[i - 1]; const desce = AND.ANDARES[i + 1];
        return { tipo: 'cabine', id: cabine.id, x: e.x, y: e.base - 252, so: true, html: `${sobe ? `<kbd>${icone('seta-cima')}</kbd> ${esc(sobe.nome)}` : ''}${desce ? `<kbd>${icone('seta-baixo')}</kbd> ${esc(desce.nome)}` : ''}<kbd>E</kbd> Sair` };
      }
      if (minhaBola()) return null;   // com a bola na mão o mouse saca (o E deixa ela cair)
      if (eu.agua) {
        const E = PIS.escada;
        return Math.hypot(eu.x - E.x, eu.y - E.dentro) < 90 ? { tipo: 'subir', id: 'piscina', x: E.x, y: E.dentro - TAM - 56, rotulo: 'Subir' } : null;
      }
      const lugar = LUGARES[eu.sentado];
      const l0 = lugar && !lugar.anda ? lugar : eu;
      const st = eu.sentado >= 0 ? 28 : 0;   // sentado, tem o status em cima da cabeça: a dica sobe
      // sentado numa mesa da cozinha: o lanche vai para a mesa (e ele come ali)
      if (lugar?.mesa && eu.item && comida(eu.item)?.usar && !eu.prato) return { tipo: 'mesa', id: eu.item, x: lugar.x, y: lugar.y - TAM - 78 - st, rotulo: 'Colocar na mesa' };
      const lanche = eu.item && podeComer(eu.item) ? { tipo: 'consumir', id: eu.item, x: l0.x, y: l0.y - TAM - 142 - st, rotulo: comida(eu.item).usar } : null;
      if (lanche && eu.sentado >= 0) return lanche;
      if (eu.sentado >= 0 && LUGARES[eu.sentado].pc >= 0) { const l = LUGARES[eu.sentado]; return { tipo: 'pc', id: l.pc, x: l.x, y: l.y - TAM - 76 - st, rotulo: 'Usar computador' }; }
      if (eu.sentado >= 0 && LUGARES[eu.sentado].modulo) { const l = LUGARES[eu.sentado]; return { tipo: 'modulo', id: l.modulo, nome: l.rotulo, x: l.x, y: l.y - TAM - 76 - st, rotulo: 'Usar computador' }; }
      if (eu.sentado >= 0) return { tipo: 'levantar', x: l0.x, y: l0.y - TAM - 78 - st, rotulo: lugar.sair || 'Levantar' };
      const opcoes = MAQUINAS.map((m) => ({ tipo: 'jogo', id: m.id, dist: pertoDaMaquina(m, eu.x, eu.y), raio: m.lado ? 92 : 100, x: m.x + (m.lado ? 14 : 0), y: m.y - 282, rotulo: jogos.find((j) => j.id === m.id).nome }));
      opcoes.push({ tipo: 'ranking', dist: Math.hypot(eu.x - RANKING.x, eu.y - RANKING.y), raio: 120, x: RANKING.x, y: 34, rotulo: 'Ranking' });
      // com algo na mão não pega outra coisa; a lixeira só aparece com algo na mão (a dica sobe acima do balão do item)
      PONTOS.forEach((p) => { if (eu.item ? p.tipo !== 'pegar' : p.tipo !== 'lixo') opcoes.push({ tipo: p.tipo, id: p.id, dist: Math.hypot(Math.max(0, Math.abs(eu.x - p.x) - (p.larg || 0)), eu.y - p.y), raio: p.raio, x: p.x, y: p.tipo === 'lixo' ? Math.min(p.topo, eu.y - TAM - 142) : p.topo, rotulo: p.rotulo }); });
      const ocupados = new Set(naTela().map((p) => p.sentado));
      // alguém sentou no MEU computador: dá para puxar a pessoa da cadeira
      dep.mesas().forEach((m, i) => {
        const l = m?.id === meu.uid ? LUGARES.find((x) => x.pc === i) : null;
        const quem = l && naTela().find((o) => o.sentado === l.id);
        if (quem) opcoes.push({ tipo: 'puxar', id: l.id, alvo: quem.sid, dist: Math.hypot(eu.x - l.sx, eu.y - l.sy), raio: (l.raio || 74) + 12, x: l.x, y: l.y - TAM - 76, rotulo: 'Puxar da cadeira' });
      });
      LUGARES.forEach((l) => { if (!ocupados.has(l.id)) opcoes.push({ tipo: 'sentar', id: l.id, dist: Math.hypot(eu.x - l.sx, eu.y - l.sy), raio: l.raio || 74, x: l.x, y: l.y - (l.empe ? TAM + 40 : 74), rotulo: l.acao || 'Sentar' }); });
      // a porta do banheiro (não fecha em cima de ninguém)
      const P = COM.PORTA;
      if (!COM.naPorta(eu.x, eu.y, !portaAberta)) opcoes.push({ tipo: 'porta', id: portaAberta ? 'fechar' : 'abrir', dist: Math.hypot(eu.x - P.x, (eu.y - (P.y0 + P.y1) / 2) * 1.2), raio: 100, x: P.x, y: P.y0 - 132, rotulo: portaAberta ? 'Fechar porta' : 'Abrir porta' });
      // o micro-ondas: põe a marmita gelada; depois de 10 s, quem pôs tira quentinha
      const M = COM.MICRO; const dm = Math.hypot(Math.max(0, Math.abs(eu.x - M.x) - 30), eu.y - M.y);
      if (!micro && eu.item === 'marmitaFria') opcoes.push({ tipo: 'micro', id: 'por', dist: dm, raio: 72, x: M.x, y: M.topo, rotulo: 'Esquentar marmita' });
      else if (micro?.dono === sid && performance.now() >= micro.fim && !eu.item) opcoes.push({ tipo: 'micro', id: 'tirar', dist: dm, raio: 72, x: M.x, y: M.topo, rotulo: 'Pegar marmita' });
      // a fruteira: pega uma fruta; com uma fruta na mão, troca pela próxima
      const F = COM.FRUTEIRA;
      if (!eu.item || comida(eu.item)?.fruta) opcoes.push({ tipo: 'fruta', id: eu.item || 'pegar', dist: Math.hypot(Math.max(0, Math.abs(eu.x - F.x) - 44), eu.y - (F.y - 40)), raio: 80, x: F.x, y: Math.min(F.y - 196, eu.y - TAM - (eu.item ? 142 : 78)), rotulo: eu.item ? 'Trocar fruta' : 'Pegar fruta' });
      const g = gatoAgora;
      if (g && g.estado !== 'anda') opcoes.push({ tipo: 'gato', id: 'gato', dist: Math.hypot(eu.x - g.x, (eu.y - g.y) * 1.2), raio: 92, x: g.x, y: g.y - 96, rotulo: 'Carinho' });
      if (motos.get(sid)?.fase === 'parada' && !eu.item) opcoes.push({ tipo: 'moto', id: 'pedido', dist: Math.hypot(Math.max(0, Math.abs(eu.x - AND.MOTO.x) - 90), eu.y - AND.MOTO.y), raio: 96, x: AND.MOTO.x, y: AND.MOTO.y - 236, rotulo: 'Pegar pedido' });
      if (podePegar()) opcoes.push({ tipo: 'bola', id: 'pegar', dist: QUA.distancia(bola, eu.x, eu.y), raio: QUA.ALCANCE, x: bola.x, y: bola.y - bola.z - 96, rotulo: 'Pegar bola' });
      const b = bordaPerto();
      if (b) opcoes.push({ tipo: 'pular', id: 'borda', dist: b.d, raio: 47, x: eu.x, y: eu.y - TAM - 64, rotulo: 'Pular', alvo: b });
      return opcoes.filter((o) => o.dist < o.raio).sort((a, b2) => a.dist - b2.dist)[0] || lanche;
    }
    /** O pedido só se come na sala dos sofás (sentado no sofá ou num pufe, ou em pé perto da mesinha). */
    const naSala = () => (eu.sentado >= 0 ? eu.sentado <= 8 : Math.hypot(eu.x - MESINHA.x, eu.y - MESINHA.y) < 170);
    const naCozinha = () => eu.sentado >= 0 && !!LUGARES[eu.sentado].cozinha;
    const podeComer = (id) => { const c = comida(id); return !c?.usar ? false : c.so === 'sala' ? naSala() : c.so === 'cozinha' ? naCozinha() : true; };   // a marmita gelada não dá para comer
    /** A porta do banheiro abre (vira para dentro) ou fecha. */
    function trocarPorta(sim, daRede) {
      portaAberta = sim;
      mundo?.querySelector('.amb-porta-ban')?.classList.toggle('aberta', sim);
      if (!daRede) { enviar({ t: 'pban', a: sim ? 1 : 0 }); som.baque(); }
    }
    /** Onde está a mão de alguém (no mundo), para o lanche sair dali. */
    function maoNoMundo(f) {
      const r = f && [...f.bot.querySelectorAll('[data-item]')].map((g) => g.getBoundingClientRect()).find((q) => q.width > 0);
      if (!r || !mundo) return null;
      const m = mundo.getBoundingClientRect();
      return { x: (r.left + r.width / 2 - m.left) / escala, y: (r.top + r.height / 2 - m.top) / escala };
    }
    /** Sentado numa mesa da cozinha: o lanche sai da mão, pousa na mesa e ele come ali (os outros veem igual). */
    function porNaMesa(p, id) {
      const l = LUGARES[p.sentado]; const c = comida(id);
      const de = maoNoMundo(figuras.get(p.sid));
      p.item = '';   // o balão com o emoji do lanche some no desenhar (o item mudou)
      if (!l?.mesa || !c || !mundo) return;
      p.prato?.remove();
      const el = document.createElement('div');
      el.className = `amb-prato${c.bebida ? ' bebida' : ''}`;
      el.style.cssText = `left:${l.mesa.x - 22}px;top:${l.mesa.y - 44}px;z-index:${l.mesa.z}`;
      el.innerHTML = `<svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true">${c.svg}</svg><i></i><i></i><i></i>`;
      mundo.append(el);
      p.prato = el;
      p.humor = { nome: 'faminto', ate: performance.now() + 700 };
      const o = de || { x: l.x + 30, y: l.y - 52 };
      const dx = o.x - l.mesa.x; const dy = o.y - (l.mesa.y - 22);
      el.firstChild.animate([{ transform: `translate(${dx}px, ${dy}px) scale(.6)` }, { transform: `translate(${dx / 2}px, ${dy / 2 - 40}px) scale(.9) rotate(-12deg)`, offset: 0.55 }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.4, 0, .3, 1)' });
      setTimeout(() => { if (p.prato !== el) return; el.classList.add('come'); dizer(p, c.fala); if (p.fala) p.fala.prato = el; if (p === eu) som.baque(); }, 520);
      setTimeout(() => { if (p.prato !== el) return; el.remove(); p.prato = null; p.humor = { nome: 'alegre', ate: performance.now() + 2400 }; }, 520 + 4600);
    }
    /** Joga fora o que está na mão: o item voa até a lixeira, a tampa abre e fecha (os outros veem igual). */
    function jogarNoLixo(p, n, id) {
      const l = COM.LIXEIRAS[n]; const c = comida(id);
      const de = maoNoMundo(figuras.get(p.sid));
      p.item = '';   // o balão com o emoji some no desenhar (o item mudou)
      if (!l || !c || !mundo) return;
      const lata = mundo.querySelectorAll('.amb-lixo')[n];
      lata?.classList.add('abre');
      const el = document.createElement('div');
      el.className = 'amb-voa';
      el.style.cssText = `left:${l.x - 18}px;top:${l.y - 80}px;z-index:${l.y + 1}`;
      el.innerHTML = `<svg viewBox="0 0 44 44" width="36" height="36" aria-hidden="true">${c.svg}</svg>`;
      mundo.append(el);
      const o = de || { x: p.x + 30, y: p.y - 52 };
      const dx = o.x - l.x; const dy = o.y - (l.y - 62);
      el.animate([{ transform: `translate(${dx}px, ${dy}px) scale(.8)` }, { transform: `translate(${dx / 2}px, ${dy / 2 - 50}px) scale(.8) rotate(-120deg)`, offset: 0.55 }, { transform: 'translate(0, 24px) scale(.5) rotate(-220deg)', opacity: 0 }], { duration: 560, easing: 'ease-in', fill: 'forwards' });
      setTimeout(() => el.remove(), 580);
      setTimeout(() => { lata?.classList.remove('abre'); if (p === eu) som.baque(); }, 720);
    }
    /** O visor do micro-ondas: o tempo esquentando, 0:00 piscando quando fica pronto; parado, a hora. */
    function pintarMicro(agora) {
      const g = mundo.querySelector('.amb-micro');
      if (!g) return;
      const resta = micro ? Math.max(0, micro.fim - agora) : 0;
      const liga = !!micro && resta > 0; const pronto = !!micro && !resta;
      if (pronto && micro.dono === sid && !micro.avisou) { micro.avisou = true; dizer(eu, 'Ding! 🔔 A marmita tá quentinha!'); som.poder(); }
      const h = new Date();
      const txt = liga ? `0:${String(Math.ceil(resta / 1000)).padStart(2, '0')}` : pronto ? '0:00' : `${String(h.getHours()).padStart(2, '0')}:${String(h.getMinutes()).padStart(2, '0')}`;
      g.classList.toggle('liga', liga); g.classList.toggle('pronto', pronto);
      const t = g.querySelector('.amb-micro-tempo');
      if (t.textContent !== txt) t.textContent = txt;
    }
    function interagir() {
      const p = perto;
      if (!p || p.tipo === 'cabine') return;
      mexi = true;
      if (p.tipo === 'pc') { parar(); dep.aoComputador(p.id); return; }
      if (p.tipo === 'pegar') { eu.item = p.id; eu.fala = null; som.pulo(); avisar(); return; }
      if (p.tipo === 'mesa') { const id = eu.item; porNaMesa(eu, id); enviar({ t: 'mesa', a: id }); avisar(); window.HelpyHumor?.mudar(4, 'comer'); return; }
      if (p.tipo === 'porta') { trocarPorta(!portaAberta); return; }
      if (p.tipo === 'fruta') { const F = COM.FRUTAS; const i = F.indexOf(eu.item); eu.item = i >= 0 ? F[(i + 1) % F.length] : F[Math.floor(Math.random() * F.length)]; eu.fala = null; som.pulo(); avisar(); return; }
      if (p.tipo === 'micro') {
        if (p.id === 'por') { eu.item = ''; micro = { dono: sid, fim: performance.now() + 10000 }; enviar({ t: 'micro', a: 1, f: 10000 }); som.pulo(); }
        else { micro = null; eu.item = 'marmita'; eu.fala = null; enviar({ t: 'micro', a: 0 }); som.pulo(); }
        avisar(); return;
      }
      if (p.tipo === 'lixo') { const id = eu.item; jogarNoLixo(eu, p.id, id); enviar({ t: 'lixo', a: p.id, i: id }); avisar(); return; }
      if (p.tipo === 'consumir') { eu.item = ''; dizer(eu, comida(p.id).fala); enviar({ t: 'acao', a: p.id }); som.baque(); window.HelpyHumor?.mudar(4, 'comer'); return; }
      if (p.tipo === 'modulo') { parar(); dep.aoModulo(p.id, p.nome || p.rotulo); return; }
      if (p.tipo === 'agua') { parar(); dep.aoAgua(); return; }
      if (p.tipo === 'elevador') { entrarElevador(p.id); return; }
      if (p.tipo === 'escada') { descer(); return; }
      if (p.tipo === 'subir') { subir(); return; }
      if (p.tipo === 'trampolim') { trampolim(); return; }
      if (p.tipo === 'pular') { pularBorda(p.alvo); return; }
      if (p.tipo === 'bola') { pegarBola(); return; }
      if (p.tipo === 'gato') { afagar(eu); enviar({ t: 'gato' }); window.HelpyHumor?.mudar(4, 'gato'); return; }
      if (p.tipo === 'telefone') { ligar(); return; }
      if (p.tipo === 'puxar') { const o = gente.get(p.alvo); if (o && !o.fora && o.sentado === p.id) { enviar({ t: 'puxa', para: o.sid, lugar: p.id }); tirarDaCadeira(o, p.id); som.pulo(); } return; }
      if (p.tipo === 'moto') { pegarPedido(); return; }
      if (p.tipo === 'levantar') { const l = LUGARES[eu.sentado]; eu.sentado = -1; eu.x = l.sx; eu.y = l.sy; avisar(); }
      else if (p.tipo === 'sentar') { eu.sentado = p.id; eu.dx = 0; eu.dy = 0; Object.assign(eu, ondeFica(LUGARES[p.id])); teclas.clear(); som.baque(); avisar(); }
      else if (p.tipo === 'jogo') { parar(); dep.aoMaquina(p.id); } else if (p.tipo === 'ranking') { parar(); dep.aoRanking(); }
    }

    // ---------- puxar da cadeira: só o dono do computador, e só quando tem alguém sentado nela ----------
    function tirarDaCadeira(p, lugar) {
      const l = LUGARES[lugar];
      const lado = [[96, 0], [-96, 0], [0, 56], [140, 30]].map(([dx, dy]) => ({ x: l.sx + dx, y: l.sy + dy })).find((q) => livre(q.x, q.y)) || { x: l.sx, y: l.sy };
      Object.assign(p, { sentado: -1, x: lado.x, y: lado.y, dx: 0, dy: 0 });
      if (p !== eu) { p.ex = l.x - lado.x; p.ey = l.y - lado.y; }   // os outros saem deslizando da cadeira
      p.humor = { nome: 'surpreso', ate: performance.now() + 2600 };
      dizer(p, 'Opa! 😳');
    }
    function puxado(p, d) {
      const l = LUGARES[d.lugar];
      if (d.para !== sid || !l || l.pc === undefined || eu.sentado !== d.lugar) return;
      if (!p.uid || dep.mesas()[l.pc]?.id !== p.uid) return;   // só o dono do computador puxa
      tirarDaCadeira(eu, d.lugar);
      avisar(); enviar({ t: 'emote', e: EMOTES.findIndex((x) => x.humor === 'surpreso') });
    }

    // ---------- o elevador: entra, seta para cima sobe, seta para baixo desce (um andar por vez) ----------
    function abrirPorta(id, sim, daRede) {
      mundo?.querySelector(`.amb-ele-${id}`)?.classList.toggle('aberto', sim);
      if (!daRede) enviar({ t: 'porta', id, a: sim ? 1 : 0 });
    }
    function entrarElevador(id) {
      const e = AND.ELEVADORES[id];
      if (!e) return;
      parar(); mexi = true;
      cabine = { id, fase: 'entra' };
      abrirPorta(id, true); som.pulo();
      seguir([{ x: e.x, y: e.porta }, { x: e.x, y: e.dentro }], 230, () => { if (!cabine) return; cabine.fase = 'dentro'; eu.vista = 'frente'; });
    }
    function sairElevador() {
      if (!cabine) return;
      const { id } = cabine; const e = AND.ELEVADORES[id];
      cabine.fase = 'sai';
      abrirPorta(id, true);
      seguir([{ x: e.x, y: e.porta }], 230, () => { abrirPorta(id, false); cabine = null; });
    }
    function viajar(passo) {
      const para = AND.ANDARES[AND.ANDARES.findIndex((a) => a.id === cabine?.id) + passo];
      if (!para || !raiz) return;
      const de = cabine.id;
      cabine.fase = 'viaja';
      abrirPorta(de, false); som.pulo();
      const v = raiz.querySelector('.sal-visao');
      setTimeout(() => v?.classList.add('sal-viaja'), 450);
      setTimeout(() => {
        v?.classList.remove('sal-viaja');
        if (!cabine) return;
        const b = AND.ELEVADORES[para.id];
        cabine.id = para.id;
        eu.x = b.x; eu.y = b.dentro; eu.vista = 'frente'; camera = null;
        avisar();
        setTimeout(() => { if (cabine?.id !== para.id) return; abrirPorta(para.id, true); som.poder(); setTimeout(sairElevador, 420); }, 380);
      }, 1100);
    }
    /** Esc: sai do elevador (e não fecha o ambiente enquanto o Helpy anda sozinho). */
    function fecharPainel() {
      if (cabine?.fase === 'dentro') { sairElevador(); return true; }
      return ocupado();
    }

    // ---------- o gato ----------
    function pintarGato(agora) {
      const g = gatoDe().em(Date.now());
      gatoAgora = g;
      const estado = agora < carinho ? 'carinho' : g.estado;
      if (!gatoEl) { gatoEl = document.createElement('div'); gatoEl.className = 'amb-gato'; mundo.append(gatoEl); gatoVisto = ''; }
      if (gatoVisto !== estado) { gatoVisto = estado; gatoEl.innerHTML = `<div class="amb-gato-in">${GATO.svg(estado)}</div>`; }
      gatoEl.classList.toggle('esquerda', g.vista === 'esquerda');
      gatoEl.style.transform = `translate(${g.x}px, ${g.y}px)`;
      gatoEl.style.zIndex = Math.round(g.y);
    }
    const CORACAO = '<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 20.5C5 15 2 11.5 2 7.5A4.8 4.8 0 0 1 12 5a4.8 4.8 0 0 1 10 2.5c0 4-3 7.5-10 13z" fill="#E5645E" stroke="#23291B" stroke-width="2.2" stroke-linejoin="round"/></svg>';
    function afagar(p) {
      const g = gatoAgora;
      if (!g || g.estado === 'anda') return;
      carinho = performance.now() + 2600;
      p.humor = { nome: 'apaixonado', ate: performance.now() + 2600 };
      if (!mundo) return;
      const c = document.createElement('div');
      c.className = 'amb-coracoes';
      c.style.transform = `translate(${g.x}px, ${g.y - 40}px)`;
      c.innerHTML = CORACAO.repeat(3);
      mundo.append(c);
      setTimeout(() => c.remove(), 2200);
      som.ponto();
    }

    // ---------- o telefone e o entregador ----------
    function ligar() {
      if (pedido || motos.has(sid) || eu.item === 'pedido') { dizer(eu, 'Já pedi! Agora é só esperar o entregador 🛵'); return; }
      pedido = { chega: Date.now() + 60000 };
      dizer(eu, '📞 Alô? Manda uma pizza aqui pro M-Utility, por favor! 🍕');
      const t = mundo?.querySelector('.amb-telefone');
      t?.classList.add('fala'); setTimeout(() => t?.classList.remove('fala'), 3200);
      som.ponto();
    }
    function verPedido() {
      if (!pedido || Date.now() < pedido.chega || motos.has(sid)) return;
      pedido = null;
      chegarMoto(sid); enviar({ t: 'moto', a: 1 });
      dizer(eu, 'Opa! A pizza chegou lá embaixo, na calçada! 🍕🛵');
      som.poder();
    }
    function pegarPedido() {
      eu.item = 'pedido'; eu.fala = null;
      partirMoto(sid); enviar({ t: 'moto', a: 0 });
      som.pulo(); avisar();
    }
    function chegarMoto(k) { const m = motos.get(k); if (m?.fase === 'parada') return; m?.el?.remove(); motos.set(k, { fase: 'vem', t0: performance.now() }); }
    function partirMoto(k) { const m = motos.get(k); if (!m || m.fase === 'vai') return; m.fase = 'vai'; m.t0 = performance.now(); m.tchau = true; }
    function tirarMoto(k) { motos.get(k)?.el?.remove(); motos.delete(k); }
    function pintarMotos(agora) {
      const M = AND.MOTO;
      motos.forEach((m, k) => {
        if (!m.el) {
          m.el = document.createElement('div');
          m.el.className = 'amb-moto';
          m.el.innerHTML = `<div class="amb-moto-in"><svg viewBox="0 0 210 136" width="210" height="136" aria-hidden="true">${AND.moto.atras}</svg><div class="amb-moto-quem">${dep.desenho(ENTREGADOR, 'feliz', true)}</div><svg viewBox="0 0 210 136" width="210" height="136" aria-hidden="true">${AND.moto.frente}</svg></div><div class="sal-fala grande" hidden></div>`;
          const bot = m.el.querySelector('.helpy-avatar');
          if (bot) { bot.dataset.vista = 'esquerda'; bot.classList.add('sentado'); }
          mundo.append(m.el);
        }
        // vem pela rua e sobe na calçada; para ir embora, desce e segue pela rua
        const t = Math.min(1, (agora - m.t0) / 2800);
        let x = M.x; let y = M.y;
        if (m.fase === 'vem') { const a = Math.min(1, t / 0.8); const b = Math.max(0, (t - 0.8) / 0.2); x = M.vem + (M.x - M.vem) * (1 - (1 - a) ** 2); y = M.rua + (M.y - M.rua) * b; if (t >= 1) m.fase = 'parada'; }
        else if (m.fase === 'vai') { const a = Math.min(1, t / 0.2); const b = Math.max(0, (t - 0.2) / 0.8); y = M.y + (M.rua - M.y) * a; x = M.x + (M.vai - M.x) * b * b; if (t >= 1) { tirarMoto(k); return; } }
        const fala = m.el.querySelector('.sal-fala');
        const txt = m.fase === 'parada' ? '🍕' : m.tchau ? 'Bom apetite! 😋' : '';
        if (fala.textContent !== txt) { fala.textContent = txt; fala.hidden = !txt; fala.classList.toggle('grande', SO_EMOJI.test(txt)); }
        m.el.classList.toggle('virada', m.fase === 'vai');
        m.el.classList.toggle('anda', m.fase !== 'parada');
        m.el.style.transform = `translate(${x}px, ${y}px)`;
        m.el.style.zIndex = Math.round(y);
      });
    }

    const DIRECAO = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
    function rumo() {
      if (eu.rota || eu.salto || eu.saltos) return;
      let dx = 0; let dy = 0;
      teclas.forEach((k) => { dx += DIRECAO[k][0]; dy += DIRECAO[k][1]; });
      dx = Math.sign(dx); dy = Math.sign(dy);
      if (dx === eu.dx && dy === eu.dy) return;
      if (dx || dy) mexi = true;
      if ((dx || dy) && eu.sentado >= 0 && !LUGARES[eu.sentado].anda) { const l = LUGARES[eu.sentado]; eu.sentado = -1; eu.x = l.sx; eu.y = l.sy; }   // no box só sai no E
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
    function parar() { abrirRoda(false); teclas.clear(); carga = 0; golpe = 0; impulso = 0; rumo(); }
    /** Devolve true quando a tecla era do salão. */
    function tecla(e, solto) {
      if (ocupado() && (DIRECAO[e.code] || e.code === 'KeyE')) {   // no elevador ou andando sozinho
        if (!solto && !e.repeat && cabine?.fase === 'dentro') {
          if (['ArrowUp', 'KeyW'].includes(e.code)) viajar(-1);
          else if (['ArrowDown', 'KeyS'].includes(e.code)) viajar(1);
          else sairElevador();
        }
        return true;
      }
      if (DIRECAO[e.code]) { if (solto) teclas.delete(e.code); else teclas.add(e.code); rumo(); return true; }
      if (e.code === 'KeyR') { if (solto || !e.repeat) abrirRoda(!solto); return true; }
      // espaço pula; na quadra, segurar enche a barrinha e soltar pula (um toque só: o pulo baixinho)
      if (e.code === 'Space') {
        if (solto) { if (impulso) { const agora = performance.now(); const f = agora - impulso < 150 ? 0 : forcaPulo(agora); impulso = 0; pularAgora(f); } }
        else if (!e.repeat && podePular()) { if (naQuadraAgora()) impulso = performance.now(); else pularAgora(0.25); }
        return true;
      }
      // com a bola na mão o E deixa ela cair (o saque é no mouse)
      if (e.code === 'KeyE' && minhaBola()) { if (!solto && !e.repeat) soltarBola(); return true; }
      if (solto) return false;
      if (e.code === 'KeyE') { if (!e.repeat) interagir(); return true; }
      if (e.key === 'Enter') { parar(); if (!chatAberto) abrirChat(true); raiz?.querySelector('.sal-campo')?.focus({ preventScroll: true }); return true; }
      return false;
    }

    // ---------- o laço ----------
    function laco(agora) {
      if (!raiz) return;
      const dt = Math.min(0.1, (agora - ultimo) / 1000);
      ultimo = agora;
      andar(eu, dt);
      eu.ar = saltar(eu, agora);
      eu.hp = alturaPulo(eu, agora);
      verSono(agora);
      verPedido();
      if (agora - tempoVisto > 2000) { tempoVisto = agora; const t = TEMPO.agora(); const sal = raiz.querySelector('.sal'); if (sal.dataset.fase !== t.fase) sal.dataset.fase = t.fase; if (sal.dataset.clima !== t.clima) sal.dataset.clima = t.clima; }
      if ((eu.dx || eu.dy) && !eu.rota && agora - ultimoEnvio > 1000) avisar();
      verDonos();
      mundo.querySelectorAll('.esc-monitor').forEach((m) => { const i = LUGARES.findIndex((l) => String(l.pc ?? l.tela) === m.dataset.monitor); m.classList.toggle('ligado', donos.has(i)); });
      mundo.querySelector('.amb-chuveiro')?.classList.toggle('ligado', donos.has(CHUVEIRO));
      gente.forEach((p) => {
        if ((p.dx || p.dy) && agora - p.visto > 2600) { p.dx = 0; p.dy = 0; }   // parou de avisar
        andar(p, dt);
        p.ar = saltar(p, agora);
        p.hp = alturaPulo(p, agora);
        const f = Math.max(0, 1 - dt * 9); p.ex = (p.ex || 0) * f; p.ey = (p.ey || 0) * f;
        desenhar(p);
      });
      desenhar(eu);
      pintarGato(agora);
      pintarMotos(agora);
      pintarMicro(agora);
      pintarBola(agora);
      // a câmera acompanha (no andar do salão dá para ver o céu pelas paredes de vidro)
      const v = raiz.querySelector('.sal-visao');
      const w = v.clientWidth; const h = v.clientHeight;
      const l = LUGARES[eu.sentado] && !LUGARES[eu.sentado].anda ? LUGARES[eu.sentado] : eu;
      // na quadra de vôlei a câmera mostra a quadra toda (afasta um pouco se precisar)
      const quadra = QUA.naQuadra(l.x, l.y);
      const sBase = Math.max(0.62, Math.min(1.25, h / 700));
      const [qx0, qy0, qx1, qy1] = QUA.CAMERA;
      const sAlvo = quadra ? Math.min(sBase, w / (qx1 - qx0), h / (qy1 - qy0)) : sBase;
      const s = !camera || Math.abs(sAlvo - escala) < 0.002 ? sAlvo : escala + (sAlvo - escala) * Math.min(1, dt * 6);
      escala = s;
      const caixa = (quadra && QUA.CAMERA) || AND.camera(l.x, l.y) || [X_MIN - 300, 0, L, AND.CEU];
      const [x0, y0, x1, y1] = caixa;
      const alvoX = (x1 - x0) * s < w ? (x0 + x1) / 2 * s - w / 2 : Math.max(x0 * s, Math.min(x1 * s - w, l.x * s - w / 2));
      const alvoY = (y1 - y0) * s < h ? (y0 + y1) / 2 * s - h / 2 : Math.max(y0 * s, Math.min(y1 * s - h, (l.y - 60) * s - h / 2));
      if (!camera || Math.hypot(alvoX - camera.x, alvoY - camera.y) > 1400 * s) camera = { x: alvoX, y: alvoY, caixa: String(caixa), ate: 0 };
      if (camera.caixa !== String(caixa)) { camera.caixa = String(caixa); camera.ate = agora + 700; }   // mudou de cômodo: vai deslizando
      const k = agora < camera.ate ? Math.min(1, dt * 7) : 1;
      camera.x += (alvoX - camera.x) * k; camera.y += (alvoY - camera.y) * k;
      const cx = camera.x; const cy = camera.y;
      mundo.style.transform = `translate3d(${-cx}px, ${-cy}px, 0) scale(${s})`;
      // de lá de baixo (estoque) o lado de fora é só céu; da sacada, olhando para baixo, é só a rua
      const principal = !AND.camera(l.x, l.y);
      mundo.classList.toggle('ver-ceu', principal && l.y > A);
      mundo.classList.toggle('ver-rua', principal && l.y <= A && l.x > ESC.SACADA);
      const r = roda();
      if (!r.hidden) { const m = 192; r.style.transform = `translate(${Math.max(m, Math.min(w - m, l.x * s - cx))}px, ${Math.max(m, Math.min(h - m, (l.y - 58) * s - cy))}px)`; }
      const novo = acharPerto();
      const dica = mundo.querySelector('.sal-dica');
      if (novo?.tipo !== perto?.tipo || novo?.id !== perto?.id || novo?.rotulo !== perto?.rotulo) { dica.hidden = !novo; dica.classList.toggle('so-ver', !!novo?.so); if (novo) dica.innerHTML = novo.html || `<kbd>E</kbd> ${esc(novo.rotulo)}`; }
      perto = novo;
      if (novo) dica.style.transform = `translate(${novo.x}px, ${novo.y}px) translate(-50%, 0)`;
      quadro = requestAnimationFrame(laco);
    }

    // ---------- entrar, montar, sair ----------
    function entrar() {
      guardarChat();   // a partir de agora as mensagens que chegarem contam como novas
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
    /** Terminou de montar no meio de um caminho sozinho (elevador, escada, pulo): já fica onde ia parar. */
    function terminarCaminho() {
      if (eu.rota) { const r = eu.rota; eu.rota = null; r.pts.forEach((q) => { eu.x = q.x; eu.y = q.y; if ('agua' in q) eu.agua = q.agua; }); r.fim?.(); }
      const u = eu.saltos?.[eu.saltos.length - 1] || eu.salto;
      if (u) { eu.x = u.x1; eu.y = u.y1; eu.agua = true; }
      eu.saltos = null; eu.salto = null; eu.ar = null;
      if (cabine) { const e = AND.ELEVADORES[cabine.id]; eu.x = e.x; eu.y = e.porta; cabine = null; }
      eu.dx = 0; eu.dy = 0;
    }
    function montar(el) {
      raiz = el;
      terminarCaminho();
      const t = TEMPO.agora();
      // a sacada tem duas: a de sempre e a de baixo (a rua que só aparece olhando da sacada)
      const fora = [[ESC.SACADA + 14, 0, L - ESC.SACADA - 14, A, 'tempo-sacada'], [ESC.SACADA + 14, A, L - ESC.SACADA - 14, ESC.VISTA_BAIXO, 'tempo-sacada-baixo'], ...AND.FORA, ...QUA.FORA].map(([x, y, w, h, c, furos]) => TEMPO.camada(x, y, w, h, 4900, c, furos)).join('');
      raiz.innerHTML = `<div class="sal ${chatAberto ? 'chat-aberto' : ''}" data-fase="${t.fase}" data-clima="${t.clima}">
        <div class="sal-visao">${TEMPO.tela()}<div class="sal-mundo" style="width:${L}px;height:${AND.ALTURA}px">${TEMPO.ceu(L, AND.CEU, X_MIN - 420)}${fundo()}${moveis(jogos, artes)}${fora}<button type="button" class="sal-dica" tabindex="-1" hidden></button></div>
          <div class="sal-roda" role="menu" aria-label="Emotes" hidden>${EMOTES.map((m, i) => `<button type="button" role="menuitem" tabindex="-1" data-emote="${i}" style="--a:${i * 360 / EMOTES.length}deg" aria-label="${m.nome}" title="${m.nome}"><span class="skin-mini">${dep.desenho(dep.eu(), m.humor)}</span></button>`).join('')}</div></div>
        <aside class="sal-lado"${chatAberto ? '' : ' inert'}>
          <header class="sal-cab">${icone('equipe')} No ambiente <b class="sal-quantos">1</b><span class="sal-rede"></span></header>
          <ul class="sal-gente"></ul>
          <ol class="sal-conversa" aria-live="polite"></ol>
          <div class="sal-emojis" hidden>${EMOJIS.map((e) => `<button type="button" data-emoji="${e}">${e}</button>`).join('')}</div>
          <form class="sal-form"><button type="button" class="btn key--icon btn-sm" data-sal="emojis" aria-label="Emojis" title="Emojis">${icone('sorriso')}</button>
            <input class="sal-campo" type="text" maxlength="160" autocomplete="off" aria-label="Mensagem" data-livre />
            <button type="submit" class="btn btn-primary key--icon btn-sm" aria-label="Enviar" title="Enviar">${icone('enviar')}</button></form>
        </aside>
        <button type="button" class="btn key--icon sal-chat-btn" data-sal="chat" aria-expanded="${chatAberto}" aria-label="Chat" title="Chat">${icone('chat')}<b class="sal-chat-n" aria-hidden="true" hidden></b></button></div>`;
      mundo = raiz.querySelector('.sal-mundo');
      figuras.clear();
      perto = null; camera = null; gatoEl = null; bolaEl = null; tempoVisto = performance.now();
      [eu, ...gente.values()].forEach((p) => { p.prato = null; });   // o mundo é novo: os lanches da mesa ficaram no antigo
      mundo.querySelector('.amb-porta-ban')?.classList.toggle('aberta', portaAberta);
      motos.forEach((m) => { m.el = null; });
      const campo = raiz.querySelector('.sal-campo');
      const emojis = raiz.querySelector('.sal-emojis');
      raiz.querySelector('.sal-form').addEventListener('submit', (e) => {
        e.preventDefault();
        if (!campo.value.trim()) { campo.blur(); return; }
        if (falar(campo.value)) { campo.value = ''; emojis.hidden = true; campo.blur(); }
      });
      campo.addEventListener('focus', parar);
      raiz.querySelector('[data-sal="emojis"]').addEventListener('click', (e) => { emojis.hidden = !emojis.hidden; e.currentTarget.blur(); });
      raiz.querySelector('[data-sal="chat"]').addEventListener('click', (e) => { abrirChat(!chatAberto); e.currentTarget.blur(); });
      // apagar: o primeiro clique arma (fica vermelho), o segundo apaga
      raiz.querySelector('.sal-conversa').addEventListener('click', (e) => {
        const b = e.target.closest('[data-apagar]');
        if (!b) return;
        b.blur();
        if (b.classList.contains('armado')) { apagar(b.dataset.apagar); return; }
        b.classList.add('armado'); b.title = 'Apagar de vez';
        setTimeout(() => { b.classList.remove('armado'); b.title = 'Apagar'; }, 2600);
      });
      emojis.addEventListener('click', (e) => {
        const b = e.target.closest('[data-emoji]');
        if (!b || campo.disabled) return;
        campo.setRangeText(b.dataset.emoji, campo.selectionStart, campo.selectionEnd, 'end');
        campo.focus();
      });
      raiz.querySelector('.sal-roda').addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-emote]'); if (b) { e.preventDefault(); emote(+b.dataset.emote); } });
      raiz.querySelector('.sal-dica').addEventListener('click', (e) => { e.currentTarget.blur(); interagir(); });
      // o mouse: a mira e o clique do vôlei
      const visao = raiz.querySelector('.sal-visao');
      visao.addEventListener('pointermove', apontar);
      visao.addEventListener('pointerleave', () => { ponteiro = null; });
      visao.addEventListener('pointerdown', (e) => clicar(e, false));
      visao.addEventListener('pointerup', (e) => clicar(e, true));
      visao.addEventListener('pointercancel', () => { carga = 0; });
      ponteiro = null; voleiVisto = null;
      pintarGente(); pintarConversa(); pintarCampo(); pintarPlacas();
      ultimo = performance.now();
      gesto();
      GESTOS.forEach((g) => window.addEventListener(g, gesto, { capture: true, passive: true }));
      cancelAnimationFrame(quadro);
      quadro = requestAnimationFrame(laco);
    }
    function desmontar() {
      if (!raiz) return;
      if (minhaBola()) soltarBola();   // saiu do ambiente com a bola na mão: ela cai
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
