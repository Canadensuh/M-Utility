/* =========================================================
   agua.js — Desafio da Água (o mini jogo do Helpy BOT)
   Um joguinho de verdade dentro do M-Utility, no estilo "cozy" (verde pastel):
   - A GARRAFA tem 500 ml e tudo é no SCROLL do mouse: rolou para baixo, bebeu
     (25 ml por "clique" da rodinha) e ganhou XP; passou do ponto? Rola para cima, a água
     volta e o XP também (é para calibrar certinho o quanto você bebeu).
   - XP: 1 XP a cada 20 ml · garrafa inteira +10 · meta do dia (2 L) +50.
     Todo dia 1º o XP do mês zera (a TEMPORADA é MENSAL).
   - MEDALHAS do mês (o rank): Copinho → Caneca → Garrafinha → Jarra →
     Galão → Cachoeira → Oceano. Cada medalha nova dá MUTI Coins.
   - MUTI Coins compram as GARRAFAS EXCLUSIVAS na LOJA do jogo; equipar é no Vestiário.
   - NÍVEL do jogador: vem do XP de sempre (Gotinha → Riacho → … → Oceano).
   - RANKING: o XP do mês vai no crachá (banco online) e a tela mostra
     quem está pontuando melhor no setor (pódio + lista).
   - Depois de 3 L no dia, a água não dá mais XP (mas continua contando).
   - De manhã o Helpy pede para encher a garrafa e, ao longo do turno,
     aparece com ela na mão: "Bora?" (BORA abre o jogo).
   Sem emojis dentro do jogo: só símbolos e SVG.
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
  baixo: '<path d="M12 4.5v15M6 13.5l6 6 6-6"/>',
  cima: '<path d="M12 19.5v-15M6 10.5l6-6 6 6"/>',
  lixo: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 12.5a1.5 1.5 0 0 0 1.5 1.5h6a1.5 1.5 0 0 0 1.5-1.5l1-12.5"/>',
  cabide: '<path d="M12 7.5a2 2 0 1 1 2-2c0 1.2-2 1.6-2 3v1.2M12 9.7 3.6 15.4A1.6 1.6 0 0 0 4.5 18.3h15a1.6 1.6 0 0 0 .9-2.9z"/>',
};
/** A estrelinha dos pontos (SVG: nada de emoji dentro do jogo). */
const agEst = () => Helpy.iconePontos('mini');
/** A logo do jogo: um quadrado azul de água com "DESAFIO DA ÁGUA" escrito (ondas e bolhas). */
const AG_LOGO = `<svg class="ag-logo" viewBox="0 0 100 100" role="img" aria-label="Desafio da Água">
  <defs>
    <linearGradient id="agLogoCeu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A9DEF7"/><stop offset=".55" stop-color="#5DB2E3"/><stop offset="1" stop-color="#2F7FC1"/></linearGradient>
    <linearGradient id="agLogoOnda" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3E95D6"/><stop offset="1" stop-color="#1E5F9E"/></linearGradient>
    <clipPath id="agLogoCorte"><rect x="3" y="3" width="94" height="94" rx="20"/></clipPath>
  </defs>
  <rect x="3" y="6" width="94" height="94" rx="20" fill="#23291B"/>
  <g clip-path="url(#agLogoCorte)">
    <rect x="0" y="0" width="100" height="100" fill="url(#agLogoCeu)"/>
    <path d="M0 22 Q12 15 25 22 T50 22 T75 22 T100 22 V0 H0Z" fill="#fff" opacity=".18"/>
    <path d="M0 66 Q12 58 25 66 T50 66 T75 66 T100 66 V100 H0Z" fill="#7CC8F2" opacity=".75"/>
    <path d="M0 74 Q12 67 25 74 T50 74 T75 74 T100 74 V100 H0Z" fill="url(#agLogoOnda)"/>
    <path d="M6 81 Q14 77 22 81 M60 84 Q68 80 76 84" fill="none" stroke="#A9DEF7" stroke-width="2" stroke-linecap="round" opacity=".7"/>
    <g fill="#fff" opacity=".75"><circle cx="84" cy="54" r="3"/><circle cx="90" cy="45" r="1.8"/><circle cx="13" cy="56" r="2.2"/><circle cx="78" cy="88" r="2"/></g>
    <path d="M14 11 Q30 6 44 9" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/>
  </g>
  <rect x="3" y="3" width="94" height="94" rx="20" fill="none" stroke="#23291B" stroke-width="3"/>
  <g class="ag-logo-txt" text-anchor="middle" fill="#fff" stroke="#23291B" stroke-linejoin="round" paint-order="stroke">
    <text x="50" y="36" font-size="17" stroke-width="4.5" letter-spacing=".5">DESAFIO</text>
    <text x="50" y="51" font-size="11" stroke-width="3.5" letter-spacing="2">DA</text>
    <text x="50" y="76" font-size="25" stroke-width="5.5" letter-spacing=".5">ÁGUA</text>
  </g>
  <path d="M50 81.5 c-2.6 3.3 -3.9 5.4 -3.9 7 a3.9 3.9 0 0 0 7.8 0 c0 -1.6 -1.3 -3.7 -3.9 -7z" fill="#fff" stroke="#23291B" stroke-width="1.8"/>
</svg>`;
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

/** Raridade das garrafas (a mesma do Vestiário). */
const AG_RARIDADE = (g) => Helpy.raridadeGarrafa(g);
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
  GARRAFA_ML: 500,              // a garrafa
  PASSO_ML: 25,                 // um "clique" da rodinha do mouse
  META_ML: 2000,                // a meta do dia (2 L)
  ML_POR_XP: 20,                // 1 XP a cada 20 ml
  MC_NIVEL: 10,                 // MC a cada nível novo (o nível do jogador, pelo XP total)
  XP: { garrafa: 10, meta: 50 },
  XP_ML_DIA: 3000,              // água do dia que ainda dá XP (3 L)
  XP_GARRAFAS_DIA: 6,           // garrafas do dia que dão o bônus
  /**
   * Medalhas do MÊS (o rank). de: o XP onde começa · estrelas: as MUTI Coins que ela dá na
   * primeira vez do mês · forma, cores (c: claro → escuro) e fita (rib) do desenho.
   */
  MEDALHAS: [
    { de: 0, id: 'nenhuma', nome: 'Sem medalha', estrelas: 0, forma: 'circulo', c: ['#eef3ec', '#d5dfd2', '#9aa99c'], rib: ['#d5dfd2', '#e8eee6'],
      lore: 'Ainda sem medalha neste mês. Um gole de cada vez e ela aparece!' },
    { de: 200, id: 'copinho', nome: 'Copinho', estrelas: 20, forma: 'circulo', c: ['#fde4d2', '#f0b896', '#b9714b'], rib: ['#f3a98d', '#f7c6a9'],
      lore: 'O primeiro passo de todo hidratado. Pequeno, mas cheio de carinho.' },
    { de: 600, id: 'caneca', nome: 'Caneca', estrelas: 35, forma: 'escudo', c: ['#f4f7f5', '#cdd8d1', '#7d9187'], rib: ['#b9c9c0', '#d9e3dd'],
      lore: 'Quentinha como a caneca da firma. Você já pegou o ritmo.' },
    { de: 1200, id: 'garrafinha', nome: 'Garrafinha', estrelas: 50, forma: 'hexagono', c: ['#fff4cc', '#f4d27a', '#b98a28'], rib: ['#efc867', '#f8e2a3'],
      lore: 'Companheira de mesa. A hidratação virou hábito.' },
    { de: 2000, id: 'jarra', nome: 'Jarra', estrelas: 70, forma: 'losango', c: ['#e1f5e3', '#9fd5a5', '#4f8f5a'], rib: ['#8fca95', '#c3e6c4'],
      lore: 'Você serve o setor inteiro. Que gentileza!' },
    { de: 2800, id: 'galao', nome: 'Galão', estrelas: 90, forma: 'octogono', c: ['#e0f3f7', '#9dd3e2', '#4b8ea6'], rib: ['#8ccbe0', '#bfe3ee'],
      lore: 'Peso pesado do bebedouro. Poucos chegam até aqui.' },
    { de: 3600, id: 'cachoeira', nome: 'Cachoeira', estrelas: 120, forma: 'estrela8', c: ['#efe6fb', '#c4ace6', '#7a5fae'], rib: ['#b99ee2', '#dccff2'],
      lore: 'Um fluxo tranquilo que nunca para. Dá até para ouvir o barulhinho.' },
    { de: 4500, id: 'oceano', nome: 'Oceano', estrelas: 160, forma: 'sol', c: ['#dbf7f0', '#9ee0d2', '#a9b9ef', '#f0a8c4'], rib: ['#9ee0d2', '#f0a8c4'], tinta: '#5a6aa8',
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
  /**
   * O desenho da medalha, com volume: fita dobrada, borda de metal com a espessura embaixo,
   * face com relevo, rebites nas mais altas, o símbolo em alto-relevo, o brilho que passa e as estrelinhas.
   */
  medalhaSvg(id, classe = '') {
    const m = this.medalha(id);
    const u = `agm${(DesafioAgua._n = (DesafioAgua._n || 0) + 1)}`;
    const cx = 60; const cy = 90; const r = 44;
    const n = m.c.length - 1;
    const claro = m.c[0]; const meio = m.c[1]; const escura = m.tinta || m.c[n];
    const losango = m.forma === 'losango';
    const kFace = losango ? 0.68 : 0.74; const kSim = losango ? 0.6 : 0.72;
    const sx = cx - 24 * kSim; const sy = cy - 24 * kSim;
    const f = (k, y = cy) => this._forma(m.forma, cx, y, r * k);
    const nivel = this.MEDALHAS.indexOf(m);
    const metal = m.c.length > 3
      ? m.c.map((c, i) => `<stop offset="${(i / n).toFixed(2)}" stop-color="${c}"/>`).join('')
      : `<stop offset="0" stop-color="${claro}"/><stop offset=".28" stop-color="${meio}"/><stop offset=".5" stop-color="${escura}"/><stop offset=".68" stop-color="${meio}"/><stop offset=".86" stop-color="${claro}"/><stop offset="1" stop-color="${meio}"/>`;
    const sim = AG_SIMBOLOS[m.id] || AG_SIMBOLOS.nenhuma;
    const rebites = nivel >= 4 ? Array.from({ length: nivel >= 6 ? 12 : 8 }, (_, i) => {
      const a = (i / (nivel >= 6 ? 12 : 8)) * Math.PI * 2 - Math.PI / 2; const rr = r * (kFace + 0.13);
      return `<circle cx="${(cx + rr * Math.cos(a)).toFixed(1)}" cy="${(cy + rr * Math.sin(a)).toFixed(1)}" r="2.1" fill="url(#${u}j)" stroke="${escura}" stroke-width=".8"/>`;
    }).join('') : '';
    return `<svg viewBox="0 0 120 152" class="ag-md-svg md-${m.id} ${classe}" aria-hidden="true">
      <defs>
        <linearGradient id="${u}g" x1="0" y1="0" x2="1" y2="1">${metal}</linearGradient>
        <radialGradient id="${u}f" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="${claro}"/><stop offset="1" stop-color="${meio}"/></radialGradient>
        <radialGradient id="${u}j" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="${meio}"/></radialGradient>
        <linearGradient id="${u}r0" x1="0" x2="1"><stop offset="0" stop-color="${m.rib[0]}"/><stop offset=".55" stop-color="${m.rib[1]}"/><stop offset="1" stop-color="${m.rib[0]}"/></linearGradient>
        <linearGradient id="${u}r1" x1="0" x2="1"><stop offset="0" stop-color="${m.rib[1]}"/><stop offset=".45" stop-color="${m.rib[0]}"/><stop offset="1" stop-color="${m.rib[1]}"/></linearGradient>
        <linearGradient id="${u}b" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
        <clipPath id="${u}c"><path d="${f(1)}"/></clipPath>
      </defs>
      <ellipse cx="${cx}" cy="146" rx="34" ry="4.5" fill="rgba(20,26,14,.28)"/>
      <!-- a fita: duas pontas com dobra e costura -->
      <path d="M37 2h21l8 50-14 11-6-15z" fill="url(#${u}r0)" stroke="#23291B" stroke-width="2" stroke-linejoin="round"/>
      <path d="M83 2H62l-8 50 14 11 6-15z" fill="url(#${u}r1)" stroke="#23291B" stroke-width="2" stroke-linejoin="round"/>
      <path d="M45 7l7 40M75 7l-7 40" stroke="#fff" stroke-width="1.5" stroke-dasharray="3 3" opacity=".75"/>
      <path d="M52 52l8 6 8-6" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="2"/>
      <!-- a espessura (o lado da medalha) -->
      <path d="${f(1, cy + 6)}" fill="${escura}" stroke="#23291B" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="${f(1, cy + 3)}" fill="${escura}" stroke="none"/>
      <!-- a borda de metal -->
      <path d="${f(1)}" fill="url(#${u}g)" stroke="#23291B" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="${f(0.93)}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6" stroke-linejoin="round"/>
      <!-- a face: rebaixada (sombra em cima) e com relevo -->
      <path d="${f(kFace + 0.035, cy - 1)}" fill="rgba(0,0,0,.22)"/>
      <path d="${f(kFace)}" fill="url(#${u}f)" stroke="${escura}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="${f(kFace - 0.09)}" fill="none" stroke="${escura}" stroke-opacity=".4" stroke-width="1.3" stroke-dasharray="2.5 3" stroke-linejoin="round"/>
      ${rebites}
      <!-- o símbolo em alto-relevo: sombra, luz e a peça -->
      <g transform="translate(${(sx + 1.4).toFixed(1)} ${(sy + 1.8).toFixed(1)}) scale(${kSim})" color="rgba(0,0,0,.28)">${sim}</g>
      <g transform="translate(${(sx - 0.8).toFixed(1)} ${(sy - 0.9).toFixed(1)}) scale(${kSim})" color="rgba(255,255,255,.75)">${sim}</g>
      <g transform="translate(${sx.toFixed(1)} ${sy.toFixed(1)}) scale(${kSim})" color="${escura}">${sim}</g>
      <!-- o brilho que passa e o reflexo -->
      <g clip-path="url(#${u}c)"><g transform="skewX(-20)"><rect class="ag-md-brilho" x="-10" y="30" width="20" height="140" fill="url(#${u}b)"/></g>
        <path d="${f(1)}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="7" transform="translate(-3 -3)"/></g>
      <ellipse cx="${cx - r * 0.42}" cy="${cy - r * 0.52}" rx="9" ry="4.2" fill="#fff" opacity=".75" transform="rotate(-35 ${cx - r * 0.42} ${cy - r * 0.52})"/>
      <circle cx="${cx - r * 0.18}" cy="${cy - r * 0.7}" r="1.8" fill="#fff" opacity=".8"/>
      <path class="ag-pisca-estrela" d="M101 58q0 7 7 7q-7 0-7 7q0-7-7-7q7 0 7-7z" fill="#fff"/>
      <path class="ag-pisca-estrela e2" d="M17 108q0 5 5 5q-5 0-5 5q0-5-5-5q5 0 5-5z" fill="#fff"/>
      ${nivel >= 5 ? `<path class="ag-pisca-estrela e3" d="M96 122q0 4 4 4q-4 0-4 4q0-4-4-4q4 0 4-4z" fill="#fff"/>` : ''}
    </svg>`;
  },

  ligar(helpy, { nome = '', chave = 'anon' } = {}) {
    const MIN = 60000;
    const CHAVE = `mutility-agua-${chave}`;
    const eu = this;
    const txt = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const hojeTxt = () => txt(new Date());
    /** A semana (o gráfico da aba Semana) começa na segunda-feira. */
    const segundaTxt = (d = new Date()) => { const s = new Date(d); s.setDate(s.getDate() - ((s.getDay() + 6) % 7)); return txt(s); };
    /** A TEMPORADA (medalhas, ranking) é o mês: começa no dia 1. */
    const mesTxt = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
    const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    const nomeMes = (t) => { const d = new Date(`${t}T00:00:00`); return `${MESES[d.getMonth()]} de ${d.getFullYear()}`; };
    const ico = (n) => (window.ic ? ic(n) : '');
    const escN = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

    // ---------- estado (neste navegador; o placar da semana também vai no crachá) ----------
    const novo = () => ({
      // pontos = XP total · semana/pontosSemana = a temporada (o MÊS) e o XP dela (os nomes ficaram de quando era semanal)
      pontos: 0, semana: mesTxt(), pontosSemana: 0, dia: hojeTxt(),
      // estrelas = MUTI Coins já ganhas · gastos = as gastas na loja · garrafas = as compradas
      estrelas: 0, gastos: 0, garrafas: [], nivelPago: 0, nivelJPago: 1, semanas: [], melhorSemana: 0,
      ml: 0, bebidoMl: 0, encheu: false, metaHoje: false, metaAntes: null,   // ml = água de hoje · bebidoMl = o que já saiu da garrafa
      garrafasDia: 0, garrafasTotal: 0, metasBatidas: 0, sequencia: 0, ultimaMeta: '',
      historico: {}, historicoMl: true, proximo: 0, pediuEncher: false, ultimoGole: 0,
      melhorSequencia: 0, fimDeSemana: false,
      ajustesFeitos: [],   // ids dos ajustes do administrador (Crachás) que este jogo já aplicou
    });
    const ler = () => {
      let s = null;
      try { s = JSON.parse(localStorage.getItem(CHAVE) || 'null'); } catch { s = null; }
      const antigo = s && s.nivelPago === undefined;   // jogo de antes do remodelado
      const semNivelJ = !!s && !(Number(s.nivelJPago) >= 1);   // de antes das MC por nível
      // de antes da loja de compra: fica com as garrafas que já tinha liberado (sem gastar nada)
      if (s && !Array.isArray(s.garrafas)) s.garrafas = window.Helpy?.garrafasCompradas?.() || [];
      // de quando a temporada era semanal: a semana deste mês vira o mês (sem pagar de novo as medalhas)
      if (s && s.semana && s.semana !== mesTxt() && s.semana.slice(0, 7) === mesTxt().slice(0, 7)) {
        s.semana = mesTxt();
        s.nivelPago = Math.min(Number(s.nivelPago) || 0, eu.nivel(Number(s.pontosSemana) || 0));
      }
      s = { ...novo(), ...(s || {}) };
      if (!Array.isArray(s.semanas)) s.semanas = [];
      // jogo de antes do scroll (em goles de 1/8 de garrafa): vira ml
      const emMl = (g) => Math.round(((Number(g) || 0) * eu.GARRAFA_ML) / 8 / eu.PASSO_ML) * eu.PASSO_ML;
      if (typeof s.goles === 'number' && s.ml === undefined) { s.ml = emMl(s.goles); s.bebidoMl = emMl(s.bebidas); }
      if (s.historico && s.historicoMl !== true) { Object.keys(s.historico).forEach((d) => { s.historico[d] = emMl(s.historico[d]); }); s.historicoMl = true; }
      ['goles', 'bebidas', 'recentes', 'cliques', 'bloqueadoAte', 'flagras'].forEach((c) => delete s[c]);
      s.ml = Math.max(0, Number(s.ml) || 0);
      s.bebidoMl = Math.max(0, Math.min(eu.GARRAFA_ML, Number(s.bebidoMl) || 0));
      if (s.dia !== hojeTxt()) {
        // virou o dia: guarda o de ontem no histórico e zera a meta (a garrafa continua como estava)
        if (s.ml) s.historico[s.dia] = s.ml;
        const dias = Object.keys(s.historico).sort();
        while (dias.length > 60) delete s.historico[dias.shift()];
        Object.assign(s, { dia: hojeTxt(), ml: 0, garrafasDia: 0, metaHoje: false, metaAntes: null, proximo: 0, pediuEncher: false });
      }
      if (s.semana !== mesTxt()) {
        // virou o mês: fecha a temporada (fica no histórico) e começa outra
        if (s.pontosSemana) {
          s.semanas = [{ semana: s.semana, xp: s.pontosSemana, medalha: eu.MEDALHAS[eu.nivel(s.pontosSemana)].id, mes: s.semana.endsWith('-01') }, ...s.semanas].slice(0, 12);
          s.melhorSemana = Math.max(s.melhorSemana || 0, s.pontosSemana);
        }
        Object.assign(s, { semana: mesTxt(), pontosSemana: 0, nivelPago: 0 });
      }
      if (antigo) s.nivelPago = 0;   // quem já jogava ganha as MUTI Coins das medalhas deste mês
      // de antes das MC por nível: o nível de agora já conta como pago (não paga retroativo)
      if (semNivelJ) s.nivelJPago = eu.nivelJogador(Number(s.pontos) || 0);
      if (!Array.isArray(s.garrafas)) s.garrafas = [];
      s.gastos = Math.max(0, Number(s.gastos) || 0);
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
        const placar = { semana: e.semana, xp: e.pontosSemana, medalha: medalha().id, estrelas: e.estrelas, gastos: e.gastos, garrafas: e.garrafas, goles: Math.round(e.ml / 250), sequencia: e.sequencia, total: e.pontos, feitos: (e.ajustesFeitos || []).slice(-40) };   // goles = copos de 250 ml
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
      if (!Array.isArray(e.ajustesFeitos)) e.ajustesFeitos = [];
      // outro computador já aplicou um ajuste do administrador: aqui vale o do crachá (senão o "maior" desfazia o ajuste)
      const novosFeitos = (Array.isArray(nuvem.feitos) ? nuvem.feitos : []).filter((id) => !e.ajustesFeitos.includes(id));
      if (novosFeitos.length) {
        e.ajustesFeitos.push(...novosFeitos);
        e.estrelas = Number(nuvem.estrelas) || 0; e.gastos = Number(nuvem.gastos) || 0;
        if (Array.isArray(nuvem.garrafas)) e.garrafas = nuvem.garrafas.filter((id) => window.Helpy?.garrafa?.(id));
        if (nuvem.semana === e.semana) { e.pontosSemana = Number(nuvem.xp) || 0; e.nivelPago = eu.nivel(e.pontosSemana); }
        if (nuvem.total !== undefined) { e.pontos = Number(nuvem.total) || 0; e.nivelJPago = eu.nivelJogador(e.pontos); }
        gravar();
        return;
      }
      if ((Number(nuvem.estrelas) || 0) > e.estrelas) { e.estrelas = Number(nuvem.estrelas) || 0; mudou = true; }
      // compras feitas em outro computador: o gasto e as garrafas vêm junto
      if ((Number(nuvem.gastos) || 0) > e.gastos) { e.gastos = Number(nuvem.gastos) || 0; mudou = true; }
      (Array.isArray(nuvem.garrafas) ? nuvem.garrafas : []).forEach((id) => { if (!e.garrafas.includes(id) && window.Helpy?.garrafa?.(id)) { e.garrafas.push(id); mudou = true; } });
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
      if (motivo) {
        // com o jogo aberto o XP sobe da garrafa (e desce, se você devolveu água); fechado, vem no aviso
        if (tela) flutuar(`${xp > 0 ? '+' : '−'}${Math.abs(xp)} XP`, xp < 0 ? 'volta' : motivo === 'água' ? '' : 'ouro');
        else if (xp > 0) window.Efeitos?.toast(`+${xp} XP · ${motivo}`, { icone: ico('gota'), tipo: 'sucesso', duracao: 2200 });
      }
      conferirNivel();
      if (xp > 0) conferirMedalha(); else devolverMedalha();
    }
    /**
     * Nível do jogador (XP total): cada nível novo dá MC_NIVEL MC. Devolveu água e caiu de nível:
     * as MC daquele nível voltam (e pagam de novo quando subir outra vez).
     */
    function conferirNivel() {
      const nv = eu.nivelJogador(e.pontos);
      if (nv === e.nivelJPago) return;
      const dif = nv - e.nivelJPago;
      e.estrelas = Math.max(0, e.estrelas + dif * eu.MC_NIVEL);
      e.nivelJPago = nv;
      if (dif < 0) return;
      const mc = dif * eu.MC_NIVEL;
      if (tela) setTimeout(() => flutuar(`NÍVEL ${nv}! +${mc} MC`, 'ouro'), 500);
      else window.Efeitos?.toast(`Nível ${nv}! +${mc} ${Helpy.MOEDA}`, { icone: ico('gota'), tipo: 'sucesso', duracao: 2600 });
      Helpy.som?.('celebracao');
    }
    /** Devolveu água e caiu de medalha: os pontos dela voltam (ela paga de novo quando subir). */
    function devolverMedalha() {
      const m = medalha();
      if (m.numero >= e.nivelPago) return;
      for (let k = e.nivelPago; k > m.numero; k--) e.estrelas = Math.max(0, e.estrelas - eu.MEDALHAS[k].estrelas);
      e.nivelPago = m.numero;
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
      const saldoAntes = antes - e.gastos; const saldo = e.estrelas - e.gastos;
      const da = (window.Helpy?.GARRAFAS || []).filter((g) => g.preco && !e.garrafas.includes(g.id) && saldoAntes < g.preco && saldo >= g.preco);
      if (!falar) return;
      if (tela) setTimeout(() => celebrar({ chamada: 'NOVA MEDALHA', titulo: m.nome, arte: eu.medalhaSvg(m.id), cor: m.c[1], sub: `+${ganhou} ${Helpy.MOEDA}` }), 350);
      setTimeout(() => {
        helpy.dizer(`<p>SUBIU DE RANK! 🏅 Medalha <strong>${m.nome}</strong> do mês!</p><p>Ganhou <strong>${Helpy.iconePontos('mini')} ${ganhou} ${Helpy.MOEDA}</strong>${da.length ? ` e já dá pra comprar ${da.length > 1 ? 'as garrafas' : 'a garrafa'} <strong>${da.map((g) => escN(g.nome)).join(', ')}</strong> na Loja do desafio 🛍️🎉` : ''}.</p><p>${m.prox ? `Faltam <strong>${m.falta} XP</strong> pra ${m.prox.nome} 💪` : `É o topo, ${nome}! Você é ${m.nome} 🌊👑`}</p>`, { humor: 'comemorando', tipo: 'sucesso' });
        if (!tela) window.Efeitos?.confete(document.querySelector('.garrafa-agua') || document.body, 70);
      }, 450);
    }

    /**
     * Os ajustes do ADMINISTRADOR (Crachás › painel do crachá): cada um vale uma vez só.
     * reset 'xp' | 'moedas' | 'tudo' · xp e mc: soma ou tira (subir/cair de nível e de medalha segue as regras do jogo).
     * Devolve true se mudou alguma coisa.
     */
    function aplicarAjustes() {
      const lista = window.Sessao?.usuario?.()?.aguaAdmin?.ajustes;
      if (!Array.isArray(lista)) return false;
      if (!Array.isArray(e.ajustesFeitos)) e.ajustesFeitos = [];
      const pend = lista.filter((a) => a && /^[a-z0-9]{6,40}$/.test(String(a.id)) && !e.ajustesFeitos.includes(a.id));
      if (!pend.length) return false;
      let dxp = 0; let dmc = 0; const resets = [];
      pend.forEach((a) => {
        e.ajustesFeitos.push(a.id);
        if (a.reset === 'tudo') e = { ...novo(), pediuEncher: true, ajustesFeitos: e.ajustesFeitos };
        else if (a.reset === 'moedas') { e.estrelas = 0; e.gastos = 0; }
        else if (a.reset === 'xp') Object.assign(e, { pontos: 0, pontosSemana: 0, nivelPago: 0, nivelJPago: 1 });
        if (a.reset) resets.push(a.reset);
        const xp = Math.round(Number(a.xp) || 0); const mc = Math.round(Number(a.mc) || 0);
        if (xp) {
          e.pontos = Math.max(0, e.pontos + xp); e.pontosSemana = Math.max(0, e.pontosSemana + xp); dxp += xp;
          conferirNivel();
          if (xp > 0) conferirMedalha({ falar: false }); else devolverMedalha();
        }
        // tirar MC não mexe no que já foi gasto: o saldo só vai até zero
        if (mc) { e.estrelas = mc > 0 ? e.estrelas + mc : Math.max(e.gastos, e.estrelas + mc); dmc += mc; }
      });
      e.ajustesFeitos = e.ajustesFeitos.slice(-60);
      // a cópia do crachá nesta sessão também (senão o "maior" da nuvem desfazia o ajuste)
      window.Sessao?.atualizarUsuario?.({ agua: { ...(window.Sessao.usuario()?.agua || {}),
        semana: e.semana, xp: e.pontosSemana, total: e.pontos, medalha: medalha().id, estrelas: e.estrelas, gastos: e.gastos, garrafas: e.garrafas, feitos: e.ajustesFeitos } });
      const sinal = (n, u) => `${n > 0 ? '+' : '−'}${num(Math.abs(n))} ${u}`;
      const partes = [
        resets.includes('tudo') ? 'o jogo foi zerado' : '', resets.includes('xp') ? 'o XP foi zerado' : '', resets.includes('moedas') ? `as ${Helpy.MOEDA} foram zeradas` : '',
        dxp ? sinal(dxp, 'XP') : '', dmc ? sinal(dmc, Helpy.MOEDA) : '',
      ].filter(Boolean);
      setTimeout(() => helpy.dizer(`<p>Ei, ${nome}! O administrador mexeu no seu Desafio da Água 💧</p><p><strong>${partes.join(' · ')}</strong></p>`, { humor: dxp + dmc < 0 || resets.length ? 'piscando' : 'comemorando' }), 1200);
      return true;
    }

    // ---------- a água (tudo em ml, no scroll do mouse) ----------
    /** XP da água do dia (depois de XP_ML_DIA a água conta, mas não dá mais XP). */
    const xpAgua = (ml) => Math.floor(Math.min(ml, eu.XP_ML_DIA) / eu.ML_POR_XP);
    /** 750 → "750 ml" · 1250 → "1,25 L". */
    const litros = (ml) => (ml >= 1000 ? `${(ml / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} L` : `${Math.round(ml)} ml`);

    /**
     * Muda quanto já saiu da garrafa (0 a 500 ml). Desceu a água (bebeu): ganha XP.
     * Subiu de volta (passou do ponto no scroll): a água e o XP voltam, certinho.
     */
    function mudarBebido(novoMl) {
      e = ler();
      novoMl = Math.max(0, Math.min(eu.GARRAFA_ML, Math.round(novoMl / eu.PASSO_ML) * eu.PASSO_ML));
      const delta = novoMl - e.bebidoMl;
      if (!delta) return 0;
      e.encheu = true;
      const fechouAntes = e.bebidoMl >= eu.GARRAFA_ML;
      const xpAntes = xpAgua(e.ml);
      e.bebidoMl = novoMl;
      e.ml = Math.max(0, e.ml + delta);
      if (delta > 0) e.ultimoGole = Date.now();
      ganhar(xpAgua(e.ml) - xpAntes, 'água');
      // garrafa inteira: as primeiras do dia dão bônus (e ele volta se você devolver a água)
      if (!fechouAntes && novoMl >= eu.GARRAFA_ML) {
        e.garrafasDia += 1; e.garrafasTotal += 1;
        if (e.garrafasDia <= eu.XP_GARRAFAS_DIA) ganhar(eu.XP.garrafa, 'garrafa inteira');
      }
      if (fechouAntes && novoMl < eu.GARRAFA_ML) {
        if (e.garrafasDia <= eu.XP_GARRAFAS_DIA) ganhar(-eu.XP.garrafa, 'garrafa inteira');
        e.garrafasDia = Math.max(0, e.garrafasDia - 1); e.garrafasTotal = Math.max(0, e.garrafasTotal - 1);
      }
      // meta do dia (2 L)
      if (!e.metaHoje && e.ml >= eu.META_ML) {
        e.metaAntes = { sequencia: e.sequencia, ultimaMeta: e.ultimaMeta, melhorSequencia: e.melhorSequencia };
        e.metaHoje = true;
        e.metasBatidas += 1;
        const ontem = new Date(); ontem.setDate(ontem.getDate() - 1);
        e.sequencia = e.ultimaMeta === txt(ontem) ? e.sequencia + 1 : 1;
        e.melhorSequencia = Math.max(e.melhorSequencia || 0, e.sequencia);
        e.ultimaMeta = e.dia;
        ganhar(eu.XP.meta, 'meta do dia');
      } else if (e.metaHoje && e.ml < eu.META_ML) {
        e.metaHoje = false;
        e.metasBatidas = Math.max(0, e.metasBatidas - 1);
        if (e.metaAntes) Object.assign(e, e.metaAntes);
        ganhar(-eu.XP.meta, 'meta do dia');
      }
      if (delta > 0) e.proximo = Date.now() + (45 + Math.random() * 25) * MIN;
      salvar();
      return delta;
    }

    /** O que o Helpy fala quando você para de rolar (bebeu "ml" nessa rodada). */
    function comentar(metaAntes, ml) {
      e = ler();
      if (ml > 0) window.HelpyHumor?.bebeu();
      if (!metaAntes && e.metaHoje) {
        helpy.dizer(`<p>META DO DIA BATIDA! 🏆💧 <strong>${litros(eu.META_ML)}</strong> de água! <strong>+${eu.XP.meta} XP</strong></p><p>${e.sequencia > 1 ? `São <strong>${e.sequencia} dias seguidos</strong> 🔥 ` : ''}Seu corpo agradece, ${nome}! 🥳</p>`, { humor: 'comemorando', tipo: 'sucesso' });
        setTimeout(() => window.Efeitos?.confete(document.querySelector('.helpy-avatar:not(.skin-mini .helpy-avatar)'), 60), 400);
        if (tela) setTimeout(() => celebrar({ chamada: 'META DO DIA BATIDA', titulo: `+${eu.XP.meta} XP`, arte: garrafaComCara('cel', garrafaVisual(), 'feliz'), cor: '#95c78e', sub: `${litros(e.ml)} hoje${e.sequencia > 1 ? ` · ${e.sequencia} dias seguidos` : ''}` }), 250);
      } else if (e.bebidoMl >= eu.GARRAFA_ML) {
        helpy.dizer(`<p>Glub glub! A garrafa acabou! 🥤${e.garrafasDia <= eu.XP_GARRAFAS_DIA ? ` <strong>+${eu.XP.garrafa} XP</strong>` : ''}</p><p>Enche de novo pra continuar o desafio? 💧</p>`, {
          humor: 'comemorando', tipo: 'sucesso',
          acoes: [{ rotulo: `${ico('gota')} Enchi a garrafa!`, destaque: true, fn: () => encher() }, { rotulo: 'Daqui a pouco', som: 'aflito', fn: () => negou(['Beleza! Enche quando der que eu te lembro 😉💧', 'Tranquilo, daqui a pouco eu volto com a garrafa 😄'], ['Ah... 😔 Tá bom, mas enche logo, vai?', 'Poxa 😢 Fico com sede só de pensar... enche quando der?']) }],
        });
      } else if (e.metaHoje) {
        helpy.dizer(Helpy.sortear([
          `Glub glub 🥤 Mais <strong>${litros(ml)}</strong>! Meta batida e você continua, é exemplo pro setor 😎`,
          `Hidratação nível máximo 😎 Já são <strong>${litros(e.ml)}</strong> hoje!`,
          `Saúde! 💧 Mais <strong>${litros(ml)}</strong> pra conta 😄`,
        ]), { humor: 'comemorando' });
      } else {
        const falta = eu.META_ML - e.ml;
        helpy.dizer(Helpy.sortear([
          `Glub glub 🥤 <strong>${litros(ml)}</strong> pra dentro! Faltam <strong>${litros(falta)}</strong> pra meta de hoje.`,
          `Saúde! 💧 Hoje: <strong>${litros(e.ml)}</strong> de ${litros(eu.META_ML)}.`,
          `Isso aí! 😎 ${falta <= 500 ? 'Tá quase na meta!' : 'Bora que tá chegando!'} <strong>${litros(e.ml)}</strong> de ${litros(eu.META_ML)}.`,
        ]), { humor: 'comemorando' });
      }
    }

    /** Garrafa cheia de novo (o que você já bebeu continua contando no dia). */
    function encher({ falar = true } = {}) {
      e = ler();
      const primeiraVez = !e.encheu && !e.garrafasDia && !e.ml;
      e.encheu = true;
      e.bebidoMl = 0;
      if (!e.proximo || e.proximo < Date.now()) e.proximo = Date.now() + (25 + Math.random() * 15) * MIN;
      salvar();
      animarGarrafa();
      if (falar) helpy.dizer(primeiraVez ? 'Garrafa cheia! 💧 Agora é comigo: vou te chamar pro desafio ao longo do dia 😉' : 'Cheinha de novo! 💧 Bora pra próxima rodada 💪', { humor: 'feliz', atraso: 200 });
    }

    /** Negou a água: às vezes ele releva (e fica de boa); às vezes fica triste, e o humor dele desce. */
    function negou(relevar, triste) {
      const r = window.HelpyHumor?.negouAgua() || { triste: true };
      helpy.dizer(Helpy.sortear(r.triste ? triste : relevar), { humor: r.triste ? 'triste' : 'feliz', atraso: 200, som: '' });
    }

    // ---------- convite (Helpy com a garrafa na mão) ----------
    const comGarrafa = (sim) => helpy.raiz?.querySelector('.helpy-avatar:not(.skin-mini .helpy-avatar)')?.classList.toggle('com-garrafa', sim);

    function convidar() {
      e = ler();
      comGarrafa(true);
      helpy.dizer(`<p>${Helpy.sortear(['Desafio da Água! 💧', 'Hora do desafio! 🥤', 'Psiu, desafio da água! 💧'])}</p><p>Bora beber uma água, ${nome}? <small>(${e.metaHoje ? 'meta de hoje já batida ✅' : `${litros(e.ml)} de ${litros(eu.META_ML)} hoje`} · ${medalha().nome})</small></p>`, {
        humor: 'piscando', som: 'agua',
        acoes: [
          { rotulo: `${ico('gota')} BORA!`, destaque: true, fn: () => { comGarrafa(false); abrirTela(); helpy.dizer('Rola o scroll pra baixo na garrafa e bebe sua água! 💧😄', { humor: 'feliz', atraso: 300 }); } },
          { rotulo: 'Agora não', som: 'aflito', fn: () => {
            comGarrafa(false);
            e = ler(); e.proximo = Date.now() + (15 + Math.random() * 10) * MIN; gravar();
            negou(['Beleza, daqui a pouco eu te chamo de novo 😉', 'Tranquilo! Mas eu volto, hein 😄💧'], ['Tá bom... 😔 Mas eu volto, hein!', 'Ok... mas não esquece de mim 🥺💧', 'De novo? 😢 Tô ficando preocupado com você...']);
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
      helpy.dizer(`<p>${Helpy.saudacao()}! Começou o <strong>Desafio da Água</strong> de hoje 💧</p><p>Enche sua garrafa que eu vou te chamando ao longo do dia. A meta é <strong>${litros(eu.META_ML)}</strong> por dia!</p>`, {
        humor: 'acenando', som: 'agua',
        acoes: [
          { rotulo: `${ico('gota')} Enchi a garrafa!`, destaque: true, fn: () => { comGarrafa(false); encher(); } },
          { rotulo: 'Daqui a pouco', som: 'aflito', fn: () => {
            comGarrafa(false); e = ler(); e.proximo = Date.now() + 20 * MIN; gravar();
            negou(['Tá bom! Daqui uns 20 minutinhos eu te lembro de encher a garrafa 😉💧', 'Sem pressa! Daqui a pouco eu volto 😄'], ['Ah... 😔 Tá bom, mas não esquece da água, hein 🥺💧', 'Poxa 😢 Daqui uns 20 minutinhos eu volto...']);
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
      if (!e.encheu && !e.ml && !e.garrafasDia) { pedirEncher(); return; }
      e.proximo = Date.now() + 20 * MIN;   // se ele não responder, volta em 20 min
      gravar();
      convidar();
    }


    // ---------- a garrafa (na mesinha e na tela do jogo) ----------
    const garrafaSvg = (cls = '', gf) => Helpy.garrafaSvg(cls, gf);   // a garrafa escolhida no Vestiário
    /** Quanto tem na garrafa (0 a 1). */
    const nivelGarrafa = () => (eu.GARRAFA_ML - e.bebidoMl) / eu.GARRAFA_ML;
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
      botao.title = `Desafio da Água · ${litros(e.ml)} de ${litros(eu.META_ML)} hoje · ${litros(eu.GARRAFA_ML - e.bebidoMl)} na garrafa · ${medalha().nome}`;
    }
    function animarGarrafa() {
      botao?.classList.remove('glub'); void botao?.offsetWidth; botao?.classList.add('glub');
      const g = tela?.querySelector('.ag-bwrap');
      g?.classList.remove('glub'); void g?.offsetWidth; g?.classList.add('glub');
    }

    const humorGarrafa = (n) => (n <= 0 ? 'triste' : e.metaHoje ? 'feliz' : n < 0.35 ? 'sede' : 'ok');
    /** A garrafa grande do palco: a do Vestiário (ou a que você está provando) com o rostinho. */
    const garrafaComCara = (cls, gf, humor) => Helpy.garrafaSvg(cls, gf, { humor });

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
        .map((p) => ({ ...p, xp: Number(p.agua.xp) || 0, sequencia: Number(p.agua.sequencia) || 0, eu: false }));
      const euMesmo = window.Sessao?.usuario?.() || { id: meuId, nome: nome || 'Você', perfil: 'usuario' };
      lista.push({ ...euMesmo, helpy: { ...Helpy.perfil(), nome: euMesmo.helpy?.nome || '', visual: Helpy.visualAtual(), skin: Helpy.skinAtual() }, xp: e.pontosSemana, sequencia: e.sequencia, eu: true });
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
    let lojaSel = null;             // a garrafa em destaque na vitrine da loja
    let palcoGf = null;             // a garrafa desenhada no palco agora
    let rodada = null;              // o que você bebeu/devolveu desde que começou a rolar
    let timerRodada = null;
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
      aba = 'garrafa'; palcoGf = null; lojaSel = null;
      montarEsqueleto();
      tela.addEventListener('click', aoClicar);
      tela.addEventListener('change', aoMudar);
      tela.addEventListener('keydown', (ev) => {   // os cartões da loja (role=button): Enter e Espaço também escolhem
        const c = ev.target.closest?.('.gloja-card[role="button"]');
        if (c && ev.target === c && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); c.click(); }
      });
      document.addEventListener('keydown', aoTeclar);
      window.addEventListener('mutility:nuvem', aoMudarNuvem);
      pintarTela();
      carregarRanking();
      relogio = setInterval(() => { pintarRelogios(); carregarRanking(); }, 30000);
      tela.querySelector('[data-agua-voltar]')?.focus({ preventScroll: true });
    }
    function fecharTela() {
      if (!tela) return;
      if (timerRodada) { clearTimeout(timerRodada); fimRodada(); }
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
        <nav class="ag-nav" aria-label="Telas do Desafio da Água">
          <div class="ag-marca">${AG_LOGO}</div>
          ${ABAS.map((a) => `<button type="button" class="btn ag-navbtn" data-agua-aba="${a.id}" aria-label="${a.rotulo}">${agIco(a.ic)}<span>${a.rotulo}</span></button>`).join('')}
          <button type="button" class="btn ag-navbtn ag-nav-voltar key--red" data-agua-voltar title="Voltar para a mesa (Esc)">${agIco('esq')}<span>Voltar</span></button>
        </nav>
        <header class="ag-topo">
          <div class="ag-oi"><b>${oi}, ${escN(nome || 'você')}!</b><small>Hoje é ${DIAS_NOME[new Date().getDay()]} · a temporada acaba em <span data-agua-fim>${fimDaSemana()}</span></small></div>
          <button type="button" class="ag-moedas" data-agua-aba="loja" title="${Helpy.MOEDA}">${Helpy.iconePontos('ag-moeda')}<span><b data-k="pontos">0</b><small>${Helpy.MOEDA}</small></span></button>
          <div class="ag-perfil-box">
            <button type="button" class="ag-perfil" data-agua-perfil aria-haspopup="true" aria-expanded="false" title="Seu perfil">
              <span class="ag-foto" data-k="foto"></span>
              <span class="ag-perfil-txt"><b>Nível <span data-k="nivel">1</span></b><small data-k="xpTxt"></small></span>
            </button>
            <div class="ag-perfil-menu" data-k="perfilMenu" hidden></div>
          </div>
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
                <div class="ag-bwrap" data-k="bwrap" tabindex="0" role="slider" aria-label="Água na garrafa, em ml (role o scroll ou use as setas)" aria-valuemin="0" aria-valuemax="${eu.GARRAFA_ML}">
                  <div class="ag-flutuante"><div class="ag-garrafa" data-k="garrafa"></div></div>
                  <div class="ag-regua"><i data-k="regua"><span data-k="reguaTxt"></span></i></div>
                  <div class="ag-sombra" aria-hidden="true"></div>
                </div>
              </div>
              <div class="ag-col ag-col-dir">
                <div class="ag-card ag-goles-card">
                  <div class="ag-goles-topo"><span>Bebido desta garrafa</span><b data-k="golesTxt"></b></div>
                  <div class="ag-medidor" data-k="goles"></div>
                </div>
                <button type="button" class="btn ag-encher" data-agua-encher data-k="encher">${agIco('encher')} Encher a garrafa</button>
                <button type="button" class="btn ag-trocar" data-agua-vestiario data-k="trocar"></button>
              </div>
            </div>
          </section>
          ${ABAS.slice(1).map((a) => `<section class="ag-aba" data-tela="${a.id}"></section>`).join('')}
        </main>
        <div class="ag-folha" data-k="folha" hidden><div class="ag-folha-fundo" data-agua-fechar-folha></div><div class="ag-folha-card" data-k="folhaCard"></div></div>`;
      ligarAjuste(k('bwrap'));
    }

    // ---------- o SCROLL do mouse: desceu a água = bebeu (ganha XP) · subiu = devolveu (o XP volta) ----------
    function ligarAjuste(wrap) {
      const palco = wrap.closest('.ag-palco') || wrap;
      let acumulado = 0;
      palco.addEventListener('wheel', (ev) => {
        ev.preventDefault();
        // rodinha do mouse: 1 clique = 1 passo · touchpad: vai somando até dar um passo
        const dy = ev.deltaMode === 1 ? ev.deltaY * 33 : ev.deltaMode === 2 ? ev.deltaY * 400 : ev.deltaY;
        if (Math.abs(dy) >= 50) { acumulado = 0; ajustar(dy > 0 ? -1 : 1); return; }
        acumulado += dy;
        if (Math.abs(acumulado) >= 50) { ajustar(acumulado > 0 ? -1 : 1); acumulado = 0; }
      }, { passive: false });
      let arrasto = null;
      wrap.addEventListener('pointerdown', (ev) => { arrasto = { y: ev.clientY }; wrap.setPointerCapture(ev.pointerId); wrap.classList.add('ajustando'); });
      wrap.addEventListener('pointermove', (ev) => {
        if (!arrasto) return;
        const passo = (wrap.clientHeight * 0.64) / (eu.GARRAFA_ML / eu.PASSO_ML);
        const dy = arrasto.y - ev.clientY;
        if (Math.abs(dy) >= passo) { ajustar(dy > 0 ? 1 : -1); arrasto.y = ev.clientY; }
      });
      const fim = () => { arrasto = null; if (!timerRodada) wrap.classList.remove('ajustando'); };
      wrap.addEventListener('pointerup', fim); wrap.addEventListener('pointercancel', fim);
      wrap.addEventListener('keydown', (ev) => {
        if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') { ev.preventDefault(); ajustar(ev.key === 'ArrowUp' ? 1 : -1); }
      });
    }
    /** Um passo de 25 ml: -1 = a água desce (bebeu) · +1 = a água sobe (devolveu). Vale na hora. */
    function ajustar(passo) {
      e = ler();
      const alvo = e.bebidoMl - passo * eu.PASSO_ML;
      if (alvo > eu.GARRAFA_ML) {
        // garrafa vazia: o botão de encher chama atenção
        const b = k('encher'); b?.classList.remove('cutuca'); void b?.offsetWidth; b?.classList.add('cutuca');
        return;
      }
      if (alvo < 0) return;
      if (!rodada) rodada = { ml: 0, metaAntes: e.metaHoje };
      rodada.ml += mudarBebido(alvo);
      k('bwrap')?.classList.add('ajustando');
      clearTimeout(timerRodada);
      timerRodada = setTimeout(fimRodada, 900);
    }
    /** Parou de rolar: o Helpy comenta o que você bebeu nessa rodada. */
    function fimRodada() {
      timerRodada = null;
      k('bwrap')?.classList.remove('ajustando');
      const r = rodada; rodada = null;
      if (r && r.ml > 0) comentar(r.metaAntes, r.ml);
    }

    function aoClicar(ev) {
      const alvo = (sel) => ev.target.closest(sel);
      const cel = alvo('.ag-cel');
      if (cel) { fecharCelebracao(cel); return; }
      // o menu do perfil fecha ao clicar fora dele
      if (!alvo('.ag-perfil-box')) abrirPerfil(false);
      if (alvo('[data-agua-perfil]')) { abrirPerfil(); return; }
      if (alvo('[data-agua-voltar]')) { fecharTela(); return; }
      if (alvo('[data-agua-fechar-folha]')) { fecharFolha(); return; }
      const ir = alvo('[data-agua-aba]');
      if (ir) { abrirPerfil(false); irPara(ir.dataset.aguaAba); return; }
      if (alvo('[data-agua-encher]')) { encher(); return; }
      const rs = alvo('[data-agua-resetar]');
      if (rs) { abrirPerfil(false); resetar(rs.dataset.aguaResetar); return; }
      if (alvo('[data-agua-vestiario]')) { irAoVestiario(); return; }
      const md = alvo('[data-agua-medalha]');
      if (md) { inspecionarMedalha(Number(md.dataset.aguaMedalha)); return; }
      const gf = alvo('[data-agua-gf]');
      if (gf) {
        const id = gf.dataset.aguaGf;
        const acao = alvo('[data-gf-acao]')?.dataset.gfAcao;
        if (acao === 'equipar') irAoVestiario(id);
        else if (acao === 'comprar') comprar(id);
        else if (acao !== 'nada' && lojaSel !== id) { lojaSel = id; pintarTela(); }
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

    /** Quanto falta para a temporada (o mês) acabar: "3d 4h". */
    function fimDaSemana() {
      const fim = new Date(`${e.semana}T00:00:00`); fim.setMonth(fim.getMonth() + 1);
      const ms = Math.max(0, fim - Date.now());
      const d = Math.floor(ms / 86400000); const h = Math.floor((ms % 86400000) / 3600000); const m = Math.floor((ms % 3600000) / 60000);
      return d ? `${d}d ${h}h` : h ? `${h}h ${m}min` : `${m}min`;
    }
    function pintarRelogios() {
      if (!tela) return;
      const fim = tela.querySelector('[data-agua-fim]');
      if (fim) fim.textContent = fimDaSemana();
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
      if (aba === 'loja') { const p = sec.querySelector('.ag-vitrine-palco'); if (p) inclinar(p, 14); }
      sec.scrollTop = rolagem;
    }
    let pontosAntes = null;
    function pintarTopo() {
      const nv = eu.nivelJogador(e.pontos); const a = eu.xpDoNivel(nv); const b = eu.xpDoNivel(nv + 1);
      const pct = Math.max(0, Math.min(1, (e.pontos - a) / (b - a)));
      k('nivel').textContent = nv;
      k('xpTxt').textContent = `faltam ${num(b - e.pontos)} XP`;
      const foto = k('foto');
      foto.style.setProperty('--p', `${(pct * 100).toFixed(1)}%`);
      if (!foto.firstChild) {
        const u = window.Sessao?.usuario?.() || { nome, perfil: 'usuario' };
        foto.innerHTML = window.Avatar ? Avatar.html(u, 'ag-foto-av') : `<span class="ag-foto-av">${escN(primeiro(nome).charAt(0))}</span>`;
      }
      const moedas = Helpy.moedas();
      k('pontos').textContent = num(moedas);
      if (pontosAntes !== null && pontosAntes !== moedas) { const c = tela.querySelector('.ag-moedas'); c.classList.remove('pula'); void c.offsetWidth; c.classList.add('pula'); }
      pontosAntes = moedas;
      if (!k('perfilMenu').hidden) pintarPerfil();
    }
    /** O menu do perfil (clique na foto): nível, XP, MUTI Coins e os botões de resetar. */
    function pintarPerfil() {
      const nv = eu.nivelJogador(e.pontos); const a = eu.xpDoNivel(nv); const b = eu.xpDoNivel(nv + 1);
      const u = window.Sessao?.usuario?.() || { nome, perfil: 'usuario' };
      k('perfilMenu').innerHTML = `
        <div class="ag-pm-topo">${window.Avatar ? Avatar.html(u, 'ag-pm-av') : ''}<span><b>${escN(u.nome || nome || 'Você')}</b><small>Nível ${nv} · ${eu.tituloNivel(nv)}</small></span></div>
        <div class="ag-pm-xp"><span>${num(e.pontos - a)} / ${num(b - a)} XP</span><span>nível ${nv + 1}</span></div>
        <div class="ag-xpbarra"><i style="width:${(((e.pontos - a) / (b - a)) * 100).toFixed(1)}%"></i></div>
        <div class="ag-pm-linha"><span>${Helpy.iconePontos('mini')} ${Helpy.MOEDA}</span><b>${num(Helpy.moedas())}</b></div>
        <div class="ag-pm-linha"><span>${agIco('estrela')} XP de sempre</span><b>${num(e.pontos)}</b></div>
        <div class="ag-pm-acoes">
          <button type="button" class="btn btn-sm" data-agua-resetar="moedas">${Helpy.iconePontos('mini')} Resetar meus pontos</button>
          <button type="button" class="btn btn-sm key--red" data-agua-resetar="tudo">${ico('x')} Resetar meu jogo</button>
        </div>`;
    }
    function abrirPerfil(abrir) {
      const menu = k('perfilMenu');
      if (!menu) return;
      const vai = abrir === undefined ? menu.hidden : abrir;
      if (vai === !menu.hidden) return;
      if (vai) pintarPerfil();
      menu.hidden = !vai;
      tela.querySelector('[data-agua-perfil]')?.setAttribute('aria-expanded', String(vai));
    }
    /** Só o nível da garrafa (rápido: usado enquanto rola o scroll). */
    function pintarNivel() {
      const n = nivelGarrafa();
      const g = k('garrafa');
      if (!g) return;
      g.style.setProperty('--nivel', n.toFixed(3));
      const cara = g.querySelector('.gfm-cara');
      if (cara) cara.innerHTML = Helpy.caraGarrafa(humorGarrafa(n), palcoGf || garrafaVisual());
      const naGarrafa = eu.GARRAFA_ML - e.bebidoMl;
      k('regua').style.bottom = `${(n * 100).toFixed(1)}%`;
      k('reguaTxt').textContent = litros(naGarrafa);
      k('bwrap').setAttribute('aria-valuenow', naGarrafa);
    }

    function pintarCasa() {
      const n = nivelGarrafa();
      const gf = garrafaVisual();
      if (palcoGf !== gf) {
        k('garrafa').innerHTML = garrafaComCara('ag', gf, humorGarrafa(n)); palcoGf = gf;
        k('trocar').innerHTML = `<span class="ag-trocar-arte" style="--nivel:.65">${garrafaSvg('tr', gf)}</span><span>Trocar garrafa</span>${agIco('cabide')}`;
      }
      pintarNivel();
      const acabou = e.bebidoMl >= eu.GARRAFA_ML;
      // quanto já saiu desta garrafa (a régua de copinhos de 100 ml)
      const pctG = e.bebidoMl / eu.GARRAFA_ML;
      k('goles').innerHTML = `<div class="ag-medidor-barra"><i style="width:${(pctG * 100).toFixed(1)}%"></i>${Array.from({ length: eu.GARRAFA_ML / 100 - 1 }, (_, i) => `<span class="seg" style="left:${(((i + 1) * 100 / eu.GARRAFA_ML) * 100).toFixed(1)}%"></span>`).join('')}</div>
        <div class="ag-medidor-pe"><span>${agIco('gota')} ${litros(eu.GARRAFA_ML - e.bebidoMl)} na garrafa</span><span>${agIco('estrela')} ${num(xpAgua(e.ml))} XP hoje</span></div>`;
      k('golesTxt').textContent = `${litros(e.bebidoMl)} / ${litros(eu.GARRAFA_ML)}`;
      k('encher').disabled = !e.bebidoMl;
      k('encher').classList.toggle('balanca', acabou);
      // meta do dia
      const pct = Math.min(1, e.ml / eu.META_ML);
      const falta = eu.META_ML - e.ml;
      const partes = eu.META_ML / eu.GARRAFA_ML;
      k('meta').innerHTML = `
        <div class="ag-meta-topo"><span>${agIco('alvo')} Meta do dia</span>${e.sequencia > 1 ? `<span class="ag-fogo">${agIco('fogo')} ${e.sequencia} dias</span>` : ''}</div>
        <b class="ag-meta-grande">${litros(e.ml)}<small> / ${litros(eu.META_ML)}</small></b>
        <div class="ag-metabarra"><i class="${pct >= 1 ? 'feita' : ''}" style="width:calc(${(pct * 100).toFixed(1)}% - 6px)"></i>${Array.from({ length: partes - 1 }, (_, i) => `<span class="seg" style="left:${(((i + 1) / partes) * 100).toFixed(2)}%"></span>`).join('')}</div>
        <div class="ag-meta-pe">${falta > 0 ? `Faltam <b>${litros(falta)}</b>` : '<b>Meta batida!</b>'}</div>`;
      // os mini números
      k('mini').innerHTML = [
        { ic: 'gota', c: '#8fd6c8', v: litros(e.ml), l: 'bebidos hoje' },
        { ic: 'garrafa', c: '#9dd3e2', v: e.garrafasDia, l: s(e.garrafasDia, 'garrafa hoje', 'garrafas hoje') },
        { ic: 'fogo', c: '#f2b48a', v: e.sequencia, l: s(e.sequencia, 'dia seguido', 'dias seguidos') },
      ].map((x) => `<div style="--c:${x.c}"><span>${agIco(x.ic)}</span><b>${typeof x.v === 'number' ? num(x.v) : x.v}</b><small>${x.l}</small></div>`).join('');
      // medalha do mês
      const m = medalha();
      k('chip').innerHTML = `${eu.medalhaSvg(m.id, m.id === 'nenhuma' ? 'apagada' : '')}
        <span class="ag-chip-txt"><small>Medalha do mês</small><b>${m.id === 'nenhuma' ? 'Nenhuma ainda' : m.nome}</b>
        <span class="ag-mbarra" style="--c:${m.c[1]};--n:${m.prox ? m.prox.c[1] : m.c[1]}"><i style="width:${m.pct}%"></i></span>
        <em>${m.prox ? `faltam ${num(m.falta)} XP para ${m.prox.nome}` : 'rank máximo do mês!'}</em></span>${agIco('dir')}`;
    }

    const cabecalho = (icone, texto, pilula) => `<div class="ag-cab"><h2>${agIco(icone)}${texto}</h2>${pilula ? `<span class="ag-pilula">${pilula}</span>` : ''}</div>`;

    // ---------- PAINEL ----------
    function diasDaSemana() {
      const segunda = new Date(`${segundaTxt()}T00:00:00`);
      return DIAS.map((rotulo, i) => {
        const d = new Date(segunda); d.setDate(d.getDate() + i);
        const t = txt(d);
        return { rotulo, i, ml: t === e.dia ? e.ml : (e.historico[t] || 0), hoje: t === e.dia, futuro: t > e.dia, folga: i >= 5 && !e.fimDeSemana };
      });
    }
    function htmlPainel() {
      const metasSemana = diasDaSemana().filter((d) => d.ml >= eu.META_ML).length;
      const nv = eu.nivelJogador(e.pontos);
      const itens = [
        { ic: 'gota', c: '#8fd6c8', d: '#5fb7a2', v: litros(e.ml), l: 'Água hoje', x: `meta: ${litros(eu.META_ML)} por dia` },
        { ic: 'garrafa', c: '#9dd3e2', d: '#6fb2c6', v: e.garrafasDia, l: 'Garrafas hoje', x: `bônus até ${eu.XP_GARRAFAS_DIA} por dia` },
        { ic: 'copo', c: '#bca0df', d: '#9478be', v: e.garrafasTotal, l: 'Garrafas no total', x: 'desde o começo' },
        { ic: 'alvo', c: '#95c78e', d: '#5b9358', v: e.metasBatidas, l: 'Metas batidas', x: `${metasSemana} nesta semana` },
        { ic: 'fogo', c: '#f2b48a', d: '#d98566', v: e.sequencia, l: 'Dias seguidos', x: `recorde: ${Math.max(e.melhorSequencia || 0, e.sequencia)} ${s(Math.max(e.melhorSequencia || 0, e.sequencia), 'dia', 'dias')}` },
        { ic: 'estrela', c: '#eec064', d: '#c99a33', v: e.pontos, l: 'XP de sempre', x: `nível ${nv} · ${eu.tituloNivel(nv)}` },
      ];
      return `${cabecalho('painel', 'Painel de estatísticas')}
        <div class="ag-stats">${itens.map((it) => `<div class="ag-stat" style="--c:${it.c};--d:${it.d}"><div class="ag-stat-ico">${agIco(it.ic)}</div><b>${typeof it.v === 'number' ? num(it.v) : it.v}</b><small>${it.l}</small><em>${it.x}</em></div>`).join('')}</div>`;
    }

    // ---------- SEMANA ----------
    function htmlSemana() {
      const dias = diasDaSemana();
      const maximo = Math.max(eu.META_ML * 1.3, ...dias.map((d) => d.ml));
      const barras = dias.map((d) => {
        const cls = [d.folga && 'folga', d.hoje && 'hoje', d.ml >= eu.META_ML && 'bateu'].filter(Boolean).join(' ');
        return `<div class="ag-dia ${cls}" title="${d.rotulo}: ${litros(d.ml)}"><div class="ag-dia-v">${d.ml ? litros(d.ml) : d.futuro ? '' : '0'}</div>
          <div class="ag-dia-t">${d.folga && !d.ml ? '<span class="ag-folga">FOLGA</span>' : ''}<div class="ag-dia-b" style="height:calc(${((d.ml / maximo) * 100).toFixed(1)}% - ${d.ml ? 8 : 0}px)"></div></div>
          <div class="ag-dia-l">${d.rotulo}${d.ml >= eu.META_ML ? agIco('check') : ''}</div></div>`;
      }).join('');
      const uteis = dias.filter((d) => !d.folga && !d.futuro);
      const total = dias.reduce((a, d) => a + d.ml, 0);
      const media = uteis.length ? uteis.reduce((a, d) => a + d.ml, 0) / uteis.length : 0;
      const metas = dias.filter((d) => d.ml >= eu.META_ML).length;
      const melhor = dias.reduce((b, d) => (d.ml > b.ml ? d : b), dias[0]);
      const seg = new Date(`${segundaTxt()}T00:00:00`);
      const temporadas = e.semanas.slice(0, 4);
      return `${cabecalho('grafico', 'Desempenho da semana', `Semana de ${String(seg.getDate()).padStart(2, '0')}/${String(seg.getMonth() + 1).padStart(2, '0')}`)}
        <div class="ag-divide">
          <div class="ag-card ag-grafico"><div class="ag-semana">${barras}<div class="ag-linha-meta" style="bottom:calc(26px + (100% - 50px) * ${(eu.META_ML / maximo).toFixed(3)})"><span>META ${litros(eu.META_ML).toUpperCase()}</span></div></div></div>
          <div class="ag-lado">
            <div class="ag-soma">
              <div><small>Total da semana</small><b>${litros(total)}</b></div>
              <div><small>Média por dia útil</small><b>${litros(Math.round(media / 25) * 25)}</b></div>
              <div><small>Metas batidas</small><b>${metas} / ${e.fimDeSemana ? 7 : 5}</b></div>
              <div><small>Melhor dia</small><b>${melhor.ml ? melhor.rotulo : '–'}</b></div>
            </div>
            <label class="ag-chave"><span>Contar sábado e domingo</span><input type="checkbox" data-agua-fds ${e.fimDeSemana ? 'checked' : ''}><span class="ag-chave-ui"></span></label>
            ${temporadas.length ? `<div class="ag-card ag-temporadas"><h4>${agIco('calendario')} Temporadas anteriores</h4><ul>${temporadas.map((t) => {
              const d = new Date(`${t.semana}T00:00:00`);
              const rotulo = t.mes ? `${nomeMes(t.semana).charAt(0).toUpperCase()}${nomeMes(t.semana).slice(1)}` : `Semana de ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
              return `<li>${eu.medalhaSvg(t.medalha, 'mini')}<span>${rotulo}<small>${eu.medalha(t.medalha).nome}</small></span><b>${num(t.xp)} XP</b></li>`;
            }).join('')}</ul></div>` : ''}
          </div>
        </div>`;
    }

    // ---------- MEDALHAS ----------
    function htmlMedalhas() {
      const m = medalha();
      return `${cabecalho('medalha', 'Medalhas do mês')}
        <div class="ag-divide medalhas">
          <div class="ag-card ag-mheroi" style="--c:${m.c[1]};--n:${m.prox ? m.prox.c[1] : m.c[1]}">
            <button type="button" class="ag-mgrande" data-agua-medalha="${m.numero}" title="Inspecionar">${eu.medalhaSvg(m.id, m.id === 'nenhuma' ? 'apagada' : '')}</button>
            <div class="ag-minfo"><small>MEDALHA ATUAL</small><h3>${m.id === 'nenhuma' ? 'Nenhuma ainda' : m.nome}</h3>
              <div class="t">${m.numero ? `Rank ${m.numero} de ${eu.MEDALHAS.length - 1} · ${AG_FORMAS[m.forma]}` : 'Beba água para ganhar a primeira'}</div>
              <div class="ag-mbarra"><i style="width:${m.pct}%"></i></div>
              <div class="ag-mfalta">${m.prox ? `Faltam <b>${num(m.falta)} XP</b> para ${m.prox.nome} <span class="ag-premio">+${agEst()} ${m.prox.estrelas}</span>` : '<b>Rank máximo!</b> Você é o Oceano do mês'}</div>
            </div>
          </div>
          <div>
            <div class="ag-mgrade">${eu.MEDALHAS.slice(1).map((md, j) => {
              const i = j + 1; const ganhou = m.numero >= i;
              return `<button type="button" class="ag-mslot ${ganhou ? '' : 'trancada'} ${m.numero === i ? 'atual' : ''}" data-agua-medalha="${i}" style="--c:${md.c[1]}" title="Inspecionar ${md.nome}">
                ${eu.medalhaSvg(md.id)}${ganhou ? '' : `<span class="ag-mcadeado">${agIco('cadeado')}</span>`}<span>${md.nome}</span><small>${num(md.de)} XP · ${agEst()} ${md.estrelas}</small></button>`;
            }).join('')}</div>
          </div>
        </div>`;
    }

    // ---------- RANKING ----------
    function htmlRanking() {
      const linhas = linhasRanking();
      const minha = linhas.find((p) => p.eu);
      const topo = Math.max(1, linhas[0]?.xp || 1);
      // o Helpy de cada pessoa, com a roupa, a cor e o nome que ela deu (sem nome: "Helpy BOT" e de quem é)
      const av = (p, cls = '') => {
        const h = p.helpy || {};
        const skin = h.skin || h.visual?.skin;
        return `<span class="ag-helpy skin-mini ${cls}" data-genero-fixo title="${escN(p.nome || '')}">${Helpy.avatar('feliz', {
          genero: h.genero === 'f' ? 'f' : 'm', cor: h.cor || '', skin: Helpy.SKINS.some((x) => x.id === skin) ? skin : 'padrao', modelo: Helpy.visualValido(h.visual || {}),
        })}</span>`;
      };
      const nomeHelpy = (p) => escN(String(p.helpy?.nome || '').trim()) || `Helpy BOT <i class="ag-dono">· ${primeiro(p.nome)}</i>`;
      const podio = [1, 0, 2].filter((i) => linhas[i]).map((i) => {
        const p = linhas[i];
        return `<div class="ag-pod p${i + 1} ${p.eu ? 'eu' : ''}">
          ${i === 0 ? `<span class="ag-pod-coroa">${agIco('coroa')}</span>` : ''}${av(p, 'grande')}<b title="${escN(p.nome || '')}">${nomeHelpy(p)}</b><small>${num(p.xp)} XP</small>
          <div class="ag-pod-degrau">${i + 1}º</div></div>`;
      }).join('');
      const lista = linhas.slice(0, 10);
      if (minha && minha.pos > 10) lista.push(minha);
      const nota = !rankingCarregado ? 'Carregando o placar do setor…'
        : linhas.length < 2 ? 'Ninguém mais bebeu água esse mês… ainda! Bora sair na frente.'
        : minha.pos === 1 ? 'Você está em <b>1º lugar</b>! Segura essa posição.'
        : `Você está em <b>${minha.pos}º lugar</b>. Faltam <b>${num(linhas[minha.pos - 2].xp - minha.xp + 1)} XP</b> para passar ${nomeHelpy(linhas[minha.pos - 2])}.`;
      return `${cabecalho('trofeu', 'Ranking do mês', `${linhas.length} na disputa`)}
        <div class="ag-divide ranking">
          <div class="ag-card ag-podio-card"><div class="ag-podio">${podio}</div><div class="ag-rpe">${nota}</div></div>
          <ol class="ag-rank">${lista.map((p) => `<li class="ag-linha ${p.eu ? 'eu' : ''} ${p.pos <= 3 ? `top${p.pos}` : ''}">
            <div class="ag-pos">${p.pos === 1 ? agIco('coroa') : p.pos}</div>${av(p)}
            <div class="ag-rnome-box"><div class="ag-rnome">${nomeHelpy(p)}${p.eu ? '<em>VOCÊ</em>' : ''}${p.sequencia > 1 ? ` <span class="ag-rfogo">${agIco('fogo')} ${p.sequencia}</span>` : ''}</div><div class="ag-rbarra"><i style="width:${((p.xp / topo) * 100).toFixed(1)}%"></i></div></div>
            <div class="ag-rmedalha" title="${p.medalha.nome}">${p.medalha.id === 'nenhuma' ? '' : eu.medalhaSvg(p.medalha.id)}</div>
            <div class="ag-rxp">${num(p.xp)}<small>XP</small></div></li>`).join('')}</ol>
        </div>`;
    }

    // ---------- LOJA (as garrafas: as exclusivas são compradas com as MUTI Coins) ----------
    function htmlLoja() {
      const usando = garrafaVisual();
      if (!lojaSel || !Helpy.garrafa(lojaSel)) lojaSel = usando;
      const g = Helpy.garrafa(lojaSel);
      const r = AG_RARIDADE(g);
      const tem = Helpy.garrafaLiberada(g.id);
      return `${cabecalho('loja', 'Loja de garrafas')}
        <div class="ag-loja">
          <aside class="ag-vitrine" style="--r:${r.cor}" data-agua-gf="${g.id}">
            <div class="ag-vitrine-palco"><div class="ag-raios"></div><div class="ag-inclina" style="--nivel:.72">${garrafaComCara('vt', g.id, 'feliz')}</div><div class="ag-vitrine-chao"></div></div>
            <span class="gloja-rar">${r.nome}</span>
            <h3>${escN(g.nome)}</h3>
            <p class="ag-lore">${AG_GARRAFA_TXT[g.id] || ''}</p>
            <div class="ag-vitrine-acao">${Helpy.botaoGarrafa(g, { usando: usando === g.id, tem })}</div>
          </aside>
          <div class="gloja-grade ag-loja-grade">${Helpy.GARRAFAS.map((gg) => Helpy.cartaoGarrafa(gg, {
            usando: usando === gg.id, escolhida: lojaSel === gg.id, cls: 'lj',
            attrs: `data-agua-gf="${gg.id}" role="button" tabindex="0" aria-label="Ver ${escN(gg.nome)}"`,
            acoes: Helpy.botaoGarrafa(gg, { usando: usando === gg.id }),
          })).join('')}</div>
        </div>`;
    }
    /** Comprar uma garrafa com as MUTI Coins (confirma antes; o gasto vai no crachá). */
    function comprar(id) {
      e = ler();
      const g = Helpy.garrafa(id);
      if (!g?.preco || e.garrafas.includes(id)) return;
      const saldo = Helpy.moedas();
      lojaSel = id; pintarTela();
      if (saldo < g.preco) {
        helpy.dizer(`A <strong>${escN(g.nome)}</strong> custa <strong>${Helpy.iconePontos('mini')} ${num(g.preco)}</strong> e você tem <strong>${num(saldo)}</strong>. Faltam <strong>${num(g.preco - saldo)} ${Helpy.MOEDA}</strong>! Bora subir de medalha 💪💧`, { humor: 'piscando' });
        return;
      }
      const d = document.createElement('dialog');
      d.className = 'modal modal-pergunta';
      d.innerHTML = `
        <div class="modal-conteudo">
          <span class="pergunta-ico ag-compra-arte" style="--nivel:.7">${Helpy.garrafaSvg('cp', id)}</span>
          <h2>Comprar a ${escN(g.nome)}?</h2>
          <p>Custa <b>${Helpy.iconePontos('mini')} ${num(g.preco)} ${Helpy.MOEDA}</b>. Você fica com <b>${num(saldo - g.preco)}</b>.</p>
          <div class="modal-acoes">
            <button type="button" class="btn" data-resposta="nao">Cancelar</button>
            <button type="button" class="btn btn-primary ag-comprar-sim" data-resposta="sim">${Helpy.iconePontos('mini')} Comprar</button>
          </div>
        </div>`;
      const fim = () => { d.close(); d.remove(); };
      d.addEventListener('cancel', (ev) => { ev.preventDefault(); fim(); });
      d.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-resposta]');
        if (!b) return;
        fim();
        if (b.dataset.resposta !== 'sim') return;
        e = ler();
        if (e.garrafas.includes(id) || Helpy.moedas() < g.preco) return;
        // o saldo é o ganho menos o gasto: o gasto parte do maior (deste computador ou do crachá)
        e.gastos = Helpy.gastos() + g.preco;
        e.garrafas.push(id);
        Sessao.atualizarUsuario?.({ agua: { ...(Sessao.usuario?.()?.agua || {}), gastos: e.gastos, garrafas: [...e.garrafas] } });
        salvar();
        Helpy.som?.('ok');
        celebrar({ chamada: 'GARRAFA NOVA', titulo: g.nome, arte: garrafaComCara('cb', id, 'feliz'), cor: AG_RARIDADE(g).cor, sub: `-${num(g.preco)} ${Helpy.MOEDA}` });
        helpy.dizer(`Garrafa nova na coleção: <strong>${escN(g.nome)}</strong>! 🛍️💧 Equipa ela no Vestiário pra eu usar na mesinha 😄`, { humor: 'comemorando', atraso: 300 });
      });
      document.body.appendChild(d);
      d.showModal();
    }
    /** Trocar de garrafa é no Vestiário: fecha o jogo e abre o Vestiário na aba das garrafas. */
    function irAoVestiario(id = '') {
      if (typeof window.Escritorio?.abrirVestiario !== 'function') {
        window.Efeitos?.toast('Para trocar de garrafa, abra o <b>Vestiário</b> na sua mesa', { icone: ico('olho'), duracao: 2600 });
        return;
      }
      fecharFolha();
      fecharTela();
      window.Escritorio.abrirVestiario({ aba: 'garrafa', garrafa: id });
    }

    // ---------- a FOLHA (inspecionar medalha) ----------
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
    function inspecionarMedalha(i) {
      i = Math.max(0, Math.min(eu.MEDALHAS.length - 1, Number(i) || 0));
      if (i === 0) {
        // ainda sem medalha no mês: mostra o "vazio" e quanto falta pra primeira (não a Copinho como se já tivesse)
        const zero = eu.MEDALHAS[0]; const prim = eu.MEDALHAS[1];
        if (e.pontosSemana >= prim.de) { inspecionarMedalha(medalha().numero); return; }
        const card0 = abrirFolha(`<button type="button" class="btn key--icon ag-x" data-agua-fechar-folha aria-label="Fechar">${agIco('fechar')}</button>
          <div class="ag-ipalco trancada" style="--c:${zero.c[1]}"><div class="ag-raios"></div><div class="ag-inclina medalha">${eu.medalhaSvg('nenhuma', 'apagada')}</div></div>
          <div class="ag-iinfo" style="--c:${prim.c[1]}"><span class="ag-etq" style="color:${zero.c[2]}">RANK 0 / ${eu.MEDALHAS.length - 1} · SEM MEDALHA</span><h3>Nenhuma ainda</h3><p class="ag-lore">${zero.lore}</p>
            <dl class="ag-specs"><div><dt>Próxima</dt><dd>${prim.nome}</dd></div><div><dt>Seu XP</dt><dd>${num(e.pontosSemana)} XP</dd></div>
              <div><dt>Situação</dt><dd class="ruim">Faltam ${num(prim.de - e.pontosSemana)} XP</dd></div><div><dt>Prêmio da ${prim.nome}</dt><dd>${agEst()} ${prim.estrelas}</dd></div></dl>
            <div class="ag-ibarra"><i style="width:${Math.min(100, (e.pontosSemana / prim.de) * 100).toFixed(1)}%"></i></div></div>`);
        inclinar(card0.querySelector('.ag-ipalco'), 22);
        return;
      }
      const md = eu.MEDALHAS[i]; const ganhou = e.pontosSemana >= md.de;
      const card = abrirFolha(`<button type="button" class="btn key--icon ag-x" data-agua-fechar-folha aria-label="Fechar">${agIco('fechar')}</button>
        <div class="ag-ipalco ${ganhou ? '' : 'trancada'}" style="--c:${md.c[1]}"><div class="ag-raios"></div><div class="ag-inclina medalha">${eu.medalhaSvg(md.id)}</div>
          ${ganhou ? '' : `<span class="ag-icadeado">${agIco('cadeado')} Ainda não conquistada</span>`}</div>
        <div class="ag-iinfo" style="--c:${md.c[1]}"><span class="ag-etq" style="color:${md.tinta || md.c[md.c.length - 1]}">RANK ${i} / ${eu.MEDALHAS.length - 1} · ${AG_FORMAS[md.forma].toUpperCase()}</span><h3>${md.nome}</h3><p class="ag-lore">${md.lore}</p>
          <dl class="ag-specs"><div><dt>Requisito</dt><dd>${num(md.de)} XP no mês</dd></div><div><dt>Seu XP</dt><dd>${num(e.pontosSemana)} XP</dd></div>
            <div><dt>Situação</dt><dd class="${ganhou ? 'ok' : 'ruim'}">${ganhou ? 'Conquistada' : `Faltam ${num(md.de - e.pontosSemana)} XP`}</dd></div><div><dt>Prêmio</dt><dd>${agEst()} ${md.estrelas}</dd></div></dl>
          <div class="ag-ibarra"><i style="width:${Math.min(100, (e.pontosSemana / md.de) * 100).toFixed(1)}%"></i></div></div>`);
      inclinar(card.querySelector('.ag-ipalco'), 22);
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

    /**
     * Resetar, depois de confirmar: 'moedas' zera só as MUTI Coins (as garrafas compradas ficam);
     * 'tudo' zera o jogo inteiro (XP, medalhas, MUTI Coins, garrafas compradas, metas e histórico).
     */
    function resetar(modo = 'tudo') {
      const soMoedas = modo === 'moedas';
      const d = document.createElement('dialog');
      d.className = 'modal modal-pergunta';
      d.innerHTML = `
        <div class="modal-conteudo">
          <span class="pergunta-ico">${soMoedas ? Helpy.iconePontos() : ico('gota')}</span>
          <h2>${soMoedas ? `Resetar as suas ${Helpy.MOEDA}?` : 'Resetar o Desafio da Água?'}</h2>
          <p>${soMoedas
            ? `As suas <b>${num(Helpy.moedas())} ${Helpy.MOEDA}</b> voltam a zero. As garrafas que você já comprou continuam suas. Não dá para desfazer.`
            : `O XP, as medalhas, as <b>${num(Helpy.moedas())} ${Helpy.MOEDA}</b>, as garrafas compradas, as metas e o histórico voltam a zero. Não dá para desfazer.`}</p>
          <div class="modal-acoes">
            <button type="button" class="btn" data-resposta="nao">Cancelar</button>
            <button type="button" class="btn key--red" data-resposta="sim">${soMoedas ? 'Resetar meus pontos' : 'Resetar meu jogo'}</button>
          </div>
        </div>`;
      const fim = () => { d.close(); d.remove(); };
      d.addEventListener('cancel', (ev) => { ev.preventDefault(); fim(); });
      d.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-resposta]');
        if (!b) return;
        fim();
        if (b.dataset.resposta !== 'sim') return;
        e = ler();
        if (soMoedas) { e.estrelas = 0; e.gastos = 0; } else e = { ...novo(), pediuEncher: true, ajustesFeitos: e.ajustesFeitos || [] };
        // o crachá também zera (senão os pontos voltariam do banco online)
        const antes = Sessao.usuario?.()?.agua || {};
        Sessao.atualizarUsuario?.({ agua: soMoedas ? { ...antes, estrelas: 0, gastos: 0 }
          : { semana: e.semana, xp: 0, total: 0, medalha: 'nenhuma', estrelas: 0, gastos: 0, garrafas: [], goles: 0, sequencia: 0, feitos: e.ajustesFeitos || [] } });
        salvar();
        Helpy.usarGarrafa?.(Helpy.visualAtual?.().garrafa);
        palcoGf = null; lojaSel = null; pintarTela();
        window.Efeitos?.toast(soMoedas ? `${Helpy.MOEDA} zeradas.` : 'Desafio da Água zerado. Bora começar de novo!', { icone: ico('gota') });
        if (soMoedas) { helpy.dizer(`Zerei as suas ${Helpy.MOEDA}! 🧹 As garrafas que você comprou continuam suas 😉`, { humor: 'piscando', atraso: 200 }); return; }
        helpy.dizer('Zerei tudo! 🧹💧 Bora começar a temporada do zero? 😄', {
          humor: 'piscando', atraso: 200,
          acoes: [
            { rotulo: 'Bora!', fn: () => helpy.dizer('Essa é a atitude! Primeiro gole valendo 💧🏁', { humor: 'comemorando', atraso: 150 }) },
            { rotulo: 'Mais tarde', fn: () => helpy.dizer('Beleza! Quando quiser é só voltar aqui 😉', { humor: 'feliz', atraso: 150 }) },
          ],
        });
      });
      document.body.appendChild(d);
      d.showModal();
    }

    // quem já jogava antes do remodelado ganha na hora os pontos ⭐ das medalhas desta semana
    if (e.nivelPago < medalha().numero) { conferirMedalha({ falar: false }); gravar(); }
    // o administrador deu/tirou XP ou MC (ou zerou): aplica agora e quando o crachá atualizar
    if (aplicarAjustes()) gravar();
    window.addEventListener('mutility:agua-admin', () => { if (aplicarAjustes()) { salvar(); Helpy.usarGarrafa?.(Helpy.visualAtual?.().garrafa); } });
    montarGarrafa();
    publicar();
    return {
      vigiar, abrirPainel: abrirTela, abrirTela, fecharTela, encher, mudarBebido, estado: () => ler(),
      /** Para a Página inicial: como está o dia. */
      resumo: () => { e = ler(); const m = medalha(); return { ml: e.ml, agua: litros(e.ml), meta: litros(eu.META_ML), metaHoje: e.metaHoje, medalha: m.id === 'nenhuma' ? 'Sem medalha' : m.nome, xp: e.pontosSemana, pontos: Helpy.moedas() }; },
    };
  },
};

window.DesafioAgua = DesafioAgua;
