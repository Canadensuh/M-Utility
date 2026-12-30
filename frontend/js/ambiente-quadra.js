/* =========================================================
   ambiente-quadra.js — o lado esquerdo da COBERTURA do Ambiente Virtual
   - A QUADRA DE VÔLEI: as linhas, a rede no meio, o placar pendurado no alambrado e um banquinho de cada lado
     (é onde a bola aparece). A bola tem física: gravidade, quique, rede, alambrado e grades (por cima delas,
     cai do prédio). Joga-se com o mouse: a bola vai cair onde a pessoa mira (na quadra, a mira fica presa
     nas linhas). Até 3 toques de cada lado; no chão, a contagem zera. Pulando, alcança mais alto.
   - O ponto: caiu dentro das linhas, é de quem está do outro lado; caiu fora (ou saiu por cima do alambrado),
     é de quem não bateu por último. Fora, ela já volta para o banquinho; dentro, fica um pouco no chão e volta
     para o banquinho de quem fez o ponto.
   - Depois da quadra, um jardinzinho de grama sintética com arbustos e, depois da grade de vidro,
     a cidade lá embaixo (como no lado direito da cobertura).
   Aqui ficam o desenho, as medidas e a conta da bola, em passos fixos (dá o mesmo resultado em todo
   computador). Quem pega, joga e avisa os outros é o js/fliperama-salao.js.
   ========================================================= */

const AmbQuadra = (() => {
  const AND = window.AmbAndares;
  const TEMPO = window.AmbTempo;
  const { COB } = AND;
  const { TINTA, traco, grade, nuvem, passaro } = AND.pecas;

  // ---------- medidas (no mapa) ----------
  const X0 = COB.xv;           // a vista da esquerda começa aqui
  const GRADE = COB.xg;        // a grade de vidro da esquerda
  const JARDIM = 760;          // a grama vai da grade até aqui; daqui até COB.x0 é o piso da quadra
  const W = COB.x0 - X0; const H = COB.y1 - COB.y0;                       // o tamanho do desenho
  const QUADRA = { x0: 850, x1: 1810, y0: 2680, y1: 3120 };               // as linhas
  const REDE = { x: 1330, y0: 2642, y1: 3158, baixo: 62, alto: 130 };    // os postes (y0, y1) e a faixa da rede (altura de baixo e de cima)
  const POSTE = 148;           // a altura dos postes da rede
  const ANTENA = 210;          // até onde sobem as antenas (nas linhas do lado)
  const BANCOS = { e: { x: 960, y: 2628 }, d: { x: 1700, y: 2628 } };   // um banquinho de cada lado (a bola aparece em cima dele)
  const ASSENTO = 44;          // a altura do assento
  const PLACAR = { x: REDE.x, y0: 2378, y1: 2502, w: 460, z: COB.yp + 1 };   // pendurado no alambrado, em cima da rede
  const ALAMBRADO = 210;       // a tela atrás da quadra e a do lado do deck
  const VIDRO = 86;            // as grades de vidro
  const LADO = [2694, 3120];   // a tela do lado do deck (de onde até onde): dá para passar atrás dela e na frente
  const REFLETORES = [790, 1470];   // no alto do alambrado (x no desenho)
  const POSTES = [{ x: 604, y: 2800 }, { x: 604, y: 3050 }];   // as luzinhas do jardim
  const BASE = { grande: 100, flores: 84, alto: 50, vaso: 54 };   // a largura da base de cada arbusto (onde não dá para pisar)
  const ARBUSTOS = [
    { x: 606, y: 2616, t: 'grande' }, { x: 718, y: 2600, t: 'alto' },
    { x: 614, y: 3234, t: 'flores' }, { x: 718, y: 3234, t: 'vaso' },
  ];
  // no desenho (a partir do canto de cima, à esquerda)
  const gx = GRADE - X0; const gj = JARDIM - X0; const p = COB.yp - COB.y0; const b = COB.deckY - COB.y0; const ft = p - ALAMBRADO;

  // ---------- a bola ----------
  const R = 17;                // o raio
  const G = 1100;              // a gravidade (leve, de bola de vôlei)
  const G_CORTE = G * 2.4;     // o corte vai com efeito: mergulha mais rápido (até o primeiro quique)
  const PASSO = 1 / 120;       // a conta anda em passos fixos
  const PARADA = 120 * 10;     // parada no chão por 10 s: volta para o banquinho
  const CAINDO = 120 * 1.2;    // passou por cima da grade ou do alambrado: cai do prédio e volta
  const VOLTA_FORA = 60;       // caiu fora das linhas: meio segundo depois está no banquinho
  const VOLTA_PONTO = 300;     // foi ponto (caiu dentro): fica 2,5 s no chão e vai para o banquinho de quem fez o ponto
  const ALCANCE = 78;          // até onde o Helpy pega
  const ALTO_PEGA = 150;       // e até que altura
  const BATE = { raio: 80, z0: 4, z1: 230 };   // onde a bola tem de estar (em volta e na altura) para o clique rebater
  const CAMERA = [790, 2370, 1880, 3240];      // na quadra a câmera mostra a quadra toda (e o placar)
  const LIM = { x0: GRADE + R, x1: COB.x0 - R, y0: COB.yp + 8, y1: COB.deckY - 10 };

  /** Que lado da rede (e: esquerda, d: direita) e o outro. */
  const lado = (x) => (x < REDE.x ? 'e' : 'd');
  const outro = (ld) => (ld === 'e' ? 'd' : 'e');
  const dentro = (x, y) => x >= QUADRA.x0 && x <= QUADRA.x1 && y >= QUADRA.y0 && y <= QUADRA.y1;

  /** Estados: suporte (no banquinho) · mao (dono = quem segura) · voa (no ar ou rolando) · chao (parada) · cai (saiu por cima e está caindo). */
  //  toques: quantos toques o lado (e: esquerda, d: direita) já deu nela; zera quando ela toca o chão.
  //  v: de que lado está quem bateu por último ('': ninguém, ela só caiu da mão; aí não vale ponto) · pousou: já tocou o chão
  //  (ou saiu por cima) · ponto: de que lado foi o ponto · volta: em quantos passos ela volta para o banquinho · contou: o placar já viu.
  function noBanco(bola, ld) {
    const k = ld === 'd' ? 'd' : 'e'; const b = BANCOS[k];
    return Object.assign(bola, { est: 'suporte', banco: k, dono: '', x: b.x, y: b.y - 14, z: ASSENTO, vx: 0, vy: 0, vz: 0, t: 0, toques: 0, lado: '', v: '', pousou: false, volta: 0 });
  }
  const nova = () => noBanco({ n: 0, quem: '', lanc: null }, 'e');
  function segurar(bola, dono) { return Object.assign(bola, { est: 'mao', dono, vx: 0, vy: 0, vz: 0, t: 0, toques: 0, lado: '', v: '', volta: 0 }); }
  /** Solta no ar: l = [x, y, z, vx, vy, vz] (o mesmo que vai para os outros) · v: o lado de quem bateu · corte: vai com efeito. */
  function lancar(bola, l, v = '', corte = false) {
    const [x, y, z, vx, vy, vz] = l;
    return Object.assign(bola, { est: 'voa', dono: '', lanc: l, x, y, z, vx, vy, vz, t: 0, quica: 0, v: v === 'e' || v === 'd' ? v : '', corte: !!corte, pousou: false, ponto: '', volta: 0, contou: false });
  }
  /** Tocou o chão (ou saiu por cima) pela primeira vez: de quem é o ponto (se valia) e quando volta para o banquinho. */
  function pousar(o, porCima) {
    o.pousou = true;
    const d = !porCima && dentro(o.x, o.y);
    if (o.v) o.ponto = d ? outro(lado(o.x)) : outro(o.v);
    o.volta = porCima ? 0 : d ? (o.v ? VOLTA_PONTO : 0) : VOLTA_FORA;
  }
  const voltar = (o) => noBanco(o, o.ponto || lado(o.x));
  function cair(bola) { Object.assign(bola, { est: 'cai', t: 0, toques: 0, lado: '' }); if (!bola.pousou) pousar(bola, true); }

  /** Um passo da conta. */
  function passo(bola) {
    const o = bola;
    if (o.est === 'chao') { if ((o.volta > 0 && --o.volta === 0) || ++o.t >= PARADA) voltar(o); return; }
    if (o.est === 'cai') { o.vz -= G * PASSO; o.x += o.vx * PASSO; o.y += o.vy * PASSO; o.z += o.vz * PASSO; if (++o.t >= CAINDO) voltar(o); return; }
    if (o.est !== 'voa') return;
    if (o.volta > 0 && --o.volta === 0) { voltar(o); return; }
    const ax = o.x;
    o.vz -= (o.corte && !o.pousou ? G_CORTE : G) * PASSO;
    o.x += o.vx * PASSO; o.y += o.vy * PASSO; o.z += o.vz * PASSO;
    // a rede: passou pelo meio na altura da faixa (por baixo dela, passa)
    if ((ax < REDE.x) !== (o.x < REDE.x) && o.y > REDE.y0 && o.y < REDE.y1 && o.z < REDE.alto && o.z + 2 * R > REDE.baixo) {
      o.x = ax < REDE.x ? REDE.x - R : REDE.x + R; o.vx *= -0.2; o.vy *= 0.6; if (o.vz > 0) o.vz *= 0.3;
    }
    // as grades e o alambrado: bate até a altura deles; por cima, cai do prédio
    if (o.x < LIM.x0 || o.x > LIM.x1) {
      const esq = o.x < LIM.x0;
      if (o.z >= (esq ? VIDRO : ALAMBRADO)) { cair(o); return; }
      o.x = esq ? LIM.x0 : LIM.x1; o.vx = (esq ? 0.5 : -0.5) * Math.abs(o.vx);
    }
    if (o.y < LIM.y0 || o.y > LIM.y1) {
      const fundo = o.y < LIM.y0;
      if (o.z >= (fundo && o.x >= JARDIM ? ALAMBRADO : VIDRO)) { cair(o); return; }
      o.y = fundo ? LIM.y0 : LIM.y1; o.vy = (fundo ? 0.5 : -0.5) * Math.abs(o.vy);
    }
    // o chão: quica e depois rola (na grama quica menos e freia mais)
    if (o.z > 0) return;
    const grama = o.x < JARDIM;
    o.z = 0; o.toques = 0; o.lado = '';
    if (!o.pousou) pousar(o, false);
    if (!dentro(o.x, o.y) && !(o.volta > 0 && o.volta <= VOLTA_FORA)) o.volta = VOLTA_FORA;   // no chão fora das linhas: já volta para o banquinho
    if (o.vz < -90) { o.vz *= grama ? -0.45 : -0.62; const k = grama ? 0.6 : 0.82; o.vx *= k; o.vy *= k; o.quica += 1; return; }
    o.vz = 0;
    const v = Math.hypot(o.vx, o.vy); const freio = (grama ? 700 : 240) * PASSO;
    if (v > freio) { o.vx -= (o.vx / v) * freio; o.vy -= (o.vy / v) * freio; return; }
    Object.assign(o, { est: 'chao', vx: 0, vy: 0, t: 0 });
  }
  /** Anda n passos (para quando a bola deixa de estar solta). */
  function avancar(bola, n) {
    for (let i = 0; i < n && (bola.est === 'voa' || bola.est === 'chao' || bola.est === 'cai'); i++) passo(bola);
    return bola;
  }
  const arred = (v) => Math.round(v * 10) / 10;
  const preso = (v, a, z) => Math.max(a, Math.min(z, v));
  /** O golpe: sai de x, y, z e cai em tx, ty depois de t segundos (a conta é a mesma dos passos, então cai exatamente lá).
      Se passa para o outro lado, sobe o que precisar para passar por cima da rede. */
  function golpe(x, y, z, tx, ty, t, corte = false) {
    x = preso(x, LIM.x0, LIM.x1); y = preso(y, LIM.y0, LIM.y1); z = preso(z, 0, 400);
    tx = preso(tx, LIM.x0, LIM.x1); ty = preso(ty, LIM.y0, LIM.y1);
    const k = (corte ? G_CORTE : G) * PASSO * PASSO / 2;
    const vzPara = (n) => (k * n * (n + 1) - z) / (n * PASSO);
    let n = Math.max(30, Math.round(t / PASSO));
    if ((x < REDE.x) !== (tx < REDE.x)) {
      for (let i = 0; i < 160; i++) {
        const m = Math.ceil(n * (REDE.x - x) / (tx - x));   // o passo em que passa pela rede
        if (z + vzPara(n) * m * PASSO - k * m * (m + 1) >= REDE.alto + 12) break;
        n += 2;
      }
    }
    const s = n * PASSO;
    return [arred(x), arred(y), arred(z), arred((tx - x) / s), arred((ty - y) / s), arred(vzPara(n))];
  }
  /** Só deixa a bola cair dali. */
  const solta = (x, y, z) => [arred(preso(x, LIM.x0, LIM.x1)), arred(preso(y, LIM.y0, LIM.y1)), arred(preso(z, 0, 400)), 0, 0, 90];
  /** De onde sai o saque (da mão de quem está em x, y, virada para tx, ty). */
  function mao(x, y, tx, ty) { const a = Math.atan2(ty - y, tx - x); return [x + Math.cos(a) * 14, y + Math.sin(a) * 8 + 2, 100]; }
  /** Quanto tempo a bola leva no ar: o saque (p: a barrinha, de 0 a 1; cheia é o mais rápido), o golpe para o outro lado,
      o corte (pulando, no 2º ou 3º toque; f: a força do pulo, de 0 a 1) e o toque para o próprio lado (alto, para dar tempo). */
  const tempoSaque = (p) => (p >= 0.95 ? 0.45 : 1.4 - 0.75 * p);
  const tempoGolpe = (x, y, tx, ty) => preso(Math.hypot(tx - x, ty - y) / 700, 0.55, 1.1);
  const tempoCorte = (f) => 0.46 - 0.16 * preso(f, 0, 1);
  const LEVANTA = 1.05;
  /** Na quadra (o piso azul): a câmera mostra a quadra toda e a mira fica presa nas linhas. */
  const naQuadra = (x, y) => x >= JARDIM && x <= COB.x0 && y >= COB.yp && y <= COB.deckY;
  /** Por aqui (a quadra e o jardim): o clique é do vôlei. */
  const perto = (x, y) => x <= COB.x0 + 60 && y >= COB.yp - 20 && y <= COB.deckY + 20;
  /** Para onde dá para mirar: na quadra, dentro das linhas; fora dela, onde a bola pode cair. */
  const prender = (x, y, linhas) => (linhas ? [preso(x, QUADRA.x0, QUADRA.x1), preso(y, QUADRA.y0, QUADRA.y1)] : [preso(x, LIM.x0, LIM.x1), preso(y, LIM.y0, LIM.y1)]);
  /** Dá para rebater: no ar (antes de tocar o chão), em volta de quem está em x, y e na altura certa (h: pulando, alcança mais alto). */
  const alcanca = (bola, x, y, h = 0) => bola.est === 'voa' && !bola.pousou && bola.z >= BATE.z0 + h / 2 && bola.z <= BATE.z1 + h && Math.hypot(bola.x - x, (bola.y - y) * 1.4) < BATE.raio;
  /** O caminho até o primeiro quique (a mira de quem vai jogar): pts [x, y, z] e onde cai. */
  function prever(l, corte = false) {
    const o = lancar({}, l, '', corte); const pts = [];
    for (let i = 0; i < 480 && o.est === 'voa' && !o.pousou; i++) { if (i % 5 === 0) pts.push([o.x, o.y, o.z]); passo(o); }
    return { pts, x: o.x, y: o.y, fora: o.est === 'cai' };
  }
  /** A distância até quem está em x, y para pegar com o E (Infinity: com alguém, ainda no ar sem ter tocado o chão, alta demais ou caindo do prédio). */
  const distancia = (bola, x, y) => (bola.est === 'mao' || bola.est === 'cai' || (bola.est === 'voa' && !bola.pousou) || bola.z > ALTO_PEGA ? Infinity : Math.hypot(bola.x - x, (bola.y - y) * 1.4));
  /** O lançamento que chega de fora (nada passa sem conferir). */
  function limpo(l) {
    if (!Array.isArray(l) || l.length !== 6 || !l.every(Number.isFinite)) return null;
    const c = (v, a, z) => arred(Math.max(a, Math.min(z, v)));
    return [c(l[0], LIM.x0, LIM.x1), c(l[1], LIM.y0, LIM.y1), c(l[2], 0, 400), c(l[3], -1500, 1500), c(l[4], -1500, 1500), c(l[5], -1500, 1500)];
  }

  // ---------- onde dá para andar ----------
  const AREAS = [[GRADE + 52, COB.yp + 40, COB.x0 + 60, COB.deckY - 25]];
  const PAREDES = [
    [REDE.x - 6, REDE.y0 - 4, 12, REDE.y1 - REDE.y0 + 4],   // a rede
    [COB.x0 - 6, LADO[0], 12, LADO[1] - LADO[0]],           // a tela do lado do deck
    ...Object.values(BANCOS).map((q) => [q.x - 70, q.y - 30, 140, 30]),   // os banquinhos
    ...ARBUSTOS.map((a) => [a.x - BASE[a.t] / 2, a.y - 22, BASE[a.t], 22]),
    ...POSTES.map((q) => [q.x - 10, q.y - 14, 20, 14]),
  ];

  // ---------- de noite: os refletores da quadra e as luzinhas do jardim ----------
  const FUROS = [
    ['r', gx, p, W - gx, b - p, 0.3],                                      // o piso todo um pouco mais claro
    ...REFLETORES.map((x) => ['e', x, p + 360, 380, 250, 0.62]),           // a quadra
    ...REFLETORES.map((x) => ['e', x, ft + 14, 110, 70, 0.6]),             // os refletores
    ...POSTES.map((q) => ['e', q.x - X0, q.y - COB.y0 - 30, 150, 90, 0.7]),
    ['r', PLACAR.x - PLACAR.w / 2 - X0, PLACAR.y0 - COB.y0, PLACAR.w, PLACAR.y1 - PLACAR.y0, 0.9],   // o placar acende
  ];
  const FORA = [[X0, COB.y0, W, H, 'tempo-qua', TEMPO.furos(W, H, FUROS)]];

  // ---------- o desenho ----------
  /** A bola (44 × 44): a mesma na mão e voando. */
  const SVG_BOLA = `<circle cx="22" cy="22" r="19" fill="#FFF8EE"/><path d="M8.5 8.6Q22 14 35.4 8.6A19 19 0 0 1 39.6 15Q22 22 4.4 15A19 19 0 0 1 8.5 8.6z" fill="#F2C14E"/><path d="M3.3 26Q22 33 40.7 26A19 19 0 0 1 37 33.5Q22 40 7 33.5A19 19 0 0 1 3.3 26z" fill="#4F86C6"/><path d="M22 3.5Q15 22 22 40.5" fill="none" stroke="${TINTA}" stroke-width="1.8" opacity=".5"/><circle cx="22" cy="22" r="19" fill="none" stroke="${TINTA}" stroke-width="3"/><path d="M13 10q-4 4-4 9" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/>`;

  function fundo() {
    const horizonte = 860;
    let telhados = '';
    for (let i = 0; i < 110; i++) {
      const x = ((i * 0.6180339887 + 0.3) % 1) * W; const y = horizonte + 30 + ((i * 0.7548776662 + 0.6) % 1) * (H - horizonte - 40);
      const s = 0.5 + (y - horizonte) / (H - horizonte);
      telhados += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${((18 + (i % 4) * 8) * s).toFixed(0)}" height="${((12 + (i % 3) * 6) * s).toFixed(0)}" rx="2" fill="${['#D9C9B0', '#C7B8A4', '#A9BFC9', '#E0D6C2', '#B7C7A6'][i % 5]}"/>`;
    }
    let listras = '';
    for (let x = gx; x < gj; x += 60) listras += `M${x} ${p}h30v${b - p}h-30z`;
    let tufos = '';
    for (let i = 0; i < 80; i++) { const x = gx + 12 + TEMPO.sorte(i * 2 + 900) * (gj - gx - 24); const y = p + 16 + TEMPO.sorte(i * 2 + 901) * (b - p - 28); tufos += `M${x.toFixed(0)} ${y.toFixed(0)}l-4-9m4 9l2-11m-2 11l7-7`; }
    const flores = [[358, 330], [379, 352], [450, 318], [536, 340], [368, 880], [419, 900], [499, 872], [543, 905], [395, 560], [538, 700]]
      .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="5" fill="${['#F7A8B8', '#FFE07A', '#FFF8EE'][i % 3]}" ${traco(2)}/><circle cx="${x}" cy="${y}" r="1.6" fill="${TINTA}"/>`).join('');
    const pedras = [[730, 2930], [676, 2946], [622, 2928]].map(([x, y]) => `<ellipse cx="${x - X0}" cy="${y - COB.y0 + 6}" rx="25" ry="12" fill="#B9B2A2"/><ellipse cx="${x - X0}" cy="${y - COB.y0}" rx="25" ry="12" fill="#DDD6C6" ${traco(3)}/>`).join('');
    const L = { x0: QUADRA.x0 - X0, x1: QUADRA.x1 - X0, y0: QUADRA.y0 - COB.y0, y1: QUADRA.y1 - COB.y0, r: REDE.x - X0 };
    const ataque = (QUADRA.x1 - QUADRA.x0) / 6;   // a linha de ataque: a 3 m da rede (um terço de cada lado)
    const postes = Array.from({ length: Math.round((W - gj) / 200) + 1 }, (_, i) => gj + i * 200);
    const traves = postes.map((x) => `M${x} ${p}V${ft - 4}`).join('');
    const pl = PLACAR.x - X0; const pa = PLACAR.w / 2 - 60; const alcas = `M${pl - pa} ${ft}V${PLACAR.y0 - COB.y0 + 12}M${pl + pa} ${ft}V${PLACAR.y0 - COB.y0 + 12}`;   // as alças do placar
    return `<svg class="sal-fundo" style="left:${X0}px;top:${COB.y0}px" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">
      <defs><linearGradient id="quaCeu" x1="0" y1="0" x2="0" y2="1"><stop class="ceu-a" offset="0" stop-color="#3F9FE0"/><stop class="ceu-b" offset=".7" stop-color="#A8DCF5"/><stop class="ceu-c" offset="1" stop-color="#E9F7FC"/></linearGradient>
      <linearGradient id="quaNevoa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9F7FC"/><stop offset="1" stop-color="#E9F7FC" stop-opacity="0"/></linearGradient>
      <pattern id="quaTela" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M0 12L12 0l12 12-12 12z" fill="none" stroke="#56666B" stroke-width="2.2"/></pattern>
      <radialGradient id="quaNC"><stop offset="0" stop-color="#FFF6D6" stop-opacity=".55"/><stop offset=".6" stop-color="#FFE7A0" stop-opacity=".18"/><stop offset="1" stop-color="#FFE7A0" stop-opacity="0"/></radialGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#quaCeu)"/>${TEMPO.astros(-600, -600, W, horizonte)}
      ${nuvem(10, 110, 1.1, 1)}${nuvem(150, 420, 0.9, 2)}${nuvem(-30, 650, 1.3, 3)}${nuvem(470, 50, 0.8, 2)}${nuvem(1180, 20, 0.9, 1)}
      ${passaro(-120, 250, 1, 1.4)}${passaro(-120, 290, 2, 1.05)}${passaro(-120, 222, 3, 1.15)}
      <path d="M0 ${horizonte}q100-40 210-20t230-34 250 22 260-30 280 24 240-18 230 26V${horizonte}z" fill="#9FC1D6"/>
      <rect y="${horizonte}" width="${W}" height="${H - horizonte}" fill="#BCD6C2"/><path d="M0 ${horizonte + 130}H${W}M0 ${horizonte + 270}H${W}M160 ${horizonte}l-80 ${H - horizonte}M700 ${horizonte}l40 ${H - horizonte}M1300 ${horizonte}l120 ${H - horizonte}" stroke="#E6EDE8" stroke-width="5" opacity=".8"/>
      <g opacity=".85">${telhados}</g><rect y="${horizonte}" width="${W}" height="120" fill="url(#quaNevoa)" opacity=".85"/>
      <path d="M${gx + 30} ${b + 30}H${W + 40}v46H${gx + 70}z" fill="rgba(30,45,60,.22)"/>
      <rect x="${gx - 22}" y="${b - 4}" width="${W - gx + 80}" height="34" rx="5" fill="#7A5230" ${traco(5)}/><rect x="${gx - 22}" y="${p}" width="22" height="${b - p + 20}" fill="#7A5230" ${traco(5)}/>
      <rect x="${gx}" y="${p}" width="${gj - gx}" height="${b - p}" fill="#79B95A"/><path d="${listras}" fill="#fff" opacity=".07"/><path d="${tufos}" fill="none" stroke="#4E8A3A" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>
      ${pedras}${flores}
      <rect x="${gj}" y="${p}" width="${W - gj}" height="${b - p}" fill="#4D86B5"/><rect x="${L.x0}" y="${L.y0}" width="${L.x1 - L.x0}" height="${L.y1 - L.y0}" fill="#E28A4F"/>
      <g fill="none" stroke="#FBF6EA" stroke-width="7"><rect x="${L.x0}" y="${L.y0}" width="${L.x1 - L.x0}" height="${L.y1 - L.y0}"/><path d="M${L.r} ${L.y0}V${L.y1}M${L.r - ataque} ${L.y0}V${L.y1}M${L.r + ataque} ${L.y0}V${L.y1}"/></g>
      <rect x="${L.r + 6}" y="${REDE.y0 - COB.y0}" width="30" height="${REDE.y1 - REDE.y0}" fill="rgba(20,30,40,.13)"/>
      <path d="M${gj} ${p}V${b}" stroke="#E4DCCB" stroke-width="12"/><path d="M${gj - 6} ${p}V${b}M${gj + 6} ${p}V${b}" ${traco(2.5)}/>
      <g class="amb-acende">${REFLETORES.map((x) => `<ellipse cx="${x}" cy="${p + 360}" rx="430" ry="250" fill="url(#quaNC)"/>`).join('')}${POSTES.map((q) => `<ellipse cx="${q.x - X0}" cy="${q.y - COB.y0 - 10}" rx="150" ry="70" fill="url(#quaNC)"/>`).join('')}</g>
      <g transform="translate(${gx - 4} ${p - 90})">${grade(gj - gx + 8)}</g>
      <rect x="${gj}" y="${ft}" width="${W - gj}" height="${ALAMBRADO}" fill="url(#quaTela)"/><rect x="${gj}" y="${p - 40}" width="${W - gj}" height="40" fill="#3E6E52"/><path d="M${gj} ${p - 40}H${W}" ${traco(3)}/>
      <path d="${traves}" stroke="${TINTA}" stroke-width="13" stroke-linecap="round"/><path d="${traves}" stroke="#7C8C90" stroke-width="6" stroke-linecap="round"/>
      <path d="M${gj} ${ft}H${W}" stroke="${TINTA}" stroke-width="11" stroke-linecap="round"/><path d="M${gj} ${ft}H${W}" stroke="#9AA5A8" stroke-width="5" stroke-linecap="round"/>
      <path d="${alcas}" stroke="${TINTA}" stroke-width="8" stroke-linecap="round"/><path d="${alcas}" stroke="#9AA5A8" stroke-width="3" stroke-dasharray="6 5"/>
      ${REFLETORES.map((x) => `<g transform="translate(${x} ${ft + 26})"><path d="M0-14v-8" ${traco(5)}/><rect x="-30" y="-14" width="60" height="22" rx="6" fill="#3C4334" ${traco(3.5)}/><rect x="-24" y="4" width="48" height="7" rx="3" fill="#FFF3C4" ${traco(2)}/></g>`).join('')}
      <path d="M${gx} ${p}H${W}" ${traco(5)}/>
    </svg>`;
  }

  // os arbustos (w × h = o desenho)
  const folhas = (cs) => cs.map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="#3F6B34" stroke-width="4"/>`).join('');
  const brilho = (d) => `<path d="${d}" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="6" stroke-linecap="round"/>`;
  const ARTE = {
    grande: { w: 140, h: 112, svg: `<ellipse cx="70" cy="104" rx="62" ry="8" fill="rgba(0,0,0,.25)"/>${folhas([[34, 74, 30, '#5E9C45'], [106, 72, 32, '#528B3B'], [70, 62, 42, '#6FA956'], [46, 42, 24, '#7FB765'], [94, 40, 24, '#7FB765']])}${brilho('M50 52q10-12 26-8M96 30q10 2 12 10')}` },
    flores: { w: 120, h: 84, svg: `<ellipse cx="60" cy="78" rx="54" ry="7" fill="rgba(0,0,0,.25)"/>${folhas([[30, 56, 24, '#5E9C45'], [90, 56, 24, '#528B3B'], [60, 46, 30, '#6FA956']])}${[[34, 40, '#F7A8B8'], [58, 26, '#FFF8EE'], [82, 38, '#F7A8B8'], [46, 58, '#FFE07A'], [76, 60, '#FFF8EE'], [98, 52, '#FFE07A']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="6" fill="${c}" ${traco(2)}/><circle cx="${x}" cy="${y}" r="2" fill="${TINTA}"/>`).join('')}` },
    alto: { w: 80, h: 172, svg: `<ellipse cx="40" cy="164" rx="30" ry="7" fill="rgba(0,0,0,.25)"/><path d="M40 6Q70 60 66 122Q62 162 40 162Q18 162 14 122Q10 60 40 6z" fill="#528B3B" stroke="#3F6B34" stroke-width="4"/><path d="M42 30q14 40 12 92M30 62q-6 30-2 70" fill="none" stroke="#6FA956" stroke-width="7" stroke-linecap="round"/>` },
    vaso: { w: 90, h: 142, svg: `<ellipse cx="45" cy="136" rx="34" ry="7" fill="rgba(0,0,0,.25)"/><path d="M45 96V80" stroke="#7A5230" stroke-width="7"/><path d="M24 94h42l-6 40H30z" fill="#C97F52" ${traco()}/><path d="M20 88h50v10H20z" fill="#D9956A" ${traco()}/><circle cx="45" cy="50" r="36" fill="#5E9C45" stroke="#3F6B34" stroke-width="4"/>${brilho('M28 36q10-14 26-10')}` },
  };
  const posteJardim = `<ellipse cx="15" cy="76" rx="11" ry="4" fill="rgba(0,0,0,.25)"/><rect x="10" y="22" width="10" height="54" rx="3" fill="#3C4334" ${traco(2.5)}/><path d="M5 22h20l-3-16H8z" fill="#FFE9A8" ${traco(2.5)}/><path d="M3 6h24" ${traco(5)}/>`;
  /** O banquinho (160 × 80, os pés da frente em y = 74) com a faixa da cor do time. */
  const TIME = { e: '#4F86C6', d: '#E5645E' };
  const banco = (cor) => `<ellipse cx="80" cy="74" rx="74" ry="6" fill="rgba(0,0,0,.25)"/><path d="M22 36v36M138 36v36" ${traco(9)}/><path d="M22 36v36M138 36v36" stroke="#8A6038" stroke-width="4"/>
    <rect x="6" y="4" width="148" height="28" rx="7" fill="#D9A06A" ${traco(4)}/><path d="M14 18h132" stroke="rgba(60,30,10,.28)" stroke-width="3"/><rect x="6" y="28" width="148" height="12" rx="4" fill="${cor}" ${traco(3.5)}/>`;
  /** O fim da parede do deck (agora a quadra fica do lado dela). */
  const coluna = `<rect x="5" y="4" width="24" height="${p + 2}" rx="3" fill="#D8CBAE" ${traco(4)}/><rect x="7" y="6" width="7" height="${p - 2}" fill="rgba(0,0,0,.12)"/><path d="M5 ${p - 20}h24" ${traco(3)}/>`;
  /** Um poste visto de lado (h = a altura), com a base no chão. */
  const poste = (h, cor = '#4F86C6') => `<ellipse cx="15" cy="${h + 8}" rx="13" ry="4" fill="rgba(0,0,0,.25)"/><rect x="9" y="4" width="12" height="${h}" rx="5" fill="${cor}" ${traco(3.5)}/><path d="M13 12v${h - 20}" stroke="rgba(255,255,255,.35)" stroke-width="3" stroke-linecap="round"/><rect x="7" y="${h - 2}" width="16" height="10" rx="3" fill="#3C4334" ${traco(2.5)}/>`;
  /** A trama em losango de uma tela vista de lado (x0..x1, de y0 a y1). */
  function trama(x0, x1, y0, y1, passo = 10) {
    const w = x1 - x0; let d = '';
    for (let s = y0 - w; s < y1; s += passo) {
      const a = Math.max(s, y0); const z = Math.min(s + w, y1);
      if (z > a) d += `M${x0 + a - s} ${a}L${x0 + z - s} ${z}M${x1 - (a - s)} ${a}L${x1 - (z - s)} ${z}`;
    }
    return `<path d="${d}" stroke="#56666B" stroke-width="1.8" opacity=".8"/>`;
  }
  /** A rede vista de lado (do alto das antenas até o pé do poste da frente): a faixa branca, a trama, o cabo de baixo,
      as antenas listradas (nas linhas do lado) e o poste da frente. O de trás fica atrás de quem passa (moveis). */
  function rede() {
    const t = QUADRA.y0 - ANTENA - 6; const L = (y) => y - t;
    const a1 = L(REDE.y0 - REDE.alto); const a2 = L(REDE.y1 - REDE.alto); const c1 = L(REDE.y0 - REDE.baixo); const c2 = L(REDE.y1 - REDE.baixo);
    const antenas = [QUADRA.y0, QUADRA.y1].map((y) => `<path d="M20 ${L(y - REDE.alto)}V${L(y - ANTENA)}" stroke="${TINTA}" stroke-width="7" stroke-linecap="round"/><path d="M20 ${L(y - REDE.alto)}V${L(y - ANTENA)}" stroke="#FFF8EE" stroke-width="3.5"/><path d="M20 ${L(y - REDE.alto)}V${L(y - ANTENA)}" stroke="#E5645E" stroke-width="3.5" stroke-dasharray="9 9"/>`).join('');
    return `<rect x="7" y="${a1}" width="26" height="${c2 - a1}" rx="5" fill="#FFF8EE" opacity=".3"/>${trama(7, 33, a1, c2)}
      <path d="M7 ${a1 + 6}V${c2 - 6}M33 ${c1}V${c2 - 6}" stroke="${TINTA}" stroke-width="2.5" stroke-linecap="round" opacity=".7"/><path d="M20 ${a1}V${a2}" stroke="${TINTA}" stroke-width="11" stroke-linecap="round"/><path d="M20 ${a1}V${a2}" stroke="#FFF8EE" stroke-width="6.5" stroke-linecap="round"/>
      ${antenas}<g transform="translate(5 ${L(REDE.y1 - POSTE - 4)})">${poste(POSTE)}</g>`;
  }
  /** A tela do lado do deck, vista de lado: a trama, o corrimão de cima, a lona embaixo e os postes do meio e da frente. */
  function telaLado() {
    const a = ALAMBRADO; const [y0, y1] = LADO; const t = y0 - a - 8; const L = (y) => y - t; const meio = (y0 + y1) / 2;
    return `<rect x="5" y="${L(y0 - a)}" width="20" height="${L(y1) - L(y0 - a)}" rx="4" fill="#C9D8DC" opacity=".22"/>${trama(5, 25, L(y0 - a), L(y1))}
      <path d="M6 ${L(y0 - a)}V${L(y1 - a)}" stroke="${TINTA}" stroke-width="8" stroke-linecap="round"/><path d="M6 ${L(y0 - a)}V${L(y1 - a)}" stroke="#9AA5A8" stroke-width="3.5" stroke-linecap="round"/>
      <g transform="translate(0 ${L(meio - a - 6)})">${poste(a, '#7C8C90')}</g><g transform="translate(0 ${L(y1 - a - 6)})">${poste(a, '#7C8C90')}</g>`;
  }
  /** As luzes da noite, por cima do escuro: as estrelas do céu que aparece, os refletores e as luzinhas do jardim. */
  function luzes() {
    return `<defs>${TEMPO.gradiente('quaNL', '#FFE9A8')}</defs>
      <g class="amb-acende">${TEMPO.astrosNoite(-600, -600, gx - 30, 860, 'quaNLua')}<g transform="translate(${gx} 0)">${TEMPO.astrosNoite(-600, -600, W - gx, p - 110, 'quaNLua2')}</g>
        ${REFLETORES.map((x) => TEMPO.luz(x, ft + 34, 80, 'quaNL')).join('')}${POSTES.map((q) => TEMPO.luz(q.x - X0, q.y - COB.y0 - 62, 36, 'quaNL')).join('')}</g>`;
  }
  function moveis(movel) {
    const a = ALAMBRADO;
    const vidroLado = `<rect x="4" y="4" width="18" height="${COB.deckY - COB.yp + 76}" rx="7" fill="#7C8C90" ${traco(5)}/><path d="M13 16v${COB.deckY - COB.yp + 40}" stroke="#CDEBF3" stroke-width="5" stroke-linecap="round"/>`;
    return [
      movel(COB.x0, COB.yp + 6, 34, p + 10, coluna, COB.yp + 6),
      movel(GRADE - 11, COB.deckY + 14, 26, COB.deckY - COB.yp + 84, vidroLado, COB.deckY + 12),
      // a tela do lado do deck: o poste de trás fica atrás de quem passa; o resto, na frente
      movel(COB.x0, LADO[0] + 6, 30, a + 14, poste(a, '#7C8C90'), LADO[0]),
      movel(COB.x0, LADO[1] + 10, 30, LADO[1] + 18 - LADO[0] + a, telaLado(), LADO[1]),
      // a rede: o poste de trás e a faixa com o poste da frente
      movel(REDE.x, REDE.y0 + 6, 30, POSTE + 14, poste(POSTE), REDE.y0),
      movel(REDE.x, REDE.y1 + 14, 40, REDE.y1 + 20 - QUADRA.y0 + ANTENA, rede(), REDE.y1),
      ...Object.entries(BANCOS).map(([k, q]) => movel(q.x, q.y + 6, 160, 80, banco(TIME[k]), q.y - 20)),   // a bola em cima fica na frente dele
      ...ARBUSTOS.map((q) => { const r = ARTE[q.t]; return movel(q.x, q.y + 8, r.w, r.h, r.svg, q.y); }),
      ...POSTES.map((q) => movel(q.x, q.y + 4, 30, 80, posteJardim, q.y)),
      movel(X0 + W / 2, COB.y1, W, H, luzes(), 4950, 'amb-noite'),
    ].join('');
  }

  return { X0, Y0: COB.y0, W, H, AREAS, PAREDES, FORA, QUADRA, REDE, BANCOS, PLACAR, R, PASSO, ALCANCE, CAMERA, LEVANTA, SVG_BOLA, fundo, moveis,
    nova, noBanco, segurar, lancar, golpe, solta, mao, tempoSaque, tempoGolpe, tempoCorte, lado, outro, naQuadra, perto, prender, alcanca, avancar, prever, distancia, limpo };
})();

window.AmbQuadra = AmbQuadra;
