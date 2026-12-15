/* =========================================================
   agua.js — Desafio da Água (o mini jogo do Helpy BOT)
   Um joguinho de verdade dentro do M-Utility, no estilo "cozy" (verde pastel):
   - A GARRAFA tem 8 goles (cada gota = 1/8). Clicando numa gota, você bebe
     até ela; clicou sem querer? Clica de novo e ela volta. Também dá para
     ROLAR o scroll (ou arrastar) sobre a garrafa para ajustar o nível no olho.
   - XP da semana: gole +10 · garrafa inteira +40 · meta do dia (8 goles) +50.
     Toda segunda a semana zera (é uma TEMPORADA).
   - MEDALHAS da semana (o rank): Copinho → Caneca → Garrafinha → Jarra →
     Galão → Cachoeira → Oceano. Cada medalha nova dá PONTOS ⭐.
   - PONTOS ⭐ nunca zeram: juntando, você libera as GARRAFAS EXCLUSIVAS
     (Helpy.GARRAFAS com preço), na LOJA do jogo ou no Vestiário.
   - NÍVEL do jogador: vem do XP de sempre (Gotinha → Riacho → … → Oceano).
   - RANKING: o XP da semana vai no crachá (banco online) e a tela mostra
     quem está pontuando melhor no setor (pódio + lista).
   - LIMITADOR: gole demais em pouco tempo (ou clicando sem parar) e o
     Helpy desconfia que é roubo 🤨: pede calma e para de contar por 10 min.
     Depois de 24 goles no dia, gole não dá mais XP (a água continua contando).
   - De manhã o Helpy pede para encher a garrafa e, ao longo do turno,
     aparece com ela na mão: "Bora?" (BORA = um gole).
   A tela: menu na esquerda (Garrafa · Painel · Semana · Medalhas · Ranking · Loja),
   topo com o nível e os pontos ⭐, e cada aba no meio.
   Uso (feito pelo Helpy.viver): const agua = DesafioAgua.ligar(helpy, { nome, chave });
   ========================================================= */

/* Ícones do jogo (traço arredondado, como no resto do desafio) */
const AG_ICONES = {
  gota: '<path d="M12 2.8S5.2 10.3 5.2 15a6.8 6.8 0 0 0 13.6 0C18.8 10.3 12 2.8 12 2.8z"/><path d="M9 15.4a3 3 0 0 0 3 3"/>',
  garrafa: '<path d="M10 2.5h4M10.5 2.5v3c-2.5 1-4 2.7-4 5.5v8.5a2.5 2.5 0 0 0 2.5 2.5h6a2.5 2.5 0 0 0 2.5-2.5V11c0-2.8-1.5-4.5-4-5.5v-3"/><path d="M6.5 13.5c2 1 3.5-1 5.5 0s3.5 1 5.5 0"/>',
  painel: '<rect x="3.5" y="3.5" width="7" height="7" rx="2.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="2.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="2.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="2.5"/>',
  grafico: '<path d="M5 20V13M10 20V6M15 20v-9M20 20V9"/>',
  medalha: '<circle cx="12" cy="15" r="5.5"/><path d="M8.5 10.5 6.5 3h3.5L12 8l2-5h3.5l-2 7.5"/>',
  trofeu: '<path d="M8 21h8M12 16v5M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5.5h2.5a.5.5 0 0 1 .5.5v1a3.5 3.5 0 0 1-3.5 3.5M7 5.5H4.5a.5.5 0 0 0-.5.5v1a3.5 3.5 0 0 0 3.5 3.5"/>',
  loja: '<path d="M5 8h14l-1.2 11a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M9 10.5V7a3 3 0 0 1 6 0v3.5"/>',
  encher: '<path d="M4 12a8 8 0 0 1 14-5.3M20 4v4h-4M20 12a8 8 0 0 1-14 5.3M4 20v-4h4"/>',
  olho: '<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  lupa: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2M11 8.5v5M8.5 11h5"/>',
  fechar: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  cadeado: '<rect x="5" y="10.5" width="14" height="10" rx="3"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  coroa: '<path d="M4 8.5 8 12l4-6 4 6 4-3.5-1.5 10h-13z"/>',
  fogo: '<path d="M12 21.5c3.8 0 6.5-2.6 6.5-6.3 0-3.7-2.8-5.8-3.7-9.2-1.8 1.8-2.8 3.6-2.8 5.5-1.4-.9-1.9-2.6-1.9-3.7-2.4 2-4.6 5.1-4.6 7.4 0 3.7 2.7 6.3 6.5 6.3z"/>',
  alvo: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8" fill="currentColor"/>',
  estrela: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.8z"/>',
  copo: '<path d="M5.5 4h13l-1.8 15.2a2 2 0 0 1-2 1.8H9.3a2 2 0 0 1-2-1.8z"/><path d="M6.3 10.5c2-1 3.8 1 5.7 0s3.7-1 5.7 0"/>',
  mouse: '<rect x="6.5" y="3" width="11" height="18" rx="5.5"/><path d="M12 7v3"/>',
  esq: '<path d="M14.5 6l-6 6 6 6"/>',
  dir: '<path d="M9.5 6l6 6-6 6"/>',
  coracao: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.5 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
  calendario: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  lixo: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 12.5a1.5 1.5 0 0 0 1.5 1.5h6a1.5 1.5 0 0 0 1.5-1.5l1-12.5"/>',
};
const agIco = (n) => `<svg class="agi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${AG_ICONES[n] || ''}</svg>`;

/* Símbolo do meio de cada medalha (em 48×48), branco translúcido nos reflexos */
const AG_LUZ = 'rgba(255,255,255,.55)';
const AG_SIMBOLOS = {
  nenhuma: '<path d="M24 7S12 21 12 29a12 12 0 0 0 24 0c0-8-12-22-12-22z" fill="none" stroke="currentColor" stroke-width="4" stroke-dasharray="5 4"/>',
  copinho: `<rect x="7" y="5" width="34" height="6" rx="3" fill="currentColor"/><path d="M9 12h30l-4.3 29a3 3 0 0 1-3 2.5H16.3a3 3 0 0 1-3-2.5z" fill="currentColor"/><path d="M11.5 22q6.25-4 12.5 0t12.5 0l-.6 4H12.1z" fill="${AG_LUZ}"/>`,
  caneca: `<path d="M7 11h26v25a7 7 0 0 1-7 7H14a7 7 0 0 1-7-7z" fill="currentColor"/><path d="M33 17h4a5 5 0 0 1 5 5v5a5 5 0 0 1-5 5h-4" fill="none" stroke="currentColor" stroke-width="4.5"/><path d="M20 19s-5.5 6.5-5.5 10a5.5 5.5 0 0 0 11 0c0-3.5-5.5-10-5.5-10z" fill="${AG_LUZ}"/>`,
  garrafinha: `<rect x="18.5" y="1.5" width="11" height="6.5" rx="2.5" fill="currentColor"/><path d="M19.5 9h9v3c5.5 2 8.5 5.5 8.5 10.5V42a4 4 0 0 1-4 4H15a4 4 0 0 1-4-4V22.5c0-5 3-8.5 8.5-10.5z" fill="currentColor"/><path d="M11 27h26v9H11z" fill="${AG_LUZ}"/>`,
  jarra: `<path d="M12 7h22l5-3.5 2.5 3-5 5c.8 2 1 3.5 1 5.5V39a7 7 0 0 1-7 7H17.5a7 7 0 0 1-7-7V17c0-4 .8-6.5 1.5-10z" fill="currentColor"/><path d="M10.5 17H6.5a3.5 3.5 0 0 0-3.5 3.5v7A3.5 3.5 0 0 0 6.5 31h4" fill="none" stroke="currentColor" stroke-width="4"/><path d="M10.5 27q6.5-4 13 0t13 0v6h-26z" fill="${AG_LUZ}"/>`,
  galao: `<rect x="17.5" y="1.5" width="13" height="5.5" rx="2.5" fill="currentColor"/><path d="M20 7h8v3h4a7.5 7.5 0 0 1 7.5 7.5V42a4 4 0 0 1-4 4h-23a4 4 0 0 1-4-4V17.5A7.5 7.5 0 0 1 16 10h4z" fill="currentColor"/><path d="M8.5 22h31M8.5 30h31M8.5 38h31" stroke="${AG_LUZ}" stroke-width="3"/>`,
  cachoeira: '<rect x="2" y="5" width="44" height="7" rx="3.5" fill="currentColor"/><path d="M11 13v21M19 13v27M27 13v25M35 13v18" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/><path d="M3 44q5.5-6 11 0t11 0 11 0 9 0" fill="none" stroke="currentColor" stroke-width="3.8" stroke-linecap="round"/><circle cx="6" cy="36" r="2.4" fill="currentColor"/><circle cx="42" cy="35" r="2.4" fill="currentColor"/>',
  oceano: '<path d="M2 38C9 38 11 30 15 22 19.5 13 29.5 7.5 38 11.5 31.5 11.5 27.5 16 27.5 22c0 5 4 8.5 9 8.5 4 0 7-2 9.5-4.5V40H2z" fill="currentColor"/><path d="M2 45.5q5.5-4.5 11 0t11 0 11 0 11 0" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>',
};
const AG_FORMAS = { circulo: 'Círculo', escudo: 'Escudo', hexagono: 'Hexágono', losango: 'Losango', octogono: 'Octógono', estrela8: 'Estrela', sol: 'Sol' };

/** Raridade das garrafas da loja (pelo preço em ⭐). */
const AG_RARIDADE = (g) => (!g.preco ? { id: 'comum', nome: 'COMUM', cor: '#a9b8ad' }
  : g.preco <= 40 ? { id: 'rara', nome: 'RARA', cor: '#7cc4d8' }
  : g.preco <= 110 ? { id: 'epica', nome: 'ÉPICA', cor: '#bca0df' }
  : g.preco <= 240 ? { id: 'lendaria', nome: 'LENDÁRIA', cor: '#eec064' }
  : { id: 'mitica', nome: 'MÍTICA', cor: '#ef9fbd' });
/** Um texto de cada garrafa (a loja e a inspeção). */
const AG_GARRAFA_TXT = {
  classica: 'A companheira de sempre. Simples, fiel e sempre cheia.',
  esportiva: 'Tampa vermelha e pique de academia para o turno inteiro.',
  total: 'Com as cores da casa: hidratação expressa, direto da firma.',
  termica: 'Mantém a água geladinha do começo ao fim do expediente.',
  folha: 'Um pedacinho de natureza em cima da mesa.',
  floral: 'Florzinhas para deixar o dia mais leve.',
  melancia: 'Refrescante como uma tarde de verão na varanda.',
  arcoiris: 'Todas as cores que aparecem depois da chuva.',
  oceano: 'Peixinhos nadando de um lado para o outro dentro da garrafa.',
  galaxia: 'Estrelas e brilho de outro mundo.',
  neon: 'Brilha até no turno da noite.',
  dourada: 'Para quem é ouro na hidratação.',
  diamante: 'A mais rara do setor. Dá para ver o brilho de longe.',
};

const DesafioAgua = {
  GOLES: 8,                     // goles numa garrafa (e a meta do dia)
  META: 8,
  XP: { gole: 10, garrafa: 40, meta: 50 },
  XP_GOLES_DIA: 24,             // goles do dia que ainda dão XP (3 garrafas)
  XP_GARRAFAS_DIA: 3,           // garrafas do dia que dão o bônus
  LIMITE: { goles: 12, janela: 30, cliques: 5, janelaCliques: 2, castigo: 10 },   // goles em 30 min · cliques em 2 min · minutos de castigo
  /**
   * Medalhas da semana (o rank). de: o XP onde começa · estrelas: os pontos ⭐ que ela dá na
   * primeira vez da semana · forma, cores (c: claro → escuro) e fita (rib) do desenho.
   */
  MEDALHAS: [
    { de: 0, id: 'nenhuma', nome: 'Sem medalha', estrelas: 0, forma: 'circulo', c: ['#eef3ec', '#d5dfd2', '#9aa99c'], rib: ['#d5dfd2', '#e8eee6'],
      lore: 'Ainda sem medalha nesta semana. Um gole de cada vez e ela aparece!' },
    { de: 60, id: 'copinho', nome: 'Copinho', estrelas: 10, forma: 'circulo', c: ['#fde4d2', '#f0b896', '#b9714b'], rib: ['#f3a98d', '#f7c6a9'],
      lore: 'O primeiro passo de todo hidratado. Pequeno, mas cheio de carinho.' },
    { de: 170, id: 'caneca', nome: 'Caneca', estrelas: 15, forma: 'escudo', c: ['#f4f7f5', '#cdd8d1', '#7d9187'], rib: ['#b9c9c0', '#d9e3dd'],
      lore: 'Quentinha como a caneca da firma. Você já pegou o ritmo.' },
    { de: 320, id: 'garrafinha', nome: 'Garrafinha', estrelas: 20, forma: 'hexagono', c: ['#fff4cc', '#f4d27a', '#b98a28'], rib: ['#efc867', '#f8e2a3'],
      lore: 'Companheira de mesa. A hidratação virou hábito.' },
    { de: 500, id: 'jarra', nome: 'Jarra', estrelas: 25, forma: 'losango', c: ['#e1f5e3', '#9fd5a5', '#4f8f5a'], rib: ['#8fca95', '#c3e6c4'],
      lore: 'Você serve o setor inteiro. Que gentileza!' },
    { de: 720, id: 'galao', nome: 'Galão', estrelas: 35, forma: 'octogono', c: ['#e0f3f7', '#9dd3e2', '#4b8ea6'], rib: ['#8ccbe0', '#bfe3ee'],
      lore: 'Peso pesado do bebedouro. Poucos chegam até aqui.' },
    { de: 950, id: 'cachoeira', nome: 'Cachoeira', estrelas: 45, forma: 'estrela8', c: ['#efe6fb', '#c4ace6', '#7a5fae'], rib: ['#b99ee2', '#dccff2'],
      lore: 'Um fluxo tranquilo que nunca para. Dá até para ouvir o barulhinho.' },
    { de: 1190, id: 'oceano', nome: 'Oceano', estrelas: 60, forma: 'sol', c: ['#dbf7f0', '#9ee0d2', '#a9b9ef', '#f0a8c4'], rib: ['#9ee0d2', '#f0a8c4'], tinta: '#5a6aa8',
      lore: 'Lendário. Você não bebe água: você é a água.' },
  ],
  /** Número da medalha (0 a 7) com esse XP. */
  nivel(xp) {
    let i = 0;
    this.MEDALHAS.forEach((m, k) => { if (xp >= m.de) i = k; });
    return i;
  },
  medalha(id) { return this.MEDALHAS.find((m) => m.id === id) || this.MEDALHAS[0]; },

  /** Nível do jogador (XP de sempre) e o título dele. */
  nivelJogador: (xp) => Math.floor(Math.sqrt(Math.max(0, xp) / 40)) + 1,
  xpDoNivel: (n) => 40 * (n - 1) ** 2,
  tituloNivel: (n) => (n < 5 ? 'Gotinha' : n < 10 ? 'Riacho' : n < 20 ? 'Correnteza' : n < 30 ? 'Maré' : n < 45 ? 'Lagoa Serena' : 'Oceano'),

  /** Contorno de cada forma de medalha. */
  _forma(t, cx, cy, r) {
    const poli = (n, raio, rot = 0) => {
      let d = '';
      for (let i = 0; i < n; i++) { const a = rot + (i * 2 * Math.PI) / n - Math.PI / 2; d += `${i ? 'L' : 'M'}${(cx + raio * Math.cos(a)).toFixed(2)},${(cy + raio * Math.sin(a)).toFixed(2)}`; }
      return `${d}Z`;
    };
    const estrela = (n, ro, ri) => {
      let d = '';
      for (let i = 0; i < n * 2; i++) { const raio = i % 2 ? ri : ro; const a = (i * Math.PI) / n - Math.PI / 2; d += `${i ? 'L' : 'M'}${(cx + raio * Math.cos(a)).toFixed(2)},${(cy + raio * Math.sin(a)).toFixed(2)}`; }
      return `${d}Z`;
    };
    switch (t) {
      case 'escudo': return `M${cx},${cy - r} L${cx + r * 0.88},${cy - r * 0.62} V${cy + r * 0.08} Q${cx + r * 0.82},${cy + r * 0.72} ${cx},${cy + r * 1.02} Q${cx - r * 0.82},${cy + r * 0.72} ${cx - r * 0.88},${cy + r * 0.08} V${cy - r * 0.62} Z`;
      case 'hexagono': return poli(6, r * 1.04);
      case 'losango': return poli(4, r * 1.14);
      case 'octogono': return poli(8, r * 1.03, Math.PI / 8);
      case 'estrela8': return estrela(8, r * 1.1, r * 0.86);
      case 'sol': return estrela(12, r * 1.1, r * 0.9);
      default: return `M${cx - r},${cy}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0Z`;
    }
  },
  /** O desenho da medalha (fita, forma, símbolo e o brilho que passa). */
  medalhaSvg(id, classe = '') {
    const m = this.medalha(id);
    const u = `agm${(DesafioAgua._n = (DesafioAgua._n || 0) + 1)}`;
    const cx = 60; const cy = 88; const r = 44;
    const n = m.c.length - 1;
    const paradas = m.c.map((c, i) => `<stop offset="${(i / n).toFixed(2)}" stop-color="${c}"/>`).join('');
    const escura = m.tinta || m.c[n];
    const losango = m.forma === 'losango';
    const kFace = losango ? 0.7 : 0.76; const kSim = losango ? 0.62 : 0.74;
    const sx = cx - 24 * kSim; const sy = cy - 24 * kSim;
    const f = (k, y = cy) => this._forma(m.forma, cx, y, r * k);
    return `<svg viewBox="0 0 120 145" class="ag-md-svg md-${m.id} ${classe}" aria-hidden="true">
      <defs>
        <linearGradient id="${u}g" x1="0" y1="0" x2="1" y2="1">${paradas}</linearGradient>
        <linearGradient id="${u}b" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
        <clipPath id="${u}c"><path d="${f(1)}"/></clipPath>
      </defs>
      <path d="M39 3h19l8 47-14 10-6-14z" fill="${m.rib[0]}" stroke="#fffdf6" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M81 3H62l-8 47 14 10 6-14z" fill="${m.rib[1]}" stroke="#fffdf6" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M46 8l7 40M74 8l-7 40" stroke="#fff" stroke-width="1.6" stroke-dasharray="3 3" opacity=".8"/>
      <path d="${f(1, cy + 5)}" fill="rgba(63,96,68,.18)" stroke="rgba(63,96,68,.18)" stroke-width="6" stroke-linejoin="round"/>
      <path d="${f(1)}" fill="url(#${u}g)" stroke="#fffdf6" stroke-width="6" stroke-linejoin="round"/>
      <path d="${f(kFace)}" fill="${m.c[0]}" stroke="${m.c[1]}" stroke-width="2" stroke-linejoin="round"/>
      <path d="${f(kFace - 0.09)}" fill="none" stroke="${escura}" stroke-opacity=".45" stroke-width="1.6" stroke-dasharray="3 3.5" stroke-linejoin="round"/>
      <g transform="translate(${sx.toFixed(1)} ${sy.toFixed(1)}) scale(${kSim})" color="${escura}">${AG_SIMBOLOS[m.id] || AG_SIMBOLOS.nenhuma}</g>
      <g clip-path="url(#${u}c)"><g transform="skewX(-20)"><rect class="ag-md-brilho" x="-10" y="30" width="22" height="130" fill="url(#${u}b)"/></g></g>
      <ellipse cx="${cx - r * 0.42}" cy="${cy - r * 0.5}" rx="8" ry="4" fill="#fff" opacity=".6" transform="rotate(-35 ${cx - r * 0.42} ${cy - r * 0.5})"/>
      <path class="ag-pisca-estrela" d="M98 58q0 6 6 6q-6 0-6 6q0-6-6-6q6 0 6-6z" fill="#fff"/>
    </svg>`;
  },

  ligar(helpy, { nome = '', chave = 'anon' } = {}) {
    const MIN = 60000;
    const CHAVE = `mutility-agua-${chave}`;
    const eu = this;
    const L = eu.LIMITE;
    const txt = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const hojeTxt = () => txt(new Date());
    /** A semana (temporada) começa na segunda-feira. */
    const segundaTxt = (d = new Date()) => { const s = new Date(d); s.setDate(s.getDate() - ((s.getDay() + 6) % 7)); return txt(s); };
    const ico = (n) => (window.ic ? ic(n) : '');
    const escN = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

    // ---------- estado (neste navegador; o placar da semana também vai no crachá) ----------
    const novo = () => ({
      pontos: 0, semana: segundaTxt(), pontosSemana: 0, dia: hojeTxt(),   // pontos = XP total · pontosSemana = XP da semana
      estrelas: 0, nivelPago: 0, semanas: [], melhorSemana: 0,
      goles: 0, bebidas: 0, encheu: false, metaHoje: false, metaAntes: null,
      garrafasDia: 0, garrafasTotal: 0, metasBatidas: 0, sequencia: 0, ultimaMeta: '',
      historico: {}, proximo: 0, pediuEncher: false, ultimoGole: 0,
      recentes: [], cliques: [], bloqueadoAte: 0, flagras: 0,
      melhorSequencia: 0, fimDeSemana: false,
    });
    const ler = () => {
      let s = null;
      try { s = JSON.parse(localStorage.getItem(CHAVE) || 'null'); } catch { s = null; }
      const antigo = s && s.nivelPago === undefined;   // jogo de antes do remodelado
      s = { ...novo(), ...(s || {}) };
      if (typeof s.bebidas !== 'number') s.bebidas = 0;
      if (!Array.isArray(s.recentes)) s.recentes = [];
      if (!Array.isArray(s.cliques)) s.cliques = [];
      if (!Array.isArray(s.semanas)) s.semanas = [];
      if (s.dia !== hojeTxt()) {
        // virou o dia: guarda o de ontem no histórico e zera a meta (a garrafa continua como estava)
        if (s.goles) s.historico[s.dia] = s.goles;
        const dias = Object.keys(s.historico).sort();
        while (dias.length > 60) delete s.historico[dias.shift()];
        Object.assign(s, { dia: hojeTxt(), goles: 0, garrafasDia: 0, metaHoje: false, metaAntes: null, proximo: 0, pediuEncher: false });
      }
      if (s.semana !== segundaTxt()) {
        // segunda-feira: fecha a temporada (fica no histórico) e começa outra
        if (s.pontosSemana) {
          s.semanas = [{ semana: s.semana, xp: s.pontosSemana, medalha: eu.MEDALHAS[eu.nivel(s.pontosSemana)].id }, ...s.semanas].slice(0, 12);
          s.melhorSemana = Math.max(s.melhorSemana || 0, s.pontosSemana);
        }
        Object.assign(s, { semana: segundaTxt(), pontosSemana: 0, nivelPago: 0 });
      }
      if (antigo) s.nivelPago = 0;   // quem já jogava ganha os pontos ⭐ das medalhas desta semana
      return s;
    };
    let e = ler();
    const gravar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(e)); } catch { /* sem storage: o jogo vale só nesta página */ } };
    const salvar = () => {
      gravar(); pintarGarrafa(); pintarTela();
      publicar();
      window.dispatchEvent(new CustomEvent('mutility:agua'));
    };

    /** Medalha atual da semana, a próxima e quanto falta. */
    const medalha = (p = e.pontosSemana) => {
      const i = eu.nivel(p);
      const atual = eu.MEDALHAS[i];
      const prox = eu.MEDALHAS[i + 1] || null;
      const pct = prox ? Math.round(((p - atual.de) / (prox.de - atual.de)) * 100) : 100;
      return { ...atual, numero: i, prox, pct, falta: prox ? prox.de - p : 0 };
    };

    // ---------- o placar vai para o crachá (ranking) ----------
    let timerPublicar = null;
    function publicar() {
      if (!window.API?.salvarAgua || !window.Sessao?.usuario?.()) return;
      clearTimeout(timerPublicar);
      timerPublicar = setTimeout(async () => {
        const placar = { semana: e.semana, xp: e.pontosSemana, medalha: medalha().id, estrelas: e.estrelas, goles: e.goles, sequencia: e.sequencia };
        try {
          const r = await API.salvarAgua(placar);
          if (r?.ok) Sessao.atualizarUsuario?.({ agua: r.dados });
        } catch { /* sem internet: vai na próxima */ }
      }, 2500);
    }
    // outro computador já jogou mais (mesmo crachá): fica o maior (os pontos ⭐ não se perdem)
    (() => {
      const nuvem = window.Sessao?.usuario?.()?.agua;
      if (!nuvem) return;
      let mudou = false;
      if ((Number(nuvem.estrelas) || 0) > e.estrelas) { e.estrelas = Number(nuvem.estrelas) || 0; mudou = true; }
      if (nuvem.semana === e.semana) {
        if ((Number(nuvem.xp) || 0) > e.pontosSemana) { e.pontosSemana = Number(nuvem.xp) || 0; mudou = true; }
        // as medalhas que o crachá já tem nesta semana já deram os pontos ⭐ (não paga de novo)
        const pago = eu.nivel(Number(nuvem.xp) || 0);
        if (pago > e.nivelPago) { e.nivelPago = pago; mudou = true; }
      }
      if (mudou) gravar();
    })();

    // ---------- XP, medalhas e pontos ⭐ ----------
    function ganhar(xp, motivo) {
      if (!xp) return;
      e.pontos = Math.max(0, e.pontos + xp);
      e.pontosSemana = Math.max(0, e.pontosSemana + xp);
      if (xp > 0 && motivo) {
        // com o jogo aberto o XP sobe da garrafa; fechado, vem no aviso
        if (tela) flutuar(`+${xp} XP`, motivo === 'garrafa inteira' ? 'ouro' : '');
        else window.Efeitos?.toast(`+${xp} XP · ${motivo}`, { icone: ico('gota'), tipo: 'sucesso', duracao: 2200 });
      }
      conferirMedalha();
    }
    /** Medalha nova na semana (só a primeira vez de cada uma dá os pontos ⭐). */
    function conferirMedalha({ falar = true } = {}) {
      const m = medalha();
      if (m.numero <= e.nivelPago) return;
      const antes = e.estrelas;
      let ganhou = 0;
      for (let k = e.nivelPago + 1; k <= m.numero; k++) ganhou += eu.MEDALHAS[k].estrelas;
      e.nivelPago = m.numero;
      e.estrelas += ganhou;
      const liberou = (window.Helpy?.GARRAFAS || []).filter((g) => g.preco && antes < g.preco && e.estrelas >= g.preco);
      if (!falar) return;
      if (tela) setTimeout(() => celebrar({ chamada: 'NOVA MEDALHA', titulo: m.nome, arte: eu.medalhaSvg(m.id), cor: m.c[1], sub: `+⭐ ${ganhou} pontos para a loja` }), 350);
      setTimeout(() => {
        helpy.dizer(`<p>SUBIU DE RANK! 🏅 Medalha <strong>${m.nome}</strong> da semana!</p><p>Ganhou <strong>⭐ ${ganhou} pontos</strong>${liberou.length ? ` e liberou ${liberou.length > 1 ? 'as garrafas' : 'a garrafa'} <strong>${liberou.map((g) => escN(g.nome)).join(', ')}</strong> na Loja do desafio 🛍️🎉` : ''}.</p><p>${m.prox ? `Faltam <strong>${m.falta} XP</strong> pra ${m.prox.nome} 💪` : `É o topo, ${nome}! Você é ${m.nome} 🌊👑`}</p>`, { humor: 'comemorando', tipo: 'sucesso' });
        if (!tela) window.Efeitos?.confete(document.querySelector('.garrafa-agua') || document.body, 70);
      }, 450);
    }

    // ---------- o LIMITADOR (o Helpy desconfia de roubo) ----------
    const bloqueado = () => e.bloqueadoAte > Date.now();
    const faltaBloqueio = () => Math.max(1, Math.ceil((e.bloqueadoAte - Date.now()) / MIN));
    /** Pode beber mais "delta" goles agora? Se for gole demais / clique demais, o Helpy desconfia. */
    function podeBeber(delta) {
      const agora = Date.now();
      if (bloqueado()) { desconfiar(true); return false; }
      e.recentes = e.recentes.filter((t) => agora - t < L.janela * MIN);
      e.cliques = e.cliques.filter((t) => agora - t < L.janelaCliques * MIN);
      if (e.recentes.length + delta > L.goles || e.cliques.length + 1 >= L.cliques) {
        e.bloqueadoAte = agora + L.castigo * MIN;
        e.flagras += 1;
        e.cliques = [];
        gravar(); pintarTela();
        desconfiar(false);
        return false;
      }
      e.cliques.push(agora);
      for (let k = 0; k < delta; k++) e.recentes.push(agora);
      return true;
    }
    function desconfiar(denovo) {
      const av = helpy.raiz?.querySelector('.helpy-avatar:not(.skin-mini .helpy-avatar)');
      av?.classList.remove('desconfia'); void av?.offsetWidth; av?.classList.add('desconfia');
      if (denovo) {
        helpy.dizer(Helpy.sortear([
          `Ainda tô de olho, hein 👀 Daqui a <strong>${faltaBloqueio()} min</strong> eu volto a contar os goles.`,
          `Nananinanão 🙅 Calma! Faltam <strong>${faltaBloqueio()} min</strong> pra eu confiar de novo 😤💧`,
        ]), { humor: 'desconfiado' });
        return;
      }
      helpy.dizer(`<p>Ei, ei, ei... calma lá! 🤨 Tanto gole assim em tão pouco tempo?</p><p>Tá parecendo que você tá <strong>roubando pontos</strong>, hein! 👀 Por <strong>${L.castigo} minutinhos</strong> eu não conto gole nenhum.</p>`, {
        humor: 'desconfiado', tipo: 'alerta',
        acoes: [
          { rotulo: '😅 Vou com calma', fn: () => helpy.dizer('Isso! Um gole de cada vez 💧😌', { humor: 'feliz', atraso: 150 }) },
          { rotulo: '🙈 Foi sem querer', fn: () => helpy.dizer('Hmm... vou fingir que acredito 🤨😂 Daqui a pouco eu volto a contar!', { humor: 'piscando', atraso: 150 }) },
        ],
      });
    }

    /** XP dos goles do dia (depois de XP_GOLES_DIA goles, gole não dá mais XP). */
    const xpGoles = (n) => Math.min(n, eu.XP_GOLES_DIA) * eu.XP.gole;

    /**
     * Muda quantas gotas da garrafa já foram bebidas (0 a 8). Vale para mais
     * de um gole de uma vez e também para desfazer (as gotas voltam).
     */
    function mudarBebidas(novas) {
      e = ler();
      novas = Math.max(0, Math.min(eu.GOLES, novas));
      const delta = novas - e.bebidas;
      if (!delta) return 0;
      if (delta > 0 && !podeBeber(delta)) return 0;
      e.encheu = true;
      const fechouAntes = e.bebidas === eu.GOLES;
      const golesAntes = e.goles;
      e.bebidas = novas;
      e.goles = Math.max(0, e.goles + delta);
      if (delta > 0) e.ultimoGole = Date.now();
      const xp = xpGoles(e.goles) - xpGoles(golesAntes);
      ganhar(xp, delta > 1 ? `${delta} goles de água` : 'um gole de água');
      if (delta > 0 && !xp) window.Efeitos?.toast('Já são muitos goles hoje: a água conta, mas o XP de goles do dia já está no máximo 💧', { icone: ico('gota'), duracao: 3200 });
      // garrafa inteira (as 8 gotas): as primeiras do dia dão bônus
      if (!fechouAntes && novas === eu.GOLES) {
        e.garrafasDia += 1; e.garrafasTotal += 1;
        if (e.garrafasDia <= eu.XP_GARRAFAS_DIA) ganhar(eu.XP.garrafa, 'garrafa inteira');
      }
      if (fechouAntes && novas < eu.GOLES) {
        if (e.garrafasDia <= eu.XP_GARRAFAS_DIA) ganhar(-eu.XP.garrafa);
        e.garrafasDia = Math.max(0, e.garrafasDia - 1); e.garrafasTotal = Math.max(0, e.garrafasTotal - 1);
      }
      // meta do dia (8 goles)
      if (!e.metaHoje && e.goles >= eu.META) {
        e.metaAntes = { sequencia: e.sequencia, ultimaMeta: e.ultimaMeta };
        e.metaHoje = true;
        e.metasBatidas += 1;
        const ontem = new Date(); ontem.setDate(ontem.getDate() - 1);
        e.sequencia = e.ultimaMeta === txt(ontem) ? e.sequencia + 1 : 1;
        e.melhorSequencia = Math.max(e.melhorSequencia || 0, e.sequencia);
        e.ultimaMeta = e.dia;
        ganhar(eu.XP.meta, 'meta do dia');
      } else if (e.metaHoje && e.goles < eu.META) {
        e.metaHoje = false;
        e.metasBatidas = Math.max(0, e.metasBatidas - 1);
        if (e.metaAntes) Object.assign(e, e.metaAntes);
        ganhar(-eu.XP.meta);
      }
      if (delta > 0) e.proximo = Date.now() + (45 + Math.random() * 25) * MIN;
      salvar();
      animarGarrafa();
      return delta;
    }

    /** Um gole (o BORA do Helpy): bebe a próxima gota. Garrafa vazia: enche antes. */
    function gole({ falar = true } = {}) {
      e = ler();
      if (e.bebidas >= eu.GOLES) encher({ falar: false });
      const metaAntes = e.metaHoje;
      const bebeu = mudarBebidas(e.bebidas + 1);
      if (falar && bebeu) comentar(metaAntes);
    }

    /** O que o Helpy fala depois de beber. */
    function comentar(metaAntes) {
      e = ler();
      if (!metaAntes && e.metaHoje) {
        helpy.dizer(`<p>META DO DIA BATIDA! 🏆💧 <strong>${eu.META}</strong> goles! <strong>+${eu.XP.meta} XP</strong></p><p>${e.sequencia > 1 ? `São <strong>${e.sequencia} dias seguidos</strong> 🔥 ` : ''}Seu corpo agradece, ${nome}! 🥳</p>`, { humor: 'comemorando', tipo: 'sucesso' });
        setTimeout(() => window.Efeitos?.confete(document.querySelector('.helpy-avatar:not(.skin-mini .helpy-avatar)'), 60), 400);
        if (tela) setTimeout(() => celebrar({ chamada: 'META DO DIA BATIDA', titulo: `+${eu.XP.meta} XP`, arte: garrafaComCara('cel', garrafaVisual(), 'feliz'), cor: '#95c78e', sub: `${e.sequencia > 1 ? `${e.sequencia} dias seguidos · ` : ''}${e.metasBatidas} ${e.metasBatidas === 1 ? 'meta' : 'metas'} no total` }), 250);
      } else if (e.bebidas === eu.GOLES) {
        helpy.dizer(`<p>Glub glub! A garrafa acabou! 🥤${e.garrafasDia <= eu.XP_GARRAFAS_DIA ? ` <strong>+${eu.XP.garrafa} XP</strong>` : ''}</p><p>Enche de novo pra continuar o desafio? 💧</p>`, {
          humor: 'comemorando', tipo: 'sucesso',
          acoes: [{ rotulo: `${ico('gota')} Enchi a garrafa!`, destaque: true, fn: () => encher() }, { rotulo: 'Daqui a pouco', som: 'aflito', fn: () => helpy.dizer(Helpy.sortear(['Beleza! Enche quando der que eu te lembro 😉💧', 'Tranquilo, daqui a pouco eu volto com a garrafa 😄']), { humor: 'triste', atraso: 200, som: '' }) }],
        });
      } else if (e.metaHoje) {
        // a meta de hoje já foi: nada de "faltam 0 goles", agora é só bônus
        const extra = e.goles - eu.META;
        helpy.dizer(Helpy.sortear([
          `Glub glub 🥤 A meta de hoje já tá batida e você continua! ${extra > 0 ? `São <strong>${extra}</strong> gole${extra > 1 ? 's' : ''} a mais 💪` : '💪'}`,
          'Isso aí! 💧 Meta batida e ainda bebendo água, é exemplo pro setor 😎',
          `Hidratação nível máximo 😎 Já são <strong>${e.goles}</strong> goles hoje!`,
        ]), { humor: 'comemorando' });
      } else {
        const falta = eu.META - e.goles;
        const quase = falta === 1 ? 'Só mais <strong>1 gole</strong> e a meta de hoje tá batida! 🏁' : `Faltam <strong>${falta}</strong> goles pra meta de hoje!`;
        helpy.dizer(Helpy.sortear([
          `Isso aí! 💧 ${quase}`,
          `Glub glub 🥤 Mandou bem! <strong>${e.goles}</strong> de ${eu.META} goles na meta de hoje.`,
          `Hidratado é outro nível 😎 ${e.goles}/${eu.META}, ${falta <= 2 ? 'tá quase lá!' : 'bora que tá chegando!'}`,
        ]), { humor: 'comemorando' });
      }
    }

    /** Garrafa cheia de novo: as 8 gotas voltam. */
    function encher({ falar = true } = {}) {
      e = ler();
      const primeiraVez = !e.encheu && !e.garrafasDia && !e.goles;
      e.encheu = true;
      e.bebidas = 0;
      if (!e.proximo || e.proximo < Date.now()) e.proximo = Date.now() + (25 + Math.random() * 15) * MIN;
      salvar();
      animarGarrafa();
      if (falar) helpy.dizer(primeiraVez ? 'Garrafa cheia! 💧 Agora é comigo: vou te chamar pro desafio ao longo do dia 😉' : 'Cheinha de novo! 💧 Bora pra próxima rodada 💪', { humor: 'feliz', atraso: 200 });
    }

    // ---------- convite (Helpy com a garrafa na mão) ----------
    const comGarrafa = (sim) => helpy.raiz?.querySelector('.helpy-avatar:not(.skin-mini .helpy-avatar)')?.classList.toggle('com-garrafa', sim);

    function convidar() {
      e = ler();
      comGarrafa(true);
      helpy.dizer(`<p>${Helpy.sortear(['Desafio da Água! 💧', 'Hora do desafio! 🥤', 'Psiu, desafio da água! 💧'])}</p><p>Bora dar uns goles, ${nome}? <small>(${e.metaHoje ? 'meta de hoje já batida ✅' : `${e.goles}/${eu.META} hoje`} · ${medalha().nome})</small></p>`, {
        humor: 'piscando', som: 'agua',
        acoes: [
          { rotulo: `${ico('gota')} BORA!`, destaque: true, fn: () => { comGarrafa(false); gole(); } },
          { rotulo: 'Agora não', som: 'aflito', fn: () => {
            comGarrafa(false);
            e = ler(); e.proximo = Date.now() + (15 + Math.random() * 10) * MIN; gravar();
            helpy.dizer(Helpy.sortear(['Tá bom 😔 Mas eu volto, hein!', 'Beleza, daqui a pouco eu te chamo de novo 😉', 'Ok... mas não esquece de mim 🥺💧']), { humor: 'triste', atraso: 200, som: '' });
          } },
        ],
        segurar: true,
      }).then(() => comGarrafa(false));
    }

    function pedirEncher() {
      e = ler();
      e.pediuEncher = true;
      gravar();
      comGarrafa(true);
      helpy.dizer(`<p>${Helpy.saudacao()}! Começou o <strong>Desafio da Água</strong> de hoje 💧</p><p>Enche sua garrafa que eu vou te chamando ao longo do dia. A meta é <strong>${eu.META} goles</strong>!</p>`, {
        humor: 'acenando', som: 'agua',
        acoes: [
          { rotulo: `${ico('gota')} Enchi a garrafa!`, destaque: true, fn: () => { comGarrafa(false); encher(); } },
          { rotulo: 'Daqui a pouco', som: 'aflito', fn: () => {
            comGarrafa(false); e = ler(); e.proximo = Date.now() + 20 * MIN; gravar();
            helpy.dizer(Helpy.sortear(['Tá bom! Daqui uns 20 minutinhos eu te lembro de encher a garrafa 😉💧', 'Sem pressa! Mas não esquece da água, hein 🥺💧']), { humor: 'triste', atraso: 200, som: '' });
          } },
        ],
        segurar: true,
      }).then(() => comGarrafa(false));
    }

    /** Chamado pelo Helpy a cada 20 s no turno. */
    function vigiar() {
      e = ler();
      if (tela) { pintarRelogios(); return; }               // com o jogo aberto, ele não interrompe
      if (!e.pediuEncher) { pedirEncher(); return; }
      if (!e.proximo) { e.proximo = Date.now() + 20 * MIN; gravar(); return; }
      if (Date.now() < e.proximo) return;
      if (!e.encheu && e.goles === 0 && !e.garrafasDia) { pedirEncher(); return; }
      e.proximo = Date.now() + 20 * MIN;   // se ele não responder, volta em 20 min
      gravar();
      convidar();
    }


    // ---------- a garrafa (na mesinha e na tela do jogo) ----------
    const garrafaSvg = (cls = '', gf) => Helpy.garrafaSvg(cls, gf);   // a garrafa escolhida no Vestiário
    /** Quanto tem na garrafa (0 a 1): cada gota bebida tira 1/8. */
    const nivelGarrafa = () => (eu.GOLES - e.bebidas) / eu.GOLES;
    let botao = null;
    function montarGarrafa() {
      const mesa = document.querySelector('.escritorio');
      if (!mesa || mesa.querySelector('.garrafa-agua')) return;
      mesa.querySelector('.caneca')?.remove();
      mesa.insertAdjacentHTML('beforeend', `
        <button type="button" class="garrafa-agua" title="Desafio da Água" aria-label="Abrir o Desafio da Água">
          ${garrafaSvg('m')}
        </button>`);
      botao = mesa.querySelector('.garrafa-agua');
      botao.addEventListener('click', (ev) => { ev.stopPropagation(); abrirTela(); });
      pintarGarrafa();
    }
    function pintarGarrafa() {
      if (!botao) return;
      const n = nivelGarrafa();
      botao.style.setProperty('--nivel', n.toFixed(3));
      botao.classList.toggle('vazia', !n);
      botao.title = `Desafio da Água · ${Math.min(e.goles, eu.META)}/${eu.META} goles hoje · garrafa ${Math.round(n * 100)}% · ${medalha().nome}`;
    }
    function animarGarrafa() {
      botao?.classList.remove('glub'); void botao?.offsetWidth; botao?.classList.add('glub');
      const g = tela?.querySelector('.ag-bwrap');
      g?.classList.remove('glub'); void g?.offsetWidth; g?.classList.add('glub');
    }

    /** O rostinho da garrafa grande (no desenho 40×70 da garrafa). */
    function caraSvg(humor) {
      const bochechas = '<ellipse class="ag-cara-rosa" cx="12.6" cy="34.2" rx="2.1" ry="1.15"/><ellipse class="ag-cara-rosa" cx="27.4" cy="34.2" rx="2.1" ry="1.15"/>';
      let olhos = '<g class="ag-pisca"><ellipse class="ag-cara-tinta" cx="15.6" cy="31" rx="1.45" ry="1.85"/><ellipse class="ag-cara-tinta" cx="24.4" cy="31" rx="1.45" ry="1.85"/><circle class="ag-cara-luz" cx="16.2" cy="30.3" r=".55"/><circle class="ag-cara-luz" cx="25" cy="30.3" r=".55"/></g>';
      let boca;
      if (humor === 'feliz') {
        olhos = '<path class="ag-cara-traco" d="M13.8 31.6q1.8-2.4 3.6 0M22.6 31.6q1.8-2.4 3.6 0"/>';
        boca = '<path class="ag-cara-tinta" d="M17.7 33.8q2.3 3.4 4.6 0z"/>';
      } else if (humor === 'ok') boca = '<path class="ag-cara-traco" d="M18.2 34q1.8 1.9 3.6 0"/>';
      else if (humor === 'sede') boca = '<ellipse class="ag-cara-tinta" cx="20" cy="35" rx="1" ry="1.2"/>';
      else {
        olhos = '<path class="ag-cara-traco" d="M13.8 30.4q1.8 1.3 3.6.4M22.6 30.8q1.8.9 3.6-.4"/>';
        boca = '<path class="ag-cara-traco" d="M18.2 36q1.8-1.8 3.6 0"/><path class="ag-cara-suor" d="M29 25s-1.3 1.7-1.3 2.6a1.3 1.3 0 0 0 2.6 0c0-.9-1.3-2.6-1.3-2.6z"/>';
      }
      return olhos + bochechas + boca;
    }
    const humorGarrafa = (n) => (n <= 0 ? 'triste' : e.metaHoje ? 'feliz' : n < 0.35 ? 'sede' : 'ok');
    /** A garrafa grande do palco: a do Vestiário (ou a que você está provando) com o rostinho. */
    const garrafaComCara = (cls, gf, humor) => garrafaSvg(cls, gf).replace('<path class="garrafa-brilho"', `<g class="ag-cara">${caraSvg(humor)}</g><path class="garrafa-brilho"`);

    // ---------- o RANKING (o placar de todo mundo, do crachá de cada um) ----------
    let ranking = [];
    let rankingCarregado = false;
    async function carregarRanking() {
      try {
        const r = await API.rankingAgua();
        if (r?.ok) { ranking = r.dados; rankingCarregado = true; if (aba === 'ranking') pintarTela(); }
      } catch { /* sem banco: só você no ranking */ }
    }
    function linhasRanking() {
      const meuId = window.Sessao?.usuario?.()?.id;
      const semana = e.semana;
      const lista = ranking
        .filter((p) => p.id !== meuId && p.agua?.semana === semana && (Number(p.agua.xp) || 0) > 0)
        .map((p) => ({ ...p, xp: Number(p.agua.xp) || 0, goles: Number(p.agua.goles) || 0, sequencia: Number(p.agua.sequencia) || 0, eu: false }));
      const euMesmo = window.Sessao?.usuario?.() || { id: meuId, nome: nome || 'Você', perfil: 'usuario' };
      lista.push({ ...euMesmo, xp: e.pontosSemana, goles: e.goles, sequencia: e.sequencia, eu: true });
      lista.sort((a, b) => b.xp - a.xp || (a.eu ? -1 : 1));
      return lista.map((p, i) => ({ ...p, pos: i + 1, medalha: eu.MEDALHAS[eu.nivel(p.xp)] }));
    }

    // ---------- a TELA do jogo (no lugar da mesa) ----------
    let tela = null;
    let titulo = null;
    let tituloAntes = '';
    let vigiaTitulo = null;
    let relogio = null;
    let aba = 'garrafa';
    let provando = null;            // garrafa da loja provada no palco (não salva)
    let palcoGf = null;             // a garrafa desenhada no palco agora
    let nivelVisto = null;          // nível (0 a 1) mostrado enquanto rola o scroll / arrasta
    let timerAjuste = null;
    let avisouTrava = 0;
    const ABAS = [
      { id: 'garrafa', ic: 'garrafa', rotulo: 'Garrafa' },
      { id: 'painel', ic: 'painel', rotulo: 'Painel' },
      { id: 'semana', ic: 'grafico', rotulo: 'Semana' },
      { id: 'medalhas', ic: 'medalha', rotulo: 'Medalhas' },
      { id: 'ranking', ic: 'trofeu', rotulo: 'Ranking' },
      { id: 'loja', ic: 'loja', rotulo: 'Loja' },
    ];
    const DIAS = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'];
    const DIAS_NOME = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
    const TITULO = () => `${ico('gota')} Desafio da Água`;
    const aoMudarNuvem = () => { if (tela) carregarRanking(); };
    const k = (nomeK) => tela?.querySelector(`[data-k="${nomeK}"]`);
    const num = (n) => Math.floor(n).toLocaleString('pt-BR');
    const s = (n, um, varios) => (n === 1 ? um : varios);
    const garrafaVisual = () => Helpy.visualAtual?.().garrafa || 'classica';
    const primeiro = (t) => escN(String(t || '').split(' ')[0]);

    // folhas e nuvens do fundo
    const BG_FOLHA = '<svg viewBox="0 0 60 100"><path d="M30 98C30 60 8 40 8 20 8 8 18 2 30 2s22 6 22 18c0 20-22 40-22 78z" fill="#b6d9ae"/><path d="M30 96V14M30 40l-12-10M30 56l12-10M30 72l-12-10" stroke="#95c78e" stroke-width="3" stroke-linecap="round" fill="none"/></svg>';
    const BG_NUVEM = '<svg viewBox="0 0 80 40"><g fill="#fff"><circle cx="22" cy="24" r="14"/><circle cx="42" cy="16" r="16"/><circle cx="60" cy="24" r="12"/><rect x="10" y="24" width="62" height="14" rx="7"/></g></svg>';
    const PLANTA1 = '<svg viewBox="0 0 46 60"><path d="M23 40C10 34 4 20 10 10c8 4 13 14 13 30z" fill="#95c78e"/><path d="M23 40c12-8 16-22 10-32-8 6-11 18-10 32z" fill="#b6d9ae"/><path d="M23 42C18 30 22 16 23 4c3 12 4 26 0 38z" fill="#76b06f"/></svg>';
    const PLANTA2 = '<svg viewBox="0 0 34 40"><circle cx="17" cy="20" r="14" fill="#95c78e"/><circle cx="11" cy="16" r="2.5" fill="#fff" opacity=".7"/><circle cx="22" cy="24" r="2" fill="#fff" opacity=".7"/><path d="M17 4c-2-4 2-6 4-4" stroke="#f4b6c2" stroke-width="4" stroke-linecap="round" fill="none"/></svg>';
    const GOTA = '<svg viewBox="0 0 24 30" aria-hidden="true"><path d="M12 2.5S3.5 12.5 3.5 19a8.5 8.5 0 0 0 17 0C20.5 12.5 12 2.5 12 2.5z"/></svg>';

    function abrirTela() {
      e = ler();
      if (tela) { tela.querySelector('[data-agua-voltar]')?.focus(); return; }
      const tampo = document.querySelector('.tampo');
      tela = document.createElement('section');
      tela.className = 'agua-tela';
      tela.dataset.generoFixo = '';   // trocar a garrafa da mesinha não mexe nas miniaturas da loja
      tela.setAttribute('aria-label', 'Desafio da Água');
      if (tampo) { tampo.classList.add('com-agua'); tampo.appendChild(tela); }
      else { tela.classList.add('agua-tela-solta'); document.body.appendChild(tela); }
      // o título "Minha Mesa" (ou o da página) vira "Desafio da Água" enquanto o jogo está aberto
      titulo = document.querySelector('.centro-topo h2, .area-topo h2');
      if (titulo) {
        tituloAntes = titulo.innerHTML;
        titulo.innerHTML = TITULO();
        // a página às vezes redesenha o título: mantém o do jogo
        vigiaTitulo = new MutationObserver(() => { if (tela && !titulo.innerHTML.includes('Desafio da Água')) { tituloAntes = titulo.innerHTML; titulo.innerHTML = TITULO(); } });
        vigiaTitulo.observe(titulo, { childList: true, characterData: true, subtree: true });
      }
      aba = 'garrafa'; provando = null; palcoGf = null; nivelVisto = null;
      montarEsqueleto();
      tela.addEventListener('click', aoClicar);
      tela.addEventListener('change', aoMudar);
      document.addEventListener('keydown', aoTeclar);
      window.addEventListener('mutility:nuvem', aoMudarNuvem);
      pintarTela();
      carregarRanking();
      relogio = setInterval(() => { pintarRelogios(); carregarRanking(); }, 30000);
      tela.querySelector('[data-agua-voltar]')?.focus({ preventScroll: true });
    }
    function fecharTela() {
      if (!tela) return;
      if (timerAjuste) { clearTimeout(timerAjuste); confirmarAjuste(); }
      vigiaTitulo?.disconnect();
      clearInterval(relogio);
      if (titulo) titulo.innerHTML = tituloAntes;
      document.querySelector('.tampo')?.classList.remove('com-agua');
      document.removeEventListener('keydown', aoTeclar);
      window.removeEventListener('mutility:nuvem', aoMudarNuvem);
      tela.remove();
      tela = null;
      Helpy.som?.('saiu');
    }
    const aoTeclar = (ev) => {
      if (ev.key !== 'Escape' || document.querySelector('dialog[open]')) return;
      if (tela && !k('folha').hidden) { fecharFolha(); return; }
      if (tela?.querySelector('.ag-cel')) { tela.querySelector('.ag-cel').click(); return; }
      fecharTela();
    };

    /** O esqueleto: menu, topo, as abas e a garrafa (montado uma vez; o resto só repinta). */
    function montarEsqueleto() {
      const h = new Date().getHours();
      const oi = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
      tela.innerHTML = `
        <div class="ag-bg" aria-hidden="true"><div class="f1">${BG_FOLHA}</div><div class="f2">${BG_FOLHA}</div><div class="f3">${BG_FOLHA}</div><div class="n1">${BG_NUVEM}</div><div class="n2">${BG_NUVEM}</div><div class="n3">${BG_NUVEM}</div></div>
        <nav class="ag-nav" aria-label="Telas do Desafio da Água">
          <div class="ag-marca"><span class="ag-marca-ico">${agIco('gota')}</span><span>Desafio<br>da Água</span></div>
          ${ABAS.map((a) => `<button type="button" data-agua-aba="${a.id}" aria-label="${a.rotulo}">${agIco(a.ic)}<span>${a.rotulo}</span></button>`).join('')}
          <button type="button" class="ag-nav-voltar" data-agua-voltar title="Voltar para a mesa (Esc)">${agIco('esq')}<span>Voltar</span></button>
        </nav>
        <header class="ag-topo">
          <div class="ag-oi"><b>${oi}, ${escN(nome || 'você')}!</b><small>Hoje é ${DIAS_NOME[new Date().getDay()]} · a temporada acaba em <span data-agua-fim>${fimDaSemana()}</span></small></div>
          <button type="button" class="ag-jogador" data-agua-aba="painel" title="Seu nível (vem do XP de sempre)">
            <span class="ag-nv"><span data-k="nivel">1</span><small>NÍV</small></span>
            <span class="ag-quem"><span class="ag-quem-linha"><b data-k="tituloNv"></b><small data-k="xpTxt"></small></span><span class="ag-xpbarra"><i data-k="xpBarra"></i></span></span>
          </button>
          <button type="button" class="ag-moedas" data-agua-aba="loja" title="Pontos ⭐: liberam as garrafas exclusivas"><span class="ag-moeda">${agIco('estrela')}</span><b data-k="pontos">0</b><small>pontos</small></button>
        </header>
        <main class="ag-telas">
          <section class="ag-aba" data-tela="garrafa">
            <div class="ag-casa">
              <div class="ag-col ag-col-esq">
                <div class="ag-card ag-meta" data-k="meta"></div>
                <div class="ag-mini" data-k="mini"></div>
                <button type="button" class="ag-chip" data-agua-aba="medalhas" data-k="chip"></button>
              </div>
              <div class="ag-palco">
                <div class="ag-aviso" data-k="aviso" hidden></div>
                <div class="ag-sol"></div>
                <div class="ag-janela" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
                <div class="ag-nivel"><b data-k="nivelTxt"></b><small>na garrafa</small></div>
                <div class="ag-planta p1">${PLANTA1}</div><div class="ag-planta p2">${PLANTA2}</div>
                <div class="ag-bwrap" data-k="bwrap" tabindex="0" role="slider" aria-label="Nível de água da garrafa (role o scroll ou use as setas)" aria-valuemin="0" aria-valuemax="${eu.GOLES}">
                  <div class="ag-garrafa" data-k="garrafa"></div>
                  <div class="ag-regua"><i data-k="regua"><span data-k="reguaTxt"></span></i></div>
                </div>
                <div class="ag-prateleira"></div>
                <div class="ag-dica-palco">${agIco('mouse')} <span>Role o scroll ou arraste a garrafa para ajustar o nível</span></div>
              </div>
              <div class="ag-col ag-col-dir">
                <div class="ag-card ag-goles-card">
                  <div class="ag-goles-topo"><span>Goles desta garrafa</span><b data-k="golesTxt"></b></div>
                  <div class="ag-goles" data-k="goles"></div>
                  <p class="ag-dica">Gole <b>+${eu.XP.gole} XP</b> · garrafa <b>+${eu.XP.garrafa}</b> · meta <b>+${eu.XP.meta}</b></p>
                </div>
                <button type="button" class="ag-btn grande" data-agua-gole data-k="gole">${agIco('gota')} Dar um gole</button>
                <button type="button" class="ag-btn suave" data-agua-encher data-k="encher">${agIco('encher')} Encher a garrafa</button>
                <button type="button" class="ag-card ag-skinbox" data-agua-aba="loja" data-k="skinbox"></button>
              </div>
            </div>
          </section>
          ${ABAS.slice(1).map((a) => `<section class="ag-aba" data-tela="${a.id}"></section>`).join('')}
        </main>
        <div class="ag-folha" data-k="folha" hidden><div class="ag-folha-fundo" data-agua-fechar-folha></div><div class="ag-folha-card" data-k="folhaCard"></div></div>`;
      ligarAjuste(k('bwrap'));
    }

    // ---------- o nível no olho: scroll, arrastar ou setas (vale quando você para de mexer) ----------
    function ligarAjuste(wrap) {
      wrap.addEventListener('wheel', (ev) => { ev.preventDefault(); ajustar(ev.deltaY > 0 ? -1 : 1); }, { passive: false });
      let arrasto = null;
      wrap.addEventListener('pointerdown', (ev) => { arrasto = { y: ev.clientY }; wrap.setPointerCapture(ev.pointerId); wrap.classList.add('ajustando'); });
      wrap.addEventListener('pointermove', (ev) => {
        if (!arrasto) return;
        const passo = (wrap.clientHeight * 0.6) / eu.GOLES;
        const dy = arrasto.y - ev.clientY;
        if (Math.abs(dy) >= passo) { ajustar(dy > 0 ? 1 : -1); arrasto.y = ev.clientY; }
      });
      const fim = () => { arrasto = null; if (!timerAjuste) wrap.classList.remove('ajustando'); };
      wrap.addEventListener('pointerup', fim); wrap.addEventListener('pointercancel', fim);
      wrap.addEventListener('keydown', (ev) => {
        if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') { ev.preventDefault(); ajustar(ev.key === 'ArrowUp' ? 1 : -1); }
      });
    }
    /** Sobe (+1) ou desce (-1) uma gota no nível mostrado; grava quando você para de mexer. */
    function ajustar(passo) {
      if (bloqueado() && passo < 0) {
        if (Date.now() - avisouTrava > 4000) { avisouTrava = Date.now(); desconfiar(true); }
        return;
      }
      const atual = nivelVisto ?? nivelGarrafa();
      const novo = Math.max(0, Math.min(1, Math.round((atual + passo / eu.GOLES) * eu.GOLES) / eu.GOLES));
      if (novo === atual) return;
      nivelVisto = novo;
      k('bwrap')?.classList.add('ajustando');
      pintarNivel();
      clearTimeout(timerAjuste);
      timerAjuste = setTimeout(confirmarAjuste, 700);
    }
    function confirmarAjuste() {
      timerAjuste = null;
      k('bwrap')?.classList.remove('ajustando');
      if (nivelVisto === null) return;
      const alvo = eu.GOLES - Math.round(nivelVisto * eu.GOLES);
      nivelVisto = null;
      e = ler();
      const metaAntes = e.metaHoje;
      const delta = alvo === e.bebidas ? 0 : mudarBebidas(alvo);
      if (delta > 0 && (e.bebidas === eu.GOLES || (!metaAntes && e.metaHoje))) comentar(metaAntes);
      if (!delta) pintarTela();
    }

    function aoClicar(ev) {
      const alvo = (sel) => ev.target.closest(sel);
      const cel = alvo('.ag-cel');
      if (cel) { fecharCelebracao(cel); return; }
      if (alvo('[data-agua-voltar]')) { fecharTela(); return; }
      if (alvo('[data-agua-fechar-folha]')) { fecharFolha(); return; }
      const ir = alvo('[data-agua-aba]');
      if (ir) { irPara(ir.dataset.aguaAba); return; }
      if (alvo('[data-agua-encher]')) { encher(); return; }
      if (alvo('[data-agua-gole]')) { gole(); return; }
      if (alvo('[data-agua-resetar]')) { resetar(); return; }
      if (alvo('[data-agua-sair-prova]')) { provando = null; pintarTela(); return; }
      const md = alvo('[data-agua-medalha]');
      if (md) { inspecionarMedalha(Number(md.dataset.aguaMedalha)); return; }
      const gf = alvo('[data-agua-gf]');
      if (gf) {
        const acaoEl = alvo('[data-agua-acao]');
        if (!acaoEl && alvo('.ag-folha')) return;   // clicou no texto da inspeção
        const acao = acaoEl?.dataset.aguaAcao || 'ver';
        if (acao === 'nada') return;
        if (acao === 'usar') usarGarrafaLoja(gf.dataset.aguaGf);
        else if (acao === 'provar') provar(gf.dataset.aguaGf);
        else inspecionarGarrafa(gf.dataset.aguaGf);
        return;
      }
      const slot = alvo('[data-agua-slot]');
      if (slot) {
        e = ler();
        const i = Number(slot.dataset.aguaSlot);
        const metaAntes = e.metaHoje;
        // gota cheia: bebe até ela (pode ser mais de um gole) · gota já bebida: ela (e as depois dela) voltam
        const delta = mudarBebidas(i < e.bebidas ? i : i + 1);
        if (delta) tela?.querySelectorAll('.ag-gole').forEach((b, j) => { if (delta > 0 ? (j >= e.bebidas - delta && j < e.bebidas) : j === i) b.classList.add(delta > 0 ? 'pop' : 'voltou'); });
        if (delta > 0 && (e.bebidas === eu.GOLES || (!metaAntes && e.metaHoje))) comentar(metaAntes);
      }
    }
    function aoMudar(ev) {
      if (ev.target.matches('[data-agua-fds]')) { e = ler(); e.fimDeSemana = ev.target.checked; gravar(); pintarTela(); }
    }
    function irPara(id) {
      if (!ABAS.some((a) => a.id === id) || !tela) return;
      fecharFolha();
      aba = id;
      pintarTela();
      const sec = tela.querySelector(`[data-tela="${id}"]`);
      if (sec) sec.scrollTop = 0;
    }

    /** Quanto falta para a temporada (semana) acabar: "3d 4h". */
    function fimDaSemana() {
      const fim = new Date(`${e.semana}T00:00:00`); fim.setDate(fim.getDate() + 7);
      const ms = Math.max(0, fim - Date.now());
      const d = Math.floor(ms / 86400000); const h = Math.floor((ms % 86400000) / 3600000); const m = Math.floor((ms % 3600000) / 60000);
      return d ? `${d}d ${h}h` : h ? `${h}h ${m}min` : `${m}min`;
    }
    function pintarRelogios() {
      if (!tela) return;
      const fim = tela.querySelector('[data-agua-fim]');
      if (fim) fim.textContent = fimDaSemana();
      if (aba === 'garrafa') pintarAviso();
    }

    // ---------- pintar ----------
    function pintarTela() {
      if (!tela) return;
      e = ler();
      pintarTopo();
      tela.querySelectorAll('.ag-nav [data-agua-aba]').forEach((b) => b.classList.toggle('on', b.dataset.aguaAba === aba));
      tela.querySelectorAll('.ag-aba').forEach((sec) => sec.classList.toggle('ativa', sec.dataset.tela === aba));
      const sec = tela.querySelector(`[data-tela="${aba}"]`);
      const rolagem = sec.scrollTop;
      if (aba === 'garrafa') pintarCasa();
      else sec.innerHTML = { painel: htmlPainel, semana: htmlSemana, medalhas: htmlMedalhas, ranking: htmlRanking, loja: htmlLoja }[aba]();
      sec.scrollTop = rolagem;
    }
    let pontosAntes = null;
    function pintarTopo() {
      const nv = eu.nivelJogador(e.pontos); const a = eu.xpDoNivel(nv); const b = eu.xpDoNivel(nv + 1);
      k('nivel').textContent = nv;
      k('tituloNv').textContent = eu.tituloNivel(nv);
      k('xpBarra').style.width = `${(((e.pontos - a) / (b - a)) * 100).toFixed(1)}%`;
      k('xpTxt').textContent = `${num(e.pontos - a)} / ${num(b - a)} XP para o nível ${nv + 1}`;
      k('pontos').textContent = num(e.estrelas);
      if (pontosAntes !== null && pontosAntes !== e.estrelas) { const c = tela.querySelector('.ag-moedas'); c.classList.remove('pula'); void c.offsetWidth; c.classList.add('pula'); }
      pontosAntes = e.estrelas;
    }
    /** Só o nível da garrafa (rápido: usado enquanto rola o scroll). */
    function pintarNivel() {
      const n = nivelVisto ?? nivelGarrafa();
      const g = k('garrafa');
      if (!g) return;
      g.style.setProperty('--nivel', n.toFixed(3));
      const cara = g.querySelector('.ag-cara');
      if (cara) cara.innerHTML = caraSvg(humorGarrafa(n));
      const naGarrafa = Math.round(n * eu.GOLES);
      k('regua').style.bottom = `${Math.round(n * 100)}%`;
      k('reguaTxt').textContent = `${Math.round(n * 100)}%`;
      k('nivelTxt').textContent = `${naGarrafa}/${eu.GOLES} goles`;
      k('bwrap').setAttribute('aria-valuenow', naGarrafa);
    }
    function pintarAviso() {
      const av = k('aviso');
      if (!av) return;
      if (bloqueado()) {
        av.hidden = false; av.className = 'ag-aviso trava';
        av.innerHTML = `<span>🤨</span><span>O Helpy desconfiou de roubo! Os goles voltam a contar em <b>${faltaBloqueio()} min</b>.</span>`;
      } else if (provando) {
        av.hidden = false; av.className = 'ag-aviso prova';
        av.innerHTML = `${agIco('olho')}<span>Provando: <b>${escN(Helpy.garrafa(provando)?.nome || '')}</b></span><button type="button" class="ag-btn mini suave" data-agua-sair-prova>Sair</button>`;
      } else av.hidden = true;
    }

    function pintarCasa() {
      const n = nivelVisto ?? nivelGarrafa();
      const gf = provando || garrafaVisual();
      if (palcoGf !== gf) { k('garrafa').innerHTML = garrafaComCara('ag', gf, humorGarrafa(n)); palcoGf = gf; }
      pintarNivel();
      pintarAviso();
      const acabou = e.bebidas >= eu.GOLES;
      const travado = bloqueado();
      // os 8 goles da garrafa
      k('goles').innerHTML = Array.from({ length: eu.GOLES }, (_, i) => {
        const bebida = i < e.bebidas;
        const prox = i === e.bebidas && !acabou && !travado;
        return `<button type="button" class="ag-gole ${bebida ? 'feito' : ''} ${prox ? 'prox' : ''}" data-agua-slot="${i}"
          aria-label="${bebida ? `Gole ${i + 1} já bebido: clique para desfazer` : `Beber até o gole ${i + 1}`}" aria-pressed="${bebida}">${GOTA}<span>${i + 1}</span></button>`;
      }).join('');
      k('goles').classList.toggle('travadas', travado);
      k('golesTxt').textContent = `${e.bebidas} / ${eu.GOLES}`;
      k('gole').disabled = acabou;
      k('encher').disabled = !acabou;
      k('encher').classList.toggle('balanca', acabou);
      // meta do dia
      const goles = e.goles; const pct = Math.min(1, goles / eu.META);
      const falta = eu.META - goles;
      k('meta').innerHTML = `
        <div class="ag-meta-topo"><span>${agIco('alvo')} Meta do dia</span>${e.sequencia > 1 ? `<span class="ag-fogo">${agIco('fogo')} ${e.sequencia} dias</span>` : ''}</div>
        <b class="ag-meta-grande">${goles}<small> / ${eu.META} goles</small></b>
        <div class="ag-metabarra"><i class="${pct >= 1 ? 'feita' : ''}" style="width:calc(${(pct * 100).toFixed(1)}% - 6px)"></i>${Array.from({ length: eu.META - 1 }, (_, i) => `<span class="seg" style="left:${(((i + 1) / eu.META) * 100).toFixed(2)}%"></span>`).join('')}</div>
        <div class="ag-meta-pe">${falta > 0 ? `Faltam <b>${falta} ${s(falta, 'gole', 'goles')}</b> para a meta de hoje` : `<b>Meta batida!</b> ${e.goles < eu.XP_GOLES_DIA ? 'Cada gole extra ainda rende XP.' : 'A água conta, mas o XP de goles de hoje já está no máximo.'}`}</div>`;
      // os mini números
      k('mini').innerHTML = [
        { ic: 'gota', c: '#8fd6c8', v: e.goles, l: s(e.goles, 'gole hoje', 'goles hoje') },
        { ic: 'garrafa', c: '#9dd3e2', v: e.garrafasDia, l: s(e.garrafasDia, 'garrafa hoje', 'garrafas hoje') },
        { ic: 'fogo', c: '#f2b48a', v: e.sequencia, l: s(e.sequencia, 'dia seguido', 'dias seguidos') },
      ].map((x) => `<div style="--c:${x.c}"><span>${agIco(x.ic)}</span><b>${num(x.v)}</b><small>${x.l}</small></div>`).join('');
      // medalha da semana
      const m = medalha();
      k('chip').innerHTML = `${eu.medalhaSvg(m.id, m.id === 'nenhuma' ? 'apagada' : '')}
        <span class="ag-chip-txt"><small>Medalha da semana</small><b>${m.id === 'nenhuma' ? 'Nenhuma ainda' : m.nome}</b>
        <span class="ag-mbarra" style="--c:${m.c[1]};--n:${m.prox ? m.prox.c[1] : m.c[1]}"><i style="width:${m.pct}%"></i></span>
        <em>${m.prox ? `faltam ${num(m.falta)} XP para ${m.prox.nome}` : 'rank máximo da semana!'}</em></span>${agIco('dir')}`;
      // sua garrafa
      const gAtual = Helpy.garrafa(garrafaVisual());
      k('skinbox').innerHTML = `<span class="ag-skinbox-arte" style="--nivel:.6">${garrafaSvg('sb', garrafaVisual())}</span><span><small>Sua garrafa</small><b>${escN(gAtual?.nome || 'Clássica')}</b><em>Trocar na loja</em></span>${agIco('dir')}`;
    }

    const cabecalho = (icone, texto, pilula) => `<div class="ag-cab"><h2>${agIco(icone)}${texto}</h2>${pilula ? `<span class="ag-pilula">${pilula}</span>` : ''}</div>`;

    // ---------- PAINEL ----------
    function diasDaSemana() {
      const segunda = new Date(`${e.semana}T00:00:00`);
      return DIAS.map((rotulo, i) => {
        const d = new Date(segunda); d.setDate(d.getDate() + i);
        const t = txt(d);
        return { rotulo, i, goles: t === e.dia ? e.goles : (e.historico[t] || 0), hoje: t === e.dia, futuro: t > e.dia, folga: i >= 5 && !e.fimDeSemana };
      });
    }
    function htmlPainel() {
      const metasSemana = diasDaSemana().filter((d) => d.goles >= eu.META).length;
      const nv = eu.nivelJogador(e.pontos);
      const itens = [
        { ic: 'gota', c: '#8fd6c8', d: '#5fb7a2', v: e.goles, l: 'Goles hoje', x: `meta: ${eu.META} goles` },
        { ic: 'garrafa', c: '#9dd3e2', d: '#6fb2c6', v: e.garrafasDia, l: 'Garrafas hoje', x: `bônus até ${eu.XP_GARRAFAS_DIA} por dia` },
        { ic: 'copo', c: '#bca0df', d: '#9478be', v: e.garrafasTotal, l: 'Garrafas no total', x: 'desde o começo' },
        { ic: 'alvo', c: '#95c78e', d: '#5b9358', v: e.metasBatidas, l: 'Metas batidas', x: `${metasSemana} nesta semana` },
        { ic: 'fogo', c: '#f2b48a', d: '#d98566', v: e.sequencia, l: 'Dias seguidos', x: `recorde: ${Math.max(e.melhorSequencia || 0, e.sequencia)} ${s(Math.max(e.melhorSequencia || 0, e.sequencia), 'dia', 'dias')}` },
        { ic: 'estrela', c: '#eec064', d: '#c99a33', v: e.pontos, l: 'XP de sempre', x: `nível ${nv} · ${eu.tituloNivel(nv)}` },
      ];
      return `${cabecalho('painel', 'Painel de estatísticas', e.semanas.length ? `melhor semana: ${num(Math.max(e.melhorSemana, e.pontosSemana))} XP` : 'primeira temporada')}
        <div class="ag-stats">${itens.map((it) => `<div class="ag-stat" style="--c:${it.c};--d:${it.d}"><div class="ag-stat-ico">${agIco(it.ic)}</div><b>${num(it.v)}</b><small>${it.l}</small><em>${it.x}</em></div>`).join('')}</div>
        <div class="ag-rodape"><button type="button" class="btn btn-sm key--red" data-agua-resetar>${ico('x')} Resetar meu jogo</button></div>`;
    }

    // ---------- SEMANA ----------
    function htmlSemana() {
      const dias = diasDaSemana();
      const maximo = Math.max(eu.META * 1.3, ...dias.map((d) => d.goles));
      const barras = dias.map((d) => {
        const cls = [d.folga && 'folga', d.hoje && 'hoje', d.goles >= eu.META && 'bateu'].filter(Boolean).join(' ');
        return `<div class="ag-dia ${cls}" title="${d.rotulo}: ${d.goles} goles"><div class="ag-dia-v">${d.goles ? `${d.goles} ${s(d.goles, 'gole', 'goles')}` : d.futuro ? '' : '0'}</div>
          <div class="ag-dia-t">${d.folga && !d.goles ? '<span class="ag-folga">FOLGA</span>' : ''}<div class="ag-dia-b" style="height:calc(${((d.goles / maximo) * 100).toFixed(1)}% - ${d.goles ? 8 : 0}px)"></div></div>
          <div class="ag-dia-l">${d.rotulo}${d.goles >= eu.META ? agIco('check') : ''}</div></div>`;
      }).join('');
      const uteis = dias.filter((d) => !d.folga && !d.futuro);
      const total = dias.reduce((a, d) => a + d.goles, 0);
      const media = uteis.length ? uteis.reduce((a, d) => a + d.goles, 0) / uteis.length : 0;
      const metas = dias.filter((d) => d.goles >= eu.META).length;
      const melhor = dias.reduce((b, d) => (d.goles > b.goles ? d : b), dias[0]);
      const seg = new Date(`${e.semana}T00:00:00`);
      const temporadas = e.semanas.slice(0, 4);
      return `${cabecalho('grafico', 'Desempenho da semana', `Semana de ${String(seg.getDate()).padStart(2, '0')}/${String(seg.getMonth() + 1).padStart(2, '0')}`)}
        <div class="ag-divide">
          <div class="ag-card ag-grafico"><div class="ag-semana">${barras}<div class="ag-linha-meta" style="bottom:calc(26px + (100% - 50px) * ${(eu.META / maximo).toFixed(3)})"><span>META ${eu.META} GOLES</span></div></div></div>
          <div class="ag-lado">
            <div class="ag-soma">
              <div><small>Total da semana</small><b>${total} ${s(total, 'gole', 'goles')}</b></div>
              <div><small>Média por dia útil</small><b>${media.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}</b></div>
              <div><small>Metas batidas</small><b>${metas} / ${e.fimDeSemana ? 7 : 5}</b></div>
              <div><small>Melhor dia</small><b>${melhor.goles ? melhor.rotulo : '–'}</b></div>
            </div>
            <label class="ag-chave"><span>Contar sábado e domingo<small>Ative se você trabalha no fim de semana</small></span><input type="checkbox" data-agua-fds ${e.fimDeSemana ? 'checked' : ''}><span class="ag-chave-ui"></span></label>
            ${temporadas.length ? `<div class="ag-card ag-temporadas"><h4>${agIco('calendario')} Temporadas anteriores</h4><ul>${temporadas.map((t) => {
              const d = new Date(`${t.semana}T00:00:00`);
              return `<li>${eu.medalhaSvg(t.medalha, 'mini')}<span>Semana de ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}<small>${eu.medalha(t.medalha).nome}</small></span><b>${num(t.xp)} XP</b></li>`;
            }).join('')}</ul></div>` : ''}
          </div>
        </div>`;
    }

    // ---------- MEDALHAS ----------
    function htmlMedalhas() {
      const m = medalha();
      return `${cabecalho('medalha', 'Medalhas da semana', `${num(e.pontosSemana)} XP nesta semana`)}
        <div class="ag-divide medalhas">
          <div class="ag-card ag-mheroi" style="--c:${m.c[1]};--n:${m.prox ? m.prox.c[1] : m.c[1]}">
            <button type="button" class="ag-mgrande" data-agua-medalha="${m.numero}" title="Inspecionar">${eu.medalhaSvg(m.id, m.id === 'nenhuma' ? 'apagada' : '')}</button>
            <div class="ag-minfo"><small>MEDALHA ATUAL</small><h3>${m.id === 'nenhuma' ? 'Nenhuma ainda' : m.nome}</h3>
              <div class="t">${m.numero ? `Rank ${m.numero} de ${eu.MEDALHAS.length - 1} · ${AG_FORMAS[m.forma]}` : 'Beba água para ganhar a primeira'}</div>
              <div class="ag-mbarra"><i style="width:${m.pct}%"></i></div>
              <div class="ag-mfalta">${m.prox ? `Faltam <b>${num(m.falta)} XP</b> para ${m.prox.nome} <span class="ag-premio">+⭐ ${m.prox.estrelas}</span>` : '<b>Rank máximo!</b> Você é o Oceano da semana 🌊'}</div>
            </div>
          </div>
          <div>
            <div class="ag-mgrade">${eu.MEDALHAS.slice(1).map((md, j) => {
              const i = j + 1; const ganhou = m.numero >= i;
              return `<button type="button" class="ag-mslot ${ganhou ? '' : 'trancada'} ${m.numero === i ? 'atual' : ''}" data-agua-medalha="${i}" style="--c:${md.c[1]}" title="Inspecionar ${md.nome}">
                ${eu.medalhaSvg(md.id)}${ganhou ? '' : `<span class="ag-mcadeado">${agIco('cadeado')}</span>`}<span>${md.nome}</span><small>${num(md.de)} XP · ⭐ ${md.estrelas}</small></button>`;
            }).join('')}</div>
            <p class="ag-nota">As medalhas reiniciam toda segunda-feira. Cada medalha nova da semana dá pontos ⭐ para a loja. Clique em uma para inspecionar.</p>
          </div>
        </div>`;
    }

    // ---------- RANKING ----------
    function htmlRanking() {
      const linhas = linhasRanking();
      const minha = linhas.find((p) => p.eu);
      const topo = Math.max(1, linhas[0]?.xp || 1);
      const av = (p, cls = '') => (window.Avatar ? Avatar.html(p, `ag-av ${cls}`) : `<span class="ag-av ${cls}"></span>`);
      const podio = [1, 0, 2].filter((i) => linhas[i]).map((i) => {
        const p = linhas[i];
        return `<div class="ag-pod p${i + 1} ${p.eu ? 'eu' : ''}">
          ${i === 0 ? `<span class="ag-pod-coroa">${agIco('coroa')}</span>` : ''}${av(p, 'grande')}<b>${p.eu ? 'Você' : primeiro(p.nome)}</b><small>${num(p.xp)} XP</small>
          <div class="ag-pod-degrau">${i + 1}º</div></div>`;
      }).join('');
      const lista = linhas.slice(0, 10);
      if (minha && minha.pos > 10) lista.push(minha);
      const nota = !rankingCarregado ? 'Carregando o placar do setor…'
        : linhas.length < 2 ? 'Ninguém mais bebeu água essa semana… ainda! Bora sair na frente 💪'
        : minha.pos === 1 ? 'Você está em <b>1º lugar</b>! 👑 Segura essa posição.'
        : `Você está em <b>${minha.pos}º lugar</b>. Faltam <b>${num(linhas[minha.pos - 2].xp - minha.xp + 1)} XP</b> para passar ${primeiro(linhas[minha.pos - 2].nome)}.`;
      return `${cabecalho('trofeu', 'Ranking da semana', `${linhas.length} na disputa`)}
        <div class="ag-divide ranking">
          <div class="ag-card ag-podio-card"><div class="ag-podio">${podio}</div><div class="ag-rpe">${nota}</div></div>
          <ol class="ag-rank">${lista.map((p) => `<li class="ag-linha ${p.eu ? 'eu' : ''} ${p.pos <= 3 ? `top${p.pos}` : ''}">
            <div class="ag-pos">${p.pos === 1 ? agIco('coroa') : p.pos}</div>${av(p)}
            <div class="ag-rnome-box"><div class="ag-rnome">${escN(p.nome || 'Você')}${p.eu ? '<em>VOCÊ</em>' : ''}${p.sequencia > 1 ? ` <span class="ag-rfogo">🔥 ${p.sequencia}</span>` : ''}</div><div class="ag-rbarra"><i style="width:${((p.xp / topo) * 100).toFixed(1)}%"></i></div></div>
            <div class="ag-rmedalha" title="${p.medalha.nome}">${p.medalha.id === 'nenhuma' ? '' : eu.medalhaSvg(p.medalha.id)}</div>
            <div class="ag-rxp">${num(p.xp)}<small>XP</small></div></li>`).join('')}</ol>
        </div>`;
    }

    // ---------- LOJA (as garrafas: livres e exclusivas com os pontos ⭐) ----------
    function estadoGarrafa(g) {
      const usando = garrafaVisual() === g.id;
      const livre = Helpy.garrafaLiberada(g.id, e.estrelas);
      if (usando) return { rotulo: `${agIco('check')} Usando`, cls: 'suave', desligado: true };
      if (livre) return { rotulo: 'Usar', cls: '', acao: 'usar' };
      return { rotulo: `${agIco('cadeado')} ⭐ ${g.preco}`, cls: 'suave', desligado: true };
    }
    const requisito = (g) => (!g.preco ? { t: 'Livre para todo mundo', ok: true }
      : e.estrelas >= g.preco ? { t: 'Liberada com os seus pontos', ok: true }
      : { t: `Faltam ⭐ ${g.preco - e.estrelas} pontos`, ok: false });
    function htmlLoja() {
      return `${cabecalho('loja', 'Loja de garrafas', `⭐ ${num(e.estrelas)} pontos`)}
        <div class="ag-loja">${Helpy.GARRAFAS.map((g) => {
          const r = AG_RARIDADE(g); const st = estadoGarrafa(g); const rq = requisito(g);
          const trancada = !Helpy.garrafaLiberada(g.id, e.estrelas);
          return `<article class="ag-skin ag-r-${r.id} ${garrafaVisual() === g.id ? 'usando' : ''} ${trancada ? 'trancada' : ''}" data-agua-gf="${g.id}">
            <div class="ag-skin-topo"><span class="ag-rar">${r.nome}</span>${garrafaVisual() === g.id ? `<span class="ag-sua">${agIco('coracao')} SUA</span>` : g.novo ? '<span class="ag-sua novo">NOVA</span>' : ''}</div>
            <div class="ag-skin-arte" style="--nivel:.7" data-agua-acao="ver" title="Inspecionar">${garrafaSvg(`lj${g.id}`, g.id)}${trancada ? `<span class="ag-skin-cadeado">${agIco('cadeado')}</span>` : ''}</div>
            <h4>${escN(g.nome)}</h4><div class="ag-skin-req ${rq.ok ? 'ok' : ''}">${rq.t}</div>
            <div class="ag-skin-acoes"><button type="button" class="ag-btn mini ${st.cls}" ${st.acao ? `data-agua-acao="${st.acao}"` : 'data-agua-acao="nada"'} ${st.desligado ? 'disabled' : ''}>${st.rotulo}</button>
              <button type="button" class="ag-ibtn" data-agua-acao="provar" title="Provar na sua garrafa" aria-label="Provar ${escN(g.nome)}">${agIco('olho')}</button>
              <button type="button" class="ag-ibtn" data-agua-acao="ver" title="Inspecionar" aria-label="Inspecionar ${escN(g.nome)}">${agIco('lupa')}</button></div>
          </article>`;
        }).join('')}</div>
        <p class="ag-nota">Os pontos ⭐ vêm das medalhas da semana e nunca zeram. A garrafa escolhida aparece na mesinha, na mão do Helpy e aqui no jogo.</p>`;
    }
    function provar(id) {
      provando = id === garrafaVisual() ? null : id;
      fecharFolha();
      irPara('garrafa');
      if (provando) window.Efeitos?.toast(`Provando a garrafa <b>${escN(Helpy.garrafa(id)?.nome || '')}</b>`, { icone: ico('olho'), duracao: 2200 });
    }
    /** Troca a garrafa (salva no crachá, como o "Salvar visual" do Vestiário). */
    async function usarGarrafaLoja(id) {
      if (!Helpy.garrafaLiberada(id, e.estrelas) || garrafaVisual() === id) return;
      const visual = { skin: Helpy.skinAtual?.(), ...Helpy.visualAtual(), garrafa: id };
      const p = Helpy.perfil();
      try {
        const r = await API.salvarHelpy(p.nome === 'Helpy BOT' ? '' : p.nome, p.genero, p.cor, visual);
        if (r?.ok) Sessao.atualizarUsuario?.({ helpy: r.dados });
      } catch { /* sem internet: fica neste computador */ }
      Helpy.guardarVisualLocal(visual);
      Helpy.usarGarrafa(id);
      provando = null; palcoGf = null;
      fecharFolha();
      pintarTela();
      const g = Helpy.garrafa(id);
      window.Efeitos?.toast(`Garrafa <b>${escN(g?.nome || '')}</b> na mesinha 💧`, { icone: ico('check'), tipo: 'sucesso' });
      helpy.dizer(`Garrafa nova: <strong>${escN(g?.nome || '')}</strong> 💧 Agora dá até mais vontade de beber água!`, { humor: 'comemorando' });
    }

    // ---------- a FOLHA (inspecionar medalha ou garrafa) ----------
    function abrirFolha(html) { const c = k('folhaCard'); c.innerHTML = html; k('folha').hidden = false; return c; }
    function fecharFolha() { if (!tela || k('folha').hidden) return; k('folha').hidden = true; k('folhaCard').innerHTML = ''; }
    function inclinar(palco, graus = 16) {
      const alvo = palco.querySelector('.ag-inclina');
      palco.addEventListener('pointermove', (ev) => {
        const r = palco.getBoundingClientRect(); const x = (ev.clientX - r.left) / r.width; const y = (ev.clientY - r.top) / r.height;
        alvo.style.transform = `rotateY(${((x - 0.5) * graus * 1.6).toFixed(1)}deg) rotateX(${((0.5 - y) * graus).toFixed(1)}deg)`;
      });
      palco.addEventListener('pointerleave', () => { alvo.style.transform = ''; });
    }
    function inspecionarGarrafa(id) {
      const g = Helpy.garrafa(id); if (!g) return;
      const r = AG_RARIDADE(g); const st = estadoGarrafa(g); const rq = requisito(g);
      const trancada = !Helpy.garrafaLiberada(id, e.estrelas);
      let nv = 0.75;
      const card = abrirFolha(`<button type="button" class="ag-ibtn ag-x" data-agua-fechar-folha aria-label="Fechar">${agIco('fechar')}</button>
        <div class="ag-ipalco zoom" style="--c:${r.cor}"><div class="ag-raios"></div><div class="ag-inclina" style="--nivel:${nv}">${garrafaComCara('in', id, 'ok')}</div>
          ${trancada ? `<span class="ag-icadeado">${agIco('cadeado')} Trancada</span>` : ''}<div class="ag-idica">${agIco('mouse')} Mova para inclinar · scroll para encher</div></div>
        <div class="ag-iinfo" style="--c:${r.cor}" data-agua-gf="${id}"><span class="ag-etq">${r.nome}</span><h3>${escN(g.nome)}</h3><p class="ag-lore">${AG_GARRAFA_TXT[id] || ''}</p>
          <dl class="ag-specs"><div><dt>Preço</dt><dd>${g.preco ? `⭐ ${g.preco}` : 'Livre'}</dd></div><div><dt>Seus pontos</dt><dd>⭐ ${num(e.estrelas)}</dd></div>
            <div><dt>Situação</dt><dd class="${rq.ok ? 'ok' : 'ruim'}">${rq.ok ? (garrafaVisual() === id ? 'Na sua mesinha' : 'Liberada') : rq.t}</dd></div><div><dt>Raridade</dt><dd>${r.nome.charAt(0)}${r.nome.slice(1).toLowerCase()}</dd></div></dl>
          <div class="ag-iacoes"><button type="button" class="ag-btn suave" data-agua-acao="provar">${agIco('olho')} Provar</button>
            <button type="button" class="ag-btn ${st.cls}" ${st.acao ? `data-agua-acao="${st.acao}"` : 'data-agua-acao="nada"'} ${st.desligado ? 'disabled' : ''}>${st.rotulo}</button></div></div>`);
      const palco = card.querySelector('.ag-ipalco');
      inclinar(palco);
      palco.addEventListener('wheel', (ev) => {
        ev.preventDefault();
        nv = Math.max(0, Math.min(1, nv + (ev.deltaY > 0 ? -0.125 : 0.125)));
        palco.querySelector('.ag-inclina').style.setProperty('--nivel', nv);
      }, { passive: false });
    }
    function inspecionarMedalha(i) {
      i = Math.max(1, Math.min(eu.MEDALHAS.length - 1, i || 1));
      const md = eu.MEDALHAS[i]; const ganhou = e.pontosSemana >= md.de;
      const card = abrirFolha(`<button type="button" class="ag-ibtn ag-x" data-agua-fechar-folha aria-label="Fechar">${agIco('fechar')}</button>
        <div class="ag-ipalco ${ganhou ? '' : 'trancada'}" style="--c:${md.c[1]}"><div class="ag-raios"></div><div class="ag-inclina medalha">${eu.medalhaSvg(md.id)}</div>
          ${ganhou ? '' : `<span class="ag-icadeado">${agIco('cadeado')} Ainda não conquistada</span>`}<div class="ag-idica">${agIco('mouse')} Mova o mouse para inclinar</div></div>
        <div class="ag-iinfo" style="--c:${md.c[1]}"><span class="ag-etq" style="color:${md.tinta || md.c[md.c.length - 1]}">RANK ${i} / ${eu.MEDALHAS.length - 1} · ${AG_FORMAS[md.forma].toUpperCase()}</span><h3>${md.nome}</h3><p class="ag-lore">${md.lore}</p>
          <dl class="ag-specs"><div><dt>Requisito</dt><dd>${num(md.de)} XP na semana</dd></div><div><dt>Seu XP</dt><dd>${num(e.pontosSemana)} XP</dd></div>
            <div><dt>Situação</dt><dd class="${ganhou ? 'ok' : 'ruim'}">${ganhou ? 'Conquistada' : `Faltam ${num(md.de - e.pontosSemana)} XP`}</dd></div><div><dt>Prêmio</dt><dd>⭐ ${md.estrelas} pontos</dd></div></dl>
          <div class="ag-ibarra"><i style="width:${Math.min(100, (e.pontosSemana / md.de) * 100).toFixed(1)}%"></i></div>
          <div class="ag-iacoes"><button type="button" class="ag-btn suave" data-medalha-ir="-1" ${i === 1 ? 'disabled' : ''}>${agIco('esq')} Anterior</button><button type="button" class="ag-btn suave" data-medalha-ir="1" ${i === eu.MEDALHAS.length - 1 ? 'disabled' : ''}>Próxima ${agIco('dir')}</button></div></div>`);
      inclinar(card.querySelector('.ag-ipalco'), 22);
      card.querySelectorAll('[data-medalha-ir]').forEach((b) => { b.onclick = (ev) => { ev.stopPropagation(); inspecionarMedalha(i + Number(b.dataset.medalhaIr)); }; });
    }

    // ---------- festa: números que sobem e a comemoração na tela ----------
    function flutuar(texto, cls = '') {
      const wrap = k('bwrap');
      if (!wrap || aba !== 'garrafa') return;
      const w = wrap.getBoundingClientRect(); const r = tela.getBoundingClientRect();
      if (!w.width) return;
      const el = document.createElement('div');
      el.className = `ag-flutua ${cls}`; el.textContent = texto;
      el.style.left = `${w.left - r.left + tela.scrollLeft + w.width / 2 + (Math.random() - 0.5) * 40}px`;
      el.style.top = `${w.top - r.top + tela.scrollTop + w.height * 0.25}px`;
      tela.appendChild(el); setTimeout(() => el.remove(), 1400);
    }
    function celebrar({ chamada, titulo: tit, arte, cor, sub }) {
      if (!tela) return;
      tela.querySelectorAll('.ag-cel').forEach((u) => u.remove());
      const el = document.createElement('div');
      el.className = 'ag-cel'; el.style.setProperty('--c', cor);
      el.innerHTML = `<div class="ag-raios"></div><div class="ag-cel-card"><span class="ag-cel-k">${chamada}</span><div class="ag-cel-arte">${arte}</div><h3>${tit}</h3><p>${sub ? `${sub}<br>` : ''}clique para continuar</p></div>`;
      const cores = ['#95c78e', '#b6d9ae', '#8fd6c8', '#f4b6c2', '#f6e3a1', cor];
      for (let i = 0; i < 24; i++) {
        const c = document.createElement('i');
        c.className = `ag-confete${i % 2 ? ' folha' : ''}`;
        c.style.left = `${Math.random() * 100}%`; c.style.background = cores[i % cores.length];
        c.style.animationDuration = `${1.8 + Math.random() * 1.8}s`; c.style.animationDelay = `${Math.random() * 0.8}s`;
        el.appendChild(c);
      }
      tela.appendChild(el);
      Helpy.som?.('celebracao');
      setTimeout(() => fecharCelebracao(el), 4200);
    }
    function fecharCelebracao(el) { if (!el.isConnected || el.classList.contains('sai')) return; el.classList.add('sai'); setTimeout(() => el.remove(), 450); }

    /** Zera o jogo (XP, medalhas, pontos, garrafas, metas e histórico), depois de confirmar. */
    function resetar() {
      const d = document.createElement('dialog');
      d.className = 'modal modal-pergunta';
      d.innerHTML = `
        <div class="modal-conteudo">
          <span class="pergunta-ico">${ico('gota')}</span>
          <h2>Resetar o Desafio da Água?</h2>
          <p>O XP, as medalhas, os <b>⭐ ${e.estrelas} pontos</b> (as garrafas exclusivas voltam a ficar trancadas), as garrafas, as metas e o histórico voltam a zero. Não dá para desfazer.</p>
          <div class="modal-acoes">
            <button type="button" class="btn" data-resposta="nao">Cancelar</button>
            <button type="button" class="btn key--red" data-resposta="sim">Resetar meu jogo</button>
          </div>
        </div>`;
      const fim = () => { d.close(); d.remove(); };
      d.addEventListener('cancel', (ev) => { ev.preventDefault(); fim(); });
      d.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-resposta]');
        if (!b) return;
        fim();
        if (b.dataset.resposta !== 'sim') return;
        e = { ...novo(), pediuEncher: true };
        // o crachá também zera (senão os pontos voltariam do banco online)
        Sessao.atualizarUsuario?.({ agua: { semana: e.semana, xp: 0, medalha: 'nenhuma', estrelas: 0, goles: 0, sequencia: 0 } });
        salvar();
        Helpy.usarGarrafa?.(Helpy.visualAtual?.().garrafa);
        palcoGf = null; pintarTela();
        window.Efeitos?.toast('Desafio da Água zerado. Bora começar de novo!', { icone: ico('gota') });
        helpy.dizer('Zerei tudo! 🧹💧 Bora começar a temporada do zero? 😄', {
          humor: 'piscando', atraso: 200,
          acoes: [
            { rotulo: '💪 Bora!', fn: () => helpy.dizer('Essa é a atitude! Primeiro gole valendo 💧🏁', { humor: 'comemorando', atraso: 150 }) },
            { rotulo: '⏳ Mais tarde', fn: () => helpy.dizer('Beleza! Quando quiser é só voltar aqui 😉', { humor: 'feliz', atraso: 150 }) },
          ],
        });
      });
      document.body.appendChild(d);
      d.showModal();
    }

    // quem já jogava antes do remodelado ganha na hora os pontos ⭐ das medalhas desta semana
    if (e.nivelPago < medalha().numero) { conferirMedalha({ falar: false }); gravar(); }
    montarGarrafa();
    publicar();
    return {
      vigiar, abrirPainel: abrirTela, abrirTela, fecharTela, gole, encher, mudarBebidas, estado: () => ler(),
      /** Para a Página inicial: como está o dia. */
      resumo: () => { e = ler(); const m = medalha(); return { goles: e.goles, meta: eu.META, metaHoje: e.metaHoje, medalha: m.id === 'nenhuma' ? 'Sem medalha' : m.nome, xp: e.pontosSemana, pontos: e.estrelas }; },
    };
  },
};

window.DesafioAgua = DesafioAgua;
