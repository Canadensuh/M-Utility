/* =========================================================
   fliperama-jogos.js — os jogos do Fliperama do Helpy
   - Esteira Maluca (ritmo): as caixas com setas descem as esteiras no tempo da música
     (← ↓ ↑ → ou A S W D). Contra a CPU vale o tempo; contra outra pessoa, o último com fôlego.
   - Torre de Pallet: o Helpy balança no guindaste e solta as caixas. Sozinho ou em duelo.
   - Helpy Entregador: corrida sem fim (pula / abaixa), com caixas para subir em cima,
     dia e noite, e lugares diferentes pelo caminho.
   - Sobe, Helpy! (subida): pula de plataforma em plataforma, da terra até a lua.
   - Guitarra do Helpy: as notas descem pelo braço da guitarra (A S D ← →); umas é só tocar,
     outras é segurar. A energia sobe com os acertos e desce com os erros.
   - Termo do Helpy e Conexo do Helpy (palavras: true): as máquinas de lado, na parede da esquerda do
     salão. Não usam o canvas; ficam em js/fliperama-palavras.js (aqui só o nome, a cor e a arte da máquina).
     PALAVRAS = false tira os dois do salão e do ranking (os dados ficam guardados).
   Cada fábrica recebe a "api" da partida (js/fliperama.js): pontos, extra, heroi, rival,
   fim (acabou sozinho), caiu (perdeu o duelo) e duelo ({ semente, enviar } ou null).
   A música e os sons são gerados pelo navegador (sem arquivos).
   ========================================================= */

const FlipJogos = (() => {
  const W = 960;
  const H = 540;
  const TINTA = '#23291B';
  const PALAVRAS = true;    // Termo e Conexo (false = somem do salão e do ranking; os dados ficam guardados)

  const JOGOS = [
    { id: 'ritmo', nome: 'Esteira Maluca', cor: '#E39B3B', teclas: ['←', '↓', '↑', '→'], unidade: 'segundos', solo: 'Contra a CPU', duelo: true, cpu: true },
    { id: 'torre', nome: 'Torre de Pallet', cor: '#4F86C6', teclas: ['Espaço'], unidade: 'caixas', solo: 'Jogar solo', duelo: true },
    { id: 'entregador', nome: 'Helpy Entregador', cor: '#5E9C45', teclas: ['↑', '↓'], unidade: 'metros', solo: 'Jogar' },
    { id: 'subida', nome: 'Sobe, Helpy!', cor: '#8A63C9', teclas: ['←', '→'], unidade: 'metros', solo: 'Jogar' },
    { id: 'guitarra', nome: 'Guitarra do Helpy', cor: '#D64C62', teclas: ['A', 'S', 'D', '←', '→'], unidade: 'pontos', solo: 'Jogar' },
    { id: 'termo', nome: 'Termo do Helpy', cor: '#2E8C7C', teclas: ['A–Z', 'Enter', '⌫'], unidade: 'vitórias', solo: 'Jogar', palavras: true },
    { id: 'conexo', nome: 'Conexo do Helpy', cor: '#B8487E', teclas: ['Mouse'], unidade: 'vitórias', solo: 'Jogar', palavras: true },
  ].filter((j) => PALAVRAS || !j.palavras);

  // ---------- utilidades ----------
  const aleat = (a, b) => a + Math.random() * (b - a);
  const escolhe = (l) => l[Math.floor(Math.random() * l.length)];
  const limita = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, f) => a + (b - a) * f;
  /** Número "aleatório" fixo de cada posição (o cenário não muda quando passa de novo). */
  const fixo = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  /** Sorteio com semente: no duelo, os dois recebem a mesma música. */
  function sorteador(semente) {
    let a = semente >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mistura = (a, b, f) => { const x = rgb(a); const y = rgb(b); return `#${x.map((v, i) => Math.round(lerp(v, y[i], limita(f, 0, 1))).toString(16).padStart(2, '0')).join('')}`; };
  /** Repete um desenho pelo cenário que anda: fn(x na tela, sorteio fixo, índice). */
  function repetir(desloc, passo, margem, fn) {
    for (let i = Math.floor((desloc - margem) / passo); i * passo - desloc < W + margem; i++) fn(i * passo - desloc, fixo(i), i);
  }

  // ---------- som ----------
  let audio = null;
  let ruido = null;
  function ctxAudio() {
    if (window.Helpy?.somLigado && !Helpy.somLigado()) return null;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      return audio;
    } catch { return null; }
  }
  /** Uma nota. em = daqui a quantos segundos. */
  function nota(freq, dur, { tipo = 'square', vol = 0.05, desliza = 0, em = 0 } = {}) {
    const a = ctxAudio();
    if (!a) return;
    const t = a.currentTime + Math.max(0, em);
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = tipo;
    o.frequency.setValueAtTime(freq, t);
    if (desliza) o.frequency.exponentialRampToValueAtTime(Math.max(35, freq + desliza), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  function chiado(dur, { vol = 0.05, corte = 5000, em = 0 } = {}) {
    const a = ctxAudio();
    if (!a) return;
    if (!ruido) {
      ruido = a.createBuffer(1, Math.ceil(a.sampleRate * 0.3), a.sampleRate);
      const d = ruido.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = a.currentTime + Math.max(0, em);
    const s = a.createBufferSource();
    s.buffer = ruido;
    const f = a.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = corte;
    const g = a.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(a.destination);
    s.start(t);
    s.stop(t + dur + 0.02);
  }
  const SOM = {
    ponto: () => nota(880, 0.07, { vol: 0.04, desliza: 220 }),
    moeda: () => { nota(988, 0.06, { vol: 0.035 }); nota(1319, 0.14, { vol: 0.035, em: 0.06 }); },
    perfeito: () => { nota(990, 0.08, { tipo: 'triangle', vol: 0.06 }); nota(1320, 0.1, { tipo: 'triangle', vol: 0.06, em: 0.07 }); },
    erro: () => nota(180, 0.22, { tipo: 'sawtooth', vol: 0.05, desliza: -90 }),
    pulo: () => nota(420, 0.12, { tipo: 'triangle', vol: 0.05, desliza: 380 }),
    pulo2: () => { nota(560, 0.1, { tipo: 'triangle', vol: 0.05, desliza: 520 }); chiado(0.12, { vol: 0.03, corte: 2500 }); },
    mola: () => nota(300, 0.28, { tipo: 'triangle', vol: 0.07, desliza: 900 }),
    baque: () => nota(120, 0.12, { tipo: 'sine', vol: 0.12, desliza: -60 }),
    queda: () => nota(300, 0.35, { tipo: 'triangle', vol: 0.06, desliza: -240 }),
    poder: () => [660, 880, 1100].forEach((f, i) => nota(f, 0.08, { tipo: 'triangle', vol: 0.05, em: i * 0.07 })),
    fim: () => [520, 390, 260].forEach((f, i) => nota(f, 0.16, { tipo: 'triangle', vol: 0.06, em: i * 0.14 })),
    conta: (ultimo) => nota(ultimo ? 1046 : 523, ultimo ? 0.3 : 0.12, { vol: 0.05 }),
    chat: () => nota(740, 0.09, { tipo: 'sine', vol: 0.04, desliza: 260 }),
  };

  // ---------- desenho (o estilo do M-Utility: traço escuro e cores de papel) ----------
  function forma(c, x, y, w, h, { r = 8, cor = '#fff', traco = TINTA, linha = 3 } = {}) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
    c.fillStyle = cor; c.fill();
    if (traco) { c.lineWidth = linha; c.strokeStyle = traco; c.stroke(); }
  }
  function circulo(c, x, y, r, cor, traco = null, linha = 3) {
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = cor; c.fill();
    if (traco) { c.lineWidth = linha; c.strokeStyle = traco; c.stroke(); }
  }
  function poligono(c, pontos, cor, traco = TINTA, linha = 3) {
    c.beginPath();
    pontos.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fillStyle = cor; c.fill();
    if (traco) { c.lineWidth = linha; c.lineJoin = 'round'; c.strokeStyle = traco; c.stroke(); }
  }
  function letra(c, txt, x, y, tam, cor = '#fff', { traco = TINTA, linha = 5, alinha = 'center' } = {}) {
    c.font = `900 ${tam}px system-ui, sans-serif`;
    c.textAlign = alinha; c.textBaseline = 'middle';
    if (traco) { c.lineWidth = linha; c.lineJoin = 'round'; c.strokeStyle = traco; c.strokeText(txt, x, y); }
    c.fillStyle = cor; c.fillText(txt, x, y);
  }
  function caixa(c, x, y, w, h, { cor = '#D9A465', rot = 0 } = {}) {
    c.save();
    c.translate(x + w / 2, y + h / 2);
    if (rot) c.rotate(rot);
    c.translate(-w / 2, -h / 2);
    forma(c, 0, 0, w, h, { r: Math.min(5, w / 3), cor });
    c.fillStyle = 'rgba(0,0,0,.12)';
    c.fillRect(w * 0.42, 1.5, w * 0.16, h - 3);
    c.fillStyle = 'rgba(255,255,255,.22)';
    c.fillRect(3, 3, Math.max(0, w - 6), Math.min(6, h * 0.15));
    c.restore();
  }
  function textoFlutuante(c, t) {
    c.save();
    c.globalAlpha = limita(t.vida / 0.5, 0, 1);
    letra(c, t.txt, t.x, t.y, t.tam || 26, t.cor || '#FFE58A', { linha: 6 });
    c.restore();
  }
  function passarTextos(lista, dt) {
    for (let i = lista.length - 1; i >= 0; i--) { const t = lista[i]; t.vida -= dt; t.y -= 40 * dt; if (t.vida <= 0) lista.splice(i, 1); }
  }
  function nuvem(c, x, y, s, cor = 'rgba(255,255,255,.85)') {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.beginPath();
    c.arc(0, 0, 22, Math.PI * 0.5, Math.PI * 1.5);
    c.arc(26, -14, 26, Math.PI, 0);
    c.arc(58, -4, 20, Math.PI * 1.3, Math.PI * 0.5);
    c.closePath();
    c.fillStyle = cor; c.fill();
    c.restore();
  }
  function ceu(c, topo, base, ate = H) {
    const g = c.createLinearGradient(0, 0, 0, ate);
    g.addColorStop(0, topo); g.addColorStop(1, base);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  function estrelas(c, forca, rolar = 0) {
    if (forca <= 0) return;
    c.fillStyle = `rgba(255,255,255,${0.85 * forca})`;
    for (let i = 0; i < 70; i++) { const s = fixo(i + 900) > 0.85 ? 3 : 1.8; c.fillRect(fixo(i) * W, (fixo(i + 300) * H + rolar) % H, s, s); }
  }
  const relogio = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  /* =========================================================
     1 · ESTEIRA MALUCA (o jogo de música)
     ========================================================= */
  function ritmo(api) {
    const COLS = [{ cor: '#F0A640', g: 180 }, { cor: '#5B9BE0', g: 90 }, { cor: '#6FBF52', g: 270 }, { cor: '#E5645E', g: 0 }];   // ← ↓ ↑ →
    const TECLA = { ArrowLeft: 0, KeyA: 0, ArrowDown: 1, KeyS: 1, ArrowUp: 2, KeyW: 2, ArrowRight: 3, KeyD: 3 };
    const PASSO = 66;
    const LADOS = [34, 662];          // onde começa a esteira de cada um
    const ACERTO = 446;               // a linha de acertar
    const JANELA = 0.15;
    const ATRASO = api.duelo ? 0.45 : 0;   // o lado do rival anda um pouco atrás: dá tempo de o acerto dele chegar
    const INICIO = 2.4;
    // a música (inventada aqui): quatro acordes que se repetem
    const ACORDES = [[45, [0, 3, 7, 12]], [41, [0, 4, 7, 12]], [48, [0, 4, 7, 12]], [43, [0, 4, 7, 12]]];
    const PADROES = [   // em quais dos 16 pedaços do compasso cai uma nota (cada linha é um nível)
      [[0, 8], [0, 4, 8, 12], [0, 8, 12]],
      [[0, 4, 8, 12], [0, 4, 8, 10, 12], [0, 6, 8, 12]],
      [[0, 4, 6, 8, 12, 14], [0, 2, 4, 8, 12], [0, 4, 8, 10, 12, 14]],
      [[0, 2, 4, 6, 8, 12], [0, 4, 6, 8, 10, 12, 14], [0, 3, 6, 8, 12, 14]],
      [[0, 2, 4, 6, 8, 10, 12, 14], [0, 4, 6, 8, 10, 11, 12], [0, 3, 6, 8, 11, 14]],
      [[0, 2, 4, 6, 8, 10, 12, 14], [0, 2, 3, 4, 6, 8, 10, 11, 12, 14]],
    ];
    const freq = (midi) => 440 * 2 ** ((midi - 69) / 12);
    const rnd = sorteador(api.duelo ? api.duelo.semente : Math.floor(Math.random() * 1e9));

    let agora = 0;
    const compassos = [];
    const sons = [];           // o que ainda vai tocar { t, fn }
    let notas = [[], []];      // de cada lado
    let nNota = 0;
    const folego = [60, 60];
    let combo = 0;
    let perfeitas = 0;
    const textos = [];
    let brilho = [[0, 0, 0, 0], [0, 0, 0, 0]];
    const pose = [{ col: -1, t: 0 }, { col: -1, t: 0 }];
    const canto = [0, 0];      // até quando o balão de música aparece
    const emoji = ['🎵', '🎵'];
    let acabou = false;
    let novos = [];            // acertos que ainda não foram para o rival
    let proxEnvio = 0;
    const rivalSabe = new Set();

    const tempo = () => Math.max(0, agora - INICIO);
    const colX = (lado, col) => LADOS[lado] + col * PASSO + PASSO / 2;
    function compassoDe(t) {
      for (let i = compassos.length - 1; i >= 0; i--) if (compassos[i].t0 <= t) return compassos[i];
      return compassos[0];
    }

    function gerar() {
      const i = compassos.length;
      const ant = compassos[i - 1];
      const t0 = ant ? ant.t0 + ant.dur : INICIO;
      const bpm = Math.min(205, 88 + i * 3);
      const dur = 240 / bpm;
      const [raiz, tons] = ACORDES[i % 4];
      const oitava = 24 + (Math.floor(i / 8) % 2 ? 3 : 0);
      // no começo a CPU canta e o jogador repete; depois os dois cantam juntos
      const vez = api.duelo || i >= 12 ? 'juntos' : i % 2 ? 'eu' : 'cpu';
      let desenho = [];
      if (vez === 'eu') desenho = ant.desenho;
      else {
        const nivel = Math.min(PADROES.length - 1, Math.floor(i / 5));
        let ultima = -1;
        PADROES[nivel][Math.floor(rnd() * PADROES[nivel].length)].forEach((p) => {
          let col = Math.floor(rnd() * 4);
          if (col === ultima && rnd() < 0.7) col = (col + 1 + Math.floor(rnd() * 3)) % 4;
          ultima = col;
          desenho.push([p, col]);   // sempre uma caixa por vez: nunca duas na mesma fileira
        });
      }
      compassos.push({ t0, dur, bpm, desenho });
      desenho.forEach(([p, col]) => {
        const base = { n: nNota++, t: t0 + (p / 16) * dur, col, estado: 0, freq: freq(raiz + oitava + tons[col]) };
        if (vez !== 'cpu') notas[0].push({ ...base });
        if (vez !== 'eu') notas[1].push({ ...base });
      });
      // a base: bumbo, caixa, prato e baixo
      const bat = dur / 4;
      for (let b = 0; b < 4; b++) {
        const t = t0 + b * bat;
        sons.push({ t, fn: (em) => nota(150, 0.13, { tipo: 'sine', vol: 0.16, desliza: -100, em }) });
        if (b % 2) sons.push({ t, fn: (em) => chiado(0.12, { vol: 0.05, corte: 1800, em }) });
        [0, 0.5].forEach((m) => {
          sons.push({ t: t + m * bat, fn: (em) => chiado(0.035, { vol: 0.022, corte: 8000, em }) });
          if (m || b !== 3) sons.push({ t: t + m * bat, fn: (em) => nota(freq(raiz + (m && b % 2 ? 7 : 0)), bat * 0.42, { tipo: 'triangle', vol: 0.085, em }) });
        });
      }
      sons.push({ t: t0, fn: (em) => tons.slice(0, 3).forEach((x) => nota(freq(raiz + 12 + x), dur * 0.9, { tipo: 'sine', vol: 0.014, em })) });
      sons.sort((a, b) => a.t - b.t);
    }

    function cantar(lado, col) {
      brilho[lado][col] = 1;
      pose[lado] = { col, t: 0.22 };
      canto[lado] = agora + 0.7;
      emoji[lado] = ['🎵', '🎶', '🎤', '🎶'][col];
    }
    function perder(q, x, txt) {
      folego[0] = Math.max(0, folego[0] - q);
      combo = 0; perfeitas = 0;
      if (txt) textos.push({ txt, x, y: ACERTO - 60, vida: 0.55, cor: '#FF8A80', tam: 24 });
      if (folego[0] > 0 || acabou) return;
      acabou = true; SOM.queda();
      api.heroi({ humor: 'triste', tremer: true });
      const t = tempo();
      if (api.duelo) api.caiu(t); else setTimeout(() => api.fim(Math.floor(t)), 900);
    }
    function apertar(col) {
      if (acabou || agora < INICIO - 0.3) return;
      const n = notas[0].find((x) => !x.estado && x.col === col && Math.abs(x.t - agora) <= JANELA);
      if (!n) { brilho[0][col] = 0.4; perder(1.5, 0); return; }
      const d = Math.abs(n.t - agora);
      n.estado = 1;
      combo += 1;
      cantar(0, col);
      nota(n.freq, 0.2, { vol: 0.05 });
      let j;
      if (d <= 0.055) {
        j = ['PERFEITO!', '#FFE58A', 3];
        perfeitas += 1;
        if (perfeitas % 10 === 0) {
          folego[0] = Math.min(100, folego[0] + 8);
          textos.push({ txt: `COMBO x${perfeitas}`, x: LADOS[0] + PASSO * 2, y: 250, vida: 0.9, tam: 32 });
          SOM.poder();
          api.heroi({ humor: 'comemorando' });
        }
      } else { perfeitas = 0; j = d <= 0.1 ? ['ÓTIMO', '#B5F08A', 1.8] : ['BOM', '#CFE4FF', 0.5]; }
      folego[0] = Math.min(100, folego[0] + j[2]);
      textos.push({ txt: j[0], x: LADOS[0] + PASSO * 2, y: ACERTO - 90, vida: 0.4, cor: j[1], tam: 24 });
      if (textos.length > 8) textos.shift();
      novos.push(n.n);
    }

    function seta(c, x, y, col, tam, cor) {
      c.save(); c.translate(x, y); c.rotate((COLS[col].g * Math.PI) / 180);
      const s = tam / 2;
      poligono(c, [[s, 0], [0, -s], [0, -s * 0.42], [-s, -s * 0.42], [-s, s * 0.42], [0, s * 0.42], [0, s]], cor);
      c.restore();
    }
    function barra(c, x, y, v, cor) {
      forma(c, x - 62, y, 124, 20, { r: 10, cor: '#1B2114' });
      const w = 116 * limita(v / 100, 0, 1);
      if (w > 2) forma(c, x - 58, y + 4, Math.max(w, 9), 12, { r: 4, cor: v < 25 ? (Math.floor(agora * 6) % 2 ? '#FF8A80' : '#E0625A') : cor, traco: null });
      if (w > 8) { c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x - 54, y + 6, w - 8, 3); }
    }
    function pista(c, l, vel) {
      const t = l ? agora - ATRASO : agora;
      forma(c, LADOS[l] - 8, -14, PASSO * 4 + 16, H + 40, { r: 10, cor: '#2D3227' });
      c.fillStyle = '#454D3B'; c.fillRect(LADOS[l], 0, PASSO * 4, H);
      c.fillStyle = 'rgba(255,255,255,.07)';
      for (let y = ((t * vel) % 44) - 44; y < H; y += 44) c.fillRect(LADOS[l], y, PASSO * 4, 4);
      for (let k = 0; k < 4; k++) {
        const b = brilho[l][k];
        if (k) { c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(LADOS[l] + k * PASSO - 1.5, 0, 3, H); }
        if (b > 0) {
          c.save(); c.globalAlpha = b * 0.4;
          const g = c.createLinearGradient(0, ACERTO, 0, 180);
          g.addColorStop(0, COLS[k].cor); g.addColorStop(1, 'rgba(255,255,255,0)');
          c.fillStyle = g; c.fillRect(LADOS[l] + k * PASSO, 180, PASSO, ACERTO - 180);
          c.restore();
        }
        const e = 1 + b * 0.14;
        forma(c, colX(l, k) - 27 * e, ACERTO - 27 * e, 54 * e, 54 * e, { r: 10, cor: b > 0.3 ? mistura(COLS[k].cor, '#FFFFFF', b * 0.5) : '#20261A' });
        seta(c, colX(l, k), ACERTO, k, 30 * e, b > 0.3 ? '#fff' : '#7C8770');
      }
      for (const n of notas[l]) {
        const y = ACERTO - (n.t - t) * vel;
        if (y < -40) break;
        if (n.estado === 1 || y > H + 40) continue;
        const x = colX(l, n.col);
        c.save();
        if (n.estado === 2) c.globalAlpha = 0.35;
        forma(c, x - 27, y - 25, 54, 50, { r: 7, cor: '#D9A465' });
        c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(x - 24, y - 22, 48, 6);
        forma(c, x - 20, y - 18, 40, 36, { r: 6, cor: COLS[n.col].cor, linha: 2 });
        seta(c, x, y, n.col, 24, '#fff');
        c.restore();
      }
    }
    function balao(c, x, l) {
      if (canto[l] < agora) return;
      const s = 1 + pose[l].t * 0.9;
      c.save(); c.translate(x, 290); c.scale(s, s);
      poligono(c, [[-9, -4], [9, -4], [0, 12]], '#FFF8EE');
      forma(c, -34, -48, 68, 46, { r: 16, cor: '#FFF8EE' });
      c.fillStyle = '#FFF8EE'; c.fillRect(-7, -6, 14, 5);
      c.fillStyle = TINTA; c.font = '26px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(emoji[l], 0, -24);
      c.restore();
    }

    return {
      iniciar() {
        for (let i = 0; i < 3; i++) gerar();
        api.pontos(0);
        api.heroi({ x: 392, y: 508, tam: 142, humor: 'feliz' });
        api.rival({ x: 568, y: 508, tam: 142, humor: 'feliz' });
      },
      tecla(k, solto) { if (!solto && k in TECLA) apertar(TECLA[k]); },
      clique(x) { const col = Math.floor((x - LADOS[0]) / PASSO); if (col >= 0 && col < 4) apertar(col); },
      receber(d) {
        if (Number.isFinite(d.f)) folego[1] = limita(d.f, 0, 100);
        if (Array.isArray(d.h)) d.h.slice(0, 60).forEach((n) => { if (Number.isInteger(n)) rivalSabe.add(n); });
      },
      passo(dt) {
        const antes = agora;
        agora += dt;
        if (antes < INICIO) {
          const f = Math.ceil((INICIO - agora) / 0.7);
          if (f !== Math.ceil((INICIO - antes) / 0.7) && f < 4 && f >= 0) SOM.conta(f <= 0);
        }
        while (compassos[compassos.length - 1].t0 < agora + 6) gerar();
        while (sons.length && sons[0].t < agora + 0.12) { const s = sons.shift(); if (!acabou && s.t > agora - 0.1) s.fn(s.t - agora); }
        // passou da linha sem acertar
        for (const n of notas[0]) {
          if (acabou || n.t > agora) break;
          if (!n.estado && agora - n.t > JANELA) {
            n.estado = 2;
            api.heroi({ humor: 'surpreso' });
            perder(Math.min(20, 7 + tempo() * 0.09), colX(0, n.col), 'ERROU');
          }
        }
        // o outro lado: a CPU, ou o que o rival mandou
        const la = agora - ATRASO;
        for (const n of notas[1]) {
          if (n.t > la) break;
          if (n.estado) continue;
          if (!api.duelo) { n.estado = 1; cantar(1, n.col); nota(n.freq, 0.2, { tipo: 'triangle', vol: 0.06 }); }
          else if (rivalSabe.delete(n.n)) { n.estado = 1; cantar(1, n.col); nota(n.freq * 0.5, 0.14, { tipo: 'triangle', vol: 0.025 }); }
          else if (la - n.t > 0.35) n.estado = 2;
        }
        notas = notas.map((l) => (l.length && l[0].t < agora - 1.5 ? l.filter((n) => n.t > agora - 1.5) : l));
        if (api.duelo && agora > proxEnvio) {
          proxEnvio = agora + 0.25;
          api.duelo.enviar({ f: Math.round(folego[0]), h: novos });
          novos = [];
        }
        const quica = Math.abs(Math.sin(((agora - INICIO) * Math.PI) / (compassoDe(agora).dur / 4))) * 4;
        [0, 1].forEach((l) => {
          brilho[l] = brilho[l].map((b) => Math.max(0, b - dt * 5));
          pose[l].t = Math.max(0, pose[l].t - dt);
          const p = pose[l].t > 0 ? pose[l].col : -1;
          const o = { inclina: p === 0 ? -13 : p === 3 ? 13 : 0, pula: p === 2 ? 20 : quica, achata: p === 1 ? 0.86 : 1 };
          if (l) api.rival(o); else if (!acabou) api.heroi(o);
        });
        if (!acabou) api.pontos(Math.floor(tempo()));
        passarTextos(textos, dt);
      },
      desenhar(c) {
        const cp = compassoDe(agora);
        const pulso = agora < INICIO ? 0 : 1 - (((agora - cp.t0) / (cp.dur / 4)) % 1);
        // o palco no galpão
        ceu(c, '#2B2140', '#5A3B5E', 420);
        [[180, '#F0A640'], [480, '#FFF1C2'], [780, '#5B9BE0']].forEach(([x, cor], i) => {
          const a = Math.sin(agora * 0.8 + i * 2) * 90;
          c.save(); c.globalAlpha = 0.1 + pulso * 0.12;
          poligono(c, [[x - 14, 0], [x + 14, 0], [x + a + 110, 430], [x + a - 110, 430]], cor, null);
          c.restore();
        });
        c.fillStyle = '#3A2A28'; c.fillRect(0, 430, W, 110);
        c.fillStyle = '#7A5638'; c.fillRect(0, 430, W, 10);
        c.fillStyle = 'rgba(0,0,0,.15)';
        for (let i = 0; i < W; i += 80) c.fillRect(i, 440, 3, 100);
        // a caixa de som, no fundo do palco
        const s = 1 + pulso * 0.06;
        forma(c, 450, 330, 60, 104, { r: 7, cor: '#2D3227' });
        circulo(c, 480, 356, 11 * s, '#6B7560', TINTA, 2.5);
        circulo(c, 480, 400, 22 * s, '#6B7560', TINTA, 2.5);
        circulo(c, 480, 400, 8 * s, '#C9C1A8');
        const vel = 300 + Math.min(260, tempo() * 2.6);
        pista(c, 0, vel); pista(c, 1, vel);
        // fôlego (contra a CPU, só o do jogador) e o balão de música
        barra(c, 392, 324, folego[0], '#7FD15A');
        if (api.duelo) barra(c, 568, 324, folego[1], '#5BB0E0');
        balao(c, 392, 0); balao(c, 568, 1);
        // o contador no meio
        const e = 1 + pulso * 0.04;
        c.save(); c.translate(480, 52); c.scale(e, e);
        forma(c, -80, -32, 160, 64, { r: 14, cor: '#12180D' });
        letra(c, relogio(tempo()), 0, 2, 42, '#9FE870', { traco: null });
        c.restore();
        letra(c, `${Math.round(cp.bpm)} BPM`, 480, 102, 15, '#FFE58A', { linha: 4 });
        if (combo > 3) letra(c, `${combo}`, 480, 160, Math.round(44 + Math.min(20, combo * 0.2) + pulso * 4), '#fff', { linha: 8 });
        if (agora < INICIO) { const f = Math.ceil((INICIO - agora) / 0.7); if (f < 4) letra(c, String(f), 480, 215, 100, '#FFE58A', { linha: 14 }); }
        else if (agora < INICIO + 0.6) letra(c, 'JÁ!', 480, 215, 90, '#9FE870', { linha: 14 });
        textos.forEach((t) => textoFlutuante(c, t));
      },
    };
  }

  /* =========================================================
     2 · TORRE DE PALLET (sozinho no centro, ou um de cada lado)
     ========================================================= */
  function torre(api) {
    const ALT = 38;
    const CHAO = 500;
    const QUEDA = 116;         // a altura entre o topo da pilha e a caixa pendurada
    const CORES = ['#D9A465', '#C99257', '#E2B37A', '#BF8A50'];
    const LIMITE = 5;          // no duelo: segundos para soltar (não dá para ficar parado esperando)

    /** Uma torre. x0..x1: o pedaço da tela dela. ator: quem balança no guindaste. */
    function criar({ x0, x1, larg, ator, meu }) {
      const meio = (x0 + x1) / 2;
      const T = { x0, pilha: [{ x: meio - larg / 2, w: larg }], atual: null, caindo: null, pedacos: [], textos: [], camera: 0, seguidas: 0, n: 0, acabou: false, hx: meio, resta: LIMITE, fila: [] };
      const topo = () => CHAO - 26 - (T.pilha.length - 1) * ALT;
      const gancho = () => topo() - QUEDA - ALT + T.camera;   // a altura da caixa pendurada, na tela
      T.nova = () => {
        const base = T.pilha[T.pilha.length - 1];
        const esq = T.pilha.length % 2 === 0;
        T.atual = { x: esq ? x0 + 14 : x1 - 14 - base.w, w: base.w, dir: esq ? 1 : -1, cor: CORES[T.pilha.length % CORES.length] };
        T.resta = LIMITE;
      };
      T.soltar = (x) => {
        if (!T.atual || T.caindo || T.acabou) return false;
        if (x !== undefined) T.atual.x = x;
        T.caindo = { ...T.atual, y: topo() - QUEDA - ALT, vy: 0 };
        T.atual = null;
        return true;
      };
      function assentar() {
        const b = T.caindo;
        T.caindo = null;
        const base = T.pilha[T.pilha.length - 1];
        const esq = Math.max(b.x, base.x);
        const sobra = Math.min(b.x + b.w, base.x + base.w) - esq;
        const lado = b.x < base.x ? -1 : 1;
        if (sobra <= 0) {
          T.pedacos.push({ x: b.x, y: topo() - ALT, w: b.w, cor: b.cor, vx: lado * 120, vy: 0, rot: 0, vr: lado * 3 });
          T.acabou = true;
          ator({ humor: 'triste', tremer: true });
          if (meu) { SOM.queda(); T.aoCair?.(); }
          return;
        }
        let nx = esq;
        let nw = sobra;
        if (Math.abs(b.x - base.x) <= 6) {
          // perfeito: encaixa certinho (e, a partir de 3 seguidas, a caixa cresce um pouco)
          nx = base.x; nw = base.w;
          T.seguidas += 1;
          const cresce = T.seguidas >= 3 ? Math.max(0, Math.min(16, larg * 1.15 - nw)) : 0;
          nx -= cresce / 2; nw += cresce;
          if (meu) SOM.perfeito();
          T.textos.push({ txt: 'PERFEITO!', x: nx + nw / 2, y: topo() - ALT - 18, vida: 0.8, tam: meu ? 26 : 20 });
          ator({ humor: 'comemorando' });
        } else {
          T.seguidas = 0;
          if (meu) SOM.baque();
          const corte = lado < 0 ? { x: b.x, w: base.x - b.x } : { x: base.x + base.w, w: b.x + b.w - (base.x + base.w) };
          T.pedacos.push({ ...corte, y: topo() - ALT, cor: b.cor, vx: lado * 90, vy: 0, rot: 0, vr: lado * 2.5 });
        }
        T.pilha.push({ x: nx, w: nw, cor: b.cor });
        T.n += 1;
        T.nova();
      }
      T.passo = (dt) => {
        const v = Math.min(760, (api.duelo ? 200 : 240) + T.n * (api.duelo ? 11 : 14));
        if (T.atual && !T.acabou) {
          T.atual.x += T.atual.dir * v * dt;
          if (T.atual.x < x0 + 14) { T.atual.x = x0 + 14; T.atual.dir = 1; }
          if (T.atual.x + T.atual.w > x1 - 14) { T.atual.x = x1 - 14 - T.atual.w; T.atual.dir = -1; }
          T.resta -= dt;
        }
        if (T.caindo) {
          T.caindo.vy += 2800 * dt; T.caindo.y += T.caindo.vy * dt;
          if (T.caindo.y >= topo() - ALT || T.fila.length > 1) assentar();
        }
        T.pedacos.forEach((p) => { p.vy += 1800 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; });
        T.pedacos = T.pedacos.filter((p) => p.y < CHAO + 200);
        T.camera += (Math.max(0, 330 - topo()) - T.camera) * Math.min(1, dt * 5);
        const a = T.atual || T.caindo;
        if (a) T.hx += (a.x + a.w / 2 - T.hx) * Math.min(1, dt * (T.atual ? 16 : 4));
        ator({ x: T.hx, y: gancho() - 20, inclina: T.atual ? T.atual.dir * 5 : 0 });
        passarTextos(T.textos, dt);
      };
      T.desenhar = (c) => {
        c.save();
        c.beginPath(); c.rect(x0, 0, x1 - x0, H); c.clip();
        // o céu muda conforme a torre sobe: dia, fim de tarde, noite
        const alto = limita(T.camera / 3600, 0, 1);
        const g = c.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, mistura(mistura('#8CCBEF', '#3E5A9C', alto * 2), '#141433', alto * 2 - 1));
        g.addColorStop(1, mistura(mistura('#E8F4F8', '#E9A98A', alto * 2), '#3B2F63', alto * 2 - 1));
        c.fillStyle = g; c.fillRect(x0, 0, x1 - x0, H);
        estrelas(c, limita(alto * 2 - 0.9, 0, 1), T.camera * 0.2);
        c.translate(0, T.camera);
        for (let i = 0; i < 14; i++) {
          const h = 60 + fixo(i + 40) * 170;
          c.fillStyle = mistura('#A9BCC4', '#7E97A6', fixo(i)); c.fillRect(i * 72, CHAO - h, 66, h);
          c.fillStyle = 'rgba(255,255,255,.35)';
          for (let y = CHAO - h + 14; y < CHAO - 16; y += 26) for (let x = 10; x < 56; x += 20) c.fillRect(i * 72 + x, y, 9, 12);
        }
        for (let i = 0; i < 26; i++) nuvem(c, fixo(i * 3) * W, 210 - i * 170, 0.7 + fixo(i + 7) * 0.6, 'rgba(255,255,255,.7)');
        c.fillStyle = '#6E7468'; c.fillRect(x0, CHAO, x1 - x0, 300);
        c.fillStyle = '#8C9284'; c.fillRect(x0, CHAO, x1 - x0, 8);
        // o pallet e as caixas
        const p = T.pilha[0];
        forma(c, p.x, CHAO - 26, p.w, 14, { r: 3, cor: '#A8794A' });
        for (let i = 0; i < 4; i++) forma(c, p.x + 6 + i * ((p.w - 36) / 3), CHAO - 12, 24, 12, { r: 2, cor: '#8A6038', linha: 2 });
        T.pilha.forEach((b, i) => { const y = CHAO - 26 - i * ALT; if (i && y + T.camera < H + 40) caixa(c, b.x, y, b.w, ALT, { cor: b.cor }); });
        T.pedacos.forEach((b) => caixa(c, b.x, b.y, b.w, ALT, { cor: b.cor, rot: b.rot }));
        if (T.caindo) caixa(c, T.caindo.x, T.caindo.y, T.caindo.w, ALT, { cor: T.caindo.cor });
        T.textos.forEach((t) => textoFlutuante(c, t));
        c.translate(0, -T.camera);
        // o guindaste: os cabos, a plataforma do Helpy e a caixa pendurada
        const y = gancho();
        c.strokeStyle = TINTA; c.lineWidth = 3;
        [-52, 52].forEach((dx) => { c.beginPath(); c.moveTo(T.hx + dx, 0); c.lineTo(T.hx + dx, y - 20); c.stroke(); });
        forma(c, T.hx - 60, y - 22, 120, 14, { r: 6, cor: '#F2C14E' });
        c.fillStyle = TINTA;
        for (let i = -48; i < 50; i += 24) { c.beginPath(); c.moveTo(T.hx + i, y - 20); c.lineTo(T.hx + i + 9, y - 20); c.lineTo(T.hx + i + 3, y - 10); c.lineTo(T.hx + i - 6, y - 10); c.fill(); }
        if (T.atual) {
          c.lineWidth = 3; c.beginPath(); c.moveTo(T.hx, y - 8); c.lineTo(T.atual.x + T.atual.w / 2, y + 1); c.stroke();
          caixa(c, T.atual.x, y, T.atual.w, ALT, { cor: T.atual.cor });
          if (api.duelo) {
            forma(c, T.hx - 40, 10, 80, 10, { r: 5, cor: '#12180D', linha: 2 });
            c.fillStyle = T.resta < 1.6 ? '#FF8A80' : '#9FE870'; c.fillRect(T.hx - 37, 13, 74 * limita(T.resta / LIMITE, 0, 1), 4);
          }
        }
        c.restore();
        if (api.duelo) {
          const px = meu ? x0 + 14 : x1 - 84;
          forma(c, px, H - 66, 70, 50, { r: 12, cor: '#12180D' });
          letra(c, String(T.n), px + 35, H - 40, 32, meu ? '#9FE870' : '#8FD0FF', { traco: null });
        } else letra(c, `${(T.n * 0.4).toFixed(1).replace('.', ',')} m`, W - 24, H - 22, 18, '#fff', { alinha: 'right', linha: 4 });
      };
      return T;
    }

    let minha = null;
    let dele = null;
    let t = 0;
    function soltar() {
      const x = minha.atual?.x;
      if (minha.soltar()) api.duelo?.enviar({ x: Math.round((x - minha.x0) * 100) / 100 });
    }
    return {
      iniciar() {
        if (api.duelo) {
          minha = criar({ x0: 0, x1: 474, larg: 168, ator: api.heroi, meu: true });
          dele = criar({ x0: 486, x1: 960, larg: 168, ator: api.rival, meu: false });
          dele.nova();
          minha.aoCair = () => api.caiu(t);
        } else {
          minha = criar({ x0: 0, x1: W, larg: 250, ator: api.heroi, meu: true });
          minha.aoCair = () => setTimeout(() => api.fim(minha.n), 900);
        }
        minha.nova();
        api.pontos(0);
        api.heroi({ tam: 108, humor: 'feliz' });
        api.rival({ tam: 108, humor: 'feliz' });
        minha.passo(0.001); dele?.passo(0.001);
      },
      tecla(k, solto) { if (!solto && (k === 'Space' || k === 'ArrowDown' || k === 'KeyS' || k === 'Enter')) soltar(); },
      clique() { soltar(); },
      receber(d) { if (dele && Number.isFinite(d.x) && dele.fila.length < 20) dele.fila.push(limita(d.x, -20, 480)); },
      passo(dt) {
        t += dt;
        if (api.duelo && minha.atual && minha.resta <= 0) soltar();
        minha.passo(dt);
        if (dele) {
          if (dele.fila.length && dele.atual && !dele.caindo) dele.soltar(dele.x0 + dele.fila.shift());
          dele.passo(dt);
        }
        api.pontos(minha.n);
      },
      desenhar(c) {
        minha.desenhar(c);
        if (dele) { dele.desenhar(c); forma(c, 474, -10, 12, H + 20, { r: 2, cor: '#F2C14E' }); }
      },
    };
  }

  /* =========================================================
     3 · HELPY ENTREGADOR
     ========================================================= */
  function entregador(api) {
    const CHAO = 452;
    const HX = 190;
    const LUGARES = [
      { id: 'cidade', nome: 'Cidade', chao: '#5B5F57', borda: '#7C8075', faixa: '#F2D27A' },
      { id: 'floresta', nome: 'Floresta', chao: '#6B4F33', borda: '#6FA24A', faixa: '#5C432A' },
      { id: 'praia', nome: 'Praia', chao: '#E3C68A', borda: '#F1DDAE', faixa: '#D2B173' },
      { id: 'deserto', nome: 'Deserto', chao: '#CF9552', borda: '#E2B36F', faixa: '#B98144' },
      { id: 'neve', nome: 'Serra gelada', chao: '#C4D8E6', borda: '#F4FAFF', faixa: '#A9C3D6' },
    ];
    const TRECHO = 9000;       // quanto dura cada lugar
    const DIA = 34000;         // um dia inteiro (amanhece, anoitece)
    let y = 0;                 // a altura dos pés
    let vy = 0;
    let noChao = true;
    let pulos = 0;             // 1 = já pulou; 2 = já deu o pulo duplo (no ar)
    let poeira = [];           // a nuvenzinha do pulo duplo
    let abaixado = false;
    let distancia = 0;
    let bonus = 0;
    let pacotes = 0;
    let veloc = 390;
    let falta = 620;           // até o próximo desafio
    let coisas = [];
    const textos = [];
    let morreu = false;
    let ultimoTipo = '';
    const pontos = () => Math.floor(distancia / 40) + bonus;
    const lugarEm = (d) => Math.floor(d / TRECHO) % LUGARES.length;

    // ---------- os desafios (cada um devolve o comprimento dele) ----------
    const pacote = (x, alt) => coisas.push({ tipo: 'pacote', x, w: 38, h: 34, alt });
    const bloco = (x, colunas, andares) => coisas.push({ tipo: 'bloco', x, w: colunas * 52, h: andares * 50, colunas, andares });
    const noCaminho = (x) => coisas.push({ tipo: 'chao', x, w: 44, h: 58 });
    const voando = (x) => coisas.push({ tipo: 'ar', x, w: 66, h: 46, alt: 76, fase: Math.random() * 6 });   // agachado passa por baixo
    const DESAFIOS = {
      chao(x) { noCaminho(x); if (Math.random() < 0.35) pacote(x + 3, 160); return 44; },
      ar(x) { voando(x); if (Math.random() < 0.4) pacote(x + 12, 8); return 66; },
      caixas(x) { bloco(x, 1, distancia > 5000 && Math.random() < 0.4 ? 2 : 1); return 52; },
      buraco(x) { const w = limita(veloc * 0.24, 90, 190); coisas.push({ tipo: 'buraco', x, w }); if (Math.random() < 0.5) pacote(x + w / 2 - 19, 150); return w; },
      escada(x) {   // sobe pelas caixas empilhadas
        const c = 3 + Math.floor(veloc / 260);
        bloco(x, c, 1); bloco(x + c * 52, c, 2);
        pacote(x + c * 52 + 60, 118); pacote(x + c * 52 + 110, 118);
        if (Math.random() < 0.5) return c * 104;
        bloco(x + c * 104, c, 3); pacote(x + c * 104 + 70, 168);
        return c * 156;
      },
      ilhas(x) {    // pilhas no meio do buraco: pula de uma para a outra
        const vao = veloc * 0.3;
        const c = 3 + Math.floor(veloc / 240);
        const n = 2 + Math.floor(Math.random() * 3);
        let fim = x + vao;
        for (let i = 0; i < n; i++) { const a = 1 + Math.floor(Math.random() * 2); bloco(fim, c, a); pacote(fim + c * 26 - 19, a * 50 + 20); fim += c * 52 + vao; }
        coisas.unshift({ tipo: 'buraco', x, w: fim - x });
        return fim - x;
      },
      dupla(x) { const d = veloc * 0.95; noCaminho(x); voando(x + d); return d + 66; },
    };
    function gerar() {
      const opcoes = ['chao', 'chao', 'ar', 'ar', 'caixas', 'buraco'];
      if (distancia > 2500) opcoes.push('escada', 'escada', 'buraco');
      if (distancia > 5500) opcoes.push('ilhas', 'ilhas', 'dupla');
      let tipo = escolhe(opcoes);
      if (tipo === ultimoTipo) tipo = escolhe(opcoes);
      ultimoTipo = tipo;
      falta = DESAFIOS[tipo](W + 80) + veloc * aleat(0.72, 1.25) + 50;
    }
    function bater() {
      if (morreu) return;
      morreu = true; SOM.erro();
      api.heroi({ humor: 'triste', tremer: true });
      setTimeout(() => api.fim(pontos()), 850);
    }
    /** A altura do que está debaixo dos pés (o buraco não tem chão). */
    function apoio() {
      let h = coisas.some((o) => o.tipo === 'buraco' && HX > o.x + 12 && HX < o.x + o.w - 12) ? -999 : 0;
      coisas.forEach((o) => { if (o.tipo === 'bloco' && HX + 20 > o.x && HX - 20 < o.x + o.w && y >= o.h - 16) h = Math.max(h, o.h); });
      return h;
    }

    // ---------- os cenários: (canvas, distância, noite de 0 a 1) ----------
    function pinheiro(c, x, h, cor, tronco) {
      c.fillStyle = tronco; c.fillRect(x - 6, CHAO - 26, 12, 26);
      [0, 1, 2].forEach((k) => { const b = CHAO - 20 - k * h * 0.26; const l = h * 0.28 - k * h * 0.05; poligono(c, [[x - l, b], [x + l, b], [x, b - h * 0.42]], cor, null); });
    }
    const CENAS = {
      cidade(c, d, n) {
        repetir(d * 0.12, 92, 120, (x, r, i) => { const h = 150 + r * 170; c.fillStyle = mistura('#B9BFC4', '#3A4260', n); c.fillRect(x, CHAO - h, 96, h); if (i % 4 === 0) c.fillRect(x + 44, CHAO - h - 36, 6, 36); });
        repetir(d * 0.28, 118, 140, (x, r, i) => {
          const h = 90 + fixo(i + 50) * 170;
          c.fillStyle = mistura(['#D8B48E', '#C9927A', '#A9B6A0', '#D6C79E'][Math.abs(i) % 4], '#2C3350', n * 0.75); c.fillRect(x, CHAO - h, 104, h);
          for (let k = 0; CHAO - h + 14 + k * 30 < CHAO - 24; k++) for (let j = 0; j < 3; j++) {
            c.fillStyle = n > 0.4 && fixo(i * 31 + k * 7 + j) > 0.45 ? '#FFE08A' : `rgba(255,255,255,${0.35 * (1 - n * 0.7)})`;
            c.fillRect(x + 12 + j * 30, CHAO - h + 14 + k * 30, 14, 16);
          }
        });
        repetir(d * 0.6, 420, 100, (x) => {
          c.fillStyle = '#3B4038'; c.fillRect(x, CHAO - 150, 7, 150); c.fillRect(x, CHAO - 152, 46, 6);
          if (n > 0.3) { c.save(); c.globalAlpha = n * 0.35; poligono(c, [[x + 30, CHAO - 144], [x + 48, CHAO - 144], [x + 96, CHAO], [x - 18, CHAO]], '#FFE9A8', null); c.restore(); }
          circulo(c, x + 40, CHAO - 144, 7, n > 0.3 ? '#FFF3C4' : '#D9D5C4');
        });
      },
      floresta(c, d, n) {
        c.fillStyle = mistura('#A9CBA0', '#22384A', n);
        repetir(d * 0.08, 260, 300, (x, r) => { c.beginPath(); c.ellipse(x, CHAO, 220, 130 + r * 80, 0, Math.PI, 0); c.fill(); });
        const tronco = mistura('#6E4E30', '#2A2430', n * 0.7);
        repetir(d * 0.22, 84, 100, (x, r) => pinheiro(c, x + r * 30, 150 + r * 90, mistura('#6B9E67', '#1F3B3D', n), tronco));
        repetir(d * 0.45, 150, 100, (x, r) => pinheiro(c, x + r * 60, 190 + r * 110, mistura('#3F7A45', '#152E2C', n), tronco));
        if (n > 0.3) {   // vaga-lumes
          c.fillStyle = `rgba(230,255,140,${n * 0.9})`;
          for (let i = 0; i < 14; i++) c.fillRect(((fixo(i) * W * 1.4 - d * 0.5) % W + W) % W, CHAO - 30 - fixo(i + 9) * 160 + Math.sin(d / 90 + i) * 10, 4, 4);
        }
      },
      praia(c, d, n) {
        const mar = CHAO - 120;
        c.fillStyle = mistura('#3FA9C9', '#152B52', n); c.fillRect(0, mar, W, 120);
        for (let k = 0; k < 4; k++) repetir(d * (0.08 + k * 0.05), 170, 120, (x, r) => { c.fillStyle = `rgba(255,255,255,${0.35 - n * 0.2})`; c.fillRect(x + r * 60, mar + 14 + k * 20, 60 + r * 50, 3); });
        repetir(d * 0.1, 760, 120, (x) => {   // o barquinho
          poligono(c, [[x, mar - 4], [x + 76, mar - 4], [x + 62, mar + 12], [x + 12, mar + 12]], mistura('#B5654A', '#3B2D45', n), null);
          poligono(c, [[x + 38, mar - 70], [x + 38, mar - 8], [x + 80, mar - 8]], mistura('#FFF8EE', '#8A93B5', n), null);
        });
        c.fillStyle = mistura('#EED9A8', '#4A4A66', n * 0.75); c.fillRect(0, CHAO - 34, W, 40);
        repetir(d * 0.4, 330, 160, (x, r, i) => {
          if (i % 2) {   // coqueiro
            c.strokeStyle = mistura('#9A6B3E', '#33283A', n * 0.7); c.lineWidth = 13; c.lineCap = 'round';
            c.beginPath(); c.moveTo(x, CHAO); c.quadraticCurveTo(x + 8, CHAO - 110, x + 34, CHAO - 180); c.stroke();
            for (let k = 0; k < 6; k++) { c.save(); c.translate(x + 34, CHAO - 182); c.rotate(-2.9 + k * 0.62); c.beginPath(); c.ellipse(42, 0, 44, 10, 0.25, 0, Math.PI * 2); c.fillStyle = mistura('#4E9A4A', '#17342F', n); c.fill(); c.restore(); }
          } else {       // guarda-sol
            c.fillStyle = mistura('#EADFC8', '#6A6A80', n); c.fillRect(x - 3, CHAO - 110, 6, 110);
            [0, 1, 2, 3].forEach((k) => { c.beginPath(); c.moveTo(x, CHAO - 82); c.arc(x, CHAO - 82, 62, Math.PI + (k * Math.PI) / 4, Math.PI + ((k + 1) * Math.PI) / 4); c.closePath(); c.fillStyle = mistura(k % 2 ? '#FFF8EE' : '#E5645E', '#3A3558', n * 0.7); c.fill(); });
          }
        });
      },
      deserto(c, d, n) {
        repetir(d * 0.07, 380, 320, (x, r, i) => {
          const h = 110 + r * 90;
          if (i % 3 === 0) {   // pirâmide
            poligono(c, [[x, CHAO], [x + 150, CHAO - h - 40], [x + 300, CHAO]], mistura('#D9A867', '#3A3050', n), null);
            poligono(c, [[x + 150, CHAO - h - 40], [x + 300, CHAO], [x + 190, CHAO]], mistura('#BD8A4C', '#2C2542', n), null);
          } else poligono(c, [[x, CHAO], [x + 30, CHAO - h], [x + 170, CHAO - h], [x + 215, CHAO]], mistura('#C97F52', '#3D2C48', n), null);
        });
        c.fillStyle = mistura('#E9BE7E', '#54425E', n * 0.8);
        repetir(d * 0.2, 300, 300, (x, r) => { c.beginPath(); c.ellipse(x, CHAO + 6, 260, 40 + r * 50, 0, Math.PI, 0); c.fill(); });
        repetir(d * 0.42, 260, 100, (x, r) => {
          const h = 80 + r * 60;
          c.strokeStyle = mistura('#5C9150', '#1E3A38', n); c.lineCap = 'round'; c.lineJoin = 'round';
          c.lineWidth = 20; c.beginPath(); c.moveTo(x, CHAO); c.lineTo(x, CHAO - h); c.stroke();
          c.lineWidth = 13; c.beginPath(); c.moveTo(x, CHAO - h * 0.45); c.lineTo(x - 28, CHAO - h * 0.45); c.lineTo(x - 28, CHAO - h * 0.8);
          c.moveTo(x, CHAO - h * 0.32); c.lineTo(x + 26, CHAO - h * 0.32); c.lineTo(x + 26, CHAO - h * 0.62); c.stroke();
        });
      },
      neve(c, d, n) {
        const branco = mistura('#FFFFFF', '#8C9AC4', n);
        repetir(d * 0.07, 270, 300, (x, r) => {
          const h = 210 + r * 130;
          poligono(c, [[x - 170, CHAO], [x + 20, CHAO - h], [x + 210, CHAO]], mistura('#8FA9BF', '#2A3558', n), null);
          poligono(c, [[x - 32, CHAO - h * 0.73], [x + 20, CHAO - h], [x + 72, CHAO - h * 0.73], [x + 44, CHAO - h * 0.66], [x + 18, CHAO - h * 0.76], [x - 8, CHAO - h * 0.66]], branco, null);
        });
        repetir(d * 0.32, 116, 100, (x, r) => {
          const h = 120 + r * 90;
          pinheiro(c, x, h, mistura('#4F7F78', '#1B3344', n), mistura('#6E4E30', '#2A2430', n * 0.7));
          [0, 1, 2].forEach((k) => { const b = CHAO - 20 - k * h * 0.26; const l = (h * 0.28 - k * h * 0.05) * 0.45; poligono(c, [[x - l, b - h * 0.23], [x + l, b - h * 0.23], [x, b - h * 0.42]], branco, null); });
        });
        c.fillStyle = 'rgba(255,255,255,.85)';
        for (let i = 0; i < 60; i++) c.fillRect(((fixo(i) * W * 2 - d * 0.7 - fixo(i + 5) * 200) % W + W) % W, (fixo(i + 80) * CHAO + d * 0.16 * (0.6 + fixo(i + 3))) % CHAO, 4, 4);
      },
    };
    const CEU = [[0, '#8FD0F2', '#F3EBCB'], [0.36, '#8FD0F2', '#F3EBCB'], [0.48, '#E0788A', '#FFC078'], [0.57, '#141B3F', '#3A3E70'], [0.84, '#141B3F', '#3A3E70'], [0.94, '#F0A2A8', '#FFDFA0'], [1, '#8FD0F2', '#F3EBCB']];
    function corDoCeu(h) {
      const i = Math.max(1, CEU.findIndex((k) => k[0] >= h));
      const a = CEU[i - 1]; const b = CEU[i]; const f = (h - a[0]) / (b[0] - a[0]);
      return [mistura(a[1], b[1], f), mistura(a[2], b[2], f)];
    }
    const noite = (h) => (h < 0.44 ? 0 : h < 0.57 ? (h - 0.44) / 0.13 : h < 0.84 ? 1 : h < 0.95 ? 1 - (h - 0.84) / 0.11 : 0);

    // ---------- os obstáculos de cada lugar ----------
    const NO_CAMINHO = {
      cidade(c, o, cx, b) {   // cone
        poligono(c, [[cx, b - o.h], [o.x + o.w, b - 6], [o.x, b - 6]], '#F07A2B');
        c.fillStyle = '#fff'; c.fillRect(o.x + 13, b - 34, o.w - 26, 8);
        forma(c, o.x - 6, b - 8, o.w + 12, 8, { r: 2, cor: '#E06A1F', linha: 2 });
      },
      floresta(c, o, cx, b) {   // toco
        forma(c, o.x, b - 44, o.w, 46, { r: 6, cor: '#8A5F38' });
        c.beginPath(); c.ellipse(cx, b - 44, o.w / 2, 11, 0, 0, Math.PI * 2); c.fillStyle = '#E2BE8A'; c.fill(); c.stroke();
        circulo(c, cx, b - 44, 5, '#C99A62'); circulo(c, o.x + 6, b - 8, 9, '#D9534F', TINTA, 2.5);
      },
      praia(c, o, cx, b) {   // castelo de areia
        forma(c, o.x, b - 34, o.w, 34, { r: 3, cor: '#E9CB8C' }); forma(c, o.x + 10, b - 56, o.w - 20, 24, { r: 3, cor: '#E9CB8C' });
        poligono(c, [[cx, b - 76], [cx + 20, b - 69], [cx, b - 62]], '#E5645E', TINTA, 2);
        c.fillStyle = TINTA; c.fillRect(cx - 5, b - 16, 10, 16);
      },
      deserto(c, o, cx, b) {   // cacto
        c.lineCap = 'round'; c.lineJoin = 'round';
        [[26, TINTA], [20, '#5FA353']].forEach(([l, cor]) => {
          c.strokeStyle = cor; c.lineWidth = l; c.beginPath(); c.moveTo(cx, b - 4); c.lineTo(cx, b - 46); c.stroke();
          c.lineWidth = l - 10; c.beginPath(); c.moveTo(cx, b - 22); c.lineTo(cx + 19, b - 24); c.lineTo(cx + 19, b - 38); c.stroke();
        });
        circulo(c, cx, b - 58, 6, '#F28CB1', TINTA, 2);
      },
      neve(c, o, cx, b) {   // boneco de neve
        circulo(c, cx, b - 18, 20, '#fff', TINTA); circulo(c, cx, b - 47, 14, '#fff', TINTA);
        c.fillStyle = TINTA; c.fillRect(cx - 7, b - 51, 4, 4); c.fillRect(cx + 3, b - 51, 4, 4);
        poligono(c, [[cx - 2, b - 45], [cx - 18, b - 42], [cx - 2, b - 40]], '#F07A2B', TINTA, 1.5);
        forma(c, cx - 11, b - 68, 22, 12, { r: 2, cor: '#3C4334', linha: 2 });
      },
    };
    function voador(c, o, lugar) {
      const cy = CHAO - o.alt - o.h / 2 + Math.sin(distancia / 60 + o.fase) * 3;
      const cx = o.x + o.w / 2;
      if (lugar === 'cidade' || lugar === 'neve') {   // drone
        c.strokeStyle = TINTA; c.lineWidth = 4; c.beginPath(); c.moveTo(cx - 26, cy - 12); c.lineTo(cx + 26, cy - 12); c.stroke();
        const g = Math.abs(Math.sin(distancia / 7)) * 18 + 4;
        c.lineWidth = 3;
        [-26, 26].forEach((dx) => { c.beginPath(); c.moveTo(cx + dx - g, cy - 19); c.lineTo(cx + dx + g, cy - 19); c.stroke(); });
        forma(c, cx - 20, cy - 14, 40, 24, { r: 9, cor: '#8894A8' });
        circulo(c, cx - 9, cy - 2, 5, '#E5645E', TINTA, 2);
        caixa(c, cx - 11, cy + 10, 22, 14);
        return;
      }
      const cor = lugar === 'praia' ? '#FFF8EE' : lugar === 'deserto' ? '#7A4A3A' : '#5B9BE0';   // pássaro
      const asa = Math.sin(distancia / 26) * 20;
      c.beginPath(); c.ellipse(cx, cy, 24, 14, 0, 0, Math.PI * 2); c.fillStyle = cor; c.fill(); c.lineWidth = 3; c.strokeStyle = TINTA; c.stroke();
      poligono(c, [[cx + 20, cy - 4], [cx + 36, cy - 10], [cx + 34, cy + 6]], cor);
      poligono(c, [[cx - 8, cy - 4], [cx + 14, cy - 4], [cx + 8, cy - 6 - asa]], mistura(cor, '#000000', 0.15));
      poligono(c, [[cx - 22, cy - 2], [cx - 36, cy + 3], [cx - 22, cy + 7]], '#F2B84B', TINTA, 2.5);
      circulo(c, cx - 14, cy - 4, 3, TINTA);
    }

    return {
      iniciar() { api.pontos(0); api.extra(0); api.heroi({ x: HX, y: CHAO + 4, tam: 118, humor: 'feliz', vista: 'direita', anda: true }); },
      tecla(k, solto) {
        if (k === 'ArrowDown' || k === 'KeyS') { abaixado = !solto; return; }
        if (solto || morreu || !(k === 'ArrowUp' || k === 'KeyW' || k === 'Space')) return;
        if (noChao) { vy = -880; noChao = false; pulos = 1; abaixado = false; SOM.pulo(); return; }
        if (pulos < 2) {   // pulo duplo: mais um impulso no ar
          vy = -800; pulos = 2; abaixado = false; SOM.pulo2();
          api.heroi({ gira: true });
          poeira.push({ x: HX, y: CHAO - y + 4, vida: 0.4 });
        }
      },
      soltarTudo() { abaixado = false; },
      clique(x, yy) {
        if (yy < H * 0.65) { this.tecla('ArrowUp', false); return; }
        abaixado = true;
        setTimeout(() => { abaixado = false; }, 450);
      },
      passo(dt) {
        if (!morreu) {
          veloc = Math.min(900, veloc + 8 * dt);
          const d = veloc * dt;
          const antes = lugarEm(distancia);
          distancia += d; falta -= d;
          if (lugarEm(distancia) !== antes) { textos.push({ txt: LUGARES[lugarEm(distancia)].nome.toUpperCase(), x: W / 2, y: 170, vida: 1.8, tam: 44 }); SOM.poder(); }
          if (falta <= 0) gerar();
          coisas.forEach((o) => { o.x -= d; });
          coisas = coisas.filter((o) => o.x + o.w > -60 && !o.pego);
        }
        const h = apoio();
        if (noChao && y > h) { noChao = false; vy = 0; pulos = 1; }   // caiu da beirada: ainda tem o pulo do ar
        if (!noChao) {
          vy += (abaixado ? 5600 : 2500) * dt;   // abaixar no ar desce mais rápido
          y -= vy * dt;
          if (vy >= 0 && y <= h && y > h - 60) { y = h; vy = 0; noChao = true; pulos = 0; if (h > 0) SOM.baque(); }
          if (y < -50 && !morreu) { SOM.queda(); bater(); }
        }
        if (!morreu) {
          const alt = abaixado ? 70 : 88;   // agachado: a altura da cabeça abaixada
          for (const o of coisas) {
            if (o.tipo === 'buraco') continue;
            if (o.tipo === 'bloco') { if (HX + 24 > o.x && HX < o.x + o.w && y < o.h - 16) { bater(); break; } continue; }
            const base = o.alt || 0;
            if (!(HX - 22 < o.x + o.w - 7 && HX + 22 > o.x + 7 && y < base + o.h - 6 && y + alt > base + 4)) continue;
            if (o.tipo !== 'pacote') { bater(); break; }
            o.pego = true; pacotes += 1; bonus += 25;
            api.extra(pacotes); SOM.moeda();
            textos.push({ txt: '+25', x: o.x + 18, y: CHAO - base - 40, vida: 0.6 });
          }
          api.pontos(pontos());
        }
        const anda = noChao && !morreu;
        // abaixar = agachar (dobra as pernas e encolhe o corpo); no pulo duplo ele dá uma girada pra frente
        api.heroi({ y: CHAO + 4 - y, inclina: anda ? 0 : -8, achata: 1, agacha: abaixado && !morreu, anda, vista: morreu ? 'frente' : 'direita' });
        poeira = poeira.filter((p) => (p.vida -= dt) > 0);
        passarTextos(textos, dt);
      },
      desenhar(c) {
        const hora = (distancia / DIA) % 1;
        const n = noite(hora);
        ceu(c, ...corDoCeu(hora), CHAO);
        estrelas(c, n);
        // o sol e a lua atravessam o céu
        const arco = (f) => [80 + f * 800, 250 - Math.sin(f * Math.PI) * 180];
        if (hora < 0.55 || hora > 0.92) { const [x, yy] = arco(((hora + 0.08) % 1) / 0.63); circulo(c, x, yy, 46, 'rgba(255,240,180,.35)'); circulo(c, x, yy, 32, '#FFE07A'); }
        if (hora > 0.5 && hora < 0.95) { const [x, yy] = arco((hora - 0.5) / 0.45); circulo(c, x, yy, 28, '#F2F0DC'); circulo(c, x - 9, yy - 6, 5, '#D8D5BE'); circulo(c, x + 8, yy + 8, 7, '#D8D5BE'); }
        repetir(distancia * 0.05, 330, 120, (x, r) => nuvem(c, x, 60 + r * 90, 0.7 + r * 0.5, `rgba(255,255,255,${0.8 - n * 0.65})`));
        // o lugar (no fim do trecho, o próximo vai aparecendo por cima)
        const i = lugarEm(distancia);
        const f = limita(((distancia % TRECHO) - (TRECHO - 900)) / 900, 0, 1);
        const L = LUGARES[i];
        const P = LUGARES[(i + 1) % LUGARES.length];
        CENAS[L.id](c, distancia, n);
        if (f > 0) { c.save(); c.globalAlpha = f; CENAS[P.id](c, distancia, n); c.restore(); }
        const chao = (k) => mistura(mistura(L[k], P[k], f), '#1B2140', n * 0.45);
        c.fillStyle = chao('chao'); c.fillRect(0, CHAO, W, H - CHAO);
        c.fillStyle = chao('borda'); c.fillRect(0, CHAO, W, 9);
        c.fillStyle = chao('faixa'); repetir(distancia, 92, 60, (x) => c.fillRect(x, CHAO + 42, 46, 6));
        // os buracos primeiro, depois o que fica em cima
        const buracos = coisas.filter((o) => o.tipo === 'buraco');
        buracos.forEach((o) => {
          c.fillStyle = '#14170F'; c.fillRect(o.x, CHAO, o.w, H - CHAO);
          c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(o.x, CHAO, 8, H - CHAO); c.fillRect(o.x + o.w - 8, CHAO, 8, H - CHAO);
          [-13, o.w + 3].forEach((dx) => forma(c, o.x + dx, CHAO - 28, 10, 30, { r: 3, cor: '#E8C547', linha: 2 }));
        });
        coisas.forEach((o) => {
          if (o.tipo === 'bloco') {
            if (buracos.some((q) => q.x <= o.x && q.x + q.w >= o.x + o.w)) forma(c, o.x + 6, CHAO, o.w - 12, H - CHAO + 10, { r: 2, cor: '#8A6038' });
            for (let k = 0; k < o.colunas; k++) for (let j = 0; j < o.andares; j++) caixa(c, o.x + k * 52, CHAO - (j + 1) * 50, 52, 50, { cor: ['#D9A465', '#CF9958', '#E0B077'][(k + j * 2) % 3] });
          } else if (o.tipo === 'pacote') {
            const yy = CHAO - o.alt - o.h + Math.sin((distancia + o.x) / 40) * 4;
            circulo(c, o.x + 19, yy + 17, 30, 'rgba(255,229,138,.35)');
            caixa(c, o.x, yy, o.w, o.h, { cor: '#F2C14E' });
            poligono(c, [[o.x + 19, yy - 2], [o.x + 7, yy - 13], [o.x + 7, yy], [o.x + 31, yy], [o.x + 31, yy - 13]], '#E5645E', TINTA, 2);
          } else if (o.tipo === 'chao') NO_CAMINHO[L.id](c, o, o.x + o.w / 2, CHAO);
          else if (o.tipo === 'ar') voador(c, o, L.id);
        });
        poeira.forEach((p) => {   // o "pisão" no ar do pulo duplo
          const f = 1 - p.vida / 0.4;
          c.save(); c.globalAlpha = 0.75 * (1 - f);
          [-1, 0, 1].forEach((k) => circulo(c, p.x + k * (14 + f * 22), p.y + Math.abs(k) * 3, 9 + f * 9 - Math.abs(k) * 2, '#FFFFFF', TINTA, 2));
          c.restore();
        });
        textos.forEach((t) => textoFlutuante(c, t));
      },
    };
  }

  /* =========================================================
     4 · SOBE, HELPY!
     ========================================================= */
  function subida(api) {
    const X0 = 190;
    const X1 = 770;            // o corredor das plataformas (sai de um lado, volta do outro)
    const FASES = [
      { ate: 1800, nome: 'Debaixo da terra', topo: '#6B4A32', base: '#3B2A20', cor: '#9A7B52', enfeite: '#6FA24A' },
      { ate: 4600, nome: 'Cidade', topo: '#8FD0F2', base: '#F3EBCB', cor: '#C98B3A', enfeite: '#E8C547' },
      { ate: 8600, nome: 'Céu', topo: '#5AA7E8', base: '#BFE6FA', cor: '#F4FAFF', enfeite: '#CFE4FF' },
      { ate: 13500, nome: 'Espaço', topo: '#0B0D26', base: '#2B2358', cor: '#7A86B8', enfeite: '#5BE0D0' },
      { ate: Infinity, nome: 'Lua', topo: '#1E2140', base: '#9496AC', cor: '#E4E5EE', enfeite: '#A9ABBC' },
    ];
    const faseEm = (alt) => FASES.findIndex((f) => alt < f.ate);
    let x = W / 2;
    let y = 0;                 // a altura dos pés
    let vx = 0;
    let vy = 0;
    let camera = 0;
    let maior = 0;
    let gerado = 0;
    let plats = [];
    let itens = [];
    const textos = [];
    let foguete = 0;
    let mcs = 0;
    let fase = 0;
    let morreu = false;
    let relogioJogo = 0;
    const teclas = { esq: false, dir: false };
    const telaY = (alt) => H - 60 - (alt - camera);
    const metros = () => Math.floor(maior / 20);

    function gerar() {
      while (gerado < camera + H + 240) {
        const dif = limita(gerado / 12000, 0, 1);
        gerado += lerp(74, 138, dif) * aleat(0.85, 1.12) * (gerado > FASES[3].ate ? 1.35 : 1);
        const w = lerp(112, 74, dif);
        const r = Math.random();
        const tipo = r < 0.12 + dif * 0.22 ? 'move' : r < 0.18 + dif * 0.4 ? 'quebra' : 'normal';
        const p = { x: aleat(X0 + w / 2 + 8, X1 - w / 2 - 8), alt: gerado, w, tipo, vx: tipo === 'move' ? aleat(60, 90 + dif * 90) * (Math.random() < 0.5 ? -1 : 1) : 0, mola: tipo === 'normal' && Math.random() < 0.09, fase: faseEm(gerado), quebrou: 0, salto: 0 };
        plats.push(p);
        if (Math.random() < 0.34) {
          const n = Math.random() < 0.3 ? 3 : 1;
          for (let k = 0; k < n; k++) itens.push({ tipo: 'mc', x: limita(p.x + (k - (n - 1) / 2) * 40, X0 + 20, X1 - 20), alt: gerado + 46 + (n > 1 && k === 1 ? 18 : 0) });
        } else if (gerado > 1200 && Math.random() < 0.022) itens.push({ tipo: 'foguete', x: p.x, alt: gerado + 40 });
      }
    }
    function moeda(c, mx, my, r) {
      const g = Math.abs(Math.cos(relogioJogo * 3 + mx)) * 0.75 + 0.25;
      c.save(); c.translate(mx, my); c.scale(g, 1);
      circulo(c, 0, 0, r, '#F2C14E', TINTA); circulo(c, 0, 0, r * 0.76, '#FFE07A');
      if (g > 0.5) letra(c, 'MC', 0, 1, r * 0.8, '#8A5F12', { traco: null });
      c.restore();
    }

    // ---------- o cenário de cada altura ----------
    const ENFEITES = [
      function terra(c, k, x0, yy, r) {
        if (r < 0.4) { c.beginPath(); c.ellipse(x0, yy, 26 + r * 40, 18 + r * 20, r * 3, 0, Math.PI * 2); c.fillStyle = 'rgba(0,0,0,.2)'; c.fill(); return; }
        c.save(); c.translate(x0, yy); c.rotate(r * 6);
        if (r < 0.66) poligono(c, [[-10, 12], [-6, -16], [0, -26], [7, -14], [11, 12]], ['#7FD6E0', '#C58CF0', '#F28CB1'][k % 3], 'rgba(35,41,27,.6)', 2);
        else if (r < 0.8) { c.fillStyle = '#E9DFC8'; c.fillRect(-20, -4, 40, 8); [[-20, -6], [-20, 6], [20, -6], [20, 6]].forEach(([a, b]) => circulo(c, a, b, 7, '#E9DFC8')); }
        c.restore();
      },
      function cidade(c, k, x0, yy, r) { if (r > 0.5 && k * 110 > FASES[0].ate + 900) nuvem(c, x0 - 40, yy, 0.6 + r * 0.4, 'rgba(255,255,255,.8)'); },
      function ceuAberto(c, k, x0, yy, r) {
        nuvem(c, x0 - 40, yy, 0.7 + r, 'rgba(255,255,255,.75)');
        if (r < 0.86) return;
        const bx = fixo(k + 90) * W;   // balão
        circulo(c, bx, yy - 50, 30, '#E5645E', TINTA);
        c.beginPath(); c.ellipse(bx, yy - 50, 12, 30, 0, 0, Math.PI * 2); c.fillStyle = '#FFE07A'; c.fill();
        c.strokeStyle = TINTA; c.lineWidth = 2; c.beginPath(); c.moveTo(bx - 18, yy - 26); c.lineTo(bx - 9, yy - 6); c.moveTo(bx + 18, yy - 26); c.lineTo(bx + 9, yy - 6); c.stroke();
        forma(c, bx - 11, yy - 8, 22, 15, { r: 3, cor: '#B98144', linha: 2.5 });
      },
      function espaco(c, k, x0, yy, r) {
        if (r > 0.78) {   // planeta
          const s = 18 + r * 26;
          circulo(c, x0, yy, s, ['#E39B6B', '#7FB0E0', '#C58CF0', '#8FD18A'][k % 4]); circulo(c, x0 - s * 0.3, yy - s * 0.25, s * 0.3, 'rgba(255,255,255,.25)');
          if (k % 2) { c.strokeStyle = 'rgba(255,235,190,.8)'; c.lineWidth = 5; c.beginPath(); c.ellipse(x0, yy, s * 1.7, s * 0.4, -0.3, 0, Math.PI * 2); c.stroke(); }
        } else if (r < 0.12) {   // satélite
          forma(c, x0 - 12, yy - 10, 24, 20, { r: 4, cor: '#C9CDDB', linha: 2 });
          [-42, 16].forEach((dx) => forma(c, x0 + dx, yy - 7, 26, 14, { r: 2, cor: '#4F7FC9', linha: 2 }));
        }
      },
      function lua(c, k, x0, yy, r) {   // crateras
        c.beginPath(); c.ellipse(x0, yy, 22 + r * 34, 9 + r * 12, 0, 0, Math.PI * 2);
        c.fillStyle = 'rgba(0,0,0,.18)'; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.12)'; c.stroke();
      },
    ];
    function cenario(c) {
      const meio = camera + H * 0.5;
      const i = faseEm(meio);
      const f = FASES[i];
      const p = FASES[Math.min(FASES.length - 1, i + 1)];
      // da terra para a cidade não mistura: tem o gramado no meio
      const mix = i > 0 && i < FASES.length - 1 ? limita((meio - (f.ate - 700)) / 700, 0, 1) : 0;
      ceu(c, mistura(f.topo, p.topo, mix), mistura(f.base, p.base, mix));
      const sup = telaY(FASES[0].ate);          // a linha do gramado, na tela
      if (i === 0 && sup > 0) { c.save(); c.beginPath(); c.rect(0, 0, W, Math.min(H, sup)); c.clip(); ceu(c, FASES[1].topo, FASES[1].base); c.restore(); }
      estrelas(c, i >= 3 ? 1 : i === 2 ? mix : 0, camera * 0.12);
      if (sup > 0 && sup < H + 2600) {          // os prédios sobem do gramado
        for (let k = 0; k < 12; k++) {
          const h = 380 + fixo(k + 20) * 1500;
          if (sup - h > H) continue;
          const bx = k * 84 - 10;
          const t = Math.max(-10, sup - h);
          c.fillStyle = ['#C9A98A', '#A9BCC4', '#D6C79E', '#B99A9A'][k % 4]; c.fillRect(bx, t, 76, Math.min(H, sup) - t);
          c.fillStyle = 'rgba(255,255,255,.4)';
          for (let a = 26; a < h - 20; a += 38) { const yy = sup - a; if (yy > -20 && yy < H) [12, 34, 56].forEach((dx) => c.fillRect(bx + dx, yy, 12, 18)); }
        }
      }
      if (sup > -20 && sup < H + 20) {
        c.fillStyle = '#5A3E2A'; c.fillRect(0, sup, W, H - sup + 20);
        c.fillStyle = '#6FA24A'; c.fillRect(0, sup - 4, W, 20);
        for (let k = 0; k < W; k += 26) { c.beginPath(); c.arc(k + 13, sup + 16, 13, 0, Math.PI); c.fill(); }
      }
      for (let k = Math.max(1, Math.floor(camera / 110) - 1); k < (camera + H) / 110 + 2; k++) {
        const alt = k * 110;
        if (alt > FASES[0].ate - 90 && alt < FASES[0].ate + 60) continue;
        ENFEITES[faseEm(alt)](c, k, fixo(k + 500) * W, telaY(alt), fixo(k));
      }
      // chegando na lua ela cresce; depois de chegar, a Terra aparece lá longe
      if (i === 3) circulo(c, 850, 110, 24 + 90 * limita((camera - FASES[2].ate) / (FASES[3].ate - FASES[2].ate), 0, 1), '#D9D8CC');
      if (i === 4) { circulo(c, 110, 110, 44, '#4F9BE0'); circulo(c, 98, 100, 15, '#6FBF52'); circulo(c, 126, 122, 12, '#6FBF52'); circulo(c, 118, 94, 8, '#fff'); }
      c.fillStyle = 'rgba(10,14,6,.26)'; c.fillRect(0, 0, X0 - 14, H); c.fillRect(X1 + 14, 0, W, H);
    }
    function plataforma(c, p) {
      const f = FASES[p.fase];
      const yy = telaY(p.alt) + p.quebrou * p.quebrou * 900;
      if (yy < -30 || yy > H + 40) return;
      const px = p.x - p.w / 2;
      c.save();
      if (p.quebrou) c.globalAlpha = limita(1 - p.quebrou / 0.5, 0, 1);
      if (p.tipo === 'normal' && p.fase === 2) [[0.2, 13], [0.5, 17], [0.8, 13]].forEach(([k, r]) => circulo(c, px + p.w * k, yy + 9, r, '#fff', TINTA));
      forma(c, px, yy, p.w, 17, { r: 7, cor: p.tipo === 'move' ? '#5B9BE0' : p.tipo === 'quebra' ? '#C98F6A' : f.cor });
      if (p.tipo === 'normal') { c.fillStyle = f.enfeite; c.fillRect(px + 5, yy + 2, p.w - 10, 5); }
      if (p.tipo === 'move') { c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(px + 9, yy + 6, 10, 4); c.fillRect(px + p.w - 19, yy + 6, 10, 4); }
      if (p.tipo === 'quebra') {
        c.strokeStyle = TINTA; c.lineWidth = 2; c.beginPath();
        c.moveTo(p.x - 14, yy + 2); c.lineTo(p.x - 5, yy + 9); c.lineTo(p.x - 10, yy + 15); c.moveTo(p.x + 16, yy + 2); c.lineTo(p.x + 9, yy + 10); c.lineTo(p.x + 15, yy + 15); c.stroke();
      }
      if (p.mola) {
        const h = p.salto > 0 ? 28 : 14;
        c.strokeStyle = TINTA; c.lineWidth = 3; c.beginPath();
        for (let k = 0; k <= 4; k++) c[k ? 'lineTo' : 'moveTo'](p.x + (k % 2 ? 9 : -9), yy - (k * h) / 4);
        c.stroke();
        forma(c, p.x - 17, yy - h - 7, 34, 8, { r: 4, cor: '#E5645E', linha: 2.5 });
      }
      c.restore();
    }

    return {
      iniciar() {
        plats = [{ x: W / 2, alt: 0, w: 580, tipo: 'normal', vx: 0, fase: 0, quebrou: 0, salto: 0 }];
        gerar();
        vy = 900;
        api.pontos(0); api.extra(0);
        api.heroi({ x, y: telaY(0), tam: 92, humor: 'feliz' });
      },
      tecla(k, solto) {
        if (k === 'ArrowLeft' || k === 'KeyA') teclas.esq = !solto;
        if (k === 'ArrowRight' || k === 'KeyD') teclas.dir = !solto;
      },
      soltarTudo() { teclas.esq = false; teclas.dir = false; },
      passo(dt) {
        relogioJogo += dt;
        vx += (((teclas.dir ? 1 : 0) - (teclas.esq ? 1 : 0)) * 470 - vx) * Math.min(1, dt * 11);
        x += vx * dt;
        if (x < X0) x = X1; else if (x > X1) x = X0;
        const antes = y;
        if (foguete > 0) { foguete -= dt; vy = foguete > 0 ? 1000 : 760; }
        else vy -= (y > FASES[3].ate ? 1250 : 1850) * dt;   // na lua a gravidade é menor
        y += vy * dt;
        plats.forEach((p) => {
          p.x += p.vx * dt;
          if (p.vx && (p.x - p.w / 2 < X0 || p.x + p.w / 2 > X1)) { p.vx *= -1; p.x = limita(p.x, X0 + p.w / 2, X1 - p.w / 2); }
          if (p.quebrou) p.quebrou += dt;
          if (p.salto > 0) p.salto -= dt;
          if (morreu || vy >= 0 || p.quebrou || antes < p.alt || y > p.alt || Math.abs(x - p.x) >= p.w / 2 + 20) return;
          y = p.alt;
          if (p.mola && Math.abs(x - p.x) < 36) { vy = 1420; p.salto = 0.25; SOM.mola(); api.heroi({ humor: 'comemorando' }); } else { vy = 900; SOM.pulo(); }
          if (p.tipo === 'quebra') p.quebrou = 0.001;
        });
        itens = itens.filter((o) => {
          if (morreu || Math.abs(o.x - x) >= 44 || o.alt < y - 12 || o.alt > y + 92) return o.alt > camera - 80;
          if (o.tipo === 'mc') { mcs += 1; api.extra(mcs); SOM.moeda(); textos.push({ txt: '+1 MC', x: o.x, y: telaY(o.alt) - 20, vida: 0.5, tam: 20 }); }
          else { foguete = 1.7; SOM.poder(); api.heroi({ humor: 'comemorando' }); }
          return false;
        });
        maior = Math.max(maior, y);
        if (!morreu) {
          const nova = Math.max(camera, y - 250);
          textos.forEach((t) => { if (t.tam < 40) t.y += nova - camera; });
          camera = nova;
          api.pontos(metros());
          const f = faseEm(y);
          if (f > fase) { fase = f; textos.push({ txt: FASES[f].nome.toUpperCase(), x: W / 2, y: 170, vida: 1.8, tam: 44 }); SOM.poder(); }
          gerar();
          if (y < camera - 90) { morreu = true; SOM.queda(); api.heroi({ humor: 'triste' }); setTimeout(() => api.fim(metros()), 600); }
        }
        plats = plats.filter((p) => p.alt > camera - 80 && p.quebrou < 0.6);
        api.heroi({ x, y: telaY(y) + 3, inclina: limita(vx / 38, -14, 14), achata: foguete > 0 ? 1.08 : vy > 500 ? 1.05 : 1 });
        passarTextos(textos, dt);
      },
      desenhar(c) {
        cenario(c);
        plats.forEach((p) => plataforma(c, p));
        itens.forEach((o) => {
          const yy = telaY(o.alt) + Math.sin(relogioJogo * 3 + o.x) * 3;
          if (o.tipo === 'mc') { moeda(c, o.x, yy, 17); return; }
          poligono(c, [[o.x - 11, yy + 2], [o.x - 20, yy + 18], [o.x - 11, yy + 14]], '#E5645E', TINTA, 2);
          poligono(c, [[o.x + 11, yy + 2], [o.x + 20, yy + 18], [o.x + 11, yy + 14]], '#E5645E', TINTA, 2);
          poligono(c, [[o.x - 11, yy + 14], [o.x - 11, yy - 10], [o.x, yy - 28], [o.x + 11, yy - 10], [o.x + 11, yy + 14]], '#FFF8EE');
          poligono(c, [[o.x - 8, yy - 14], [o.x, yy - 28], [o.x + 8, yy - 14]], '#E5645E', TINTA, 2);
          circulo(c, o.x, yy - 2, 5, '#5B9BE0', TINTA, 2);
        });
        if (foguete > 0) {
          const yy = telaY(y);
          [-18, 18].forEach((dx) => {
            const h = 34 + Math.random() * 26;
            poligono(c, [[x + dx - 10, yy - 14], [x + dx + 10, yy - 14], [x + dx, yy + h]], '#F0A640', null);
            poligono(c, [[x + dx - 5, yy - 14], [x + dx + 5, yy - 14], [x + dx, yy + h * 0.55]], '#FFE58A', null);
          });
        }
        textos.forEach((t) => textoFlutuante(c, t));
      },
    };
  }

  /* =========================================================
     5 · GUITARRA DO HELPY
     As notas descem pelo braço da guitarra, cada uma na sua corda (A S D ← →).
     As redondas é só tocar; as que têm rabo, segurar até o fim. Acertando, a energia
     sobe (e o combo multiplica os pontos); errando, ela desce. Sem energia, acaba o show.
     ========================================================= */
  function guitarra(api) {
    const CORES = ['#6FBF52', '#E5645E', '#F2C14E', '#5B9BE0', '#E39B3B'];
    const ROTULOS = ['A', 'S', 'D', '←', '→'];
    const TECLA = { KeyA: 0, KeyS: 1, KeyD: 2, ArrowLeft: 3, ArrowRight: 4 };
    const CX = 372;            // o meio da pista
    const BAIXO = 466;         // a linha de tocar
    const HORIZ = -214;        // onde as cordas se encontrariam, lá longe
    const LARG = 84;           // a largura de cada corda, embaixo
    const PROF = 1.38;         // o quanto a pista afina no fundo (lá em cima fica com 42%)
    const JANELA = 0.13;
    const INICIO = 2.6;
    const ESCALA = [0, 3, 5, 7, 10];   // pentatônica: cada corda é uma nota
    const BAIXOS = [40, 43, 45, 38];   // Mi, Sol, Lá, Ré
    // em quais dos 16 pedaços do compasso cai uma nota: [pedaço, quantos pedaços segura (0 = só tocar)]
    const PADROES = [
      [[[0, 0], [4, 0], [8, 0], [12, 0]], [[0, 6], [8, 0], [12, 0]], [[0, 0], [8, 6]], [[0, 0], [4, 0], [8, 4], [14, 0]]],
      [[[0, 0], [4, 0], [6, 0], [8, 0], [12, 0]], [[0, 4], [6, 0], [8, 0], [12, 3]], [[0, 0], [2, 0], [4, 0], [8, 6]], [[0, 0], [3, 0], [6, 0], [8, 0], [12, 0]]],
      [[[0, 0], [2, 0], [4, 0], [6, 0], [8, 0], [10, 0], [12, 0]], [[0, 0], [3, 0], [6, 0], [8, 4], [14, 0]], [[0, 6], [8, 0], [10, 0], [12, 0], [14, 0]], [[0, 0], [2, 0], [4, 6], [12, 0], [14, 0]]],
      [[[0, 0], [2, 0], [3, 0], [4, 0], [6, 0], [8, 0], [10, 0], [11, 0], [12, 0], [14, 0]], [[0, 0], [2, 0], [4, 4], [10, 0], [12, 0], [14, 0]], [[0, 0], [1, 0], [2, 0], [4, 0], [6, 0], [8, 7]], [[0, 0], [2, 0], [4, 0], [5, 0], [6, 0], [8, 0], [10, 0], [12, 4]]],
    ];
    const freq = (midi) => 440 * 2 ** ((midi - 69) / 12);
    const rnd = Math.random;

    let agora = 0;
    const compassos = [];
    const sons = [];
    let notas = [];
    let corda = 2;             // a última corda sorteada (a melodia anda de pouco em pouco)
    let energia = 60;
    let combo = 0;
    let maior = 0;
    let pontos = 0;
    let acabou = false;
    const textos = [];
    const brilho = [0, 0, 0, 0, 0];
    const fogo = [0, 0, 0, 0, 0];
    const apertada = [false, false, false, false, false];
    let palhetada = 0;
    let lado = 1;

    const tempo = () => Math.max(0, agora - INICIO);
    const vezes = () => Math.min(4, 1 + Math.floor(combo / 10));
    const olhar = () => Math.max(1.05, 1.75 - tempo() * 0.005);   // quantos segundos de música aparecem na pista
    const escala = (dt) => 1 / (1 + (PROF * dt) / olhar());
    const telaY = (s) => HORIZ + (BAIXO - HORIZ) * s;
    const telaX = (col, s) => CX + (col - 2) * LARG * s;
    function compassoDe(t) {
      for (let i = compassos.length - 1; i >= 0; i--) if (compassos[i].t0 <= t) return compassos[i];
      return compassos[0];
    }

    /** O som da corda: um pouco rasgado, com o filtro de amplificador. Devolve como abafar. */
    function tocar(f, dur) {
      const a = ctxAudio();
      if (!a) return () => {};
      const t = a.currentTime;
      const g = a.createGain();
      const filtro = a.createBiquadFilter();
      filtro.type = 'lowpass'; filtro.frequency.value = 2400; filtro.Q.value = 2;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.055, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.026, t + 0.2);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      const os = [[f, 'sawtooth'], [f * 1.006, 'sawtooth'], [f / 2, 'square']].map(([fr, tipo]) => {
        const o = a.createOscillator(); o.type = tipo; o.frequency.value = fr; o.connect(filtro); o.start(t); o.stop(t + dur + 0.05); return o;
      });
      filtro.connect(g).connect(a.destination);
      return () => {
        const n = a.currentTime;
        try {
          g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), n); g.gain.exponentialRampToValueAtTime(0.0001, n + 0.06);
          os.forEach((o) => o.stop(n + 0.08));
        } catch { /* já tinha parado */ }
      };
    }

    function gerar() {
      const i = compassos.length;
      const ant = compassos[i - 1];
      const t0 = ant ? ant.t0 + ant.dur : INICIO;
      const bpm = Math.min(176, 96 + i * 2.2);
      const dur = 240 / bpm;
      const raiz = BAIXOS[Math.floor(i / 2) % 4];
      let desenho;
      if (ant && i % 4 % 2 === 1 && rnd() < 0.55) desenho = ant.desenho;   // o riff se repete: dá para pegar o jeito
      else {
        const nivel = Math.min(PADROES.length - 1, Math.floor(i / 6));
        const lista = PADROES[nivel];
        desenho = lista[Math.floor(rnd() * lista.length)].map(([p, seg]) => {
          const passo = escolhe([-2, -1, -1, 1, 1, 2, 0]);
          corda += passo;
          if (corda < 0) corda = 1; if (corda > 4) corda = 3;
          return [p, seg, corda];
        });
      }
      compassos.push({ t0, dur, bpm, desenho });
      desenho.forEach(([p, seg, col]) => notas.push({ t: t0 + (p / 16) * dur, dur: (seg / 16) * dur, col, estado: 0, f: freq(raiz + 24 + ESCALA[col]) }));
      // a banda: bumbo, caixa, chimbal, baixo e a base distorcida
      const bat = dur / 4;
      for (let b = 0; b < 4; b++) {
        const t = t0 + b * bat;
        if (b % 2 === 0) sons.push({ t, fn: (em) => nota(140, 0.14, { tipo: 'sine', vol: 0.17, desliza: -95, em }) });
        if (b === 2) sons.push({ t: t + bat / 2, fn: (em) => nota(140, 0.12, { tipo: 'sine', vol: 0.12, desliza: -95, em }) });
        if (b % 2) sons.push({ t, fn: (em) => { chiado(0.14, { vol: 0.06, corte: 1500, em }); nota(190, 0.08, { tipo: 'triangle', vol: 0.04, em }); } });
        [0, 0.5].forEach((m) => {
          sons.push({ t: t + m * bat, fn: (em) => chiado(0.03, { vol: 0.02, corte: 8000, em }) });
          sons.push({ t: t + m * bat, fn: (em) => { nota(freq(raiz), bat * 0.45, { tipo: 'triangle', vol: 0.09, em }); nota(freq(raiz + 12), bat * 0.4, { tipo: 'sawtooth', vol: 0.008, em }); nota(freq(raiz + 19), bat * 0.4, { tipo: 'sawtooth', vol: 0.006, em }); } });
        });
      }
      sons.sort((a, b) => a.t - b.t);
    }

    function texto(txt, cor, col = 2, tam = 26) { textos.push({ txt, x: telaX(col, 1), y: BAIXO - 70, vida: 0.45, cor, tam }); if (textos.length > 8) textos.shift(); }
    function mudarEnergia(q) {
      if (acabou) return;
      energia = limita(energia + q, 0, 100);
      if (energia > 0) return;
      acabou = true;
      notas.forEach((n) => n.abafa?.());
      SOM.queda();
      api.heroi({ humor: 'triste', tremer: true });
      setTimeout(() => api.fim(Math.floor(pontos)), 900);
    }
    function errar(col, q, txt) {
      combo = 0;
      if (txt) texto(txt, '#FF8A80', col, 24);
      nota(98, 0.16, { tipo: 'sawtooth', vol: 0.04, desliza: -30 });
      api.heroi({ humor: 'surpreso' });
      mudarEnergia(-q);
    }
    function acertou(n) {
      combo += 1; maior = Math.max(maior, combo);
      fogo[n.col] = 1;
      palhetada = 0.16; lado = -lado;
      api.heroi({ toca: true });
      if (combo % 25 === 0) {
        textos.push({ txt: `COMBO ${combo}!`, x: CX, y: 210, vida: 0.9, tam: 34 });
        SOM.poder(); mudarEnergia(8); api.heroi({ humor: 'comemorando' });
      }
    }
    function apertar(col) {
      brilho[col] = 1;
      if (acabou || agora < INICIO - 0.3) return;
      const n = notas.find((x) => !x.estado && x.col === col && Math.abs(x.t - agora) <= JANELA);
      if (!n) { errar(col, 2.5); return; }
      const d = Math.abs(n.t - agora);
      const j = d <= 0.05 ? ['PERFEITO!', '#FFE58A', 60, 2.5] : d <= 0.09 ? ['ÓTIMO', '#B5F08A', 50, 1.5] : ['BOM', '#CFE4FF', 35, 0.5];
      pontos += j[2] * vezes();
      mudarEnergia(j[3]);
      texto(j[0], j[1], col, 22);
      acertou(n);
      if (n.dur > 0) { n.estado = 3; n.abafa = tocar(n.f, n.dur + 0.25); } else { n.estado = 1; tocar(n.f, 0.42); }
    }
    function soltar(col) {
      const n = notas.find((x) => x.estado === 3 && x.col === col);
      if (!n) return;
      n.abafa?.();
      const falta = n.t + n.dur - agora;
      if (falta > 0.14) { n.estado = 2; errar(col, 3, 'SOLTOU'); } else n.estado = 1;
    }

    // ---------- o desenho ----------
    function gema(c, x, y, s, cor, apagada) {
      c.save();
      if (apagada) c.globalAlpha = 0.3;
      c.beginPath(); c.ellipse(x, y + 5 * s, 33 * s, 20 * s, 0, 0, Math.PI * 2); c.fillStyle = TINTA; c.fill();
      c.beginPath(); c.ellipse(x, y, 33 * s, 20 * s, 0, 0, Math.PI * 2); c.fillStyle = cor; c.fill(); c.lineWidth = 3 * s; c.strokeStyle = TINTA; c.stroke();
      c.beginPath(); c.ellipse(x, y, 20 * s, 11 * s, 0, 0, Math.PI * 2); c.fillStyle = '#FFF8EE'; c.fill(); c.stroke();
      c.beginPath(); c.ellipse(x - 4 * s, y - 3 * s, 8 * s, 4 * s, 0, 0, Math.PI * 2); c.fillStyle = cor; c.fill();
      c.restore();
    }
    function pista(c) {
      const sTopo = escala(olhar());
      const sBase = (H - HORIZ) / (BAIXO - HORIZ);
      const borda = (s, lado2) => [CX + lado2 * 2.5 * LARG * s + lado2 * 14 * s, telaY(s)];
      // o braço da guitarra
      poligono(c, [borda(sTopo, -1), borda(sTopo, 1), borda(sBase, 1), borda(sBase, -1)], '#2A1F1A', TINTA, 4);
      poligono(c, [[CX - 2.5 * LARG * sTopo, telaY(sTopo)], [CX + 2.5 * LARG * sTopo, telaY(sTopo)], [CX + 2.5 * LARG * sBase, H], [CX - 2.5 * LARG * sBase, H]], '#3B2C24', null);
      // os trastes: uma linha por tempo (a do compasso mais grossa)
      const cp = compassoDe(agora);
      const bat = cp.dur / 4;
      for (let k = -1; k < 40; k++) {
        const tb = cp.t0 + k * bat;
        const dt = tb - agora;
        if (dt < -0.3) continue;
        if (dt > olhar()) break;
        const s = escala(dt);
        c.fillStyle = k % 4 === 0 ? 'rgba(242,210,122,.55)' : 'rgba(255,255,255,.16)';
        c.fillRect(CX - 2.5 * LARG * s, telaY(s) - (k % 4 === 0 ? 2.5 : 1) * s, 5 * LARG * s, (k % 4 === 0 ? 5 : 2) * s);
      }
      // as cordas
      for (let k = 0; k < 5; k++) {
        c.strokeStyle = brilho[k] > 0.2 ? mistura('#C9C1A8', CORES[k], brilho[k]) : 'rgba(201,193,168,.55)'; c.lineWidth = 2 + k * 0.4;
        c.beginPath(); c.moveTo(telaX(k, sTopo), telaY(sTopo)); c.lineTo(telaX(k, sBase), H); c.stroke();
      }
      // o fundo escurece (a névoa do palco)
      c.save();
      c.beginPath(); [borda(sTopo, -1), borda(sTopo, 1), borda(sBase, 1), borda(sBase, -1)].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.clip();
      const g = c.createLinearGradient(0, telaY(sTopo), 0, telaY(sTopo) + 90);
      g.addColorStop(0, 'rgba(27,18,40,.95)'); g.addColorStop(1, 'rgba(27,18,40,0)');
      c.fillStyle = g; c.fillRect(CX - 3 * LARG, telaY(sTopo) - 2, 6 * LARG, 92);
      c.restore();
    }
    function notasNaPista(c) {
      const vis = notas.filter((n) => n.estado !== 1 || n.dur > 0).filter((n) => n.t - agora < olhar() + 0.1);
      // primeiro os rabos (as notas de segurar)
      vis.forEach((n) => {
        if (!n.dur || n.estado === 1) return;
        const ini = Math.max(-0.3, Math.max(n.t, n.estado === 3 ? agora : n.t) - agora);
        const fim = Math.min(n.t + n.dur - agora, olhar());
        if (fim <= ini) return;
        const s0 = escala(ini); const s1 = escala(fim);
        const tremido = n.estado === 3 ? Math.sin(agora * 60) * 2.5 : 0;
        const w0 = 13 * s0; const w1 = 13 * s1;
        const x0 = telaX(n.col, s0); const x1 = telaX(n.col, s1);
        c.save(); if (n.estado === 2) c.globalAlpha = 0.3;
        poligono(c, [[x1 - w1, telaY(s1)], [x1 + w1, telaY(s1)], [x0 + w0 + tremido, telaY(s0)], [x0 - w0 + tremido, telaY(s0)]], CORES[n.col], TINTA, 2.5);
        poligono(c, [[x1 - w1 * 0.35, telaY(s1)], [x1 + w1 * 0.35, telaY(s1)], [x0 + w0 * 0.35 + tremido, telaY(s0)], [x0 - w0 * 0.35 + tremido, telaY(s0)]], 'rgba(255,248,238,.6)', null);
        c.restore();
      });
      // depois as gemas, de trás para a frente
      [...vis].reverse().forEach((n) => {
        if (n.estado === 1 || n.estado === 3) return;
        const dt = n.t - agora;
        if (dt > olhar() || dt < -0.35) return;
        const s = escala(dt);
        gema(c, telaX(n.col, s), telaY(s), s, CORES[n.col], n.estado === 2);
      });
    }
    function botoes(c) {
      for (let k = 0; k < 5; k++) {
        const x = telaX(k, 1);
        const b = apertada[k] ? 1 : brilho[k];
        c.beginPath(); c.ellipse(x, BAIXO + 6, 36, 22, 0, 0, Math.PI * 2); c.fillStyle = TINTA; c.fill();
        c.beginPath(); c.ellipse(x, BAIXO + (apertada[k] ? 4 : 0), 36, 22, 0, 0, Math.PI * 2);
        c.fillStyle = b > 0.3 ? mistura(CORES[k], '#FFFFFF', 0.25 * b) : '#1E1A16'; c.fill();
        c.lineWidth = 5; c.strokeStyle = CORES[k]; c.stroke();
        c.lineWidth = 2.5; c.strokeStyle = TINTA; c.beginPath(); c.ellipse(x, BAIXO + (apertada[k] ? 4 : 0), 39, 25, 0, 0, Math.PI * 2); c.stroke();
        letra(c, ROTULOS[k], x, BAIXO + (apertada[k] ? 5 : 1), 20, b > 0.3 ? '#FFF8EE' : CORES[k], { linha: 4 });
        if (fogo[k] > 0) {   // a chama do acerto
          c.save(); c.globalAlpha = fogo[k];
          const h = 40 + (1 - fogo[k]) * 50;
          poligono(c, [[x - 26, BAIXO - 4], [x - 12, BAIXO - h * 0.7], [x, BAIXO - h], [x + 12, BAIXO - h * 0.7], [x + 26, BAIXO - 4]], mistura(CORES[k], '#FFE58A', 0.5), null);
          poligono(c, [[x - 13, BAIXO - 4], [x, BAIXO - h * 0.6], [x + 13, BAIXO - 4]], '#FFF8EE', null);
          c.restore();
        }
      }
    }
    function barraEnergia(c, pulso) {
      const x = 52; const y0 = 110; const h = 350;
      forma(c, x - 20, y0 - 14, 40, h + 28, { r: 14, cor: '#1B2114' });
      const cor = energia < 25 ? (Math.floor(agora * 6) % 2 ? '#FF8A80' : '#E0625A') : energia < 55 ? '#F2C14E' : '#7FD15A';
      const v = (h - 8) * (energia / 100);
      if (v > 2) forma(c, x - 12, y0 + h - 4 - v, 24, v, { r: 6, cor, traco: null });
      c.fillStyle = 'rgba(255,255,255,.25)'; if (v > 10) c.fillRect(x - 8, y0 + h - v, 5, v - 8);
      [0.25, 0.5, 0.75].forEach((f) => { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x - 14, y0 + h - 4 - (h - 8) * f, 28, 2); });
      circulo(c, x, y0 - 30, 16 + pulso * 2, energia < 25 ? '#E5645E' : '#F2C14E', TINTA, 3);
      poligono(c, [[x + 3, y0 - 44], [x - 7, y0 - 28], [x, y0 - 28], [x - 4, y0 - 16], [x + 7, y0 - 33], [x, y0 - 33]], '#FFF8EE', TINTA, 2);
    }

    return {
      iniciar() {
        for (let i = 0; i < 3; i++) gerar();
        api.pontos(0);
        api.heroi({ x: 790, y: 512, tam: 236, humor: 'feliz', vista: 'frente' });
      },
      tecla(k, solto) {
        if (!(k in TECLA)) return;
        const col = TECLA[k];
        apertada[col] = !solto;
        if (solto) soltar(col); else apertar(col);
      },
      soltarTudo() { apertada.fill(false); notas.forEach((n) => { if (n.estado === 3) { n.abafa?.(); n.estado = 1; } }); },
      clique(x, y) {
        if (y < BAIXO - 120) return;
        const col = Math.round((x - CX) / LARG + 2);
        if (col >= 0 && col < 5) { apertar(col); soltar(col); }
      },
      passo(dt) {
        const antes = agora;
        agora += dt;
        if (antes < INICIO) {
          const f = Math.ceil((INICIO - agora) / 0.7);
          if (f !== Math.ceil((INICIO - antes) / 0.7) && f < 4 && f >= 0) SOM.conta(f <= 0);
        }
        while (compassos[compassos.length - 1].t0 < agora + 6) gerar();
        while (sons.length && sons[0].t < agora + 0.12) { const s = sons.shift(); if (!acabou && s.t > agora - 0.1) s.fn(s.t - agora); }
        for (const n of notas) {
          if (acabou || n.t > agora) break;
          if (!n.estado && agora - n.t > JANELA) { n.estado = 2; errar(n.col, Math.min(16, 8 + tempo() * 0.05), 'ERROU'); }
          if (n.estado === 3) {   // segurando: pontos enquanto a nota toca
            pontos += 60 * vezes() * dt;
            fogo[n.col] = Math.max(fogo[n.col], 0.6);
            if (agora >= n.t + n.dur) { n.estado = 1; n.abafa?.(); mudarEnergia(1.5); }
          }
        }
        notas = notas.filter((n) => n.t + n.dur > agora - 1.5);
        for (let k = 0; k < 5; k++) { brilho[k] = Math.max(0, brilho[k] - dt * 5); fogo[k] = Math.max(0, fogo[k] - dt * 3.5); }
        palhetada = Math.max(0, palhetada - dt);
        const cp = compassoDe(agora);
        const quica = agora < INICIO ? 0 : Math.abs(Math.sin(((agora - INICIO) * Math.PI) / (cp.dur / 4))) * 6;
        if (!acabou) {
          api.heroi({ pula: quica, inclina: palhetada > 0 ? lado * 5 : energia < 25 ? -3 : 0 });
          api.pontos(Math.floor(pontos));
        }
        passarTextos(textos, dt);
      },
      desenhar(c) {
        const cp = compassoDe(agora);
        const pulso = agora < INICIO ? 0 : 1 - (((agora - cp.t0) / (cp.dur / 4)) % 1);
        // o palco
        ceu(c, '#1B1228', '#4A2440', 430);
        [[150, '#E5645E'], [470, '#F2C14E'], [800, '#5B9BE0'], [930, '#6FBF52']].forEach(([x, cor], i) => {
          const a = Math.sin(agora * 0.9 + i * 1.7) * 120;
          c.save(); c.globalAlpha = 0.08 + pulso * 0.1;
          poligono(c, [[x - 12, 0], [x + 12, 0], [x + a + 120, 470], [x + a - 120, 470]], cor, null);
          c.restore();
        });
        c.fillStyle = '#2E2230'; c.fillRect(0, 470, W, 70);
        c.fillStyle = '#5A4038'; c.fillRect(0, 470, W, 8);
        // as caixas de som atrás do Helpy
        [[650, 300], [880, 268]].forEach(([x, y]) => {
          const s = 1 + pulso * 0.05;
          forma(c, x - 52, y, 104, 474 - y, { r: 8, cor: '#2D3227' });
          [y + 50, y + 130].forEach((cy) => { if (cy < 440) { circulo(c, x, cy, 30 * s, '#5B6350', TINTA, 3); circulo(c, x, cy, 11 * s, '#C9C1A8'); } });
        });
        pista(c);
        notasNaPista(c);
        botoes(c);
        barraEnergia(c, pulso);
        // combo e o multiplicador
        if (combo > 3) letra(c, `${combo}`, 640, 150, Math.round(42 + Math.min(18, combo * 0.15) + pulso * 4), '#fff', { linha: 8 });
        if (combo > 3) letra(c, 'COMBO', 640, 186, 15, '#FFE58A', { linha: 4 });
        const v = vezes();
        circulo(c, 640, 92, 30 + (v > 1 ? pulso * 3 : 0), v > 1 ? ['', '#5B9BE0', '#6FBF52', '#E39B3B', '#E5645E'][v] : '#3C4334', TINTA, 4);
        letra(c, `x${v}`, 640, 93, 26, '#FFF8EE', { linha: 5 });
        if (agora < INICIO) { const f = Math.ceil((INICIO - agora) / 0.7); if (f < 4) letra(c, String(f), CX, 230, 100, '#FFE58A', { linha: 14 }); }
        else if (agora < INICIO + 0.6) letra(c, 'JÁ!', CX, 230, 90, '#9FE870', { linha: 14 });
        textos.forEach((t) => textoFlutuante(c, t));
      },
    };
  }

  // ---------- a arte de cada jogo (na tela da máquina) ----------
  const seta = (x, y, g, cor) => `<path transform="translate(${x} ${y}) rotate(${g})" d="M8 0L0-8V-3.4H-8V3.4H0V8z" fill="${cor}" stroke="${TINTA}" stroke-width="2" stroke-linejoin="round"/>`;
  const pilha = (x, y, w, cor) => `<rect x="${x}" y="${y}" width="${w}" height="11" rx="3" fill="${cor}" stroke="${TINTA}" stroke-width="2.5"/>`;
  const ARTES = {
    ritmo: `<rect width="120" height="80" fill="#3B2C52"/><path d="M14 0h36v80H14zM70 0h36v80H70z" fill="#454D3B"/><g class="arte-desce">${seta(24, 14, 180, '#F0A640')}${seta(40, 32, 90, '#5B9BE0')}${seta(24, 50, 270, '#6FBF52')}${seta(80, 24, 0, '#E5645E')}${seta(96, 44, 180, '#F0A640')}</g><path d="M14 66h36M70 66h36" stroke="#FFE58A" stroke-width="4"/><path d="M57 60V38l8-3v22" stroke="#FFF8EE" stroke-width="3" fill="none"/><circle cx="54" cy="61" r="4" fill="#FFF8EE"/><circle cx="62" cy="58" r="4" fill="#FFF8EE"/>`,
    torre: `<rect width="120" height="80" fill="#8CCBEF"/><g class="arte-balanca"><path d="M62 0v12" stroke="${TINTA}" stroke-width="3"/>${pilha(44, 12, 36, '#E2B37A')}</g>${pilha(36, 34, 44, '#C99257')}${pilha(32, 45, 50, '#D9A465')}${pilha(28, 56, 60, '#C99257')}${pilha(24, 67, 68, '#A8794A')}`,
    entregador: `<rect width="120" height="80" fill="#F0A08A"/><circle cx="88" cy="30" r="13" fill="#FFE07A"/><path d="M0 58V34h18v10h14V26h16v18h16V36h18v22z" fill="#7A5A78"/><rect y="58" width="120" height="22" fill="#5B5F57"/><path class="arte-anda" d="M-24 69h16M8 69h16M40 69h16M72 69h16M104 69h16" stroke="#F2D27A" stroke-width="3"/><path d="M78 58l8-22 8 22z" fill="#F07A2B" stroke="${TINTA}" stroke-width="2.5" stroke-linejoin="round"/><rect x="28" y="42" width="18" height="16" rx="2" fill="#D9A465" stroke="${TINTA}" stroke-width="2.5"/><path d="M10 40q14-26 40-14" stroke="#fff" stroke-width="3" fill="none" stroke-dasharray="3 5" stroke-linecap="round"/>`,
    guitarra: `<rect width="120" height="80" fill="#2B1838"/><path d="M46 0h28l38 80H8z" fill="#3B2C24"/><path d="M49 0L20 80M54.5 0L40 80M60 0v80M65.5 0L80 80M71 0l29 80" stroke="#C9C1A8" stroke-width="1.2" opacity=".55"/><g class="arte-desce">${[[55, 10, '#E5645E', 4], [66, 26, '#5B9BE0', 5], [47, 40, '#6FBF52', 6], [60, 52, '#F2C14E', 6.5]].map(([x, y, c, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r * 1.5}" ry="${r}" fill="${c}" stroke="${TINTA}" stroke-width="1.6"/>`).join('')}</g>${['#6FBF52', '#E5645E', '#F2C14E', '#5B9BE0', '#E39B3B'].map((c, i) => `<ellipse cx="${22 + i * 19}" cy="70" rx="8" ry="5" fill="#1E1A16" stroke="${c}" stroke-width="2.5"/>`).join('')}`,
    subida: `<rect width="120" height="80" fill="#1B1B45"/><path d="M0 80V56q60-22 120 0v24z" fill="#5AA7E8"/><circle cx="96" cy="18" r="13" fill="#E4E2D2"/><circle cx="92" cy="15" r="3" fill="#C9C7B5"/><circle cx="100" cy="23" r="2.4" fill="#C9C7B5"/><path d="M20 14h2M46 8h2M64 22h2M14 34h2" stroke="#fff" stroke-width="2"/><rect x="18" y="62" width="32" height="8" rx="4" fill="#6FBF52" stroke="${TINTA}" stroke-width="2.5"/><rect x="62" y="46" width="30" height="8" rx="4" fill="#fff" stroke="${TINTA}" stroke-width="2.5"/><rect x="28" y="30" width="28" height="8" rx="4" fill="#8A93C4" stroke="${TINTA}" stroke-width="2.5"/><g class="arte-pula"><circle cx="77" cy="34" r="7" fill="#F2C14E" stroke="${TINTA}" stroke-width="2.5"/><path d="M42 22V10m-5 5l5-5 5 5" stroke="#FFE58A" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`,
    termo: `<rect width="120" height="80" fill="#173B36"/>${[['#8C8A78', '#F2C14E', '#8C8A78', '#8C8A78', '#6FBF52'], ['#6FBF52', '#8C8A78', '#F2C14E', '#6FBF52', '#6FBF52'], ['#6FBF52', '#6FBF52', '#6FBF52', '#6FBF52', '#6FBF52']].map((l, y) => `<g ${y === 2 ? 'class="arte-pula"' : ''}>${l.map((c, x) => `<rect x="${15 + x * 19}" y="${8 + y * 22}" width="15" height="17" rx="3" fill="${c}" stroke="${TINTA}" stroke-width="2"/>`).join('')}</g>`).join('')}<path d="M15 76h89" stroke="#2E8C7C" stroke-width="3" stroke-dasharray="15 4"/>`,
    conexo: `<rect width="120" height="80" fill="#3A1D33"/><rect x="9" y="7" width="102" height="14" rx="3" fill="#6FBF52" stroke="${TINTA}" stroke-width="2"/><path d="M34 14h52" stroke="${TINTA}" stroke-width="2.5" stroke-linecap="round" opacity=".55"/>${[0, 1, 2].map((y) => [0, 1, 2, 3].map((x) => `<rect x="${9 + x * 26}" y="${26 + y * 17}" width="24" height="13" rx="3" fill="${(y === 1 && x === 0) || (y === 2 && x === 2) ? '#F49AC1' : '#FFF8EE'}" stroke="${TINTA}" stroke-width="2"/>`).join('')).join('')}<g class="arte-balanca"><path d="M84 46l14-14" stroke="${TINTA}" stroke-width="5" stroke-linecap="round"/><path d="M84 46l14-14" stroke="#C98B5A" stroke-width="2.6" stroke-linecap="round"/><path d="M84 46q-6 0-8 8 8-1 9-5z" fill="#F49AC1" stroke="${TINTA}" stroke-width="1.6" stroke-linejoin="round"/></g>`,
  };

  return { W, H, TINTA, JOGOS, ARTES, SOM, FABRICAS: { ritmo, torre, entregador, subida, guitarra } };
})();

window.FlipJogos = FlipJogos;
