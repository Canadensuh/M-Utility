/* =========================================================
   fliperama.js — o Fliperama do Helpy (botão do controle na mesinha)
   Quatro joguinhos com o Helpy de quem está jogando (a cor, o modelo e a skin dele):
   - Esteira Maluca: as caixas descem a esteira e vão para a rampa da UF (← / →).
   - Torre de Pallet: o guindaste balança a caixa; Espaço (ou clique) solta.
   - Helpy Entregador: corrida sem fim; Espaço / ↑ (ou clique) pula.
   - Caça-Bugs: pega café, água e pacotes, foge dos bugs (← / → ou o mouse).
   RANKING do mês (como o Desafio da Água): o recorde de cada jogo vai no crachá
   (conta.jogos) e a tela mostra o pódio com o Helpy de cada um.
   Abre por cima da mesa (igual ao Vestiário); a lateral com o Helpy continua à vista.
   Carregado só quando alguém clica no controle (js/escritorio.js).
   Uso: Fliperama.abrir();
   ========================================================= */

const Fliperama = (() => {
  const W = 960;
  const H = 540;
  const TINTA = '#23291B';

  const JOGOS = [
    { id: 'esteira', nome: 'Esteira Maluca', cor: '#E39B3B', teclas: ['←', '→'], unidade: 'caixas' },
    { id: 'torre', nome: 'Torre de Pallet', cor: '#4F86C6', teclas: ['Espaço'], unidade: 'caixas' },
    { id: 'entregador', nome: 'Helpy Entregador', cor: '#5E9C45', teclas: ['Espaço'], unidade: 'metros' },
    { id: 'bugs', nome: 'Caça-Bugs', cor: '#C8553D', teclas: ['←', '→'], unidade: 'pontos' },
  ];
  const jogoDe = (id) => JOGOS.find((j) => j.id === id) || JOGOS[0];

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (n) => Number(n || 0).toLocaleString('pt-BR');
  const icone = (n) => (window.ic ? ic(n) : '');
  const usuario = () => window.Sessao?.usuario?.() || null;
  const primeiro = (nome) => String(nome || '').trim().split(/\s+/)[0] || '';
  const aleat = (a, b) => a + Math.random() * (b - a);
  const escolhe = (lista) => lista[Math.floor(Math.random() * lista.length)];
  const limita = (v, a, b) => Math.max(a, Math.min(b, v));
  const mesAtual = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
  const falar = (html, op) => { try { if (typeof helpy !== 'undefined') helpy.dizer(html, op); } catch { /* sem Helpy */ } };

  const SVG_CONTROLE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.5 7h9a5 5 0 0 1 4.9 4l.9 4.6a2.6 2.6 0 0 1-4.6 2.1L16 15.5H8l-1.7 2.2a2.6 2.6 0 0 1-4.6-2.1l.9-4.6a5 5 0 0 1 4.9-4z"/><path d="M7.5 10v3M6 11.5h3"/><circle cx="15.5" cy="10.5" r=".6" fill="currentColor"/><circle cx="17.5" cy="12.5" r=".6" fill="currentColor"/></svg>';
  const CORACAO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-8-4.9-8-10.6A4.5 4.5 0 0 1 12 7.3a4.5 4.5 0 0 1 8 2.6c0 5.7-8 10.6-8 10.6z"/></svg>';

  // ---------- os recordes (este computador + o crachá) ----------
  const chave = () => `mutility-fliperama-${usuario()?.id ?? 'local'}`;
  function lerPlacar() {
    let p = null;
    try { p = JSON.parse(localStorage.getItem(chave()) || 'null'); } catch { /* sem storage */ }
    if (!p || typeof p !== 'object') p = {};
    const mes = mesAtual();
    const limpo = (o) => Object.fromEntries(JOGOS.map((j) => [j.id, Math.max(0, Math.round(Number(o?.[j.id]) || 0))]));
    return { mes, rec: p.mes === mes ? limpo(p.rec) : limpo({}), sempre: limpo(p.sempre) };
  }
  let placar = lerPlacar();
  const guardar = () => { try { localStorage.setItem(chave(), JSON.stringify(placar)); } catch { /* sem storage */ } };
  /** O crachá já tem um recorde maior (jogou em outro computador): fica o maior. */
  function juntar(nuvem) {
    if (!nuvem || typeof nuvem !== 'object') return false;
    let mudou = false;
    JOGOS.forEach(({ id }) => {
      const s = Math.round(Number(nuvem.sempre?.[id]) || 0);
      if (s > placar.sempre[id]) { placar.sempre[id] = s; mudou = true; }
      const r = nuvem.mes === placar.mes ? Math.round(Number(nuvem.rec?.[id]) || 0) : 0;
      if (r > placar.rec[id]) { placar.rec[id] = r; mudou = true; }
    });
    if (mudou) guardar();
    return mudou;
  }
  juntar(usuario()?.jogos);
  let timerPublicar = null;
  function publicar() {
    if (!window.API?.salvarJogos || !usuario()) return;
    clearTimeout(timerPublicar);
    timerPublicar = setTimeout(async () => {
      try {
        const r = await API.salvarJogos({ mes: placar.mes, rec: placar.rec, sempre: placar.sempre });
        if (r?.ok) Sessao.atualizarUsuario?.({ jogos: r.dados });
      } catch { /* sem internet: vai na próxima */ }
    }, 1200);
  }

  // ---------- o ranking (o crachá de todo mundo) ----------
  let ranking = [];
  let rankingCarregado = false;
  async function carregarRanking() {
    try {
      const r = await API.rankingJogos();
      if (r?.ok) {
        ranking = r.dados || [];
        rankingCarregado = true;
        const meu = ranking.find((p) => p.id === usuario()?.id);
        if (juntar(meu?.jogos)) { publicar(); if (vista === 'menu') pintar(); }
      }
    } catch { /* sem banco: só você */ }
    if (vista === 'ranking') pintar();
  }
  function linhasRanking(jogo) {
    const eu = usuario();
    const mes = placar.mes;
    const lista = ranking
      .filter((p) => p.id !== eu?.id && p.jogos?.mes === mes && (Number(p.jogos?.rec?.[jogo]) || 0) > 0)
      .map((p) => ({ ...p, pts: Math.round(Number(p.jogos.rec[jogo]) || 0), eu: false }));
    if (placar.rec[jogo] > 0 || !lista.length) {
      lista.push({ ...(eu || { nome: 'Você' }), helpy: { ...Helpy.perfil(), nome: eu?.helpy?.nome || '', visual: Helpy.visualAtual(), skin: Helpy.skinAtual() }, pts: placar.rec[jogo], eu: true });
    }
    lista.sort((a, b) => b.pts - a.pts || (a.eu ? -1 : 1));
    return lista.map((p, i) => ({ ...p, pos: i + 1 }));
  }
  const avatarDe = (p, cls = '') => {
    const h = p.helpy || {};
    const skin = h.skin || h.visual?.skin;
    return `<span class="flip-helpy ${cls}" title="${esc(p.nome || '')}">${Helpy.avatar('feliz', {
      genero: h.genero === 'f' ? 'f' : 'm', cor: h.cor || '', skin: Helpy.SKINS.some((x) => x.id === skin) ? skin : 'padrao', modelo: Helpy.visualValido(h.visual || {}),
    })}</span>`;
  };
  const nomeHelpy = (p) => esc(String(p.helpy?.nome || '').trim()) || `Helpy BOT <i>· ${esc(primeiro(p.nome))}</i>`;

  // ---------- sons curtinhos (sem arquivo: o próprio navegador gera) ----------
  let audio = null;
  function bip(freq = 660, dur = 0.08, tipo = 'square', vol = 0.05, desliza = 0) {
    if (window.Helpy?.somLigado && !Helpy.somLigado()) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const t = audio.currentTime;
      const o = audio.createOscillator();
      const g = audio.createGain();
      o.type = tipo;
      o.frequency.setValueAtTime(freq, t);
      if (desliza) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + desliza), t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(audio.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch { /* sem áudio */ }
  }
  const SOM = {
    ponto: () => bip(880, 0.07, 'square', 0.04, 220),
    perfeito: () => { bip(990, 0.08, 'triangle', 0.06); setTimeout(() => bip(1320, 0.1, 'triangle', 0.06), 70); },
    erro: () => bip(180, 0.22, 'sawtooth', 0.05, -90),
    pulo: () => bip(420, 0.12, 'triangle', 0.05, 380),
    queda: () => bip(300, 0.35, 'triangle', 0.06, -240),
    poder: () => { [660, 880, 1100].forEach((f, i) => setTimeout(() => bip(f, 0.08, 'triangle', 0.05), i * 70)); },
    fim: () => { [520, 390, 260].forEach((f, i) => setTimeout(() => bip(f, 0.16, 'triangle', 0.06), i * 140)); },
  };

  // ---------- desenho (o estilo do M-Utility: traço escuro e cores de papel) ----------
  function caixaArredondada(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function forma(c, x, y, w, h, { r = 8, cor = '#fff', traco = TINTA, linha = 3 } = {}) {
    caixaArredondada(c, x, y, w, h, r);
    c.fillStyle = cor; c.fill();
    if (traco) { c.lineWidth = linha; c.strokeStyle = traco; c.stroke(); }
  }
  /** Uma caixa de papelão (com fita e, se tiver, a etiqueta colorida). */
  function caixa(c, x, y, w, h, { cor = '#D9A465', etiqueta = '', corEtiqueta = '', rot = 0 } = {}) {
    c.save();
    c.translate(x + w / 2, y + h / 2);
    if (rot) c.rotate(rot);
    c.translate(-w / 2, -h / 2);
    forma(c, 0, 0, w, h, { r: 5, cor });
    c.fillStyle = 'rgba(0,0,0,.12)';
    c.fillRect(w * 0.42, 1.5, w * 0.16, h - 3);
    c.fillStyle = 'rgba(255,255,255,.22)';
    c.fillRect(3, 3, w - 6, Math.min(6, h * 0.15));
    if (etiqueta) {
      const ew = Math.min(w * 0.62, 48);
      const eh = Math.min(h * 0.5, 26);
      forma(c, (w - ew) / 2, (h - eh) / 2 + 2, ew, eh, { r: 4, cor: corEtiqueta || '#fff', linha: 2 });
      c.fillStyle = '#fff';
      c.font = `800 ${Math.round(eh * 0.62)}px system-ui, sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(etiqueta, w / 2, h / 2 + 3);
    }
    c.restore();
  }
  function coracao(c, x, y, s, cor = '#E0625A') {
    c.save(); c.translate(x, y); c.scale(s / 24, s / 24);
    c.beginPath();
    c.moveTo(12, 20.5); c.bezierCurveTo(12, 20.5, 4, 15.6, 4, 9.9); c.bezierCurveTo(4, 5, 10, 4, 12, 7.3);
    c.bezierCurveTo(14, 4, 20, 5, 20, 9.9); c.bezierCurveTo(20, 15.6, 12, 20.5, 12, 20.5); c.closePath();
    c.fillStyle = cor; c.fill(); c.lineWidth = 2.4; c.strokeStyle = TINTA; c.stroke();
    c.restore();
  }
  function textoFlutuante(c, t) {
    c.save();
    c.globalAlpha = limita(t.vida / 0.6, 0, 1);
    c.font = `900 ${t.tam || 26}px system-ui, sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 6; c.strokeStyle = TINTA; c.strokeText(t.txt, t.x, t.y);
    c.fillStyle = t.cor || '#FFE58A'; c.fillText(t.txt, t.x, t.y);
    c.restore();
  }
  const passarTextos = (lista, dt) => {
    for (let i = lista.length - 1; i >= 0; i--) { const t = lista[i]; t.vida -= dt; t.y -= 40 * dt; if (t.vida <= 0) lista.splice(i, 1); }
  };
  function nuvem(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.beginPath();
    c.arc(0, 0, 22, Math.PI * 0.5, Math.PI * 1.5); c.arc(26, -14, 26, Math.PI, 0); c.arc(58, -4, 20, Math.PI * 1.3, Math.PI * 0.5); c.closePath();
    c.fillStyle = 'rgba(255,255,255,.85)'; c.fill();
    c.restore();
  }

  /* =========================================================
     JOGO 1 · ESTEIRA MALUCA
     ========================================================= */
  function esteira(api) {
    const UFS = [{ uf: 'SP', cor: '#D9534F' }, { uf: 'RJ', cor: '#3F7FCB' }];
    const X = W / 2;
    const FIM = 392;   // onde a esteira acaba (o Helpy está logo abaixo)
    let lados = [0, 1];  // lados[0] = UF da rampa da esquerda
    let caixas = [];
    let voando = [];
    let textos = [];
    let pontos = 0;
    let vidas = 3;
    let relogio = 0;
    let proxima = 0.6;
    let faixa = 0;
    let troca = 0;      // aviso de troca das rampas
    let braco = 0;
    const veloc = () => Math.min(330, 95 + pontos * 4.2);

    function mandar(lado) {
      const alvo = caixas.filter((b) => b.y > -30).sort((a, b) => b.y - a.y)[0];
      if (!alvo) return;
      caixas.splice(caixas.indexOf(alvo), 1);
      const certo = lados[lado] === alvo.uf;
      voando.push({ ...alvo, vx: lado ? 620 : -620, vy: -260, rot: 0, certo });
      braco = 0.25;
      api.heroi({ humor: certo ? 'feliz' : 'surpreso', inclina: lado ? 10 : -10 });
      if (certo) {
        pontos += 1; api.pontos(pontos); SOM.ponto();
        textos.push({ txt: '+1', x: lado ? 780 : 180, y: 300, vida: 0.8 });
        if (pontos >= 15 && pontos % 10 === 5) { lados = [lados[1], lados[0]]; troca = 1.6; SOM.poder(); }
      } else errar(lado ? 780 : 180, 300);
    }
    function errar(x, y) {
      vidas -= 1; api.vidas(vidas); SOM.erro();
      textos.push({ txt: '✗', x, y, vida: 0.9, cor: '#FF8A80', tam: 34 });
      api.heroi({ humor: 'triste', tremer: true });
      if (vidas <= 0) api.fim(pontos);
    }

    return {
      iniciar() { api.vidas(vidas); api.pontos(0); api.heroi({ x: X, y: 528, tam: 132, humor: 'feliz' }); },
      tecla(k) {
        if (k === 'ArrowLeft' || k === 'KeyA') mandar(0);
        if (k === 'ArrowRight' || k === 'KeyD') mandar(1);
      },
      clique(x) { mandar(x < W / 2 ? 0 : 1); },
      passo(dt) {
        relogio += dt;
        faixa = (faixa + veloc() * dt) % 40;
        troca = Math.max(0, troca - dt);
        braco = Math.max(0, braco - dt);
        if (braco <= 0) api.heroi({ inclina: 0 });
        proxima -= dt;
        const ultima = caixas[caixas.length - 1];
        if (proxima <= 0 && (!ultima || ultima.y > 30)) {
          caixas.push({ x: X - 36, y: -80, w: 72, h: 62, uf: Math.random() < 0.5 ? 0 : 1, cor: escolhe(['#D9A465', '#CF9958', '#E0B077']) });
          proxima = Math.max(0.42, 1.5 - pontos * 0.028) * aleat(0.85, 1.2);
        }
        caixas.forEach((b) => { b.y += veloc() * dt; });
        for (let i = caixas.length - 1; i >= 0; i--) {
          if (caixas[i].y > FIM - 30) {
            const b = caixas.splice(i, 1)[0];
            voando.push({ ...b, vx: aleat(-60, 60), vy: 80, rot: 0, certo: false });
            errar(X, 330);
            if (vidas <= 0) return;
          }
        }
        voando.forEach((b) => { b.vy += 1500 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += (b.vx > 0 ? 6 : -6) * dt; });
        voando = voando.filter((b) => b.y < H + 120);
        passarTextos(textos, dt);
      },
      desenhar(c) {
        // o galpão
        c.fillStyle = '#E9D8B4'; c.fillRect(0, 0, W, H);
        c.fillStyle = 'rgba(0,0,0,.04)';
        for (let i = 0; i < W; i += 60) c.fillRect(i, 0, 30, 300);
        c.fillStyle = '#CDB78F'; c.fillRect(0, 300, W, H - 300);
        c.fillStyle = 'rgba(0,0,0,.06)';
        for (let i = 0; i < W; i += 80) c.fillRect(i, 300, 2, H - 300);
        // as rampas (a UF de cada lado)
        [0, 1].forEach((lado) => {
          const uf = UFS[lados[lado]];
          const x0 = lado ? 650 : 40;
          c.save();
          forma(c, x0, 330, 270, 150, { r: 14, cor: '#8A6A44' });
          forma(c, x0 + 14, 344, 242, 122, { r: 10, cor: '#6E5235', linha: 2 });
          const pisca = troca > 0 && Math.floor(troca * 8) % 2 === 0;
          forma(c, x0 + 75, 250, 120, 62, { r: 12, cor: pisca ? '#FFE58A' : uf.cor });
          c.fillStyle = pisca ? TINTA : '#fff'; c.font = '900 38px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText(uf.uf, x0 + 135, 283);
          c.lineWidth = 3; c.strokeStyle = TINTA; c.beginPath(); c.moveTo(x0 + 135, 312); c.lineTo(x0 + 135, 330); c.stroke();
          c.fillStyle = 'rgba(255,255,255,.75)'; c.font = '900 40px system-ui, sans-serif';
          c.fillText(lado ? '→' : '←', x0 + 135, 408);
          c.restore();
        });
        // a esteira
        forma(c, X - 62, -10, 124, FIM + 10, { r: 10, cor: '#3C4334' });
        c.save(); caixaArredondada(c, X - 54, -10, 108, FIM, 6); c.clip();
        c.fillStyle = '#4C5541'; c.fillRect(X - 54, -10, 108, FIM);
        c.strokeStyle = 'rgba(255,255,255,.13)'; c.lineWidth = 4;
        for (let y = -40 + faixa; y < FIM; y += 40) { c.beginPath(); c.moveTo(X - 54, y); c.lineTo(X + 54, y); c.stroke(); }
        c.restore();
        forma(c, X - 70, FIM - 6, 140, 18, { r: 9, cor: '#2D3227' });
        caixas.forEach((b) => caixa(c, b.x, b.y, b.w, b.h, { cor: b.cor, etiqueta: UFS[b.uf].uf, corEtiqueta: UFS[b.uf].cor }));
        voando.forEach((b) => caixa(c, b.x, b.y, b.w, b.h, { cor: b.cor, etiqueta: UFS[b.uf].uf, corEtiqueta: UFS[b.uf].cor, rot: b.rot }));
        if (troca > 0) textoFlutuante(c, { txt: 'TROCOU!', x: W / 2, y: 200, vida: 0.6, tam: 46, cor: '#FFE58A' });
        textos.forEach((t) => textoFlutuante(c, t));
      },
    };
  }

  /* =========================================================
     JOGO 2 · TORRE DE PALLET
     ========================================================= */
  function torre(api) {
    const ALT = 38;
    const CHAO = 500;
    const CORES = ['#D9A465', '#C99257', '#E2B37A', '#BF8A50'];
    const MIN_X = 180;   // à esquerda fica o guindaste com o Helpy na cabine
    let pilha = [];      // {x, w, cor}
    let atual = null;     // a caixa no guindaste
    let caindo = null;   // a caixa solta
    let pedacos = [];
    let textos = [];
    let camera = 0;
    let cameraAlvo = 0;
    let pontos = 0;
    let seguidas = 0;
    let acabou = false;
    const topoY = () => CHAO - 26 - (pilha.length - 1) * ALT;
    const caixaTela = () => topoY() - 150 - ALT + camera;   // a altura da caixa do guindaste na tela   // onde fica o topo da pilha (em cima do pallet)

    function nova() {
      const base = pilha[pilha.length - 1];
      const daEsq = pilha.length % 2 === 0;
      atual = { x: daEsq ? MIN_X : W - 20 - base.w, w: base.w, dir: daEsq ? 1 : -1, cor: CORES[pilha.length % CORES.length] };
    }
    function soltar() {
      if (!atual || caindo || acabou) return;
      caindo = { ...atual, y: topoY() - 150 - ALT, vy: 0 };
      atual = null;
    }
    function assentar() {
      const b = caindo;
      caindo = null;
      const base = pilha[pilha.length - 1];
      const esq = Math.max(b.x, base.x);
      const dir = Math.min(b.x + b.w, base.x + base.w);
      const sobra = dir - esq;
      if (sobra <= 0) {
        pedacos.push({ x: b.x, y: topoY() - ALT, w: b.w, cor: b.cor, vx: b.x < base.x ? -120 : 120, vy: 0, rot: 0, vr: b.x < base.x ? -3 : 3 });
        acabou = true; SOM.queda();
        api.heroi({ humor: 'triste', tremer: true });
        setTimeout(() => api.fim(pontos), 900);
        return;
      }
      let nx = esq;
      let nw = sobra;
      if (Math.abs(b.x - base.x) <= 6) {
        // perfeito: encaixa certinho (e, depois de 3 seguidas, a caixa cresce um pouco)
        nx = base.x; nw = base.w;
        seguidas += 1;
        if (seguidas >= 3) { const cresce = Math.min(16, 300 - nw); nx -= cresce / 2; nw += cresce; }
        SOM.perfeito();
        textos.push({ txt: seguidas >= 3 ? 'PERFEITO! +' : 'PERFEITO!', x: nx + nw / 2, y: topoY() - ALT - 20, vida: 0.9 });
        api.heroi({ humor: 'comemorando' });
      } else {
        seguidas = 0;
        SOM.ponto();
        const corte = b.x < base.x ? { x: b.x, w: base.x - b.x } : { x: base.x + base.w, w: b.x + b.w - (base.x + base.w) };
        pedacos.push({ ...corte, y: topoY() - ALT, cor: b.cor, vx: b.x < base.x ? -90 : 90, vy: 0, rot: 0, vr: b.x < base.x ? -2.5 : 2.5 });
        api.heroi({ humor: 'feliz' });
      }
      pilha.push({ x: nx, w: nw, cor: b.cor });
      pontos += 1; api.pontos(pontos);
      cameraAlvo = Math.max(0, pilha.length * ALT - 260);
      nova();
    }

    return {
      iniciar() {
        pilha = [{ x: W / 2 - 130, w: 260, cor: '#9C7347', base: true }];
        pontos = 0; api.pontos(0); api.vidas(null);
        nova();
        api.heroi({ x: 100, y: caixaTela() + ALT + 72, tam: 112, humor: 'feliz' });
      },
      tecla(k) { if (k === 'Space' || k === 'ArrowDown' || k === 'Enter') soltar(); },
      clique() { soltar(); },
      passo(dt) {
        if (atual) {
          const v = Math.min(720, 230 + pontos * 14);
          atual.x += atual.dir * v * dt;
          if (atual.x < MIN_X) { atual.x = MIN_X; atual.dir = 1; }
          if (atual.x + atual.w > W - 20) { atual.x = W - 20 - atual.w; atual.dir = -1; }
        }
        if (caindo) {
          caindo.vy += 2600 * dt; caindo.y += caindo.vy * dt;
          if (caindo.y >= topoY() - ALT) assentar();
        }
        pedacos.forEach((p) => { p.vy += 1800 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; });
        pedacos = pedacos.filter((p) => p.y < CHAO + camera + 300);
        camera += (cameraAlvo - camera) * Math.min(1, dt * 5);
        api.heroi({ y: caixaTela() + ALT + 72 });
        passarTextos(textos, dt);
      },
      desenhar(c) {
        // céu que escurece conforme a torre sobe
        const alto = limita(camera / 2400, 0, 1);
        const g = c.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, alto > 0.5 ? '#3E5A8C' : '#9FD3F2'); g.addColorStop(1, '#E8F4F8');
        c.fillStyle = g; c.fillRect(0, 0, W, H);
        c.save();
        c.translate(0, camera);
        [[120, 90, 1], [620, 140, 0.8], [400, -260, 1.1], [820, -520, 0.9], [200, -820, 1]].forEach(([x, y, s]) => nuvem(c, x, y, s));
        // chão e o galpão ao fundo
        c.fillStyle = '#B9C99A'; c.fillRect(0, CHAO, W, 400);
        c.fillStyle = '#9DB07C'; c.fillRect(0, CHAO, W, 8);
        // o pallet
        const p = pilha[0];
        forma(c, p.x, CHAO - 26, p.w, 14, { r: 3, cor: '#A8794A' });
        for (let i = 0; i < 4; i++) forma(c, p.x + 6 + i * ((p.w - 36) / 3), CHAO - 12, 24, 12, { r: 2, cor: '#8A6038', linha: 2 });
        // as caixas empilhadas
        pilha.slice(1).forEach((b, i) => caixa(c, b.x, CHAO - 26 - (i + 1) * ALT, b.w, ALT, { cor: b.cor }));
        pedacos.forEach((b) => caixa(c, b.x, b.y, b.w, ALT, { cor: b.cor, rot: b.rot }));
        if (caindo) caixa(c, caindo.x, caindo.y, caindo.w, ALT, { cor: caindo.cor });
        if (atual) {
          const y = topoY() - 150 - ALT;
          // o gancho (o cabo e a lança são desenhados por cima, fora da câmera)
          forma(c, atual.x + atual.w / 2 - 14, y - 16, 28, 12, { r: 4, cor: '#F2C14E', linha: 2.5 });
          caixa(c, atual.x, y, atual.w, ALT, { cor: atual.cor });
        }
        textos.forEach((t) => textoFlutuante(c, t));
        c.restore();
        // o guindaste: a torre na esquerda, a lança em cima e a cabine com o Helpy
        const yc = caixaTela();
        const lanca = Math.max(14, yc - 80);
        c.fillStyle = '#F2C14E'; c.strokeStyle = TINTA; c.lineWidth = 3;
        c.fillRect(82, lanca, 36, H - lanca); c.strokeRect(82, lanca, 36, H - lanca + 4);
        c.lineWidth = 2;
        for (let yy = lanca; yy < H; yy += 36) { c.beginPath(); c.moveTo(82, yy); c.lineTo(118, yy + 36); c.moveTo(118, yy); c.lineTo(82, yy + 36); c.stroke(); }
        forma(c, 70, lanca - 14, W - 60, 16, { r: 4, cor: '#F2C14E' });
        if (atual) {
          c.lineWidth = 3; c.beginPath(); c.moveTo(atual.x + atual.w / 2, lanca + 2); c.lineTo(atual.x + atual.w / 2, yc - 12); c.stroke();
          forma(c, atual.x + atual.w / 2 - 16, lanca - 18, 32, 22, { r: 4, cor: '#E0A93A', linha: 2.5 });
        }
        forma(c, 36, yc + ALT + 70, 128, 14, { r: 5, cor: '#7C8A6A' });
        // a altura
        c.fillStyle = 'rgba(35,41,27,.55)'; c.font = '800 16px system-ui, sans-serif'; c.textAlign = 'right';
        c.fillText(`${((pilha.length - 1) * 0.4).toFixed(1).replace('.', ',')} m`, W - 18, H - 16);
      },
    };
  }

  /* =========================================================
     JOGO 3 · HELPY ENTREGADOR
     ========================================================= */
  function entregador(api) {
    const CHAO = 452;
    const HX = 170;
    let y = 0;        // altura do pulo (0 = no chão)
    let vy = 0;
    let noChao = true;
    let distancia = 0;
    let bonus = 0;
    let veloc = 380;
    let coisas = [];   // obstáculos e pacotes
    let textos = [];
    let fundo = 0;
    let proxima = 1.2;
    let morreu = false;
    const pontos = () => Math.floor(distancia / 40) + bonus;

    function pular() {
      if (morreu) return;
      if (noChao) { vy = -880; noChao = false; SOM.pulo(); api.heroi({ humor: 'surpreso' }); }
    }
    function gerar() {
      const r = Math.random();
      const x = W + 60;
      if (r < 0.38) coisas.push({ tipo: 'cone', x, w: 40, h: 56 });
      else if (r < 0.66) { const alto = distancia > 3000 && Math.random() < 0.4; coisas.push({ tipo: 'caixas', x, w: 54, h: alto ? 100 : 52 }); }
      else if (r < 0.84) coisas.push({ tipo: 'buraco', x, w: aleat(80, 110) });
      else coisas.push({ tipo: 'pacote', x, w: 38, h: 34, alt: aleat(130, 200) });
      if (Math.random() < 0.3) coisas.push({ tipo: 'pacote', x: x + aleat(140, 220), w: 38, h: 34, alt: aleat(40, 190) });
    }
    function bater() {
      morreu = true; SOM.erro();
      api.heroi({ humor: 'triste', tremer: true });
      setTimeout(() => api.fim(pontos()), 800);
    }

    return {
      iniciar() { api.pontos(0); api.vidas(null); api.heroi({ x: HX, y: CHAO + 4, tam: 120, humor: 'feliz' }); },
      tecla(k) { if (k === 'Space' || k === 'ArrowUp' || k === 'KeyW') pular(); },
      clique() { pular(); },
      passo(dt) {
        if (!morreu) {
          veloc = Math.min(880, veloc + 9 * dt);
          distancia += veloc * dt;
          fundo += veloc * dt;
          proxima -= dt;
          if (proxima <= 0) { gerar(); proxima = aleat(0.75, 1.5) * (420 / veloc) + 0.25; }
          coisas.forEach((o) => { o.x -= veloc * dt; });
          coisas = coisas.filter((o) => o.x + (o.w || 0) > -80);
        }
        // o pulo
        const sobreBuraco = coisas.some((o) => o.tipo === 'buraco' && HX > o.x + 14 && HX < o.x + o.w - 14);
        if (noChao && sobreBuraco) noChao = false;
        if (!noChao) {
          vy += 2500 * dt; y -= vy * dt;
          if (y <= 0 && y > -20 && !sobreBuraco) { y = 0; vy = 0; noChao = true; if (!morreu) api.heroi({ humor: 'feliz' }); }
          if (y < -40 && !morreu) { bater(); SOM.queda(); }
        }
        if (!morreu) {
          // bateu? (a caixinha do corpo do Helpy)
          const corpo = { x: HX - 26, y: CHAO - y - 92, w: 52, h: 88 };
          coisas.forEach((o) => {
            if (o.tipo === 'buraco' || o.pego) return;
            const oy = o.tipo === 'pacote' ? CHAO - o.alt - o.h : CHAO - o.h;
            const bate = corpo.x < o.x + o.w - 6 && corpo.x + corpo.w > o.x + 6 && corpo.y < oy + o.h - 4 && corpo.y + corpo.h > oy + 6;
            if (!bate) return;
            if (o.tipo === 'pacote') { o.pego = true; bonus += 25; SOM.ponto(); textos.push({ txt: '+25', x: o.x, y: oy - 10, vida: 0.8 }); } else bater();
          });
          api.pontos(pontos());
        }
        const corre = Math.sin(distancia / 26);
        api.heroi({ y: CHAO + 4 - y, inclina: noChao && !morreu ? corre * 4 : -8, pula: noChao && !morreu ? Math.abs(corre) * 5 : 0 });
        passarTextos(textos, dt);
      },
      desenhar(c) {
        const g = c.createLinearGradient(0, 0, 0, CHAO);
        g.addColorStop(0, '#A7DBF5'); g.addColorStop(1, '#F3E8C9');
        c.fillStyle = g; c.fillRect(0, 0, W, H);
        [[100, 80, 1], [480, 60, 0.8], [800, 110, 1.1]].forEach(([x, y0, s]) => nuvem(c, ((x - fundo * 0.08) % (W + 200) + W + 200) % (W + 200) - 100, y0, s));
        // a cidade (devagar) e o galpão
        const predios = [[0, 140, '#C9C1A8'], [90, 210, '#BDB59C'], [170, 120, '#D2CAB0'], [250, 260, '#B8B096'], [340, 170, '#C9C1A8'], [420, 230, '#BDB59C'], [510, 150, '#D2CAB0'], [590, 200, '#B8B096'], [680, 130, '#C9C1A8'], [760, 240, '#BDB59C'], [850, 180, '#D2CAB0'], [930, 150, '#B8B096']];
        const desloc = (fundo * 0.25) % 1020;
        for (let k = -1; k < 2; k++) {
          predios.forEach(([px, ph, cor]) => {
            const x = px - desloc + k * 1020;
            if (x > W || x < -100) return;
            c.fillStyle = cor; c.fillRect(x, CHAO - ph, 84, ph);
            c.fillStyle = 'rgba(255,255,255,.35)';
            for (let jy = CHAO - ph + 14; jy < CHAO - 20; jy += 28) for (let jx = 12; jx < 72; jx += 24) c.fillRect(x + jx, jy, 12, 14);
          });
        }
        // a rua
        c.fillStyle = '#5B5F57'; c.fillRect(0, CHAO, W, H - CHAO);
        c.fillStyle = '#7C8075'; c.fillRect(0, CHAO, W, 8);
        c.fillStyle = '#F2D27A';
        for (let x = -((fundo) % 90); x < W; x += 90) c.fillRect(x, CHAO + 42, 46, 6);
        // buracos, cones, caixas e pacotes
        coisas.forEach((o) => {
          if (o.tipo === 'buraco') {
            c.fillStyle = '#1E211B'; c.fillRect(o.x, CHAO, o.w, H - CHAO);
            c.fillStyle = '#E8C547';
            [-12, o.w + 2].forEach((dx) => { forma(c, o.x + dx, CHAO - 30, 10, 30, { r: 3, cor: '#E8C547', linha: 2 }); });
          } else if (o.tipo === 'cone') {
            c.beginPath(); c.moveTo(o.x + o.w / 2, CHAO - o.h); c.lineTo(o.x + o.w, CHAO - 6); c.lineTo(o.x, CHAO - 6); c.closePath();
            c.fillStyle = '#F07A2B'; c.fill(); c.lineWidth = 3; c.strokeStyle = TINTA; c.stroke();
            c.fillStyle = '#fff'; c.fillRect(o.x + 12, CHAO - 34, o.w - 24, 7);
            forma(c, o.x - 6, CHAO - 8, o.w + 12, 8, { r: 2, cor: '#E06A1F', linha: 2 });
          } else if (o.tipo === 'caixas') {
            for (let yy = 0; yy < o.h; yy += 50) caixa(c, o.x, CHAO - yy - 50, o.w, 50, { cor: yy ? '#CF9958' : '#D9A465' });
          } else if (!o.pego) {
            const yy = CHAO - o.alt - o.h + Math.sin((distancia + o.x) / 30) * 4;
            c.save(); c.shadowColor = 'rgba(255,229,138,.9)'; c.shadowBlur = 14;
            caixa(c, o.x, yy, o.w, o.h, { cor: '#E8B04E' });
            c.restore();
          }
        });
        textos.forEach((t) => textoFlutuante(c, t));
      },
    };
  }

  /* =========================================================
     JOGO 4 · CAÇA-BUGS
     ========================================================= */
  function bugs(api) {
    const CHAO = 520;
    let hx = W / 2;
    let alvoMouse = null;
    const teclas = { esq: false, dir: false };
    let coisas = [];
    let textos = [];
    let pontos = 0;
    let vidas = 3;
    let relogio = 0;
    let proxima = 0.5;
    let lento = 0;      // o café duplo deixa tudo devagar
    const TIPOS = [
      { tipo: 'cafe', p: 0.36, pts: 1 },
      { tipo: 'agua', p: 0.26, pts: 1 },
      { tipo: 'pacote', p: 0.08, pts: 3 },
      { tipo: 'duplo', p: 0.03, pts: 0 },
      { tipo: 'bug', p: 0.27, pts: 0 },
    ];
    function sortear() {
      let r = Math.random() * TIPOS.reduce((s, t) => s + t.p, 0);
      return TIPOS.find((t) => (r -= t.p) <= 0) || TIPOS[0];
    }
    function desenharItem(c, o) {
      c.save(); c.translate(o.x, o.y); c.rotate(o.rot || 0); c.scale(1.45, 1.45);
      if (o.tipo === 'cafe' || o.tipo === 'duplo') {
        forma(c, -16, -14, 32, 30, { r: 6, cor: o.tipo === 'duplo' ? '#F2C14E' : '#FFF8EE' });
        c.beginPath(); c.arc(17, 1, 8, -Math.PI / 2, Math.PI / 2); c.lineWidth = 3; c.strokeStyle = TINTA; c.stroke();
        c.fillStyle = '#6B4226'; c.fillRect(-12, -10, 24, 6);
        c.strokeStyle = 'rgba(35,41,27,.5)'; c.lineWidth = 2.5;
        [-6, 4].forEach((dx) => { c.beginPath(); c.moveTo(dx, -20); c.quadraticCurveTo(dx + 5, -26, dx, -32); c.stroke(); });
        if (o.tipo === 'duplo') { c.fillStyle = TINTA; c.font = '900 13px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('x2', 0, 10); }
      } else if (o.tipo === 'agua') {
        forma(c, -11, -18, 22, 40, { r: 7, cor: '#BFE6F7' });
        forma(c, -6, -26, 12, 9, { r: 2, cor: '#4F86C6', linha: 2.5 });
        c.fillStyle = '#7CC3E8'; c.fillRect(-8, 2, 16, 16);
      } else if (o.tipo === 'pacote') {
        caixa(c, -20, -17, 40, 34, { cor: '#E8B04E' });
      } else {
        // o bug: um besourinho roxo bravo
        c.strokeStyle = TINTA; c.lineWidth = 3;
        [-1, 1].forEach((s) => { [-8, 0, 8].forEach((yy) => { c.beginPath(); c.moveTo(s * 12, yy); c.lineTo(s * 24, yy + (yy ? yy / 2 : 4)); c.stroke(); }); });
        c.beginPath(); c.moveTo(-6, -16); c.lineTo(-12, -28); c.moveTo(6, -16); c.lineTo(12, -28); c.stroke();
        c.beginPath(); c.ellipse(0, 0, 18, 20, 0, 0, Math.PI * 2); c.fillStyle = '#7A4FB5'; c.fill(); c.stroke();
        c.beginPath(); c.moveTo(0, -18); c.lineTo(0, 19); c.stroke();
        c.fillStyle = '#fff';
        c.beginPath(); c.arc(-7, -8, 5, 0, Math.PI * 2); c.arc(7, -8, 5, 0, Math.PI * 2); c.fill();
        c.fillStyle = TINTA;
        c.beginPath(); c.arc(-6, -7, 2.2, 0, Math.PI * 2); c.arc(6, -7, 2.2, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.moveTo(-12, -15); c.lineTo(-3, -12); c.moveTo(12, -15); c.lineTo(3, -12); c.stroke();
      }
      c.restore();
    }

    return {
      iniciar() { api.vidas(vidas); api.pontos(0); api.heroi({ x: hx, y: CHAO + 8, tam: 120, humor: 'feliz' }); },
      tecla(k, solto) {
        if (k === 'ArrowLeft' || k === 'KeyA') { teclas.esq = !solto; alvoMouse = null; }
        if (k === 'ArrowRight' || k === 'KeyD') { teclas.dir = !solto; alvoMouse = null; }
      },
      mover(x) { alvoMouse = x; },
      passo(dt) {
        relogio += dt;
        lento = Math.max(0, lento - dt);
        const tempo = lento > 0 ? 0.5 : 1;
        // o Helpy anda
        let dx = 0;
        if (alvoMouse !== null) dx = limita(alvoMouse - hx, -620 * dt, 620 * dt);
        else dx = ((teclas.dir ? 1 : 0) - (teclas.esq ? 1 : 0)) * 560 * dt;
        hx = limita(hx + dx, 60, W - 60);
        api.heroi({ x: hx, inclina: limita(dx / dt / 60, -10, 10) });
        // o que cai do céu
        proxima -= dt * tempo;
        if (proxima <= 0) {
          const t = sortear();
          coisas.push({ ...t, x: aleat(50, W - 50), y: -40, v: Math.min(560, 170 + relogio * 6) * aleat(0.85, 1.2), rot: 0, vr: aleat(-1.5, 1.5) });
          proxima = Math.max(0.26, 0.9 - relogio * 0.012) * aleat(0.7, 1.25);
        }
        for (let i = coisas.length - 1; i >= 0; i--) {
          const o = coisas[i];
          o.y += o.v * dt * tempo; o.rot += o.vr * dt;
          if (o.y > CHAO - 130 && o.y < CHAO - 45 && Math.abs(o.x - hx) < 66) {
            coisas.splice(i, 1);
            if (o.tipo === 'bug') {
              vidas -= 1; api.vidas(vidas); SOM.erro();
              textos.push({ txt: '✗', x: o.x, y: o.y - 20, vida: 0.9, cor: '#FF8A80', tam: 34 });
              api.heroi({ humor: 'triste', tremer: true });
              if (vidas <= 0) { api.fim(pontos); return; }
            } else if (o.tipo === 'duplo') {
              lento = 5; SOM.poder();
              textos.push({ txt: 'CAFÉ DUPLO!', x: o.x, y: o.y - 20, vida: 1.1, tam: 30 });
              api.heroi({ humor: 'comemorando' });
            } else {
              pontos += o.pts; api.pontos(pontos); SOM.ponto();
              textos.push({ txt: `+${o.pts}`, x: o.x, y: o.y - 20, vida: 0.7 });
              api.heroi({ humor: 'feliz' });
            }
          } else if (o.y > H + 50) coisas.splice(i, 1);
        }
        passarTextos(textos, dt);
      },
      desenhar(c) {
        const g = c.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, lento > 0 ? '#3A2E4F' : '#27331F'); g.addColorStop(1, lento > 0 ? '#5B4A3A' : '#3E4C31');
        c.fillStyle = g; c.fillRect(0, 0, W, H);
        // a tela de código ao fundo
        c.fillStyle = 'rgba(160,220,140,.07)';
        for (let i = 0; i < 18; i++) { const yy = (i * 34 + relogio * 20) % H; c.fillRect(30 + (i * 53) % 300, yy, 80 + (i * 37) % 160, 8); c.fillRect(560 + (i * 41) % 260, (yy + 120) % H, 60 + (i * 29) % 140, 8); }
        c.fillStyle = '#5E4A33'; c.fillRect(0, CHAO, W, H - CHAO);
        c.fillStyle = '#7A6145'; c.fillRect(0, CHAO, W, 6);
        coisas.forEach((o) => desenharItem(c, o));
        if (lento > 0) {
          c.fillStyle = 'rgba(242,193,78,.9)'; c.fillRect(W / 2 - 100, 18, 200 * (lento / 5), 8);
        }
        textos.forEach((t) => textoFlutuante(c, t));
      },
    };
  }

  const FABRICAS = { esteira, torre, entregador, bugs };

  /* =========================================================
     A TELA (por cima da mesa)
     ========================================================= */
  let el = null;
  let palco = null;
  let vista = 'menu';
  let jogoId = 'esteira';
  let abaRanking = 'esteira';
  let partida = null;
  let quadro = 0;
  let relogioRanking = null;

  const THUMBS = {
    esteira: `<svg viewBox="0 0 120 80" aria-hidden="true"><rect x="48" y="-4" width="24" height="64" rx="4" fill="#4C5541" stroke="${TINTA}" stroke-width="3"/><rect x="50" y="8" width="20" height="17" rx="3" fill="#D9A465" stroke="${TINTA}" stroke-width="2.5"/><rect x="50" y="32" width="20" height="17" rx="3" fill="#D9A465" stroke="${TINTA}" stroke-width="2.5"/><rect x="54" y="13" width="12" height="7" rx="2" fill="#D9534F"/><rect x="54" y="37" width="12" height="7" rx="2" fill="#3F7FCB"/><rect x="6" y="54" width="34" height="20" rx="5" fill="#D9534F" stroke="${TINTA}" stroke-width="3"/><rect x="80" y="54" width="34" height="20" rx="5" fill="#3F7FCB" stroke="${TINTA}" stroke-width="3"/><path d="M30 40l-12 8M90 40l12 8" stroke="${TINTA}" stroke-width="3" stroke-linecap="round"/></svg>`,
    torre: `<svg viewBox="0 0 120 80" aria-hidden="true"><path d="M62 0v12" stroke="${TINTA}" stroke-width="3"/><rect x="44" y="12" width="36" height="12" rx="3" fill="#E2B37A" stroke="${TINTA}" stroke-width="2.5"/><rect x="34" y="32" width="46" height="12" rx="3" fill="#C99257" stroke="${TINTA}" stroke-width="2.5"/><rect x="30" y="44" width="52" height="12" rx="3" fill="#D9A465" stroke="${TINTA}" stroke-width="2.5"/><rect x="26" y="56" width="62" height="12" rx="3" fill="#C99257" stroke="${TINTA}" stroke-width="2.5"/><rect x="22" y="68" width="70" height="8" rx="2" fill="#A8794A" stroke="${TINTA}" stroke-width="2.5"/></svg>`,
    entregador: `<svg viewBox="0 0 120 80" aria-hidden="true"><rect x="0" y="58" width="120" height="22" fill="#5B5F57"/><path d="M8 68h16M40 68h16M72 68h16M104 68h16" stroke="#F2D27A" stroke-width="3"/><path d="M78 58l9-26 9 26z" fill="#F07A2B" stroke="${TINTA}" stroke-width="3" stroke-linejoin="round"/><rect x="40" y="14" width="18" height="16" rx="3" fill="#E8B04E" stroke="${TINTA}" stroke-width="2.5"/><path d="M14 46q8-14 18-6" stroke="${TINTA}" stroke-width="3" fill="none" stroke-dasharray="3 5" stroke-linecap="round"/></svg>`,
    bugs: `<svg viewBox="0 0 120 80" aria-hidden="true"><ellipse cx="38" cy="28" rx="11" ry="12" fill="#7A4FB5" stroke="${TINTA}" stroke-width="3"/><circle cx="34" cy="24" r="3" fill="#fff"/><circle cx="42" cy="24" r="3" fill="#fff"/><path d="M27 22l-7-4M27 32h-8M49 22l7-4M49 32h8" stroke="${TINTA}" stroke-width="2.5" stroke-linecap="round"/><rect x="72" y="14" width="22" height="20" rx="4" fill="#FFF8EE" stroke="${TINTA}" stroke-width="3"/><path d="M94 20a5 5 0 0 1 0 9" stroke="${TINTA}" stroke-width="3" fill="none"/><rect x="58" y="44" width="14" height="24" rx="5" fill="#BFE6F7" stroke="${TINTA}" stroke-width="3"/><path d="M14 72h92" stroke="#7A6145" stroke-width="6" stroke-linecap="round"/></svg>`,
  };

  function abrir() {
    if (el || document.querySelector('.hloja, .agua-tela')) return;
    try { if (typeof helpy !== 'undefined') helpy.calar(); } catch { /* sem Helpy */ }
    placar = lerPlacar();
    juntar(usuario()?.jogos);
    palco = document.querySelector('.mesa > .centro') || document.querySelector('.mesa > .tampo') || document.querySelector('main') || document.body;
    palco.classList.add('com-fliperama');
    el = document.createElement('div');
    el.className = 'flip';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Fliperama do Helpy');
    el.innerHTML = `
      <div class="flip-moldura">
        <header class="flip-topo">
          <button type="button" class="btn key--icon flip-voltar" data-flip="voltar" aria-label="Voltar" title="Voltar">←</button>
          <h2 class="flip-titulo"><span class="flip-placa">${SVG_CONTROLE}<span class="flip-placa-txt">Fliperama</span></span></h2>
          <button type="button" class="btn flip-btn-ranking" data-flip="ranking">${icone('trofeu')} Ranking</button>
          <button type="button" class="btn key--red key--icon flip-fechar" data-flip="fechar" aria-label="Fechar o fliperama" title="Fechar (Esc)">${icone('x')}</button>
        </header>
        <div class="flip-corpo"></div>
      </div>`;
    palco.appendChild(el);
    requestAnimationFrame(() => el?.classList.add('aberta'));
    el.addEventListener('click', aoClicar);
    document.addEventListener('keydown', aoTeclar, true);
    document.addEventListener('keyup', aoSoltar, true);
    document.addEventListener('visibilitychange', aoEsconder);
    window.addEventListener('blur', aoEsconder);
    vista = 'menu';
    pintar();
    carregarRanking();
    relogioRanking = setInterval(carregarRanking, 30000);
    window.Helpy?.som?.('anuncio', { auto: true });
  }

  function fechar() {
    if (!el) return;
    pararPartida();
    clearInterval(relogioRanking);
    document.removeEventListener('keydown', aoTeclar, true);
    document.removeEventListener('keyup', aoSoltar, true);
    document.removeEventListener('visibilitychange', aoEsconder);
    window.removeEventListener('blur', aoEsconder);
    const sai = el;
    const p = palco;
    el = null;
    sai.classList.add('saindo');
    setTimeout(() => { sai.remove(); p?.classList.remove('com-fliperama'); }, 220);
    document.getElementById('botaoFliperama')?.focus();
  }

  function pintar() {
    if (!el) return;
    const corpo = el.querySelector('.flip-corpo');
    el.dataset.vista = vista;
    el.querySelector('.flip-btn-ranking').hidden = vista === 'ranking';
    el.querySelector('.flip-voltar').hidden = vista === 'menu';
    if (vista === 'menu') corpo.innerHTML = htmlMenu();
    else if (vista === 'ranking') corpo.innerHTML = htmlRanking();
  }

  function htmlMenu() {
    return `<div class="flip-menu">${JOGOS.map((j) => `
      <article class="flip-card" style="--jc:${j.cor}">
        <div class="flip-thumb">${THUMBS[j.id]}</div>
        <div class="flip-card-info">
          <h3>${j.nome}</h3>
          <div class="flip-teclas">${j.teclas.map((t) => `<kbd>${t}</kbd>`).join('')}</div>
          <div class="flip-rec"><span>${icone('trofeu')} Recorde do mês</span><b>${num(placar.rec[j.id])}</b><small>${j.unidade}</small></div>
        </div>
        <div class="flip-card-acoes">
          <button type="button" class="btn btn-primary" data-flip-jogar="${j.id}">${icone('play')} Jogar</button>
          <button type="button" class="btn key--icon" data-flip-ranking="${j.id}" aria-label="Ranking do ${j.nome}" title="Ranking">${icone('trofeu')}</button>
        </div>
      </article>`).join('')}</div>`;
  }

  function htmlRanking() {
    const j = jogoDe(abaRanking);
    const linhas = linhasRanking(j.id);
    const minha = linhas.find((p) => p.eu);
    const topo = Math.max(1, linhas[0]?.pts || 1);
    const podio = [1, 0, 2].filter((i) => linhas[i]).map((i) => {
      const p = linhas[i];
      return `<div class="flip-pod p${i + 1} ${p.eu ? 'eu' : ''}">
        ${i === 0 ? `<span class="flip-coroa">${icone('coroa')}</span>` : ''}${avatarDe(p, 'grande')}
        <b>${nomeHelpy(p)}</b><small>${num(p.pts)} ${j.unidade}</small>
        <div class="flip-degrau">${i + 1}º</div></div>`;
    }).join('');
    const lista = linhas.slice(0, 10);
    if (minha && minha.pos > 10) lista.push(minha);
    const nota = !rankingCarregado ? 'Carregando o placar do setor…'
      : !minha || !minha.pts ? 'Você ainda não jogou esse mês.'
        : minha.pos === 1 ? `Você está em <b>1º lugar</b>!`
          : `Você está em <b>${minha.pos}º lugar</b>. Faltam <b>${num(linhas[minha.pos - 2].pts - minha.pts + 1)}</b> para passar ${nomeHelpy(linhas[minha.pos - 2])}.`;
    return `
      <nav class="flip-abas" role="tablist">${JOGOS.map((x) => `
        <button type="button" class="btn btn-sm flip-aba ${x.id === j.id ? 'ativo btn-primary' : ''}" role="tab" aria-selected="${x.id === j.id}" data-flip-aba="${x.id}" style="--jc:${x.cor}">${x.nome}</button>`).join('')}
      </nav>
      <div class="flip-rank-corpo">
        <div class="flip-podio-card"><div class="flip-podio">${podio}</div><p class="flip-nota">${nota}</p>
          <p class="flip-sempre">${icone('estrela')} Seu recorde de sempre: <b>${num(placar.sempre[j.id])}</b> ${j.unidade}</p></div>
        <ol class="flip-rank">${lista.map((p) => `
          <li class="flip-linha ${p.eu ? 'eu' : ''} ${p.pos <= 3 ? `top${p.pos}` : ''}">
            <span class="flip-pos">${p.pos === 1 ? icone('coroa') : p.pos}</span>${avatarDe(p)}
            <span class="flip-rnome-box"><span class="flip-rnome">${nomeHelpy(p)}${p.eu ? '<em>VOCÊ</em>' : ''}</span><span class="flip-rbarra"><i style="width:${((p.pts / topo) * 100).toFixed(1)}%"></i></span></span>
            <span class="flip-rpts">${num(p.pts)}<small>${j.unidade}</small></span>
          </li>`).join('')}</ol>
      </div>`;
  }

  // ---------- a partida ----------
  function abrirJogo(id) {
    pararPartida();
    jogoId = id;
    vista = 'jogo';
    const j = jogoDe(id);
    const corpo = el.querySelector('.flip-corpo');
    el.dataset.vista = vista;
    el.querySelector('.flip-btn-ranking').hidden = false;
    el.querySelector('.flip-voltar').hidden = false;
    corpo.innerHTML = `
      <div class="flip-jogo" style="--jc:${j.cor}">
        <div class="flip-hud">
          <span class="flip-hud-nome">${j.nome}</span>
          <span class="flip-vidas"></span>
          <span class="flip-hud-rec">${icone('trofeu')} <b>${num(placar.rec[id])}</b></span>
          <span class="flip-hud-pts"><b>0</b><small>${j.unidade}</small></span>
        </div>
        <div class="flip-tela">
          <canvas class="flip-canvas" width="${W}" height="${H}"></canvas>
          <div class="flip-heroi"><div class="flip-heroi-in">${Helpy.avatar('feliz')}</div></div>
          <div class="flip-aviso"></div>
        </div>
      </div>`;
    const tela = corpo.querySelector('.flip-tela');
    const canvas = tela.querySelector('canvas');
    const c = canvas.getContext('2d');
    const heroiEl = tela.querySelector('.flip-heroi');
    const heroiAv = heroiEl.querySelector('.helpy-avatar');
    const aviso = tela.querySelector('.flip-aviso');
    const elPts = corpo.querySelector('.flip-hud-pts b');
    const elVidas = corpo.querySelector('.flip-vidas');
    const heroi = { x: W / 2, y: H - 10, tam: 120, humor: 'feliz', inclina: 0, pula: 0, olhar: 0, tremer: 0 };
    let timerHumor = null;

    const apiJogo = {
      pontos(n) { elPts.textContent = num(n); },
      vidas(n) {
        if (n === null) { elVidas.hidden = true; return; }
        elVidas.hidden = false;
        elVidas.innerHTML = [0, 1, 2].map((i) => `<i class="${i < n ? '' : 'perdeu'}">${CORACAO}</i>`).join('');
      },
      heroi(o) {
        if (o.humor && o.humor !== heroi.humor) {
          heroiAv.classList.remove(...Helpy.HUMORES);
          heroiAv.classList.add(o.humor);
          heroi.humor = o.humor;
          clearTimeout(timerHumor);
          if (o.humor !== 'feliz') timerHumor = setTimeout(() => { if (partida?.apiJogo === apiJogo && partida.estado === 'jogando') apiJogo.heroi({ humor: 'feliz' }); }, 900);
        }
        if (o.tremer) { heroi.tremer = 0.4; delete o.tremer; }
        ['x', 'y', 'tam', 'inclina', 'pula', 'olhar'].forEach((k) => { if (o[k] !== undefined) heroi[k] = o[k]; });
      },
      fim(pontos) { if (partida?.apiJogo === apiJogo) terminar(pontos); },
    };

    partida = { id, estado: 'pronto', jogo: FABRICAS[id](apiJogo), c, canvas, tela, aviso, heroi, heroiEl, apiJogo, ultimo: 0 };
    partida.jogo.iniciar();
    posicionarHeroi();
    mostrarAviso('pronto');
    desenharQuadro();

    // mouse / toque no jogo
    canvas.addEventListener('pointerdown', (e) => {
      if (partida?.estado !== 'jogando') return;
      const p = ponto(e);
      partida.jogo.clique?.(p.x, p.y);
    });
    canvas.addEventListener('pointermove', (e) => { if (partida?.estado === 'jogando' && partida.jogo.mover) partida.jogo.mover(ponto(e).x); });
    new ResizeObserver(() => posicionarHeroi()).observe(tela);
  }
  function ponto(e) {
    const r = partida.canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  }
  function posicionarHeroi() {
    if (!partida) return;
    const { heroi: h, heroiEl, canvas } = partida;
    const r = canvas.getBoundingClientRect();
    const t = partida.tela.getBoundingClientRect();
    const e = r.width / W;
    const tam = h.tam * e;
    const treme = h.tremer > 0 ? Math.sin(performance.now() / 22) * 4 * e : 0;
    heroiEl.style.width = `${tam}px`;
    heroiEl.style.height = `${tam}px`;
    heroiEl.style.transform = `translate(${r.left - t.left + h.x * e - tam / 2 + treme}px, ${r.top - t.top + (h.y + h.olhar - h.pula) * e - tam}px) rotate(${h.inclina}deg)`;
  }

  function mostrarAviso(tipo, extra = {}) {
    const j = jogoDe(jogoId);
    const a = partida.aviso;
    a.hidden = false;
    a.dataset.tipo = tipo;
    if (tipo === 'pronto') {
      a.innerHTML = `<div class="flip-aviso-caixa">
        <h3>${j.nome}</h3>
        <div class="flip-teclas grande">${j.teclas.map((t) => `<kbd>${t}</kbd>`).join('')}<span>${icone('mouse')}</span></div>
        <button type="button" class="btn btn-primary" data-flip="comecar">${icone('play')} Jogar</button>
      </div>`;
    } else if (tipo === 'pausa') {
      a.innerHTML = `<div class="flip-aviso-caixa"><h3>${icone('pausa')} Pausado</h3>
        <button type="button" class="btn btn-primary" data-flip="continuar">${icone('play')} Continuar</button></div>`;
    } else if (tipo === 'fim') {
      a.innerHTML = `<div class="flip-aviso-caixa fim">
        ${extra.recorde ? `<span class="flip-selo">${icone('trofeu')} Novo recorde!</span>` : '<h3>Fim de jogo</h3>'}
        <div class="flip-final"><b>${num(extra.pontos)}</b><small>${j.unidade}</small></div>
        <div class="flip-final-rec">${icone('trofeu')} Recorde do mês: <b>${num(placar.rec[jogoId])}</b></div>
        <div class="flip-aviso-acoes">
          <button type="button" class="btn btn-primary" data-flip="comecar">${icone('atualizar')} Jogar de novo</button>
          <button type="button" class="btn" data-flip-ranking="${jogoId}">${icone('trofeu')} Ranking</button>
        </div>
      </div>`;
    }
    a.querySelector('.btn-primary')?.focus({ preventScroll: true });
  }

  function comecar() {
    if (!partida) return;
    const id = partida.id;
    if (partida.estado !== 'pronto') { abrirJogo(id); }
    partida.aviso.hidden = true;
    partida.estado = 'jogando';
    partida.ultimo = performance.now();
    partida.apiJogo.heroi({ humor: 'feliz' });
    cancelAnimationFrame(quadro);
    quadro = requestAnimationFrame(laco);
  }
  function laco(agora) {
    if (!partida || partida.estado !== 'jogando') return;
    const dt = Math.min(0.05, (agora - partida.ultimo) / 1000);
    partida.ultimo = agora;
    partida.jogo.passo(dt);
    if (partida.heroi.tremer > 0) partida.heroi.tremer -= dt;
    desenharQuadro();
    if (partida?.estado === 'jogando' || partida?.estado === 'acabando') quadro = requestAnimationFrame(laco);
  }
  function desenharQuadro() {
    if (!partida) return;
    partida.c.save();
    partida.jogo.desenhar(partida.c);
    partida.c.restore();
    posicionarHeroi();
  }
  function pausar() {
    if (partida?.estado !== 'jogando') return;
    partida.estado = 'pausa';
    cancelAnimationFrame(quadro);
    mostrarAviso('pausa');
  }
  function continuar() {
    if (partida?.estado !== 'pausa') return;
    partida.aviso.hidden = true;
    partida.estado = 'jogando';
    partida.ultimo = performance.now();
    quadro = requestAnimationFrame(laco);
  }
  function terminar(pontos) {
    if (!partida || partida.estado === 'fim') return;
    partida.estado = 'fim';
    cancelAnimationFrame(quadro);
    desenharQuadro();
    const id = partida.id;
    const j = jogoDe(id);
    const antes = placar.rec[id];
    const recorde = pontos > antes && pontos > 0;
    if (recorde) placar.rec[id] = pontos;
    if (pontos > placar.sempre[id]) placar.sempre[id] = pontos;
    guardar();
    if (recorde) publicar();
    partida.apiJogo.heroi({ humor: recorde ? 'comemorando' : 'triste' });
    const elRec = el?.querySelector('.flip-hud-rec b');
    if (elRec) elRec.textContent = num(placar.rec[id]);
    if (recorde) { window.Helpy?.som?.('celebracao', { auto: true }); } else SOM.fim();
    mostrarAviso('fim', { pontos, recorde });
    // o Helpy comenta (sem encher: recorde sempre, no resto às vezes)
    const n = `<strong>${num(pontos)}</strong> ${j.unidade}`;
    if (recorde) {
      falar(escolhe([
        `Uhuul! 🎉 Novo recorde no <strong>${j.nome}</strong>: ${n}! 🏆`,
        `Olha isso!! 🤩 ${n} no <strong>${j.nome}</strong>, recorde do mês! 🏆`,
        `Tô orgulhoso demais 🥹 Recorde novo no <strong>${j.nome}</strong>: ${n}! 🎮`,
      ]), { humor: 'comemorando' });
    } else if (Math.random() < 0.35) {
      falar(escolhe([
        `Quase! 😅 Bora mais uma? 🎮`,
        `Eita, essa foi por pouco 🙈 Mais uma rodada?`,
        `Tá pegando o jeito! 😎 Seu recorde é ${num(placar.rec[id])}, dá pra passar!`,
      ]), { humor: 'piscando' });
    }
  }
  function pararPartida() {
    cancelAnimationFrame(quadro);
    partida = null;
  }

  // ---------- cliques e teclas ----------
  function aoClicar(e) {
    const b = e.target.closest('button');
    if (!b || !el) return;
    const acao = b.dataset.flip;
    if (acao === 'fechar') { fechar(); return; }
    if (acao === 'voltar') {
      if (vista === 'ranking' && partida) { vista = 'jogo'; abrirJogo(partida.id); return; }
      pararPartida(); vista = 'menu'; pintar(); return;
    }
    if (acao === 'ranking') { abaRanking = partida?.id || abaRanking; pararPartida(); vista = 'ranking'; pintar(); carregarRanking(); return; }
    if (acao === 'comecar') { comecar(); return; }
    if (acao === 'continuar') { continuar(); return; }
    if (b.dataset.flipJogar) { abrirJogo(b.dataset.flipJogar); return; }
    if (b.dataset.flipRanking) { abaRanking = b.dataset.flipRanking; pararPartida(); vista = 'ranking'; pintar(); carregarRanking(); return; }
    if (b.dataset.flipAba) { abaRanking = b.dataset.flipAba; pintar(); }
  }
  const TECLAS_DO_JOGO = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyA', 'KeyD', 'KeyW']);
  function aoTeclar(e) {
    if (!el) return;
    if (e.target.closest?.('input, textarea, select, [contenteditable]') && !el.contains(e.target)) return;
    if (e.key === 'Escape') {
      e.preventDefault(); e.stopPropagation();
      if (partida?.estado === 'jogando') pausar(); else fechar();
      return;
    }
    if (!partida) return;
    if (partida.estado === 'jogando') {
      if (e.code === 'KeyP') { pausar(); return; }
      if (TECLAS_DO_JOGO.has(e.code) || e.code === 'Enter') {
        e.preventDefault(); e.stopPropagation();
        if (!e.repeat || partida.id === 'bugs') partida.jogo.tecla?.(e.code, false);
      }
      return;
    }
    if ((partida.estado === 'pronto' || partida.estado === 'fim') && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault(); e.stopPropagation(); comecar(); return;
    }
    if (partida.estado === 'pausa' && (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyP')) { e.preventDefault(); continuar(); }
  }
  function aoSoltar(e) {
    if (partida?.estado === 'jogando' && TECLAS_DO_JOGO.has(e.code)) { e.preventDefault(); partida.jogo.tecla?.(e.code, true); }
  }
  function aoEsconder() { if (document.hidden || !document.hasFocus()) pausar(); }

  return { abrir, fechar, JOGOS, aberto: () => !!el };
})();

window.Fliperama = Fliperama;
