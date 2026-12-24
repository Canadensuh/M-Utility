/* =========================================================
   helpy.js — o mascote Helpy e efeitos compartilhados
   - Helpy: avatar animado + balões de fala com ações pré-prontas
     (não é um chat livre: só opções pensadas antes).
   - Efeitos: toast, confete e contador animado.
   ========================================================= */

class Helpy {
  /**
   * O Helpy de cada pessoa (Crachás · salvarHelpy): nome no lugar de "Helpy BOT" e gênero (m | f).
   * Vem da sessão de quem está logado; sem login (site, tela de login) é o Helpy BOT de sempre.
   */
  static perfil() {
    const p = window.Sessao?.usuario?.()?.helpy || {};
    return {
      nome: String(p.nome || '').trim() || 'Helpy BOT',
      genero: p.genero === 'f' ? 'f' : 'm',
      cor: Helpy.CORES.some((c) => c.id === p.cor) ? p.cor : 'mostarda',
      visual: p.visual && typeof p.visual === 'object' ? p.visual : {},
    };
  }

  /**
   * MODELO do Helpy (Vestiário · aba Modelo): as partes do corpo.
   * Cada escolha vira uma classe no .helpy-avatar (m-cab-quadrada, m-olho-led…) e o CSS mostra a peça certa.
   * O primeiro de cada lista é o de sempre.
   */
  static MODELOS = {
    cabeca: { titulo: 'Cabeça', itens: [
      { id: 'redonda', nome: 'Clássica' }, { id: 'quadrada', nome: 'Quadrada' }, { id: 'bolha', nome: 'Bolha' },
      { id: 'tv', nome: 'TV antiga' }, { id: 'retro', nome: 'Retrô' },
      { id: 'gato', nome: 'Gatinho', novo: true }, { id: 'blindada', nome: 'Blindada', novo: true }, { id: 'cupula', nome: 'Cúpula', novo: true },
    ] },
    olhos: { titulo: 'Olhos', itens: [
      { id: 'redondos', nome: 'Clássicos' }, { id: 'led', nome: 'LED' }, { id: 'grandes', nome: 'Fofos' }, { id: 'felizes', nome: 'Felizes' },
      { id: 'estrela', nome: 'Estrela' }, { id: 'coracao', nome: 'Coração' }, { id: 'ciclope', nome: 'Visor único' }, { id: 'pixel', nome: 'Pixel' },
    ] },
    antena: { titulo: 'Antena', itens: [
      { id: 'classica', nome: 'Clássica' }, { id: 'dupla', nome: 'Dupla' }, { id: 'raio', nome: 'Raio' },
      { id: 'helice', nome: 'Hélice' }, { id: 'mola', nome: 'Mola' },
      { id: 'coracao', nome: 'Coração', novo: true }, { id: 'flor', nome: 'Florzinha', novo: true }, { id: 'nenhuma', nome: 'Sem antena' },
    ] },
    boca: { titulo: 'Boca', itens: [
      { id: 'sorriso', nome: 'Sorriso' }, { id: 'dentinho', nome: 'Dentinho' }, { id: 'bigode', nome: 'Bigode' },
      { id: 'lingua', nome: 'Linguinha' }, { id: 'vampiro', nome: 'Vampiro' },
      { id: 'batom', nome: 'Batom', novo: true }, { id: 'barbicha', nome: 'Barbicha', novo: true }, { id: 'grade', nome: 'Grade robô', novo: true },
    ] },
    orelhas: { titulo: 'Orelhas', itens: [
      { id: 'classicas', nome: 'Clássicas' }, { id: 'fones', nome: 'Fones' }, { id: 'parafusos', nome: 'Parafusos' },
      { id: 'radar', nome: 'Radar', novo: true }, { id: 'luzes', nome: 'Pisca-pisca', novo: true }, { id: 'asas', nome: 'Asinhas', novo: true },
      { id: 'engrenagem', nome: 'Engrenagens', novo: true }, { id: 'nenhuma', nome: 'Sem orelhas' },
    ] },
    // CHAPÉUS (aba própria no Vestiário): os das skins antigas + 12 novos. As skins não têm mais nada na cabeça
    // (só a Total Express, que vem com o boné). Ids das skins = os mesmos ids (natal, junino…)
    chapeu: { titulo: 'Chapéus', itens: [
      { id: 'nenhum', nome: 'Sem chapéu' },
      { id: 'natal', nome: 'Gorro de Noel' }, { id: 'junino', nome: 'Chapéu de palha' }, { id: 'verao', nome: 'Óculos de sol' },
      { id: 'pirata', nome: 'Bandana pirata' }, { id: 'chef', nome: 'Chapéu de chef' }, { id: 'astro', nome: 'Capacete espacial' },
      { id: 'mago', nome: 'Chapéu de mago' }, { id: 'ninja', nome: 'Faixa ninja' }, { id: 'rei', nome: 'Coroa' },
      { id: 'cientista', nome: 'Óculos de laboratório' }, { id: 'policial', nome: 'Quepe' },
      { id: 'cartola', nome: 'Cartola', novo: true }, { id: 'bone', nome: 'Boné', novo: true }, { id: 'cowboy', nome: 'Cowboy', novo: true },
      { id: 'obra', nome: 'Capacete de obra', novo: true }, { id: 'festa', nome: 'Chapéu de festa', novo: true }, { id: 'touca', nome: 'Touca de lã', novo: true },
      { id: 'boina', nome: 'Boina', novo: true }, { id: 'formatura', nome: 'Formatura', novo: true }, { id: 'viking', nome: 'Viking', novo: true },
      { id: 'coelho', nome: 'Orelhas de coelho', novo: true }, { id: 'marinheiro', nome: 'Marinheiro', novo: true }, { id: 'flores', nome: 'Coroa de flores', novo: true },
    ] },
  };
  static PARTES = ['cabeca', 'olhos', 'antena', 'boca', 'orelhas', 'chapeu'];
  /** Prefixo da classe de cada parte (m-cab-…, m-olho-…). */
  static PREFIXO_PARTE = { cabeca: 'cab', olhos: 'olho', antena: 'ant', boca: 'boca', orelhas: 'orel', chapeu: 'ch' };

  /**
   * GARRAFAS da mesinha (Vestiário · aba Garrafa). As cores ficam no CSS ([data-gf="…"]);
   * os enfeites (faixa, estrelas, flores…) são peças do SVG que só aparecem na garrafa certa.
   */
  static GARRAFAS = [
    // livres para todo mundo
    { id: 'classica', nome: 'Clássica' },
    { id: 'esportiva', nome: 'Esportiva' },
    { id: 'total', nome: 'Total Express', novo: true },
    // EXCLUSIVAS: liberadas com os PONTOS do Desafio da Água (cada medalha nova da semana dá pontos;
    // uma semana perfeita, até o Oceano, dá 210). 15/12/2026: preços mais altos, pra dar mais trabalho.
    { id: 'termica', nome: 'Térmica', preco: 60 },
    { id: 'folha', nome: 'Natureza', preco: 120 },
    { id: 'floral', nome: 'Floral', preco: 200 },
    { id: 'melancia', nome: 'Melancia', preco: 280 },
    { id: 'arcoiris', nome: 'Arco-íris', preco: 380 },
    { id: 'oceano', nome: 'Oceano', preco: 500, novo: true },
    { id: 'galaxia', nome: 'Galáxia', preco: 650 },
    { id: 'neon', nome: 'Neon', preco: 800, novo: true },
    { id: 'dourada', nome: 'Dourada', preco: 1000 },
    { id: 'diamante', nome: 'Diamante', preco: 1300, novo: true },
  ];
  /** Raridade da garrafa (pelo preço em pontos): a mesma no Desafio da Água e no Vestiário. */
  static raridadeGarrafa(g) {
    return !g?.preco ? { id: 'comum', nome: 'COMUM', cor: '#a9b8ad' }
      : g.preco <= 120 ? { id: 'rara', nome: 'RARA', cor: '#7cc4d8' }
      : g.preco <= 380 ? { id: 'epica', nome: 'ÉPICA', cor: '#bca0df' }
      : g.preco <= 800 ? { id: 'lendaria', nome: 'LENDÁRIA', cor: '#eec064' }
      : { id: 'mitica', nome: 'MÍTICA', cor: '#ef9fbd' };
  }
  /** As MUTI Coins: o nome da moeda do Desafio da Água (compram as garrafas da loja). */
  static MOEDA = 'MC';
  /** O M do M-Utility (traço), para a moeda. Caixa: 0 0 16 13. */
  static _M_LOGO = 'M1.85 10.1V4.3a3 3 0 0 1 6 0v3.55M7.85 4.3a3 3 0 0 1 6 0v5.4M3.7 7.85V4.3a1.15 1.15 0 0 1 2.3 0v4.65M9.75 8.95V4.3a1.15 1.15 0 0 1 2.3 0v3.55';
  /** A moedinha dourada com o M do M-Utility (igual no jogo, no Vestiário e nas falas). */
  static iconePontos(cls = '') {
    const u = `mc${(Helpy._nMoeda = (Helpy._nMoeda || 0) + 1)}`;
    return `<span class="pontos-ico ${cls}" aria-hidden="true"><svg viewBox="0 0 32 32">
      <defs><linearGradient id="${u}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF1A8"/><stop offset=".45" stop-color="#F4C842"/><stop offset="1" stop-color="#C98E14"/></linearGradient>
      <linearGradient id="${u}b" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FFE68A"/><stop offset="1" stop-color="#E0A92A"/></linearGradient></defs>
      <circle cx="16" cy="17.2" r="14.2" fill="#9A6A0C"/>
      <circle cx="16" cy="15.6" r="14.2" fill="url(#${u}a)" stroke="#7A5208" stroke-width="1.2"/>
      <circle cx="16" cy="15.6" r="10.8" fill="url(#${u}b)" stroke="#B9850F" stroke-width="1.1"/>
      <g transform="translate(6.6 8.0) scale(1.17)" fill="none" stroke-linecap="round"><path d="${Helpy._M_LOGO}" stroke="#FFF6C8" stroke-width="1.55" transform="translate(-.25 -.25)" opacity=".75"/><path d="${Helpy._M_LOGO}" stroke="#8A5A06" stroke-width="1.45"/>
        <g fill="#FFE68A" stroke="#8A5A06" stroke-width="1"><circle cx="1.9" cy="10.85" r=".78"/><circle cx="5.95" cy="9.7" r=".78"/><circle cx="9.75" cy="9.7" r=".78"/><circle cx="13.85" cy="10.45" r=".78"/></g></g>
      <path d="M7.5 9.5a10.5 10.5 0 0 1 6-4.8" fill="none" stroke="#FFFBE0" stroke-width="1.6" stroke-linecap="round" opacity=".85"/>
    </svg></span>`;
  }
  /**
   * O cartão de uma garrafa (o mesmo na Loja do Desafio da Água e no Vestiário):
   * raridade, a garrafa como ela é, o nome e o botão (acoes). attrs: atributos do cartão.
   */
  static cartaoGarrafa(g, { usando = false, escolhida = false, acoes = '', attrs = '', cls = 'gl' } = {}) {
    const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const r = Helpy.raridadeGarrafa(g);
    // equipada: a bolinha verde com o check no canto (igual aos outros cartões do Vestiário)
    const selo = usando ? '<span class="hloja-equipado" title="Equipada" aria-label="Equipada"><i class="ic ic-check" aria-hidden="true"></i></span>' : g.novo ? '<span class="gloja-sua novo">NOVA</span>' : '';
    return `<article class="gloja-card gloja-r-${r.id} ${usando ? 'usando' : ''} ${escolhida ? 'escolhida' : ''}" style="--r:${r.cor}" ${attrs}>
      <div class="gloja-topo"><span class="gloja-rar">${r.nome}</span>${selo}</div>
      <div class="gloja-arte" style="--nivel:.7">${Helpy.garrafaSvg(`${cls}${g.id}`, g.id)}</div>
      <h4>${esc(g.nome)}</h4>
      <div class="gloja-acoes">${acoes}</div>
    </article>`;
  }
  /** O botão do cartão: Equipado · Equipar · o preço (para comprar). */
  static botaoGarrafa(g, { usando = false, tem = Helpy.garrafaLiberada(g.id) } = {}) {
    if (usando) return '<button type="button" class="btn btn-sm ativo" data-gf-acao="nada" disabled>Equipado</button>';
    if (tem) return '<button type="button" class="btn btn-sm btn-primary" data-gf-acao="equipar">Equipar</button>';
    return `<button type="button" class="btn btn-sm gloja-comprar ${Helpy.moedas() < g.preco ? 'caro' : ''}" data-gf-acao="comprar" title="Comprar por ${g.preco} ${Helpy.MOEDA}">${Helpy.iconePontos('mini')} ${g.preco.toLocaleString('pt-BR')}</button>`;
  }
  /**
   * Pontos (⭐) do Desafio da Água de quem está logado: o maior entre os deste computador
   * e os do crachá (banco online). Nunca diminuem: são o total já ganho.
   */
  /** O jogo da água guardado neste computador (de quem está logado). */
  static _aguaLocal() {
    const id = window.Sessao?.usuario?.()?.id;
    try { return JSON.parse(localStorage.getItem(`mutility-agua-${id || 'anon'}`) || 'null') || {}; } catch { return {}; }
  }
  static estrelas() {
    return Math.max(Number(Helpy._aguaLocal().estrelas) || 0, Number(window.Sessao?.usuario?.()?.agua?.estrelas) || 0);
  }
  /** MUTI Coins já gastas na loja (o maior entre este computador e o crachá). */
  static gastos() {
    return Math.max(Number(Helpy._aguaLocal().gastos) || 0, Number(window.Sessao?.usuario?.()?.agua?.gastos) || 0);
  }
  /** O saldo de MUTI Coins: o que ganhou nas medalhas menos o que gastou na loja. */
  static moedas() { return Math.max(0, Helpy.estrelas() - Helpy.gastos()); }
  /**
   * As garrafas exclusivas que a pessoa já COMPROU (deste computador + do crachá).
   * Quem jogava antes da loja de compra fica com as que já tinha liberado.
   */
  static garrafasCompradas() {
    const local = Helpy._aguaLocal();
    const nuvem = window.Sessao?.usuario?.()?.agua?.garrafas;
    const ids = new Set(Array.isArray(local.garrafas) ? local.garrafas : []);
    if (!Array.isArray(local.garrafas) && !Array.isArray(nuvem)) {
      const pts = Helpy.estrelas();
      Helpy.GARRAFAS.forEach((g) => { if (g.preco && pts >= g.preco) ids.add(g.id); });
    }
    if (Array.isArray(nuvem)) nuvem.forEach((id) => ids.add(id));
    return [...ids].filter((id) => Helpy.garrafa(id));
  }
  static garrafa(id) { return Helpy.GARRAFAS.find((g) => g.id === id) || null; }
  /** A pessoa tem essa garrafa? (as sem preço são de todo mundo; as outras, só comprando) */
  static garrafaLiberada(id) {
    const g = Helpy.garrafa(id);
    return !!g && (!g.preco || Helpy.garrafasCompradas().includes(id));
  }

  static CHAVE_VISUAL = 'mutility-helpy-visual';
  static chaveVisual() {
    const id = window.Sessao?.usuario?.()?.id;
    return id ? `${Helpy.CHAVE_VISUAL}:${id}` : Helpy.CHAVE_VISUAL;
  }
  /** O padrão de cada parte (o primeiro da lista) e da garrafa. */
  static visualPadrao() {
    const v = { garrafa: 'classica' };
    Helpy.PARTES.forEach((p) => { v[p] = Helpy.MODELOS[p].itens[0].id; });
    return v;
  }
  /** Só fica o que existe nas listas (o resto volta ao padrão). */
  static visualValido(v = {}) {
    const ok = Helpy.visualPadrao();
    Helpy.PARTES.forEach((p) => { if (Helpy.MODELOS[p].itens.some((i) => i.id === v?.[p])) ok[p] = v[p]; });
    // de antes da aba Chapéus (o chapéu vinha na skin): quem nunca escolheu continua com o chapéu da skin dele
    if (v?.chapeu === undefined && Helpy.MODELOS.chapeu.itens.some((i) => i.id === v?.skin)) ok.chapeu = v.skin;
    // o chapéu de bruxa saiu (era quase igual ao de mago): quem usava fica com o de mago
    if (v?.chapeu === 'halloween' || (v?.chapeu === undefined && v?.skin === 'halloween')) ok.chapeu = 'mago';
    if (Helpy.garrafaLiberada(v?.garrafa)) ok.garrafa = v.garrafa;   // bloqueada (ainda sem os pontos): a clássica
    if (Helpy.cenario(v?.cenario)) ok.cenario = v.cenario;
    return ok;
  }
  /**
   * Modelo e garrafa de quem está logado: o do crachá (banco online) vale primeiro;
   * sem ele, o que ficou guardado neste computador.
   */
  static visualAtual() {
    let local = {};
    try { local = JSON.parse(localStorage.getItem(Helpy.chaveVisual()) || '{}') || {}; } catch { /* sem storage */ }
    const doCracha = Helpy.perfil().visual || {};
    return Helpy.visualValido({ skin: Helpy.skinAtual(), ...local, ...Object.fromEntries(Object.entries(doCracha).filter(([, x]) => x)) });
  }
  static guardarVisualLocal(v) {
    try { localStorage.setItem(Helpy.chaveVisual(), JSON.stringify(Helpy.visualValido(v))); } catch { /* sem storage */ }
  }
  /** As classes do modelo para o .helpy-avatar ("m-cab-redonda m-olho-led …"). */
  static classesModelo(v = Helpy.visualAtual()) {
    const m = Helpy.visualValido(v);
    return Helpy.PARTES.map((p) => `m-${Helpy.PREFIXO_PARTE[p]}-${m[p]}`).join(' ');
  }
  /** Troca o modelo de todos os Helpys da página (as miniaturas do Vestiário ficam com o delas). */
  static usarModelo(v) {
    const m = Helpy.visualValido(v);
    document.querySelectorAll('.helpy-avatar').forEach((av) => {
      if (av.closest('[data-genero-fixo], .skin-mini, .config-skin')) return;
      [...av.classList].filter((c) => /^m-(cab|olho|ant|boca|orel|ch)-/.test(c)).forEach((c) => av.classList.remove(c));
      av.classList.add(...Helpy.classesModelo(m).split(' '));
    });
  }
  /** Troca a garrafa da mesinha (e a da mão do Helpy). */
  static usarGarrafa(id) {
    const g = Helpy.visualValido({ garrafa: id }).garrafa;
    document.documentElement.dataset.gf = g;
    document.querySelectorAll('.garrafa-svg.gfm').forEach((s) => {
      if (s.closest('[data-genero-fixo]') || s.dataset.gf === g) return;
      const cara = s.querySelector('.gfm-cara')?.innerHTML;
      const tmp = document.createElement('div');
      tmp.innerHTML = Helpy.garrafaSvg(s.dataset.cls || '', g, { humor: cara ? 'ok' : '' });
      s.replaceWith(tmp.firstElementChild);
    });
  }
  /** Estrela de 5 pontas (path) — usada nos enfeites do Helpy e da garrafa. */
  static estrela(cx, cy, r) {
    const pts = [];
    for (let i = 0; i < 10; i += 1) {
      const raio = i % 2 ? r * 0.45 : r;
      const a = (Math.PI / 5) * i - Math.PI / 2;
      pts.push(`${(cx + raio * Math.cos(a)).toFixed(2)} ${(cy + raio * Math.sin(a)).toFixed(2)}`);
    }
    return `M${pts.join('L')}z`;
  }
  /** Coração (path) centrado em cx, cy. */
  static coracao(cx, cy, r) {
    return `M${cx} ${cy + r * 0.9}C${cx - r * 1.5} ${cy - r * 0.1} ${cx - r * 0.7} ${cy - r * 1.3} ${cx} ${cy - r * 0.45}C${cx + r * 0.7} ${cy - r * 1.3} ${cx + r * 1.5} ${cy - r * 0.1} ${cx} ${cy + r * 0.9}z`;
  }
  /**
   * ARTE das garrafas (no estilo "cozy" do Desafio da Água): cores do corpo, do traço, da tampa
   * e da água, o enfeite de dentro (deco), o enfeite da tampa (topo) e a tinta do rostinho.
   * escuro: garrafa de vidro escuro (galáxia, neon): o rostinho e o brilho ficam claros.
   */
  static GARRAFA_ARTE = {
    classica: { corpo: ['#e3f1fb', '#f7fbff'], traco: '#86b6d8', tampa: ['#8cc2ec', '#4f8fca'], agua: ['#c6e8fb', '#6db7ea'], deco: 'classica' },
    esportiva: { corpo: ['#eef1f3', '#ffffff'], traco: '#d98a80', tampa: ['#f2867a', '#d4483e'], agua: ['#c6e8fb', '#6db7ea'], deco: 'esportiva', topo: 'bico' },
    total: { corpo: ['#f3f4f6', '#ffffff'], traco: '#d9787c', tampa: ['#f0525a', '#c8151c'], agua: ['#c6e8fb', '#6db7ea'], deco: 'total' },
    termica: { corpo: ['#c9d1d7', '#eef2f4'], traco: '#8695a0', tampa: ['#8a959d', '#5a646b'], agua: ['#cfe6f2', '#7fb6da'], deco: 'termica', topo: 'alca' },
    folha: { corpo: ['#e6f5ea', '#f7fcf7'], traco: '#8cc497', tampa: ['#a9dcae', '#7dbb85'], agua: ['#c4f1e4', '#80cfbf'], deco: 'folha', topo: 'folha' },
    floral: { corpo: ['#fde8ef', '#fff6f9'], traco: '#e8a6bc', tampa: ['#f7c6d6', '#e8a1b8'], agua: ['#d6f2f5', '#9fd8e4'], deco: 'floral', topo: 'flor' },
    melancia: { corpo: ['#ffe2e6', '#fff3f4'], traco: '#e59aa6', tampa: ['#a8d88f', '#7fbf6b'], agua: ['#ffd3d9', '#f49aa9'], deco: 'melancia', topo: 'folha' },
    arcoiris: { corpo: ['#dcf0fb', '#f1f9fe'], traco: '#92c6e2', tampa: ['#ffffff', '#d6eaf5'], agua: ['#e2f4ff', '#9cd0f0'], deco: 'arcoiris', topo: 'nuvem' },
    oceano: { corpo: ['#d3eef8', '#eef9fd'], traco: '#5fa8c8', tampa: ['#5ab0d8', '#2f86b5'], agua: ['#8fd3ee', '#2a7fc0'], deco: 'oceano', topo: 'estrelamar' },
    galaxia: { corpo: ['#3a2a6a', '#56409a'], traco: '#2a1d52', tampa: ['#9a80ee', '#5d3fbf'], agua: ['#b49cff', '#6a48d6'], deco: 'galaxia', topo: 'estrela', escuro: true },
    neon: { corpo: ['#1d2232', '#2d3449'], traco: '#141826', tampa: ['#ff6fe0', '#c42aa8'], agua: ['#45d9ea', '#0e7f9e'], deco: 'neon', topo: 'neon', escuro: true },
    dourada: { corpo: ['#fff0c2', '#fffaf0'], traco: '#d4a63a', tampa: ['#f8dd8a', '#d9a933'], agua: ['#cfeefa', '#7cc4e8'], deco: 'dourada', topo: 'coroa' },
    diamante: { corpo: ['#e6f6ff', '#ffffff'], traco: '#8fd0ef', tampa: ['#d2f0fc', '#86cbe9'], agua: ['#d6f4ff', '#8adbf5'], deco: 'diamante', topo: 'gema' },
  };
  static _GARRAFA_CORPO = 'M76,70 L76,96 C76,112 34,120 34,160 L34,372 Q34,408 70,408 L130,408 Q166,408 166,372 L166,160 C166,120 124,112 124,96 L124,70 Z';
  static _GARRAFA_ONDA = 'M0,0 Q25,-6 50,0 T100,0 T150,0 T200,0 T250,0 T300,0 T350,0 T400,0 L400,520 L0,520 Z';
  /** Sorteio com semente (os enfeites saem sempre no mesmo lugar para a mesma garrafa). */
  static _sorteio(semente) {
    let s = 7;
    for (const ch of String(semente)) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  /** O rostinho da garrafa. humor: feliz · ok · sede · triste. */
  static caraGarrafa(humor = 'ok', gf = Helpy.visualAtual().garrafa) {
    const escuro = Helpy.GARRAFA_ARTE[gf]?.escuro;
    const c = escuro ? '#f6f1ff' : '#3d4f43';
    const luz = escuro ? '#2a1d52' : '#fff';
    const bochecha = `<ellipse cx="64" cy="262" rx="10" ry="5.5" fill="#f4a2a8" opacity="${escuro ? '.45' : '.55'}"/><ellipse cx="136" cy="262" rx="10" ry="5.5" fill="#f4a2a8" opacity="${escuro ? '.45' : '.55'}"/>`;
    let olhos = `<g class="gfm-pisca"><ellipse cx="78" cy="246" rx="6" ry="7.5" fill="${c}"/><ellipse cx="122" cy="246" rx="6" ry="7.5" fill="${c}"/><circle cx="80.5" cy="243" r="2.3" fill="${luz}"/><circle cx="124.5" cy="243" r="2.3" fill="${luz}"/></g>`;
    let boca;
    if (humor === 'feliz') {
      olhos = `<path d="M70 249q8-10 16 0M114 249q8-10 16 0" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`;
      boca = `<path d="M89 258q11 15 22 0z" fill="${c}"/><path d="M95 264q5 4 10 0" fill="#f08a95"/>`;
    } else if (humor === 'sede') boca = `<ellipse cx="100" cy="263" rx="4.5" ry="5" fill="${c}"/>`;
    else if (humor === 'triste') {
      olhos = `<path d="M70 244q8 6 16 2M114 246q8 4 16-2" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`;
      boca = `<path d="M91 268q9-9 18 0" fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round"/><path d="M146 222s-6 8-6 12a6 6 0 0 0 12 0c0-4-6-12-6-12z" fill="#9fd8e4" stroke="#6fb8c9" stroke-width="1.5"/>`;
    } else boca = `<path d="M91 259q9 9 18 0" fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round"/>`;
    return escuro ? `<g stroke="#1d2232" stroke-width="2.5" paint-order="stroke">${olhos}${boca}</g>${bochecha}` : olhos + bochecha + boca;
  }
  /** Os enfeites de dentro de cada garrafa (por cima da água, recortados pelo corpo). */
  static _decoGarrafa(gf) {
    const R = Helpy._sorteio(gf);
    const flor = (x, y, r, cor, miolo = '#f8dc84') => `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map((a) => `<ellipse cy="${-r}" rx="${(r * 0.62).toFixed(1)}" ry="${r}" fill="${cor}" transform="rotate(${a})"/>`).join('')}<circle r="${(r * 0.5).toFixed(1)}" fill="${miolo}"/></g>`;
    const nuvem = (x, y, k, o = 1) => `<g transform="translate(${x} ${y}) scale(${k})" fill="#fff" opacity="${o}"><circle cx="-14" cy="4" r="11"/><circle cx="2" cy="-4" r="15"/><circle cx="18" cy="4" r="11"/><rect x="-24" y="4" width="52" height="12" rx="6"/></g>`;
    const brilho = (x, y, r, cor, d = 0) => `<path class="gfm-tw" style="animation-delay:${d}s" d="M${x} ${y - r}q${r * 0.15} ${r * 0.85} ${r} ${r}q${-r * 0.85} ${r * 0.15} ${-r} ${r}q${-r * 0.15} ${-r * 0.85} ${-r} ${-r}q${r * 0.85} ${-r * 0.15} ${r} ${-r}z" fill="${cor}"/>`;
    let o = '';
    switch (gf) {
      case 'classica':
        o += '<path d="M140 322s-11 13-11 20a11 11 0 0 0 22 0c0-7-11-20-11-20z" fill="#fff" opacity=".75"/><circle cx="62" cy="330" r="5" fill="#fff" opacity=".6"/><circle cx="150" cy="186" r="4" fill="#fff" opacity=".7"/>';
        break;
      case 'esportiva':
        o += '<rect x="0" y="296" width="200" height="34" fill="#fff" opacity=".92"/><rect x="0" y="305" width="200" height="16" fill="#e05a4f"/><rect x="0" y="160" width="200" height="8" fill="#e05a4f" opacity=".55"/>';
        break;
      case 'total':
        o += '<path d="M-10 170 210 120v14L-10 184zM-10 400 210 350v12L-10 412z" fill="#E11E25" opacity=".2"/>';
        o += '<rect x="0" y="292" width="200" height="58" fill="#E11E25"/><rect x="0" y="292" width="200" height="5" fill="#fff" opacity=".35"/>';
        o += '<text x="100" y="327" text-anchor="middle" fill="#fff" font-family="system-ui, sans-serif" font-weight="900" font-size="30" letter-spacing="1">TOTAL</text><text x="100" y="343" text-anchor="middle" fill="#ffe1e2" font-family="system-ui, sans-serif" font-weight="800" font-size="11" letter-spacing="5">EXPRESS</text>';
        break;
      case 'termica':
        o += '<rect x="0" y="138" width="200" height="16" fill="#5a646b" opacity=".5"/><rect x="0" y="374" width="200" height="16" fill="#5a646b" opacity=".5"/>';
        o += '<path d="M150 170V360M140 176V354" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".3"/>';
        break;
      case 'folha':
        o += '<path d="M60 372q4-62 78-74q-6 64-78 74z" fill="#95c78e" stroke="#5b9358" stroke-width="3" stroke-linejoin="round"/><path d="M60 372l72-70" stroke="#5b9358" stroke-width="3" stroke-linecap="round"/>';
        o += '<path d="M146 210q14-14 6-30q-14 10-6 30z" fill="#a9dcae" opacity=".8"/><path d="M54 186q-12-10-4-24q10 10 4 24z" fill="#a9dcae" opacity=".7"/>';
        break;
      case 'floral':
        [[56, 156, 9], [146, 184, 8], [60, 334, 9], [140, 352, 11], [100, 380, 7], [152, 304, 6]].forEach(([x, y, r]) => { o += flor(x, y, r, '#f6b8cb'); });
        for (let i = 0; i < 8; i++) o += `<ellipse class="gfm-tw" style="animation-delay:${(R() * 2.4).toFixed(2)}s" cx="${(44 + R() * 112).toFixed(1)}" cy="${(130 + R() * 270).toFixed(1)}" rx="3.5" ry="2" fill="#f4a9bf" transform="rotate(${(R() * 180).toFixed(0)})"/>`;
        break;
      case 'melancia':
        o += '<path d="M0 368Q100 390 200 368V460H0Z" fill="#a8d88f"/><path d="M0 356Q100 378 200 356V370Q100 392 0 370Z" fill="#effae3"/>';
        [[58, 150, -20], [96, 136, 10], [140, 158, 25], [50, 205, -10], [150, 210, 15], [64, 312, -25], [104, 326, 5], [142, 304, 30], [84, 344, 12], [126, 344, -15]]
          .forEach(([x, y, r]) => { o += `<path d="M0-6Q5 0 0 7Q-5 0 0-6Z" transform="translate(${x} ${y}) rotate(${r})" fill="#5b4848"/>`; });
        break;
      case 'arcoiris':
        ['#f4b6c2', '#f7d9a3', '#c7e6b0', '#b6dcef', '#d8c8ef'].forEach((c, i) => { const r = 56 - i * 7; o += `<path d="M${100 - r} 206A${r} ${r} 0 0 1 ${100 + r} 206" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" opacity=".9"/>`; });
        o += nuvem(64, 206, 0.9) + nuvem(138, 206, 0.8) + nuvem(66, 340, 0.9, 0.95) + nuvem(140, 372, 1, 0.95);
        break;
      case 'oceano':
        o += '<path d="M48 410q-10-30 4-50t-2-46M66 410q10-26-2-46t6-40M150 410q-12-28 2-48t-4-40" fill="none" stroke="#3f9e6a" stroke-width="6" stroke-linecap="round" opacity=".8"/>';
        o += '<g class="gfm-peixe"><path d="M104 330q14-12 28 0q-14 12-28 0z" fill="#ffb547"/><path d="M104 330l-10-8v16z" fill="#ffb547"/><circle cx="124" cy="328" r="2.2" fill="#3d4f43"/></g>';
        o += '<g class="gfm-peixe dois"><path d="M70 372q11-9 22 0q-11 9-22 0z" fill="#ff8f6b"/><path d="M92 372l8-6v12z" fill="#ff8f6b"/><circle cx="76" cy="370" r="1.8" fill="#3d4f43"/></g>';
        for (let i = 0; i < 5; i++) o += `<circle class="gfm-tw" style="animation-delay:${(R() * 2).toFixed(2)}s" cx="${(56 + R() * 90).toFixed(1)}" cy="${(160 + R() * 120).toFixed(1)}" r="${(3 + R() * 3).toFixed(1)}" fill="none" stroke="#fff" stroke-width="2" opacity=".8"/>`;
        break;
      case 'galaxia':
        o += '<g transform="translate(140 176)"><ellipse rx="26" ry="7" fill="none" stroke="#f6d77e" stroke-width="3" transform="rotate(-18)" opacity=".85"/><circle r="13" fill="#f4a2c8"/><path d="M-13 0a13 13 0 0 0 26 0" fill="#d97aa8"/><path d="M-24 8a26 7 0 0 0 48-16" fill="none" stroke="#f6d77e" stroke-width="3" transform="rotate(-18)"/></g>';
        for (let i = 0; i < 14; i++) o += `<circle class="gfm-tw" style="animation-delay:${(R() * 2.4).toFixed(2)}s" cx="${(42 + R() * 116).toFixed(1)}" cy="${(126 + R() * 270).toFixed(1)}" r="${(1.2 + R() * 2).toFixed(1)}" fill="#fff"/>`;
        o += brilho(62, 170, 9, '#fff8c8', 0.4) + brilho(146, 330, 7, '#fff8c8', 1.2) + brilho(70, 360, 6, '#d8c8ff', 0.8);
        break;
      case 'neon':
        o += '<g class="gfm-neon"><path d="M40 140l40 30-40 30 40 30-40 30 40 30-40 30 40 30" fill="none" stroke="#ff4fd8" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" opacity=".28"/><path d="M40 140l40 30-40 30 40 30-40 30 40 30-40 30 40 30" fill="none" stroke="#ff9cf0" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>';
        o += '<g class="gfm-neon dois"><path d="M160 150l-40 30 40 30-40 30 40 30-40 30 40 30-40 30" fill="none" stroke="#3ff2ff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" opacity=".28"/><path d="M160 150l-40 30 40 30-40 30 40 30-40 30 40 30-40 30" fill="none" stroke="#a6fbff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>';
        break;
      case 'dourada':
        o += '<path d="M-20 300 220 190v26L-20 326zM-20 360 220 250v10L-20 370z" fill="#fff" opacity=".45"/>';
        o += brilho(60, 170, 12, '#f2c14e', 0) + brilho(146, 200, 9, '#f8dd8a', 0.7) + brilho(64, 350, 10, '#f8dd8a', 1.3) + brilho(140, 370, 13, '#f2c14e', 0.4);
        break;
      case 'diamante':
        o += '<path d="M34 170L100 128L166 170L100 236z" fill="#fff" opacity=".5" stroke="#9fd8f2" stroke-width="2"/><path d="M34 170L100 236L34 330zM166 170L100 236L166 330z" fill="#bfe9fb" opacity=".35" stroke="#9fd8f2" stroke-width="2"/><path d="M34 330L100 236L166 330L100 410z" fill="#8fd6f2" opacity=".25" stroke="#9fd8f2" stroke-width="2"/>';
        o += brilho(58, 150, 11, '#fff', 0) + brilho(150, 260, 9, '#fff', 0.8) + brilho(70, 370, 8, '#fff', 1.4);
        break;
      default: break;
    }
    return `<g>${o}</g>`;
  }
  /** O enfeite de cima da tampa. */
  static _topoGarrafa(topo, tampaId, traco) {
    switch (topo) {
      case 'bico': return `<rect x="86" y="2" width="28" height="24" rx="8" fill="url(#${tampaId})" stroke="${traco}" stroke-width="3.5"/><rect x="93" y="-8" width="14" height="12" rx="5" fill="#3d4f43"/>`;
      case 'alca': return `<path d="M134 32q26 2 26 22t-26 20" fill="none" stroke="#5a646b" stroke-width="7" stroke-linecap="round"/>`;
      case 'folha': return '<path d="M100 24Q100 8 106 0" fill="none" stroke="#5b9358" stroke-width="3.5" stroke-linecap="round"/><path d="M105 2Q118-12 130 0Q118 12 105 2Z" fill="#95c78e" stroke="#5b9358" stroke-width="2.5" stroke-linejoin="round"/><path d="M93 12Q84 0 74 6Q84 16 93 12Z" fill="#b6d9ae" stroke="#5b9358" stroke-width="2.5" stroke-linejoin="round"/>';
      case 'flor': return `<path d="M100 24V8" stroke="#6aa664" stroke-width="3.5" stroke-linecap="round"/><g transform="translate(100 4)">${[0, 72, 144, 216, 288].map((a) => `<ellipse cy="-8" rx="5" ry="8" fill="#f7c6d6" transform="rotate(${a})"/>`).join('')}<circle r="4" fill="#f8dc84"/></g>`;
      case 'nuvem': return '<g transform="translate(100 14) scale(.8)" fill="#fff" stroke="#b6dcef" stroke-width="2"><circle cx="-14" cy="4" r="11"/><circle cx="2" cy="-4" r="15"/><circle cx="18" cy="4" r="11"/><rect x="-24" y="4" width="52" height="12" rx="6"/></g>';
      case 'estrelamar': return `<path d="${Helpy.estrela(112, 12, 14)}" fill="#ffa35c" stroke="#e07b3a" stroke-width="2.5" stroke-linejoin="round" transform="rotate(12 112 12)"/><circle cx="108" cy="10" r="1.6" fill="#fff" opacity=".8"/><circle cx="116" cy="14" r="1.6" fill="#fff" opacity=".8"/>`;
      case 'estrela': return `<path class="gfm-tw" d="${Helpy.estrela(100, 6, 15)}" fill="#f6d77e" stroke="#d9a933" stroke-width="2.5" stroke-linejoin="round"/>`;
      case 'neon': return '<rect x="64" y="22" width="72" height="48" rx="18" fill="none" stroke="#ff4fd8" stroke-width="8" opacity=".3"/>';
      case 'coroa': return '<path d="M74 24l6-22 12 12 8-16 8 16 12-12 6 22z" fill="#f6d77e" stroke="#c99a33" stroke-width="3" stroke-linejoin="round"/><circle cx="100" cy="12" r="3" fill="#ef9fbd"/>';
      case 'gema': return '<path d="M86 10l6-10h16l6 10-14 16z" fill="#bfe9fb" stroke="#5fb4dc" stroke-width="2.5" stroke-linejoin="round"/><path d="M86 10h28M92 0l8 26 8-26" fill="none" stroke="#5fb4dc" stroke-width="1.6"/><path class="gfm-tw" d="M122 -6q1 6 6 7q-5 1-6 7q-1-6-6-7q5-1 6-7z" fill="#fff"/>';
      default: return '';
    }
  }
  /**
   * A garrafa (mesinha, tela do Desafio da Água, Vestiário), no estilo do Desafio da Água.
   * O nível da água vem do --nivel (0 a 1) de quem estiver em volta. cls deixa os ids únicos.
   * gf: a garrafa escolhida (padrão: a de quem está logado) · humor: o rostinho (feliz, ok, sede, triste).
   */
  static garrafaSvg(cls = '', gf = Helpy.visualAtual().garrafa, { humor = 'ok' } = {}) {
    const s = Helpy.GARRAFA_ARTE[gf] || Helpy.GARRAFA_ARTE.classica;
    const u = `gfm${cls}${(Helpy._nGarrafa = (Helpy._nGarrafa || 0) + 1)}`;
    const R = Helpy._sorteio(u);
    let bolhas = '';
    for (let i = 0; i < 6; i++) bolhas += `<circle class="gfm-bolha" cx="${(55 + R() * 90).toFixed(1)}" cy="0" r="${(2 + R() * 3).toFixed(1)}" fill="#fff" fill-opacity=".7" style="animation-delay:${(-R() * 3.6).toFixed(2)}s;animation-duration:${(2.8 + R() * 1.8).toFixed(2)}s"/>`;
    const marcas = [0.25, 0.5, 0.75].map((l) => `<path d="M150 ${416 - l * 296}h10" stroke="${s.escuro ? '#fff' : s.traco}" stroke-width="3" stroke-linecap="round" opacity=".55"/>`).join('');
    const luz = s.escuro ? '.22' : '.55';
    return `<svg class="garrafa-svg gfm ${cls}" viewBox="0 -24 200 464" data-gf="${gf}" data-cls="${cls}" aria-hidden="true">
      <defs>
        <clipPath id="${u}c"><path d="${Helpy._GARRAFA_CORPO}"/></clipPath>
        <linearGradient id="${u}v" x1="0" x2="1"><stop offset="0" stop-color="${s.corpo[0]}"/><stop offset=".45" stop-color="${s.corpo[1]}"/><stop offset="1" stop-color="${s.corpo[0]}"/></linearGradient>
        <linearGradient id="${u}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.agua[0]}"/><stop offset="1" stop-color="${s.agua[1]}"/></linearGradient>
        <linearGradient id="${u}t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.tampa[0]}"/><stop offset="1" stop-color="${s.tampa[1]}"/></linearGradient>
      </defs>
      <ellipse class="gfm-sombra" cx="100" cy="418" rx="66" ry="9" fill="rgba(63,96,68,.2)"/>
      <g clip-path="url(#${u}c)">
        <rect x="0" y="0" width="200" height="440" fill="url(#${u}v)"/>
        <g class="gfm-agua">
          <g class="gfm-onda b"><path d="${Helpy._GARRAFA_ONDA}" fill="${s.agua[0]}" opacity=".6" transform="translate(0 -5)"/></g>
          <g class="gfm-onda f"><path d="${Helpy._GARRAFA_ONDA}" fill="url(#${u}a)"/></g>
          ${bolhas}
        </g>
        ${Helpy._decoGarrafa(gf)}
        <rect x="46" y="140" width="13" height="210" rx="6.5" fill="#fff" opacity="${luz}"/>
        <rect x="46" y="360" width="13" height="13" rx="6.5" fill="#fff" opacity="${luz}"/>
        ${marcas}
      </g>
      <path d="${Helpy._GARRAFA_CORPO}" fill="none" stroke="${s.traco}" stroke-width="5" stroke-linejoin="round"/>
      <g class="gfm-cara">${humor ? Helpy.caraGarrafa(humor, gf) : ''}</g>
      <rect x="70" y="64" width="60" height="14" rx="7" fill="url(#${u}t)" stroke="${s.traco}" stroke-width="3.5"/>
      ${s.topo === 'neon' ? Helpy._topoGarrafa('neon') : ''}
      <rect x="64" y="22" width="72" height="48" rx="18" fill="url(#${u}t)" stroke="${s.traco}" stroke-width="4"/>
      <rect x="74" y="30" width="34" height="8" rx="4" fill="#fff" opacity=".5"/>
      ${s.topo && s.topo !== 'neon' ? Helpy._topoGarrafa(s.topo, `${u}t`, s.traco) : ''}
    </svg>`;
  }
  static nomeBot() { return Helpy.perfil().nome; }

  /**
   * Cores do Helpy (cabide · aba Cor). c1/c2: a cabeça (claro → escuro), tronco: o corpinho,
   * laco/laco2: o laço da versão menina, que acompanha a cor escolhida.
   */
  static CORES = [
    { id: 'mostarda', nome: 'Clássico', c1: '#EAD27F', c2: '#C9A94A', tronco: '#6E8A3E', laco: '#E39A2E', laco2: '#B5761A' },
    { id: 'verde', nome: 'Verde', c1: '#B5DE92', c2: '#80B862', tronco: '#3E6A2E', laco: '#5FA83E', laco2: '#3F7F26' },
    { id: 'menta', nome: 'Menta', c1: '#A6E6D3', c2: '#66C3A8', tronco: '#2F7A66', laco: '#2FAE8A', laco2: '#1E8467' },
    { id: 'azul', nome: 'Azul', c1: '#9CCBF0', c2: '#5E9CD2', tronco: '#2F5D8A', laco: '#3F83D1', laco2: '#2A63A8' },
    { id: 'lilas', nome: 'Lilás', c1: '#CDB9F0', c2: '#9F85D6', tronco: '#5E4596', laco: '#8A63D6', laco2: '#6A45B5' },
    { id: 'rosa', nome: 'Rosa', c1: '#F7BAD4', c2: '#E58AB2', tronco: '#A3456E', laco: '#F06EA9', laco2: '#D2477F' },
    { id: 'laranja', nome: 'Laranja', c1: '#F8C590', c2: '#E8954A', tronco: '#A65A1E', laco: '#EE7F2D', laco2: '#C25F15' },
    { id: 'vermelho', nome: 'Vermelho', c1: '#F0A498', c2: '#D9675B', tronco: '#8E2F26', laco: '#E04A3C', laco2: '#AE2C21' },
    { id: 'cinza', nome: 'Grafite', c1: '#D3D3CA', c2: '#A3A397', tronco: '#55584A', laco: '#6E7163', laco2: '#4B4E42' },
  ];
  static cor(id) { return Helpy.CORES.find((c) => c.id === id) || Helpy.CORES[0]; }
  /** As variáveis de cor de um Helpy (vão no style do .helpy-avatar). */
  static estiloCor(id) {
    const c = Helpy.cor(id);
    return `--hp-1:${c.c1};--hp-2:${c.c2};--hp-tronco:${c.tronco};--hp-laco:${c.laco};--hp-laco-2:${c.laco2}`;
  }
  /** Pinta um avatar já desenhado com a cor (as miniaturas do cabide usam a delas). */
  static pintar(av, id) {
    const c = Helpy.cor(id);
    av.style.setProperty('--hp-1', c.c1); av.style.setProperty('--hp-2', c.c2); av.style.setProperty('--hp-tronco', c.tronco);
    av.style.setProperty('--hp-laco', c.laco); av.style.setProperty('--hp-laco-2', c.laco2);
    av.dataset.cor = c.id;
  }
  /**
   * Aplica gênero e cor em todos os Helpys da página (as miniaturas do cabide ficam com o delas).
   * previa: mostra um visual sem salvar (o cabide usa enquanto a pessoa escolhe).
   */
  static aplicarPerfil(previa = null) {
    const { genero, cor } = { ...Helpy.perfil(), ...(previa || {}) };
    document.querySelectorAll('.helpy-avatar').forEach((av) => {
      if (av.closest('[data-genero-fixo]')) return;
      av.classList.toggle('genero-f', genero === 'f');
      av.classList.toggle('genero-m', genero !== 'f');
      Helpy.pintar(av, cor);
    });
  }

  /** Toda fala começa com o nome: "Helpy BOT: …" (dentro do primeiro parágrafo, para ficar na mesma linha). */
  static comNome(html) {
    const meu = Helpy.nomeBot();
    const e = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const nome = `<b class="helpy-nome">${e(meu)}:</b> `;
    // o nome que a pessoa deu também aparece onde a fala cita "Helpy BOT"
    const t = (meu === 'Helpy BOT' ? String(html) : String(html).replace(/Helpy BOT/g, e(meu))).trimStart();
    return t.startsWith('<p>') ? `<p>${nome}${t.slice(3)}` : nome + t;
  }

  /**
   * Tickets um embaixo do outro: "#019 (há 1 dia)".
   * itens: [{ codigo, extra }]; mostra até `max` e avisa quantos ficaram de fora.
   */
  static listaTickets(itens, { max = 6 } = {}) {
    const e = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const linhas = itens.slice(0, max).map((i) => `<li><strong>${e(i.codigo)}</strong>${i.extra ? ` <span>(${e(i.extra)})</span>` : ''}</li>`);
    if (itens.length > max) linhas.push(`<li class="helpy-lista-mais">e mais ${itens.length - max}…</li>`);
    return `<ul class="helpy-lista">${linhas.join('')}</ul>`;
  }

  /**
   * Botões de resposta a partir das opções que já estão na tela (cartões, placas…):
   * a pergunta do Helpy ganha os mesmos botões, e clicar num deles clica na opção da tela.
   */
  static acoesDaTela(seletor, { raiz = document, max = 6 } = {}) {
    const e = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    return [...raiz.querySelectorAll(seletor)]
      .filter((el) => !el.disabled && el.getClientRects().length)
      .slice(0, max)
      .map((el) => {
        const nome = (el.querySelector('strong, h3, h4, b, .titulo') || el).textContent.replace(/\s+/g, ' ').trim();
        return { rotulo: e(nome.length > 26 ? `${nome.slice(0, 25)}…` : nome), fn: () => el.click() };
      })
      .filter((a) => a.rotulo);
  }

  /** Expressões do rosto (classe no .helpy-avatar). */
  static HUMORES = ['feliz', 'pensando', 'comemorando', 'acenando', 'alerta', 'surpreso', 'piscando', 'desconfiado', 'faminto', 'triste', 'sonolento', 'dormindo', 'apaixonado', 'procurando',
    'alegre', 'rindo', 'lingua', 'vergonha', 'raiva', 'tonto'];

  /**
   * SKINS (estilos) do Helpy, escolhidas nas configurações da mesinha.
   * Cada uma liga um grupo de acessórios do SVG (classe skin-<id> no avatar).
   * reacao: o que ele fala ao trocar.
   */
  static SKINS = [
    { id: 'padrao', nome: 'Clássico', reacao: 'De volta ao clássico 😎 Nada como o bom e velho Helpy!' },
    { id: 'natal', nome: 'Natal', reacao: 'Ho ho ho! 🎅 Casaco do Papai Noel no corpo, já tô no clima de Natal!' },
    { id: 'terno', nome: 'Terno', reacao: 'Chique, né? 🤵 De terno e gravatinha pra reunião importante 😎' },
    { id: 'verao', nome: 'Verão', reacao: 'Roupa de praia e bora pro sol! 🏖️☀️' },
    { id: 'junino', nome: 'São João', reacao: 'Arraiá! 🌽🤠 Bora dançar quadrilha no setor?' },
    { id: 'copa', nome: 'Copa', reacao: 'É hexa! ⚽💚💛 Vestido pra torcer!' },
    { id: 'total', nome: 'Total Express', reacao: 'Uniforme da Total Express no corpo! 🚚📦 Bora entregar tudo no prazo!' },
    { id: 'pirata', nome: 'Pirata', novo: true, reacao: 'Arrr! 🏴‍☠️ Capitão Helpy no comando, nenhum ticket escapa do meu navio!' },
    { id: 'chef', nome: 'Chef', novo: true, reacao: 'Bon appétit! 👨‍🍳 Hoje o cardápio é ticket resolvido no capricho!' },
    { id: 'astro', nome: 'Astronauta', novo: true, reacao: 'Houston, tudo certo por aqui! 🚀 Missão: zerar a mesa!' },
    { id: 'mago', nome: 'Mago', novo: true, reacao: 'Abracadabra! 🧙 Com um toque de varinha os tickets se resolvem… quase sozinhos 😅' },
    { id: 'ninja', nome: 'Ninja', novo: true, reacao: 'Modo ninja ativado 🥷 Silencioso e rápido, resolvo antes de você piscar!' },
    { id: 'rei', nome: 'Realeza', novo: true, reacao: 'Vossa Majestade Helpy chegou 👑 Que venham os tickets!' },
    { id: 'cientista', nome: 'Cientista', novo: true, reacao: 'Experimento iniciado 🧪 Hipótese: hoje a gente bate a meta!' },
    { id: 'halloween', nome: 'Halloween', novo: true, reacao: 'Buuu! 🎃 Doces ou tickets? Eu fico com os dois!' },
    { id: 'policial', nome: 'Policial', novo: true, reacao: 'Wiu wiu! 🚓 Parado aí, ticket atrasado! Tá preso na minha mesa 👮' },
  ];
  static CHAVE_SKIN = 'mutility-helpy-skin';
  /** A skin é de cada pessoa (chave com o ID do crachá): no mesmo computador, cada um tem a sua. */
  static chaveSkin() {
    const id = window.Sessao?.usuario?.()?.id;
    return id ? `${Helpy.CHAVE_SKIN}:${id}` : Helpy.CHAVE_SKIN;
  }
  /** O suporte, o Total Guest e o CROSS ETR já vêm com o uniforme da Total Express. */
  static skinPadrao() {
    const u = window.Sessao?.usuario?.();
    return u && (u.perfil === 'suporte' || /^(totalguest|crossetr)@/i.test(String(u.email || '')) || window.Sessao?.soCross?.(u)) ? 'total' : 'padrao';
  }
  /**
   * Crachás "sérios" (SUPORTE, Desafio da Água desligado e qualquer um na tela do Crossdocking):
   * sem mini jogo; no lugar do Desafio da Água, o Helpy só lembra de beber água de vez em quando (se a conversa estiver ligada).
   */
  static serio() {
    const u = window.Sessao?.usuario?.();
    return !!u && (u.perfil === 'suporte' || Helpy.aguaDesligada(u)
      || document.body?.classList.contains('tela-cross'));
  }
  /**
   * O administrador desligou o Desafio da Água deste crachá (Crachás › painel do crachá).
   * Sem escolha do administrador: a MANU S.S e o CROSS ETR ficam sem o jogo; o resto, com.
   */
  static aguaDesligada(conta) {
    const b = conta?.aguaAdmin?.bloqueado;
    if (typeof b === 'boolean') return b;
    return /^(manoelass|crossetr)@/i.test(String(conta?.email || ''));
  }
  /** Crachá sem o Desafio da Água (o suporte e quem o administrador desligou, o pessoal da Total): a garrafa da mesinha é a da Total. */
  static semAgua() {
    const u = window.Sessao?.usuario?.();
    return !!u && (u.perfil === 'suporte' || Helpy.aguaDesligada(u));
  }
  /** A conversa do Helpy (Crachás › Recursos). Desligada: ele só fala para ajudar no módulo da tela. */
  static conversa() {
    const u = window.Sessao?.usuario?.();
    return !u || !window.Sessao?.recurso || Sessao.recurso(u, 'conversa');
  }
  static skinAtual() {
    const valida = (id) => (Helpy.SKINS.some((s) => s.id === id) ? id : '');
    let id = '';
    try {
      id = valida(localStorage.getItem(Helpy.chaveSkin()));
      // em outro computador: a skin salva no crachá (Vestiário)
      if (!id) id = valida(Helpy.perfil().visual?.skin);
      // a escolha de antes (uma só para o computador inteiro) continua valendo para quem não começa de uniforme
      if (!id && Helpy.skinPadrao() === 'padrao') id = valida(localStorage.getItem(Helpy.CHAVE_SKIN));
    } catch { /* sem storage */ }
    return id || Helpy.skinPadrao();
  }
  /**
   * CENÁRIOS da salinha do Helpy (Vestiário · aba Cenário): escolhidos à parte da skin.
   * Só a skin Total Express traz o cenário dela junto (por isso a Total não está na lista).
   */
  static CENARIOS = [
    { id: 'padrao', nome: 'Escritório' }, { id: 'natal', nome: 'Natal' }, { id: 'terno', nome: 'Reunião' },
    { id: 'verao', nome: 'Praia' }, { id: 'junino', nome: 'Arraiá' }, { id: 'copa', nome: 'Copa' },
    { id: 'pirata', nome: 'Navio pirata' }, { id: 'chef', nome: 'Cozinha' }, { id: 'astro', nome: 'Espaço' },
    { id: 'mago', nome: 'Torre do mago' }, { id: 'ninja', nome: 'Dojô' }, { id: 'rei', nome: 'Castelo' },
    { id: 'cientista', nome: 'Laboratório' }, { id: 'halloween', nome: 'Halloween' }, { id: 'policial', nome: 'Delegacia' },
  ];
  static cenario(id) { return Helpy.CENARIOS.find((c) => c.id === id) || null; }
  /** O cenário escolhido (quem nunca escolheu fica com o da skin, como era antes). */
  static cenarioEscolhido(v = Helpy.visualAtual(), skin = Helpy.skinAtual()) {
    return Helpy.cenario(v?.cenario)?.id || Helpy.cenario(skin)?.id || 'padrao';
  }
  /** A sala que aparece: a da Total Express com a skin dela; senão, o cenário escolhido. */
  static salaDe(skin, cenario) { return skin === 'total' ? 'total' : (Helpy.cenario(cenario)?.id || Helpy.cenario(skin)?.id || 'padrao'); }
  static salaAtual() { return Helpy.salaDe(Helpy.skinAtual(), Helpy.cenarioEscolhido()); }
  /** Troca a skin de todos os Helpys da página (e guarda a escolha). cenario: o da sala (padrão: o escolhido). */
  static usarSkin(id, { salvar = true, cenario = Helpy.cenarioEscolhido(undefined, id) } = {}) {
    // salvar: false = só mostra (o cabide usa como prévia enquanto a pessoa escolhe)
    if (salvar) { try { localStorage.setItem(Helpy.chaveSkin(), id); } catch { /* */ } }
    // a salinha do Helpy também se enfeita (sala-natal, sala-verao…)
    const sala = Helpy.salaDe(id, cenario);
    document.querySelectorAll('.escritorio').forEach((el) => {
      el.classList.remove(...Helpy.SKINS.map((s) => `sala-${s.id}`));
      el.classList.add(`sala-${sala}`);
    });
    // as miniaturas do painel de configurações ficam cada uma com a sua
    [...document.querySelectorAll('.helpy-avatar')].filter((av) => !av.closest('.config-skin, .skin-mini, [data-genero-fixo]')).forEach((av) => {
      av.classList.remove(...Helpy.SKINS.map((s) => `skin-${s.id}`));
      av.classList.add(`skin-${id}`);
    });
  }

  /**
   * O Helpy: um <helpy-bot> de corpo inteiro (js/helpy-vistas.js), desenhado pelas classes dele:
   * roupa (skin-x), modelo (m-…-x), gênero e o humor (veja Helpy.HUMORES). Trocou a classe, ele se redesenha.
   * quatro: com costas e lados (o Ambiente Virtual); sem isso, só a frente.
   */
  static avatar(classe = '', { genero = Helpy.perfil().genero, cor = Helpy.perfil().cor, skin = Helpy.skinAtual(), modelo = Helpy.visualAtual(), quatro = false } = {}) {
    // a classe skin-x fica por último (as miniaturas trocam ela)
    return `
      <helpy-bot class="helpy-avatar hv ${classe} genero-${genero === 'f' ? 'f' : 'm'} ${Helpy.classesModelo(modelo)} skin-${skin}" style="${Helpy.estiloCor(cor)}" data-cor="${Helpy.cor(cor).id}" ${quatro ? 'data-quatro' : ''} aria-hidden="true"><span class="helpy-afk">AFK</span></helpy-bot>`;
  }

  /** As peças de frente (Vestiário), todas juntas: o js/helpy-vistas.js pega daqui a que precisa. */
  static pecas() {
    const e = Helpy.estrela;
    const h = Helpy.coracao;
    const tronco = 'M40 88h40a10 10 0 0 1 10 10v10H30v-10a10 10 0 0 1 10-10z';
    return `<svg>
            <!-- antenas (Vestiário · Modelo): só aparece a escolhida -->
            <g class="mo-ant mo-ant-classica"><line class="helpy-antena" x1="60" y1="24" x2="60" y2="12"/><circle class="helpy-luz" cx="60" cy="9" r="5"/></g>
            <g class="mo-ant mo-ant-dupla"><path class="helpy-antena" d="M47 24l-6-12M73 24l6-12"/><circle class="helpy-luz" cx="40" cy="9.5" r="4.2"/><circle class="helpy-luz" cx="80" cy="9.5" r="4.2"/></g>
            <g class="mo-ant mo-ant-raio"><path class="helpy-antena" d="M60 24l-4-5 6-3-4-6"/><path class="helpy-luz" d="M57.5 1.5l5 0-2.6 4.2 3.6 0-6.4 7.3 1.6-5.3-3.2 0z"/></g>
            <g class="mo-ant mo-ant-helice"><line class="helpy-antena" x1="60" y1="24" x2="60" y2="13"/><g class="mo-helice"><ellipse cx="60" cy="11" rx="14" ry="2.8"/></g><circle class="helpy-luz" cx="60" cy="11" r="2.6"/></g>
            <g class="mo-ant mo-ant-coracao"><line class="helpy-antena" x1="60" y1="24" x2="60" y2="14"/><path class="helpy-luz mo-luz-coracao" d="${h(60, 9.5, 5.6)}"/></g>
            <g class="mo-ant mo-ant-flor"><path class="helpy-antena" d="M60 24q-3-6 0-12"/><path class="mo-folhinha" d="M59.2 19.5q-6.5-.5-8-6q6.5-.2 8 6z"/><g class="mo-flor">${[0, 72, 144, 216, 288].map((a) => `<circle cx="${(60 + 4.2 * Math.cos((a - 90) * Math.PI / 180)).toFixed(2)}" cy="${(8 + 4.2 * Math.sin((a - 90) * Math.PI / 180)).toFixed(2)}" r="3.3"/>`).join('')}</g><circle class="mo-flor-miolo" cx="60" cy="8" r="2.6"/></g>
            <g class="mo-ant mo-ant-mola"><path class="helpy-antena mo-mola" d="M60 24q5-1 0-2.6t0-2.6 0-2.6 0-2.6"/><circle class="helpy-luz" cx="60" cy="9" r="4.4"/></g>
            <!-- orelhas -->
            <g class="mo-orel mo-orel-classicas"><rect class="helpy-orelha" x="13" y="45" width="9" height="18" rx="4"/><rect class="helpy-orelha" x="98" y="45" width="9" height="18" rx="4"/></g>
            <g class="mo-orel mo-orel-fones"><path class="mo-fone-arco" d="M16 50q0-42 44-42t44 42"/><rect class="mo-fone" x="9" y="41" width="14" height="25" rx="6"/><rect class="mo-fone" x="97" y="41" width="14" height="25" rx="6"/><rect class="mo-fone-luz" x="12" y="50" width="3" height="8" rx="1.5"/><rect class="mo-fone-luz" x="105" y="50" width="3" height="8" rx="1.5"/></g>
            <g class="mo-orel mo-orel-parafusos"><circle class="mo-parafuso" cx="17" cy="54" r="6.5"/><circle class="mo-parafuso" cx="103" cy="54" r="6.5"/><path class="mo-parafuso-risco" d="M13.5 54h7M17 50.5v7M99.5 54h7M103 50.5v7"/></g>
            <g class="mo-orel mo-orel-radar"><path class="mo-radar-haste" d="M21 54h-6M99 54h6"/><ellipse class="mo-radar" cx="11" cy="54" rx="4.2" ry="11.5"/><ellipse class="mo-radar" cx="109" cy="54" rx="4.2" ry="11.5"/><circle class="mo-radar-ponto" cx="11" cy="54" r="1.7"/><circle class="mo-radar-ponto" cx="109" cy="54" r="1.7"/></g>
            <g class="mo-orel mo-orel-luzes"><rect class="mo-luz-base" x="14" y="46" width="8" height="16" rx="2.5"/><rect class="mo-luz-base" x="98" y="46" width="8" height="16" rx="2.5"/><circle class="mo-luz-orel" cx="13" cy="54" r="4.6"/><circle class="mo-luz-orel mo-luz-orel-2" cx="107" cy="54" r="4.6"/></g>
            <g class="mo-orel mo-orel-asas"><path class="mo-asa mo-asa-esq" d="M22 50q-14-12-19 1q5-1 8 1q-6 2-7 7q9 0 18-5z"/><path class="mo-asa mo-asa-dir" d="M98 50q14-12 19 1q-5-1-8 1q6 2 7 7q-9 0-18-5z"/><path class="mo-asa-pena" d="M17 50q-5-3-9-1M17 55q-5 0-8 2M103 50q5-3 9-1M103 55q5 0 8 2"/></g>
            <g class="mo-orel mo-orel-engrenagem"><circle class="mo-engrenagem mo-engrenagem-esq" cx="16" cy="54" r="7.4"/><circle class="mo-engrenagem mo-engrenagem-dir" cx="104" cy="54" r="7.4"/><circle class="mo-engrenagem-miolo" cx="16" cy="54" r="2.6"/><circle class="mo-engrenagem-miolo" cx="104" cy="54" r="2.6"/></g>
            <g class="mo-cab mo-cab-gato"><path class="mo-gato-orelha" d="M23 40l3-27 21 12z"/><path class="mo-gato-orelha" d="M97 40l-3-27-21 12z"/><path class="mo-gato-dentro" d="M28 31l1.6-12.5 9.6 5.8z"/><path class="mo-gato-dentro" d="M92 31l-1.6-12.5-9.6 5.8z"/></g>
            <g class="mo-cab mo-cab-retro"><circle cx="28" cy="30" r="2"/><circle cx="92" cy="30" r="2"/><circle cx="28" cy="76" r="2"/><circle cx="92" cy="76" r="2"/></g>
            <g class="mo-cab mo-cab-blindada"><path class="mo-blind-risco" d="M21 31h78M21 76h78"/><circle cx="25.5" cy="26.5" r="1.9"/><circle cx="94.5" cy="26.5" r="1.9"/><circle cx="25.5" cy="80" r="1.9"/><circle cx="94.5" cy="80" r="1.9"/><circle cx="60" cy="26.5" r="1.9"/></g>
            <g class="mo-cab mo-cab-cupula"><path class="mo-cupula" d="M29 27q0-24 31-24t31 24z"/><path class="mo-cupula-brilho" d="M38 19q3-9 13-11"/></g>
            <g class="mo-cab mo-cab-tv"><circle cx="93" cy="77" r="2.4"/><circle cx="86.5" cy="77" r="2.4"/></g>
            <!-- olhos: cada modelo tem o seu par -->
            <g class="helpy-olhos mo-olho mo-olho-redondos">
              <ellipse class="helpy-olho" cx="48" cy="51" rx="5.5" ry="6.5"/>
              <ellipse class="helpy-olho" cx="72" cy="51" rx="5.5" ry="6.5"/>
            </g>
            <g class="helpy-olhos mo-olho mo-olho-led"><rect class="helpy-olho" x="42" y="48" width="12" height="6" rx="2.2"/><rect class="helpy-olho" x="66" y="48" width="12" height="6" rx="2.2"/></g>
            <g class="helpy-olhos mo-olho mo-olho-grandes"><ellipse class="helpy-olho" cx="48" cy="51" rx="7.4" ry="8.4"/><ellipse class="helpy-olho" cx="72" cy="51" rx="7.4" ry="8.4"/></g>
            <g class="mo-olho mo-olho-grandes mo-brilho"><circle cx="50.5" cy="47.5" r="2.3"/><circle cx="74.5" cy="47.5" r="2.3"/><circle cx="46" cy="54" r="1.1"/><circle cx="70" cy="54" r="1.1"/></g>
            <g class="helpy-olhos mo-olho mo-olho-felizes"><path class="helpy-olho mo-traco" d="M42.5 53.5q5.5-8 11 0"/><path class="helpy-olho mo-traco" d="M66.5 53.5q5.5-8 11 0"/></g>
            <g class="helpy-olhos mo-olho mo-olho-estrela"><path class="helpy-olho" d="${e(48, 51.5, 7.5)}"/><path class="helpy-olho" d="${e(72, 51.5, 7.5)}"/></g>
            <g class="helpy-olhos mo-olho mo-olho-coracao"><path class="helpy-olho mo-olho-rosa" d="${h(48, 51, 6.2)}"/><path class="helpy-olho mo-olho-rosa" d="${h(72, 51, 6.2)}"/></g>
            <g class="helpy-olhos mo-olho mo-olho-ciclope"><rect class="helpy-olho" x="39" y="46" width="42" height="10" rx="5"/></g>
            <g class="helpy-olhos mo-olho mo-olho-pixel"><rect class="helpy-olho" x="43" y="46" width="10" height="10" rx="1.2"/><rect class="helpy-olho" x="67" y="46" width="10" height="10" rx="1.2"/></g>
            <!-- bocas (enfeites em volta do sorriso) -->
            <rect class="mo-boca mo-boca-dentinho mo-dente" x="57.2" y="63.2" width="5.6" height="4.2" rx="1"/>
            <path class="mo-boca mo-boca-bigode mo-bigode" d="M60 59.5c-3-3.4-8.5-3.6-11.5-.4c-1.3 1.4-3 1.6-4.5.6c1 3.6 5.2 4.6 8.4 3.3c3-1.2 5.3-1.6 7.6-1.6s4.6.4 7.6 1.6c3.2 1.3 7.4.3 8.4-3.3c-1.5 1-3.2.8-4.5-.6c-3-3.2-8.5-3-11.5.4z"/>
            <path class="mo-boca mo-boca-barbicha mo-barba" d="M53.5 69.5q6.5 5 13 0q-1.2 7.4-6.5 10.4q-5.3-3-6.5-10.4z"/>
            <g class="mo-boca mo-boca-grade"><rect class="mo-grade" x="48.5" y="59.5" width="23" height="9" rx="2.4"/><path class="mo-grade-risco" d="M54.3 59.5v9M60 59.5v9M65.7 59.5v9"/></g>
            <path class="mo-boca mo-boca-vampiro mo-dente" d="M53.6 63.2l1.8 4.6 1.8-4.2zM62.8 63.6l1.8 4.2 1.8-4.6z"/>
            <!-- skins: acessórios (só aparece o da skin escolhida) -->
            <g class="sk sk-terno"><path class="sk-paleto" d="${tronco}"/><path class="sk-camisa" d="M51 88h18l-9 15z"/><path class="sk-lapela" d="M51 88l7 13-9-4zM69 88l-7 13 9-4z"/><path class="sk-gravata" d="M54 89.5l6 3.2 6-3.2v6.4l-6-3.2-6 3.2z"/><circle class="sk-botao-terno" cx="60" cy="104" r="1.6"/></g>
            <g class="sk sk-copa"><path class="sk-camisa-copa" d="${tronco}"/><path class="sk-gola" d="M50 88q10 9 20 0"/><text class="sk-numero" x="60" y="106" text-anchor="middle">10</text></g>
            <!-- Total Express: camiseta azul-escura, mangas e boné vermelhos, logo no peito direito do Helpy -->
            <g class="sk sk-total">
              <path class="sk-total-camisa" d="${tronco}"/>
              <path class="sk-total-manga" d="M30 98a10 10 0 0 1 10-10h1v9H30z"/><path class="sk-total-manga" d="M90 98a10 10 0 0 0-10-10h-1v9h11z"/>
              <path class="sk-total-gola" d="M51 88q9 7 18 0"/>
              <!-- manga curta: só o começo do braço fica vermelho; o resto do braço é o do Helpy -->
              <path class="sk-total-manga-braco" d="M32 96Q27.8 96.7 24.8 98.4"/><path class="sk-total-manga-braco" d="M88 96Q92.2 95.3 95.4 93.4"/>
              <image class="sk-total-logo" href="assets/total-express.png" x="34" y="91.4" width="19" height="7.2" preserveAspectRatio="xMidYMid meet"/>
            </g>
            <g class="sk sk-total sk-total-cabeca">
              <path class="sk-total-bone" d="M27 31q1-23 33-23t33 23z"/>
              <path class="sk-total-costura" d="M60 8.5v22.5M44 11q-3 9-3 20M76 11q3 9 3 20"/>
              <image class="sk-total-logo sk-total-logo-bone" href="assets/total-express.png" x="48.5" y="16.5" width="23" height="8.7" preserveAspectRatio="xMidYMid meet"/>
              <circle class="sk-total-botao" cx="60" cy="8.5" r="2.6"/>
              <ellipse class="sk-total-aba" cx="60" cy="32" rx="38" ry="4.6"/>
            </g>
            <!-- Verão: menino sem camisa (só a bermuda florida) · menina de biquíni -->
            <g class="sk sk-verao">
              <g class="hg-masc"><path class="sk-bermuda" d="M30 101h60v7H30z"/><g class="sk-bermuda-flor"><circle cx="38" cy="105" r="1.7"/><circle cx="51" cy="104.4" r="1.4"/><circle cx="70" cy="105" r="1.7"/><circle cx="83" cy="104.4" r="1.4"/></g><path class="sk-bermuda-cordao" d="M58 101.5l-1.6 4.2M62 101.5l1.6 4.2"/></g>
              <g class="hg-fem">
                <path class="sk-biquini-alca" d="M45 92L42.5 88.4M75 92l2.5-3.6M55.6 93.6q4.4-1.8 8.8 0M44.6 96.2L31 97M75.4 96.2L89 97"/>
                <path class="sk-biquini" d="M44.4 91.6q6.4-3.4 12 1.6q-1.8 6.2-6.4 6.6q-5.2-1.4-5.6-8.2z"/><path class="sk-biquini" d="M75.6 91.6q-6.4-3.4-12 1.6q1.8 6.2 6.4 6.6q5.2-1.4 5.6-8.2z"/>
                <g class="sk-biquini-bola"><circle cx="49" cy="94" r=".9"/><circle cx="52" cy="96.6" r=".8"/><circle cx="71" cy="94" r=".9"/><circle cx="68" cy="96.6" r=".8"/></g>
                <path class="sk-biquini" d="M32 103h56v5H32z"/><path class="sk-biquini-laco" d="M33 103.6l-3.4-2v4zM33 103.6l-3 3.6 3.6.6z"/>
              </g>
            </g>
            <!-- Natal: casaco de Papai Noel (gola e faixa de pelinho, cinto com fivela dourada) -->
            <g class="sk sk-natal">
              <path class="sk-natal-casaco" d="${tronco}"/><path class="sk-natal-pelo" d="M57.5 89h5v19h-5z"/>
              <rect class="sk-natal-cinto" x="30" y="100" width="60" height="4.6"/><rect class="sk-natal-fivela" x="55.4" y="99.2" width="9.2" height="6.2" rx="1.2"/>
              <path class="sk-natal-gola" d="M44.5 88.6q15.5 7 31 0"/>
              <g class="hg-fem sk-natal-azevinho"><path class="sk-azevinho-folha" d="M40 93.5q3-3.5 6.5-1q-3 3.5-6.5 1zM46.5 92.5q3.5-2.6 6.2.6q-3.6 2.6-6.2-.6z"/><circle class="sk-azevinho-bola" cx="46.4" cy="94.6" r="1.6"/><circle class="sk-azevinho-bola" cx="48.6" cy="95.8" r="1.3"/></g>
            </g>
            <!-- São João: camisa xadrez (vestidinho rosa na menina), remendo e lenço no pescoço -->
            <g class="sk sk-junino">
              <path class="sk-xadrez" d="${tronco}"/>
              <path class="sk-xadrez-linha" d="M33 93h54M30.5 98h59M30 103h60M38 88.6v19.4M46 88v20M54 88v20M66 88v20M74 88v20M82 88.6v19.4"/>
              <path class="sk-remendo" d="M70 99.5h7.5v6H70z"/>
              <path class="sk-lenco" d="M47.5 88h25l-12.5 10.5z"/><g class="sk-lenco-bola"><circle cx="54" cy="90.4" r=".9"/><circle cx="66" cy="90.4" r=".9"/><circle cx="60" cy="94.4" r=".9"/></g>
            </g>
            <!-- Pirata: bandana de bolinhas, tapa-olho e camisa listrada -->
            <g class="sk sk-pirata">
              <path class="sk-pirata-camisa" d="${tronco}"/><path class="sk-pirata-listra" d="M31 95.5h58M30 102h60"/>
            </g>
            <!-- Chef: chapéu bufante e dólmã de botões -->
            <g class="sk sk-chef">
              <path class="sk-chef-dolma" d="${tronco}"/><path class="sk-chef-lenco" d="M50 88h20l-10 9z"/>
              <g class="sk-chef-botao"><circle cx="53" cy="100" r="1.6"/><circle cx="67" cy="100" r="1.6"/><circle cx="53" cy="105.4" r="1.6"/><circle cx="67" cy="105.4" r="1.6"/></g>
            </g>
            <!-- Astronauta: capacete de vidro, gola e traje com painel -->
            <g class="sk sk-astro">
              <path class="sk-astro-traje" d="${tronco}"/><rect class="sk-astro-painel" x="51" y="94" width="18" height="9" rx="2"/>
              <circle class="sk-astro-led" cx="55.5" cy="98.5" r="1.6"/><circle class="sk-astro-led sk-astro-led-2" cx="60" cy="98.5" r="1.6"/><circle class="sk-astro-led sk-astro-led-3" cx="64.5" cy="98.5" r="1.6"/>
              <rect class="sk-astro-gola" x="32" y="84" width="56" height="8" rx="4"/>
            </g>
            <!-- Mago: chapéu pontudo com estrelas e manto -->
            <g class="sk sk-mago">
              <path class="sk-mago-manto" d="${tronco}"/><path class="sk-mago-estrela" d="${e(43, 100, 3)} ${e(76, 97, 2.4)} ${e(62, 105, 1.8)}"/>
            </g>
            <!-- Ninja: faixa na testa, máscara e kimono escuro -->
            <g class="sk sk-ninja">
              <path class="sk-ninja-gi" d="${tronco}"/><path class="sk-ninja-gola" d="M48 88l12 12 12-12"/><rect class="sk-ninja-cinto" x="30" y="101" width="60" height="4"/>
            </g>
            <!-- Realeza: coroa com joias e capa de arminho -->
            <g class="sk sk-rei">
              <path class="sk-rei-capa" d="${tronco}"/><path class="sk-rei-arminho" d="M35 89h50q-3 8-25 8t-25-8z"/>
              <g class="sk-rei-ponto"><circle cx="45" cy="92" r="1.1"/><circle cx="55" cy="94.5" r="1.1"/><circle cx="65" cy="94.5" r="1.1"/><circle cx="75" cy="92" r="1.1"/></g>
            </g>
            <!-- Cientista: óculos de laboratório na testa e jaleco -->
            <g class="sk sk-cientista">
              <path class="sk-jaleco" d="${tronco}"/><path class="sk-jaleco-lapela" d="M51 88l9 12 9-12M60 100v8"/>
              <rect class="sk-jaleco-bolso" x="69" y="98" width="11" height="7" rx="1.5"/><path class="sk-caneta" d="M72.5 99v-4.5"/><path class="sk-caneta sk-caneta-2" d="M76.5 99v-4"/>
            </g>
            <!-- Halloween: chapéu de bruxa, morceguinho e roupa de abóbora -->
            <g class="sk sk-halloween">
              <path class="sk-abobora" d="${tronco}"/><path class="sk-abobora-cara" d="M45 97l4-4.5 4 4.5zM67 97l4-4.5 4 4.5zM49 101.5q11 5 22 0l-2.6 3.2-2.8-2-2.8 2.6-2.8-2.6-2.8 2.6-2.8-2.6-2.8 2z"/>
            </g>
            <!-- Policial: quepe com distintivo, farda azul com estrela dourada, bolso e cinto -->
            <g class="sk sk-policial">
              <path class="sk-pol-farda" d="${tronco}"/><path class="sk-pol-gola" d="M50 88l10 8 10-8"/>
              <rect class="sk-pol-bolso" x="39" y="95" width="12" height="7" rx="1.5"/><path class="sk-pol-distintivo" d="${e(71, 98, 4.6)}"/>
              <rect class="sk-pol-cinto" x="30" y="103" width="60" height="3.6"/><rect class="sk-pol-fivela" x="57" y="102.4" width="6" height="4.8" rx="1"/>
            </g>
            <!-- CHAPÉUS (Vestiário · aba Chapéus): só aparece o escolhido (m-ch-…). As skins não têm mais nada na cabeça -->
            <g class="ch ch-verao">
              <rect class="sk-lente" x="36.5" y="43" width="21" height="15" rx="6.5"/><rect class="sk-lente" x="62.5" y="43" width="21" height="15" rx="6.5"/><path class="sk-armacao" d="M57.5 49h5M36.5 47l-6-2M83.5 47l6-2"/><path class="sk-reflexo" d="M41 47l6 0M67 47l6 0"/>
            </g>
            <g class="ch ch-natal">
              <path class="sk-gorro" d="M24 33q2-24 34-26q26-1 40 14q5 6 7 15l-9-4q-34-12-72 1z"/><rect class="sk-gorro-aba" x="19" y="26" width="82" height="11" rx="5.5"/><circle class="sk-pompom" cx="106" cy="38" r="6.5"/>
            </g>
            <g class="ch ch-junino">
              <path class="sk-palha" d="M37 29q0-23 23-23t23 23z"/><rect class="sk-fita" x="37.5" y="21" width="45" height="5"/><ellipse class="sk-palha-aba" cx="60" cy="30" rx="47" ry="7.5"/><path class="sk-remendo" d="M45 11h7v7h-7z"/><path class="sk-palha-fio" d="M28 33l-6 6M92 33l6 6"/>
            </g>
            <g class="ch ch-pirata">
              <path class="sk-bandana" d="M21 40q1-22 39-23q38 1 39 23q-39-9-78 0z"/>
              <path class="sk-bandana" d="M96 33l11-5-1.5 10.5zM97 37l9.5 8-9.5 2.5z"/>
              <g class="sk-bandana-bola"><circle cx="44" cy="25" r="2"/><circle cx="60" cy="22" r="2"/><circle cx="76" cy="25" r="2"/><circle cx="88" cy="31.5" r="1.8"/><circle cx="32" cy="31.5" r="1.8"/><circle cx="52" cy="31" r="1.6"/><circle cx="68" cy="31" r="1.6"/></g>
              <path class="sk-tapa-fio" d="M27 38.5L65 46.5M79 47.5L99 42"/>
              <ellipse class="sk-tapa" cx="72" cy="51" rx="8.2" ry="8.6"/>
            </g>
            <g class="ch ch-chef">
              <path class="sk-chef-chapeu" d="M34 29q-11 0-11-9q0-9 10-8q2-8 11-7q5-5 16-4q11-1 16 4q9-1 11 7q10-1 10 8q0 9-11 9z"/>
              <rect class="sk-chef-faixa" x="33" y="23" width="54" height="10" rx="3"/>
            </g>
            <g class="ch ch-astro">
              <ellipse class="sk-astro-capacete" cx="60" cy="48" rx="48" ry="45"/>
              <path class="sk-astro-brilho" d="M22 42q5-22 28-30M26 54q-1-4-.6-8"/>
            </g>
            <g class="ch ch-mago" transform="translate(0 -2.5)">
              <path class="sk-mago-chapeu" d="M31 30Q49 22 57 5q2-5 7-3Q66 18 90 30z"/>
              <path class="sk-mago-faixa" d="M39 25q22-5 45 0v4q-23-5-45 0z"/>
              <ellipse class="sk-mago-aba" cx="60" cy="30" rx="44" ry="7"/>
              <path class="sk-mago-estrela" d="${e(62, 14, 4)} ${e(50, 19, 2.2)}"/>
            </g>
            <g class="ch ch-ninja">
              <path class="sk-ninja-mascara" d="M31.5 58h57v2q0 10-11 10h-35q-11 0-11-10z"/>
              <path class="sk-ninja-pontas" d="M20 30q-9 1-13 9M20 32q-7 6-7 14"/>
              <rect class="sk-ninja-faixa" x="19" y="27" width="82" height="7" rx="3"/>
              <rect class="sk-ninja-placa" x="50" y="25.5" width="20" height="10" rx="2"/><path class="sk-ninja-risco" d="M54 30.5h12"/>
            </g>
            <g class="ch ch-rei">
              <path class="sk-rei-coroa" d="M35 29l-3-19 12 8 16-13 16 13 12-8-3 19z"/>
              <rect class="sk-rei-coroa-base" x="34" y="25" width="52" height="6" rx="2"/>
              <circle class="sk-rei-joia" cx="60" cy="17" r="2.8"/><circle class="sk-rei-joia sk-rei-joia-2" cx="45" cy="22" r="2"/><circle class="sk-rei-joia sk-rei-joia-2" cx="75" cy="22" r="2"/>
            </g>
            <g class="ch ch-cientista">
              <rect class="sk-oculos-tira" x="20" y="27" width="80" height="5" rx="2.5"/>
              <circle class="sk-oculos-lab" cx="47" cy="29.5" r="7"/><circle class="sk-oculos-lab" cx="73" cy="29.5" r="7"/>
              <circle class="sk-oculos-lente" cx="47" cy="29.5" r="4.4"/><circle class="sk-oculos-lente" cx="73" cy="29.5" r="4.4"/>
            </g>
            <g class="ch ch-policial">
              <path class="sk-pol-quepe" d="M27 30q2-23 33-24q31 1 33 24z"/>
              <rect class="sk-pol-faixa" x="27" y="24.5" width="66" height="6.5" rx="2"/>
              <path class="sk-pol-aba" d="M25 30.5h70q-5 8-35 8t-35-8z"/>
              <path class="sk-pol-escudo" d="M60 10.5l7.5 3v5.5q0 5.5-7.5 8.5q-7.5-3-7.5-8.5v-5.5z"/><path class="sk-pol-escudo-estrela" d="${e(60, 18.5, 3)}"/>
            </g>
            <g class="ch ch-cartola" transform="translate(0 -3)"><rect class="chx-preto" x="40" y="1" width="40" height="28" rx="3"/><rect class="chx-fita-vermelha" x="40" y="19.5" width="40" height="6"/><ellipse class="chx-preto" cx="60" cy="30" rx="31" ry="5"/><path class="chx-brilho" d="M45 5v12"/></g>
            <g class="ch ch-bone"><path class="chx-bone" d="M27 31q1-23 33-23t33 23z"/><path class="chx-bone-costura" d="M60 8.5v22.5M44 11q-3 9-3 20M76 11q3 9 3 20"/><circle class="chx-bone-botao" cx="60" cy="8.5" r="2.6"/><path class="chx-bone-aba" d="M66 31q22-5 40 3q-14 6-40 1z"/></g>
            <g class="ch ch-cowboy" transform="translate(0 -3)"><path class="chx-couro" d="M38 34q-3-21 9-23q7 5 13 0q6 5 13 0q12 2 9 23z"/><rect class="chx-couro-fita" x="38.2" y="25" width="43.6" height="5" rx="1"/><path class="chx-couro" d="M10 23q8 8 50 8t50-8q-2 13-16 15.5q-14 2.5-34 2.5t-34-2.5q-14-2.5-16-15.5z"/><path class="chx-estrela" d="M60 16l1.5 3h3.2l-2.6 2 1 3.2-3.1-2-3.1 2 1-3.2-2.6-2h3.2z"/></g>
            <g class="ch ch-obra"><path class="chx-obra" d="M26 32q0-27 34-27t34 27z"/><path class="chx-obra-risco" d="M60 5v27M47 8q-4 10-4 24M73 8q4 10 4 24"/><rect class="chx-obra" x="19" y="28.5" width="82" height="6.5" rx="3.2"/></g>
            <g class="ch ch-festa" transform="translate(0 -3)"><path class="chx-festa" d="M60 1l18 30H42z"/><path class="chx-festa-listra" d="M51.5 17h17M47 24.5h26M56 9.5h8"/><g class="chx-festa-bola"><circle cx="55" cy="21" r="1.5"/><circle cx="66" cy="14" r="1.4"/><circle cx="63" cy="27.5" r="1.5"/></g><circle class="chx-pompom-amarelo" cx="60" cy="1.5" r="4.2"/></g>
            <g class="ch ch-touca"><path class="chx-touca" d="M26 33q0-30 34-30t34 30z"/><path class="chx-touca-trama" d="M38 10v18M49 5.5v22.5M60 4v24M71 5.5v22.5M82 10v18"/><rect class="chx-touca-barra" x="23" y="26" width="74" height="10" rx="5"/><circle class="chx-pompom-branco" cx="60" cy="3" r="6"/></g>
            <g class="ch ch-boina"><ellipse class="chx-boina" cx="56" cy="24" rx="36" ry="10.5" transform="rotate(-7)"/><path class="chx-boina-aba" d="M27 31q33 6 64-2"/><circle class="chx-boina" cx="54" cy="13" r="2.6"/></g>
            <g class="ch ch-formatura" transform="translate(0 -3)"><path class="chx-preto" d="M39 21h42v10q-21 5-42 0z"/><path class="chx-preto" d="M60 5l40 11-40 11-40-11z"/><path class="chx-borla-fio" d="M60 16l26 6.5v11"/><path class="chx-borla" d="M83.5 33h5l1.2 7h-7.4z"/><circle class="chx-borla" cx="60" cy="16" r="2.2"/></g>
            <g class="ch ch-viking"><path class="chx-chifre" d="M33 22q-17-1-20-19q9 9 21 9z"/><path class="chx-chifre" d="M87 22q17-1 20-19q-9 9-21 9z"/><path class="chx-viking" d="M29 32q0-26 31-26t31 26z"/><path class="chx-viking-risco" d="M60 6v26"/><rect class="chx-viking-faixa" x="27" y="26.5" width="66" height="6.5" rx="2"/><g class="chx-rebite"><circle cx="36" cy="29.7" r="1.4"/><circle cx="48" cy="29.7" r="1.4"/><circle cx="72" cy="29.7" r="1.4"/><circle cx="84" cy="29.7" r="1.4"/></g></g>
            <g class="ch ch-coelho"><path class="chx-tiara" d="M27 31q33-21 66 0"/><ellipse class="chx-orelha" cx="46" cy="13" rx="7.5" ry="15" transform="rotate(-14)"/><ellipse class="chx-orelha-dentro" cx="46" cy="14" rx="3.6" ry="10" transform="rotate(-14)"/><ellipse class="chx-orelha" cx="74" cy="13" rx="7.5" ry="15" transform="rotate(14)"/><ellipse class="chx-orelha-dentro" cx="74" cy="14" rx="3.6" ry="10" transform="rotate(14)"/></g>
            <g class="ch ch-marinheiro"><path class="chx-marinheiro" d="M31 29q1-17 29-17t29 17z"/><rect class="chx-marinheiro" x="25" y="25" width="70" height="8" rx="4"/><path class="chx-marinheiro-fita" d="M33 23.5q27-5 54 0"/><path class="chx-ancora" d="M60 15v8M57 17h6M56 21q4 3 8 0"/></g>
            <g class="ch ch-flores"><path class="chx-folha" d="M28 30q-6-6-1-11q6 4 1 11zM92 30q6-6 1-11q-6 4-1 11zM39 22q-3-7 3-10q3 6-3 10zM81 22q3-7-3-10q-3 6 3 10z"/><path class="chx-tiara-verde" d="M24 31q36-20 72 0"/><g class="chx-flor chx-flor-rosa"><circle cx="32" cy="26" r="4"/><circle cx="88" cy="26" r="4"/></g><g class="chx-flor chx-flor-amarela"><circle cx="46" cy="19.5" r="4.3"/><circle cx="74" cy="19.5" r="4.3"/></g><g class="chx-flor chx-flor-lilas"><circle cx="60" cy="17" r="5"/></g><g class="chx-miolo"><circle cx="32" cy="26" r="1.5"/><circle cx="88" cy="26" r="1.5"/><circle cx="46" cy="19.5" r="1.6"/><circle cx="74" cy="19.5" r="1.6"/><circle cx="60" cy="17" r="1.8"/></g></g>
          </svg>`;
  }

  /**
   * @param {HTMLElement} raiz  elemento que contém .helpy-avatar
   * @param {HTMLElement} feed  onde os balões aparecem
   * @param {object} opcoes     { maxMensagens, balao }
   *   balao: mostra UMA fala por vez, como balão sobre a cabeça do Helpy.
   */
  constructor(raiz, feed, opcoes = {}) {
    this.raiz = raiz;
    this.feed = feed;
    this.maxMensagens = opcoes.maxMensagens || 30;
    this.balao = !!opcoes.balao;
    this.geracao = 0;          // muda em calar(): falas antigas da fila são descartadas
    this._soltar = null;
    this.fila = Promise.resolve();
    this._ligarCarinho();
    // clique simples no Helpy: cada página pode trocar (no Controle NC ele oferece o filtro por tipo)
    // (o Meus lembretes troca: um clique oferece um lembrete) · conversa desligada (Crachás › Recursos): sem o bate-papo
    this.aoClicar = () => {
      if (!Helpy.conversa()) { this.dizer('Tô aqui se precisar 😉', { humor: 'acenando', atraso: 150 }); return; }
      if (Math.random() < 0.34) {
        this.dizer('Hehe, me chamou? 👀', {
          humor: 'acenando', atraso: 150,
          acoes: [
            { rotulo: '👋 Só um oi', fn: () => this.dizer('Oi, oi! 😄💚 Bom te ver!', { humor: 'feliz', atraso: 150 }) },
            { rotulo: '😅 Foi sem querer', fn: () => this.dizer('Tranquilo! Tô aqui se precisar 😉', { humor: 'piscando', atraso: 150 }) },
          ],
        });
        return;
      }
      this.dizer(Helpy.sortear(['Oi! 😄 Tô aqui se precisar!', 'Psiu: segura o clique e passa o mouse em mim que eu ganho carinho 🥰']), { humor: 'acenando', atraso: 150 });
    };
  }

  /** Descarta as falas que ainda estão na fila (ex.: o usuário mudou de tela). */
  calar() {
    this.geracao++;
    if (this._soltar) this._soltar();
  }

  humor(nome, duracao = 0) {
    const avatar = this.raiz.querySelector('.helpy-avatar:not(.skin-mini .helpy-avatar)');
    if (!avatar) return;
    avatar.classList.remove(...Helpy.HUMORES);
    if (nome === 'feliz' && (window.HelpyHumor?.valor() ?? 100) < 25) nome = 'triste';   // de humor baixo, a cara de sempre é a triste
    if (nome) avatar.classList.add(nome);
    if (duracao) setTimeout(() => avatar.classList.remove(nome), duracao);
  }

  /**
   * Fala em fila (uma mensagem depois da outra), com indicador de digitação.
   * segurar: no modo balão, a fala fica na tela até o usuário escolher uma ação
   * (usado nas dicas), e só então a próxima fala aparece.
   * aoMostrar: chamado quando o balão aparece na tela (ex.: pôr o Helpy em foco).
   * layout: balão centralizado com botões do mesmo tamanho —
   *   'coluna' (um embaixo do outro), 'lado' (um do lado do outro) ou 'skins' (cardzinhos).
   */
  dizer(html, { acoes = [], tipo = '', humor = 'feliz', atraso = 550, segurar = false, aoMostrar = null, layout = '', som } = {}) {
    const geracao = this.geracao;
    // som: o nome de um som (Helpy.SONS), '' ou false = calado; sem som, ele escolhe pelo humor da fala
    const somFala = som === undefined ? { nome: Helpy.somDaFala({ tipo, humor, acoes }), auto: true } : { nome: som || '', auto: false };
    this.fila = this.fila.then(() => this._trabalho).then(() => (geracao === this.geracao
      ? this._falar(html, acoes, tipo, humor, atraso, segurar, geracao, aoMostrar, layout, somFala)
      : null));
    return this.fila;
  }

  _falar(html, acoes, tipo, humor, atraso, segurar, geracao, aoMostrar, layout = '', somFala = null) {
    return new Promise((resolver) => {
      this.desativarAcoes();
      if (this.estado && this.estado !== 'acordado') { this.estado = 'acordado'; this.raiz.querySelector('.helpy-avatar:not(.skin-mini .helpy-avatar)')?.classList.remove('afk'); }
      if (this.balao) this.feed.replaceChildren();
      this.humor('pensando');
      const digitando = document.createElement('div');
      digitando.className = 'helpy-msg helpy-digitando';
      digitando.innerHTML = '<span></span><span></span><span></span>';
      this.feed.appendChild(digitando);
      this._rolar();

      setTimeout(() => {
        digitando.remove();
        if (geracao !== this.geracao) { resolver(null); return; }   // foi calado enquanto "digitava"
        // os botões de resposta ficam SEMPRE centralizados e do mesmo tamanho:
        // poucos e curtinhos lado a lado; o resto um embaixo do outro
        const botoes = acoes.filter((a) => !a.separador);
        if (!layout && botoes.length) {
          const curto = (a) => String(a.rotulo || '').replace(/<[^>]*>/g, '').trim().length <= 14;
          layout = botoes.length <= 3 && botoes.length === acoes.length && botoes.every(curto) ? 'lado' : 'coluna';
        }
        const msg = document.createElement('div');
        msg.className = `helpy-msg ${tipo ? `helpy-msg-${tipo}` : ''} ${layout ? `helpy-msg-centro helpy-msg-${layout}` : ''}`;
        // 'musica' (ele cantando): só as notinhas, sem o nome
        msg.innerHTML = layout === 'musica' ? html : Helpy.comNome(html);
        if (acoes.length) {
          const linha = document.createElement('div');
          linha.className = `helpy-acoes ${layout ? `helpy-acoes-${layout}` : ''}`;
          if (layout === 'lado') linha.style.setProperty('--colunas', botoes.length);
          acoes.forEach((acao) => {
            // { separador: true }: uma linha separando grupos de botões
            if (acao.separador) { const sep = document.createElement('hr'); sep.className = 'helpy-acoes-sep'; linha.appendChild(sep); return; }
            const botao = document.createElement('button');
            botao.type = 'button';
            botao.className = `helpy-acao ${acao.destaque ? 'helpy-acao-destaque' : ''}`;
            botao.innerHTML = acao.rotulo;
            botao.addEventListener('click', () => {
              const somBotao = Helpy.somDoBotao(acao);
              if (somBotao) Helpy.som(somBotao);
              this.desativarAcoes();
              botao.classList.add('escolhida');
              if (this._soltar) this._soltar();
              acao.fn();
            });
            linha.appendChild(botao);
          });
          msg.appendChild(linha);
        }
        this.feed.appendChild(msg);
        while (this.feed.children.length > this.maxMensagens) this.feed.firstElementChild.remove();
        this._rolar();
        this.humor(humor);
        if (somFala?.nome) Helpy.som(somFala.nome, { auto: somFala.auto });
        aoMostrar?.(msg);
        if (this.balao && segurar && acoes.length) {
          this._soltar = () => { this._soltar = null; resolver(msg); };
        } else {
          resolver(msg);
        }
      }, atraso);
    });
  }

  /* ---------- Jeito de amigo: horários, água e cochilo ----------
     Turno: 8:00 às 17:48, almoço às 12:00. O que já foi dito hoje fica
     guardado (o M-Utility troca de página e o Helpy não pode repetir). */

  /** Como o Helpy chama a pessoa: só o primeiro nome ("MURILO N.B" → "Murilo"); o Total Guest fica inteiro. */
  static apelido(nome) {
    const limpo = String(nome || '').trim().replace(/\s+/g, ' ');
    if (/^total guest$/i.test(limpo)) return 'Total Guest';
    if (/^suporte cx$/i.test(limpo)) return 'Suporte CX';
    if (/^cross etr$/i.test(limpo)) return 'Cross ETR';
    const primeiro = limpo.split(' ')[0] || '';
    return primeiro.charAt(0).toLocaleUpperCase('pt-BR') + primeiro.slice(1).toLocaleLowerCase('pt-BR');
  }

  /** "Bom dia" / "Boa tarde" / "Boa noite" conforme a hora. */
  static saudacao(agora = new Date()) {
    const h = agora.getHours();
    return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  }

  /** Um item qualquer da lista. */
  static sortear(lista) { return lista[Math.floor(Math.random() * lista.length)]; }

  /* ---------- Sons do Helpy (assets/sons/helpy/*.ogg) ----------
     Cada ação tem o seu sonzinho, para perceber quando ele quer atenção.
     Um nome pode ter vários arquivos (sorteia um) e uma velocidade (rate).
     Ligar/desligar: engrenagem da mesinha › Efeitos Sonoros (fica neste computador). */
  static SONS = {
    sim: 'afirmativo.ogg',                // você escolheu o "sim" (o botão em destaque)
    nao: 'negativo.ogg',                  // "não", "agora não", PIN errado
    ok: 'ok.ogg',                         // ligou/desligou algo, passou para a próxima etapa
    saiu: 'saiu.ogg',                     // cancelou, voltou, fechou sem salvar
    feliz: ['feliz1.ogg', 'feliz2.ogg', 'feliz3.ogg'],   // deu certo
    celebracao: 'celebracao.ogg',         // comemorando
    anuncio: 'anuncio.ogg',               // vai anunciar algo (avisos, Desafio da Água)
    agua: 'anuncio.ogg',                  // chamada do Desafio da Água
    aflito: 'aflito.ogg',                 // você não quis beber água agora 🥺
    alarme: 'alarme.ogg',                 // chegou a hora de um lembrete (toca até responder)
    curioso: 'curioso.ogg',               // ele pensa em algo
    interrogacao: 'interrogacao.ogg',     // ele te pergunta algo
    confuso: 'confuso.ogg',               // desconfiado / não entendeu
    concentrado: 'concentrado.ogg',       // trabalhando (tela de carregamento)
    falando: 'falando.ogg',               // oi, conversa
    assustado: 'assustado.ogg',           // acordou de susto do cochilo
    carinho: 'carinho.ogg',               // carinho no Helpy
    rindo: 'rindo.ogg',                   // agradece o carinho, dá risada
    liberado: 'liberado.ogg',             // PIN certo
    fiufiu: 'fiufiu.ogg',                 // provando um visual no Vestiário
    uau: 'uau.ogg',                       // salvou o visual novo
    natal: { a: 'jingle-bells.ogg', rate: 1.5 },   // skin de Natal (Jingle Bells 1.5x mais rápido)
    halloween: 'risada-malefica.ogg',     // skin de Halloween
    policial: 'wiuwiu.ogg',               // skin de Policial
    lixo: 'lixo.ogg',                     // jogou um ticket no lixo (cai no fim do som)
    musica: ['musica1.ogg', 'musica2.ogg', 'musica3.ogg'],   // três cliques: ele canta
    tchau: 'tchau.ogg',                   // saiu da conta (com tchauzinho)
  };
  /** Skins que têm som próprio (tocam ao vestir no Vestiário). */
  static SOM_DA_SKIN = { natal: 'natal', halloween: 'halloween', policial: 'policial' };
  /** Três cliques (ele canta): essas skins têm uma 4ª música, o som delas. */
  static CANTO_DA_SKIN = { natal: 'natal', policial: 'policial' };
  static CHAVE_SOM = 'mutility-helpy-som';
  static somLigado() { try { return localStorage.getItem(Helpy.CHAVE_SOM) !== 'nao'; } catch { return true; } }
  static ligarSom(sim) { try { localStorage.setItem(Helpy.CHAVE_SOM, sim ? 'sim' : 'nao'); } catch { /* sem storage */ } if (!sim) Helpy.pararSom(); }
  /**
   * Toca um som do Helpy. auto: som escolhido sozinho por uma fala (não toca se outro
   * som acabou de tocar, para não embolar). loop: repete até Helpy.pararSom().
   * Devolve o <audio> que está tocando (ou null).
   */
  static som(nome, { auto = false, volume = .6, loop = false } = {}) {
    let def = Helpy.SONS[nome];
    if (!def || !Helpy.somLigado()) return null;
    const agora = Date.now();
    if (auto && agora - (Helpy._somEm || 0) < 1500) return null;
    // o som do lixo está no meio da cena: a fala automática não corta ele
    const seg = Helpy._segurar;
    if (auto && seg && !seg.paused && !seg.ended) return null;
    Helpy._somEm = agora;
    if (Array.isArray(def)) def = Helpy.sortear(def);
    const { a: arquivo, rate = 1 } = typeof def === 'string' ? { a: def } : def;
    try {
      Helpy._audios = Helpy._audios || {};
      const base = Helpy._audios[arquivo] || (Helpy._audios[arquivo] = Object.assign(new Audio(`assets/sons/helpy/${arquivo}`), { preload: 'auto' }));
      Helpy.pararSom();   // um som de cada vez: o novo corta o anterior
      const a = base.cloneNode();
      a.volume = volume;
      a.loop = loop;
      a.playbackRate = rate;
      a.preservesPitch = false;   // mais rápido = mais agudo, como uma musiquinha acelerada
      Helpy._tocando = a;
      a.play().catch(() => { /* o navegador só deixa tocar depois do primeiro clique na página */ });
      return a;
    } catch { return null; }
  }
  /** Para o som que está tocando (o alarme do lembrete, a música…). */
  static pararSom() {
    const a = Helpy._tocando;
    if (!a) return;
    try { a.loop = false; a.pause(); } catch { /* já parou */ }
    a.dispatchEvent(new Event('ended'));   // quem espera o fim (lixo, tchau) não fica preso
    Helpy._tocando = null;
  }
  /** Quanto dura um som que começou a tocar (ms, já com a velocidade). Sem som: o padrão. */
  static duracaoSom(a, padrao = 1500) {
    if (!a) return Promise.resolve(padrao);
    const calc = () => (Number.isFinite(a.duration) && a.duration > 0 ? (a.duration * 1000) / (a.playbackRate || 1) : padrao);
    if (a.readyState >= 1) return Promise.resolve(calc());
    return new Promise((ok) => {
      const t = setTimeout(() => ok(padrao), 1200);
      a.addEventListener('loadedmetadata', () => { clearTimeout(t); ok(calc()); }, { once: true });
    });
  }
  /** Espera o som acabar (ou no máximo `max` ms). */
  static fimDoSom(a, max = 6000) {
    if (!a) return Promise.resolve();
    return new Promise((ok) => {
      const t = setTimeout(ok, max);
      a.addEventListener('ended', () => { clearTimeout(t); ok(); }, { once: true });
      a.addEventListener('error', () => { clearTimeout(t); ok(); }, { once: true });
    });
  }
  /** O som que combina com uma fala (quando a página não escolheu um). */
  static somDaFala({ tipo, humor, acoes }) {
    if (tipo === 'sucesso') return 'feliz';
    if (humor === 'comemorando') return 'celebracao';
    if (tipo === 'alerta' || humor === 'alerta') return 'anuncio';
    if (humor === 'desconfiado') return 'confuso';
    if (acoes?.some((a) => !a.separador)) return 'interrogacao';
    if (humor === 'pensando') return 'curioso';
    if (humor === 'acenando') return 'falando';
    return '';
  }
  /** O som de um botão do balão: o destaque é o "sim"; cancelar/voltar é o "saiu"; "agora não"… é o "não". */
  static somDoBotao(acao) {
    if (acao.som !== undefined) return acao.som || '';
    const texto = String(acao.rotulo || '').replace(/<[^>]*>/g, '').toLowerCase();
    if (/\b(cancel|voltar|fechar|sair|deixa pra l)/.test(texto) || /←/.test(texto)) return 'saiu';
    if (/\b(n[ãa]o(?! sei)|agora n|daqui a pouco|tranquilo)/.test(texto)) return 'nao';
    return acao.destaque ? 'sim' : '';
  }

  /**
   * Tchau tchau: antes de sair da conta, todos os Helpys da tela acenam e ele dá tchau.
   * Devolve uma promessa que resolve quando o áudio acaba (no máximo 4 s).
   */
  static despedir() {
    document.querySelectorAll('.helpy-avatar').forEach((av) => av.classList.add('tchauzinho'));
    try { if (typeof helpy !== 'undefined' && helpy?.dizer) { helpy.calar?.(); helpy.dizer('Tchau tchau! 👋 Até a próxima!', { humor: 'acenando', atraso: 0, som: '' }); } } catch { /* página sem Helpy */ }
    const a = Helpy.som('tchau');
    return a ? Helpy.fimDoSom(a, 4000) : new Promise((ok) => setTimeout(ok, 900));
  }

  /**
   * Três cliques no Helpy: ele canta uma das musiquinhas (sorteada), dançando com notinhas no ar.
   * Três cliques de novo enquanto canta: ele para.
   */
  cantar() {
    const av = this.raiz?.querySelector('.helpy-avatar');
    if (this._cantando) { Helpy.pararSom(); return; }
    if (!Helpy.somLigado()) {
      this.dizer('Eu cantaria pra você 🎤 mas os <strong>Efeitos Sonoros</strong> estão desligados 🤐 Liga na engrenagem da mesinha!', { humor: 'piscando', atraso: 100, som: '' });
      return;
    }
    // com a skin de Natal ou de Policial, o som da skin entra como a 4ª música (Jingle Bells / Wiu Wiu)
    const daSkin = Helpy.CANTO_DA_SKIN[Helpy.skinAtual()];
    const a = Helpy.som(daSkin && Math.random() < 0.25 ? daSkin : 'musica');
    if (!a) return;
    this._cantando = true;
    this.calar?.();
    av?.classList.add('cantando');
    // cantando: boca aberta e olhos fechados; no balão, só as notinhas
    this.dizer(`<p class="helpy-so-notas">${Helpy.sortear(['🎵🎶🎵', '🎶🎵🎶', '🎵🎤🎶'])}</p>`, { humor: '', atraso: 0, som: '', layout: 'musica' });
    // notinhas subindo enquanto canta
    const pai = av?.parentElement;
    const nota = () => {
      if (!pai || !av) return;
      const n = document.createElement('span');
      n.className = 'helpy-nota-musical';
      n.textContent = Helpy.sortear(['♪', '♫', '♩', '♬']);
      const ra = av.getBoundingClientRect();
      const rp = pai.getBoundingClientRect();
      n.style.left = `${ra.left - rp.left + ra.width * (.15 + Math.random() * .7)}px`;
      n.style.top = `${ra.top - rp.top + ra.height * .2}px`;
      n.style.setProperty('--desvio', `${Math.round((Math.random() - .5) * 50)}px`);
      pai.appendChild(n);
      setTimeout(() => n.remove(), 1800);
    };
    const notas = setInterval(nota, 420);
    nota();
    Helpy.fimDoSom(a, 120000).then(() => {
      clearInterval(notas);
      this._cantando = false;
      av?.classList.remove('cantando');
      this.humor('feliz');
    });
  }

  /** Memória do dia (o que o Helpy já falou hoje). */
  static _dia() {
    const hoje = new Date().toDateString();
    let d = null;
    try { d = JSON.parse(localStorage.getItem('mutility-helpy-dia') || 'null'); } catch { d = null; }
    if (!d || d.dia !== hoje) d = { dia: hoje, feitos: [] };
    return d;
  }
  static _jaFez(chave) { return Helpy._dia().feitos.includes(chave); }
  static _fez(chave) {
    const d = Helpy._dia();
    if (!d.feitos.includes(chave)) d.feitos.push(chave);
    try { localStorage.setItem('mutility-helpy-dia', JSON.stringify(d)); } catch { /* sem storage: pode repetir */ }
  }

  /**
   * Oi do começo: na primeira vez do dia é "Bom dia, Fulano! ☀️ …";
   * depois disso, um "E aí" curtinho (para não dar bom dia a cada página).
   */
  oi(nome) {
    const primeira = !Helpy._jaFez('oi');
    Helpy._fez('oi');
    if (!Helpy.conversa()) return `${Helpy.saudacao()}, <strong>${nome}</strong>!`;   // sem bate-papo
    const h = new Date().getHours();
    if (primeira) {
      if (h < 8) return `${Helpy.saudacao()}, <strong>${nome}</strong>! Chegou cedo, hein ☕ Bora começar com calma.`;
      if (h < 12) {
        return Helpy.sortear([
          `Bom dia, <strong>${nome}</strong>! ☀️ Dormiu bem? Bora pra mais um dia!`,
          `Bom diaaa, <strong>${nome}</strong>! ☀️ Já tomou seu café? ☕`,
          `Opa, bom dia, <strong>${nome}</strong>! 😄 Que bom te ver por aqui.`,
        ]);
      }
      return `${Helpy.saudacao()}, <strong>${nome}</strong>! 😄 Bora lá?`;
    }
    return Helpy.sortear([`E aí, <strong>${nome}</strong>! 😄`, `Opa, <strong>${nome}</strong>! 👋`, `Voltou, <strong>${nome}</strong>! 😁`]);
  }

  /**
   * Liga o "jeito de amigo": avisos de almoço e saída, hora extra, água e cochilo.
   * podeFalar(): a página diz se é uma boa hora (ex.: não no meio de um cadastro).
   */
  viver({ nome = '', id: usuarioId = 'anon', podeFalar = () => true } = {}) {
    if (this._vivo) return;
    this._vivo = true;
    this.estado = 'acordado';
    const MIN = 60000;
    const SONOLENTO = 4 * MIN;
    const DORME = 8 * MIN;
    let ultimaAcao = Date.now();
    const avatar = () => this.raiz.querySelector('.helpy-avatar:not(.skin-mini .helpy-avatar)');
    const temDialogo = () => !!document.querySelector('dialog[open]');
    const livre = () => !document.hidden && !temDialogo() && !this._soltar && this.estado === 'acordado' && podeFalar();

    // ---- Cochilo: parado muito tempo, ele fica com sono e depois dorme (AFK)
    const acordar = () => {
      ultimaAcao = Date.now();
      if (this.estado === 'acordado') return;
      const dormia = this.estado === 'dormindo';
      this.estado = 'acordado';
      avatar()?.classList.remove('afk');
      this.humor(dormia ? 'surpreso' : 'feliz');
      if (dormia) Helpy.som('assustado');   // acordou de susto
      if (dormia && !temDialogo() && Helpy.conversa()) {
        this.dizer(Helpy.sortear([
          'Opa! 😳 Cochilei aqui... Voltei, voltei! Bora 💪',
          'Ahn?! 😳 Eu tava só descansando os olhos, juro 😅',
          `Eita, peguei no sono 😴 Já tô de pé, ${nome}!`,
        ]), { humor: 'surpreso', atraso: 300, som: '' });
      }
    };
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((ev) => document.addEventListener(ev, acordar, { passive: true, capture: true }));
    let ultimoMovimento = 0;
    document.addEventListener('pointermove', () => {
      const t = Date.now();
      if (t - ultimoMovimento > 1000) { ultimoMovimento = t; acordar(); }
    }, { passive: true });

    const vigiarSono = () => {
      if (document.hidden) return;
      const parado = Date.now() - ultimaAcao;
      if (this.estado === 'acordado' && parado > SONOLENTO && !this._soltar && !temDialogo()) {
        this.estado = 'sonolento';
        this.humor('sonolento');
      }
      if (this.estado === 'sonolento' && parado > DORME) {
        this.estado = 'dormindo';
        this.humor('dormindo');
        avatar()?.classList.add('afk');
      }
    };

    // ---- Horários do turno
    const H = (h, m = 0) => h * 60 + m;
    const agoraMin = () => { const d = new Date(); return H(d.getHours(), d.getMinutes()); };
    const ALMOCO = H(12);
    const SAIDA = H(17, 48);
    const diaUtil = () => true;   // a operação roda de segunda a domingo: os lembretes e o Desafio da Água valem todo dia
    const responder = (texto, humor = 'comemorando') => () => this.dizer(texto, { humor, atraso: 300 });

    const momentos = [
      { chave: 'almoco', de: ALMOCO - 15, ate: ALMOCO, falar: () => {
        const pratos = Helpy.sortear(['🍔🍟', '🍝🍕', '🍛🥗', '🍗🍚', '🌮🥪', '🍜🥟']);
        if (Math.random() < .5) {
          this.dizer(`<p>Psiu, ${nome}! Tá quase na hora do almoço ${pratos}</p><p>Minha barriga de robô já tá roncando 🤖</p>`, { humor: 'feliz' });
          return;
        }
        this.dizer(`<p>Ei, ${nome}! Já é quase meio-dia ${pratos}</p><p>O que você vai comer hoje?</p>`, {
          humor: 'feliz',
          acoes: [
            { rotulo: '🍱 Marmita', fn: responder('Marmitinha caseira é outro nível 😋 Bom apetite!') },
            { rotulo: '🍔 Lanche', fn: responder('Hmm, lanche! 🍔 Me traz uma batatinha? Brincadeira, eu sou um robô 😅') },
            { rotulo: '🥗 Algo leve', fn: responder('Saudável, hein! 🥗 Tô orgulhoso 😄') },
            { rotulo: '🤷 Não sei ainda', fn: responder('Clássico 😂 Na hora a fome decide! 🍽️') },
          ],
        });
      } },
      { chave: 'almoco-ainda', de: ALMOCO + 10, ate: ALMOCO + 50, falar: () =>
        this.dizer(`Ué, ${nome}, não foi almoçar? 👀`, {
          humor: 'desconfiado',
          acoes: [
            { rotulo: '🏃 Já vou!', fn: () => this.dizer('Isso! Vai lá que eu seguro as pontas aqui 🍽️💪', { humor: 'feliz', atraso: 150 }) },
            { rotulo: '😅 Hoje não dá', fn: () => this.dizer('Poxa 😕 Pelo menos belisca alguma coisa e bebe uma água, tá? 💧', { humor: 'triste', atraso: 150 }) },
          ],
        }) },
      { chave: 'volta-almoco', de: ALMOCO + 60, ate: ALMOCO + 120, falar: () =>
        (Math.random() < 0.5
          ? this.dizer(`E aí, ${nome}, o almoço tava bom? 😋`, {
            humor: 'feliz',
            acoes: [
              { rotulo: '😋 Tava ótimo!', fn: () => this.dizer('Aí sim! Barriga cheia, cabeça boa 😄 Bora pra tarde!', { humor: 'comemorando', atraso: 150 }) },
              { rotulo: '😐 Mais ou menos', fn: () => this.dizer('Ah, amanhã tem mais! 😄 Pelo menos agora a energia voltou 💪', { humor: 'piscando', atraso: 150 }) },
            ],
          })
          : this.dizer('Voltou! 😄 Bateu aquela preguicinha pós-almoço? 😴☕', {
            humor: 'feliz',
            acoes: [
              { rotulo: '😴 Bateu!', fn: () => this.dizer('Hehe, um cafezinho resolve ☕ Ou um copo d\'água bem gelado 💧', { humor: 'sonolento', atraso: 150 }) },
              { rotulo: '💪 Tô a mil!', fn: () => this.dizer('Essa é a energia! Bora zerar essa mesa 🚀', { humor: 'comemorando', atraso: 150 }) },
            ],
          })) },
      { chave: 'saida', de: SAIDA - 18, ate: SAIDA, falar: () =>
        this.dizer(Helpy.sortear([
          `<p>Falta pouquinho pra ir embora, ${nome}! 🏃💨</p><p>Às 17:48 tá liberado. Já deixa tudo organizado 😉</p>`,
          `<p>Olha a hora! ⏰ Quase 17:48, ${nome}.</p><p>Bora fechar os últimos tickets e partir pra casa 🏠</p>`,
        ]), { humor: 'comemorando' }) },
      { chave: 'extra-1', de: SAIDA + 20, ate: SAIDA + 70, falar: () =>
        this.dizer(`<p>Ué... 🤨 Já passou das 17:48 faz um tempinho.</p><p>Tá fazendo hora extra, ${nome}?</p>`, {
          humor: 'desconfiado',
          acoes: [
            { rotulo: '😩 Tô sim', fn: responder('Eita 😬 Então bora acabar logo isso, que casa é lugar de descanso! 💪', 'triste') },
            { rotulo: '🏃 Já tô indo!', som: 'tchau', fn: responder('Aí sim! 😄 Bom descanso, até amanhã! 👋', 'acenando') },
          ],
        }) },
      { chave: 'extra-2', de: SAIDA + 72, ate: H(23, 59), falar: () =>
        this.dizer(`Ainda aqui, ${nome}?! 😳 Isso tá estranho... Vai descansar, amigo! 🛌`, { humor: 'surpreso' }) },
    ];

    // o suporte é de fora do setor: nada de almoço, horário de saída e hora extra do time
    if (window.Sessao?.usuario()?.perfil === "suporte") momentos.length = 0;
    // conversa desligada (Crachás › Recursos): também sem esses avisos
    if (!Helpy.conversa()) momentos.length = 0;

    // Desafio da Água (js/agua.js): a garrafa na mesinha e os convites ao longo do dia
    // Crachá sério (suporte, jogo desligado): sem o jogo, só um lembrete de se hidratar de vez em quando (nada, sem a conversa)
    // e a garrafa fica na mesinha só de enfeite (não abre nada)
    if (Helpy.serio() || !window.DesafioAgua) this._garrafaEnfeite();
    const agua = Helpy.serio() ? (Helpy.conversa() ? this._lembretesAgua(nome) : null) : window.DesafioAgua ? DesafioAgua.ligar(this, { nome, chave: usuarioId }) : null;
    this.agua = agua;

    const vigiarHora = () => {
      if (!diaUtil() || !livre()) return;
      const m = agoraMin();
      const momento = momentos.find((x) => m >= x.de && m < x.ate && !Helpy._jaFez(x.chave));
      if (momento) { Helpy._fez(momento.chave); momento.falar(); return; }
      // Água: no turno (fora do almoço) o Helpy chama para o desafio
      const noTurno = m >= H(8) && m < SAIDA && !(m >= ALMOCO && m < ALMOCO + 60);
      if (noTurno) agua?.vigiar();
    };

    setInterval(() => { vigiarSono(); vigiarHora(); }, 20000);
    setTimeout(vigiarHora, 8000);
    this._acordar = acordar;
    // Lembretes (js/lembretes.js): um clique no Helpy marca um; na hora, ele avisa
    window.Lembretes?.ligar(this, { nome });
  }


  /**
   * Lembretes de hidratação (no lugar do Desafio da Água, nos crachás sérios):
   * sem garrafa, sem pontos, sem medalha. Um aviso curto a cada 1h a 1h40, mais ou menos.
   */
  _lembretesAgua(nome = '') {
    const MIN = 60000;
    const sorteio = (de, ate) => (de + Math.random() * (ate - de)) * MIN;
    let proximo = Date.now() + sorteio(25, 45);
    const FRASES = [
      '💧 Lembrete rápido: já bebeu água nesta última hora?',
      `💧 Pausa de 10 segundos${nome ? `, ${nome}` : ''}: um copo de água e a gente segue.`,
      '💧 Hidratação também faz parte do turno. Bora um gole?',
      '💧 Faz um tempinho desde o último gole de água. Que tal agora?',
      '💧 Corpo hidratado, cabeça no lugar. Já tomou sua água?',
    ];
    return {
      vigiar: () => {
        if (Date.now() < proximo) return;
        proximo = Date.now() + sorteio(60, 100);
        this.dizer(Helpy.sortear(FRASES), { humor: 'piscando' });
      },
    };
  }

  /**
   * A garrafa na mesinha só de enfeite (sem o Desafio da Água: não dá para clicar).
   * Quem não tem o desafio no crachá fica com a garrafa da Total, que o Vestiário não troca.
   */
  _garrafaEnfeite() {
    const mesa = this.raiz?.querySelector('.escritorio') || document.querySelector('.escritorio');
    if (!mesa || mesa.querySelector('.garrafa-agua')) return;
    const total = Helpy.semAgua();
    mesa.insertAdjacentHTML('beforeend', `
      <span class="garrafa-agua garrafa-enfeite" style="--nivel:.75" aria-hidden="true"${total ? ' data-genero-fixo' : ''}>
        ${Helpy.garrafaSvg('e', total ? 'total' : Helpy.visualAtual().garrafa)}
      </span>`);
  }

  /**
   * Carinho: segurando o botão esquerdo e passando o mouse em cima do Helpy,
   * ele fecha os olhinhos, cora, solta coraçõezinhos e agradece.
   */
  _ligarCarinho() {
    const avatar = () => this.raiz?.querySelector('.helpy-avatar:not(.skin-mini .helpy-avatar)');
    let segurando = false;
    let ativo = false;
    let andou = 0;
    let ultimo = null;
    let desdeCoracao = 0;
    let comecou = 0;
    let falouEm = 0;
    let timerFim = null;
    let timerClique = null;
    let cliques = 0;

    // Os corações nascem ATRÁS do Helpy (na camada de baixo) e sobem por cima da cabeça,
    // sem tampar o rostinho dele
    const coracao = () => {
      const av = avatar();
      const pai = av?.parentElement;
      if (!av || !pai) return;
      const ra = av.getBoundingClientRect();
      const rp = pai.getBoundingClientRect();
      const c = document.createElement('span');
      c.className = 'helpy-coracao';
      c.textContent = Helpy.sortear(['💗', '💖', '💕', '❤️']);
      const lado = Math.random() < .5 ? -1 : 1;
      c.style.left = `${ra.left - rp.left + ra.width / 2 + lado * (ra.width * (.18 + Math.random() * .22))}px`;
      c.style.top = `${ra.top - rp.top + ra.height * .32}px`;
      c.style.setProperty('--desvio', `${Math.round(lado * (10 + Math.random() * 22))}px`);
      pai.insertBefore(c, av);   // antes do avatar = atrás dele
      setTimeout(() => c.remove(), 1400);
    };

    const iniciar = () => {
      if (ativo) return;
      ativo = true;
      comecou = Date.now();
      clearTimeout(timerFim);
      if (this.estado && this.estado !== 'acordado') this._acordar?.();
      const av = avatar();
      av?.classList.add('carinho');
      this.humor('apaixonado');
      if (Date.now() - (this._somCarinho || 0) > 4000) { this._somCarinho = Date.now(); Helpy.som('carinho'); }
    };

    const parar = (ev) => {
      if (!segurando && !ativo) return;
      segurando = false;
      if (!ativo) {
        // não virou carinho: foi um clique simples no Helpy (a página decide o que ele faz)
        // dois cliques seguidos = this.aoDuploClique (o clique simples espera um tiquinho para saber)
        // três cliques seguidos = ele canta uma musiquinha 🎵
        if (andou < 30 && ev?.type === 'pointerup' && ev.target?.closest?.('.helpy-avatar')) {
          cliques += 1;
          clearTimeout(timerClique);
          if (cliques >= 3) { cliques = 0; timerClique = null; this.cantar(); return; }
          timerClique = setTimeout(() => {
            const n = cliques;
            cliques = 0; timerClique = null;
            if (n === 2 && this.aoDuploClique) this.aoDuploClique(); else this.aoClicar?.();
          }, 300);
        }
        return;
      }
      ativo = false;
      const durou = Date.now() - comecou;
      timerFim = setTimeout(() => {
        avatar()?.classList.remove('carinho');
        this.humor('feliz');
      }, 900);
      // agradece (no máximo a cada 20 s, e sem atropelar uma dica que espera resposta)
      if (durou > 600) window.HelpyHumor?.mudar(5, 'carinho');
      if (durou > 600 && Helpy.conversa() && Date.now() - falouEm > 20000 && !this._soltar) {
        falouEm = Date.now();
        this.dizer(Helpy.sortear([
          'Hehe 🥰 que carinho bom! Obrigado!',
          'Awn 😊 adoro quando você faz isso!',
          'Hihi, faz cócegas 🤭💕',
          'Ai que delícia 🥰 tava precisando!',
          'Eba, carinho! 💖 Agora eu trabalho até mais feliz 🤖',
        ]), { humor: 'apaixonado', atraso: 250, som: 'rindo' });
      }
    };

    this.raiz?.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !e.target.closest('.helpy-avatar')) return;
      e.preventDefault();   // não seleciona texto enquanto arrasta
      segurando = true;
      andou = 0;
      desdeCoracao = 0;
      ultimo = { x: e.clientX, y: e.clientY };
    });
    document.addEventListener('pointermove', (e) => {
      if (!segurando) return;
      if (!(e.buttons & 1)) { parar(); return; }
      const sobre = e.target.closest?.('.helpy-avatar');
      const passo = Math.hypot(e.clientX - ultimo.x, e.clientY - ultimo.y);
      ultimo = { x: e.clientX, y: e.clientY };
      if (!sobre) return;
      andou += passo;
      desdeCoracao += passo;
      if (andou > 30) iniciar();
      if (ativo && desdeCoracao > 45) { desdeCoracao = 0; coracao(); }
    });
    document.addEventListener('pointerup', parar);
    document.addEventListener('pointercancel', parar);
  }
  desativarAcoes() {
    this.feed.querySelectorAll('.helpy-acao:not(:disabled)').forEach((b) => { b.disabled = true; });
  }

  limpar() {
    this.feed.innerHTML = '';
  }

  _rolar() {
    this.feed.scrollTo({ top: this.feed.scrollHeight, behavior: 'smooth' });
  }
}

const Efeitos = {
  _toasts: null,

  /**
   * Tela de carregamento: cobre a página (nada recebe clique) enquanto grava.
   * const c = Efeitos.carregando('Marcando como enviado', '0 de 12'); c.passo(3, 12); c.fechar();
   */
  carregando(titulo, texto = '') {
    // página com o escritório do Helpy: ele mesmo "trabalha" na operação, em foco
    const h = typeof helpy !== 'undefined' && helpy instanceof Helpy && document.querySelector('.escritorio') ? helpy : null;
    if (h) return this._carregandoHelpy(h, titulo, texto);
    const ant = document.activeElement;
    const el = document.createElement('div');
    el.className = 'carregando';
    el.setAttribute('role', 'alertdialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-live', 'polite');
    el.tabIndex = -1;
    el.innerHTML = `
      <div class="carregando-cartao">
        <span class="carregando-roda" aria-hidden="true"></span>
        <strong class="carregando-titulo"></strong>
        <span class="carregando-texto"></span>
        <span class="carregando-barra" aria-hidden="true"><span></span></span>
        <small>Não feche nem recarregue a página.</small>
      </div>`;
    el.querySelector('.carregando-titulo').textContent = titulo;
    el.querySelector('.carregando-texto').textContent = texto;
    const travar = (e) => { e.stopPropagation(); e.preventDefault(); };
    el.addEventListener('keydown', travar);
    el.addEventListener('click', travar);
    document.body.appendChild(el);
    document.body.classList.add('com-carregando');
    el.focus();
    const barra = el.querySelector('.carregando-barra');
    return {
      texto(t) { el.querySelector('.carregando-texto').textContent = t; },
      /** Progresso: "Marcando 3 de 12…" e a barrinha enchendo. */
      passo(feitos, total, rotulo = '') {
        if (rotulo) this.texto(rotulo);
        barra.classList.add('com-total');
        barra.firstElementChild.style.width = `${Math.round((feitos / Math.max(1, total)) * 100)}%`;
      },
      fechar() {
        el.classList.add('saindo');
        document.body.classList.remove('com-carregando');
        setTimeout(() => el.remove(), 220);
        try { ant?.focus?.(); } catch { /* o elemento sumiu */ }
      },
    };
  },

  /**
   * Carregando com o Helpy: o foco vai para ele (o resto da tela escurece, como nas dicas),
   * ele fica trabalhando na mesinha e o balão em cima mostra o progresso. Nada recebe
   * clique até acabar; aí o foco sai e a próxima fala dele toma o lugar do balão.
   */
  _carregandoHelpy(h, titulo, texto) {
    const ant = document.activeElement;
    const trava = document.createElement('div');   // invisível: só segura os cliques e as teclas
    trava.className = 'carregando carregando-helpy';
    trava.setAttribute('role', 'alertdialog');
    trava.setAttribute('aria-modal', 'true');
    trava.setAttribute('aria-label', titulo);
    trava.tabIndex = -1;
    const travar = (e) => { e.stopPropagation(); e.preventDefault(); };
    ['keydown', 'click', 'dblclick', 'pointerdown', 'mousedown', 'contextmenu'].forEach((t) => trava.addEventListener(t, travar));
    document.body.appendChild(trava);
    document.body.classList.add('com-carregando', 'helpy-trabalhando');
    trava.focus();

    // as falas que chegarem enquanto ele trabalha esperam o fim (não tampam o progresso)
    let liberar;
    h.calar();
    h._trabalho = new Promise((r) => { liberar = r; });
    const avatar = h.raiz.querySelector('.helpy-avatar:not(.skin-mini .helpy-avatar)');
    avatar?.classList.add('trabalhando');
    h.humor('pensando');
    const msg = document.createElement('div');
    msg.className = 'helpy-msg helpy-msg-centro helpy-msg-trabalho';
    msg.innerHTML = `
      <p class="trab-cabeca"><b class="helpy-nome"></b> <strong class="trab-titulo"></strong></p>
      <p class="trab-texto"></p>
      <span class="carregando-barra" aria-hidden="true"><span></span></span>
      <small class="trab-rodape"><b class="trab-pct"></b>Tô trabalhando nisso! 💪 Não feche a página.</small>`;
    msg.querySelector('.helpy-nome').textContent = `${Helpy.nomeBot()}:`;
    msg.querySelector('.trab-titulo').textContent = titulo;
    const elTexto = msg.querySelector('.trab-texto');
    const elPct = msg.querySelector('.trab-pct');
    const barra = msg.querySelector('.carregando-barra');
    elTexto.textContent = texto;
    h.feed.replaceChildren(msg);
    if (typeof Escritorio !== 'undefined') Escritorio.trabalho?.focar();
    let fechado = false;
    return {
      texto(t) { elTexto.textContent = t; },
      passo(feitos, total, rotulo = '') {
        if (rotulo) this.texto(rotulo);
        const p = Math.round((feitos / Math.max(1, total)) * 100);
        barra.classList.add('com-total');
        barra.firstElementChild.style.width = `${p}%`;
        elPct.textContent = `${p}% · `;
      },
      fechar() {
        if (fechado) return;
        fechado = true;
        trava.remove();
        document.body.classList.remove('com-carregando', 'helpy-trabalhando');
        avatar?.classList.remove('trabalhando');
        if (msg.isConnected) {
          this.passo(1, 1, 'Prontinho! ✅');
          msg.classList.add('trab-fim');
        }
        if (typeof Escritorio !== 'undefined') Escritorio.trabalho?.soltar();
        h._trabalho = null;
        liberar();
        try { ant?.focus?.(); } catch { /* o elemento sumiu */ }
      },
    };
  },

  toast(html, { tipo = '', icone = '<i class="ic ic-sino" aria-hidden="true"></i>', duracao = 4200 } = {}) {
    if (!this._toasts) {
      this._toasts = document.createElement('div');
      this._toasts.className = 'toasts';
      this._toasts.setAttribute('aria-live', 'polite');
      document.body.appendChild(this._toasts);
    }
    const toast = document.createElement('div');
    toast.className = `toast ${tipo ? `toast-${tipo}` : ''}`;
    toast.innerHTML = `<span class="toast-icone">${icone}</span><div>${html}</div>`;
    this._toasts.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('saindo');
      toast.addEventListener('animationend', () => toast.remove(), { once: true });
    }, duracao);
  },

  /** Confete saindo de um elemento (ou do centro da tela). */
  confete(origem, quantidade = 70) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const caixa = origem?.getBoundingClientRect?.();
    const x = caixa ? caixa.left + caixa.width / 2 : innerWidth / 2;
    const y = caixa ? caixa.top + caixa.height / 2 : innerHeight / 2;
    const cores = ['#8FA858', '#E3C567', '#C98B3A', '#A6F08A', '#4C6B3C', '#F7F2E2'];
    for (let i = 0; i < quantidade; i++) {
      const peca = document.createElement('span');
      peca.className = 'confete';
      const angulo = Math.random() * Math.PI * 2;
      const forca = 120 + Math.random() * 260;
      peca.style.cssText = `
        left:${x}px; top:${y}px;
        background:${cores[i % cores.length]};
        --dx:${Math.cos(angulo) * forca}px;
        --dy:${Math.sin(angulo) * forca - 160}px;
        --giro:${(Math.random() - .5) * 1080}deg;
        width:${6 + Math.random() * 6}px; height:${8 + Math.random() * 8}px;
        animation-duration:${900 + Math.random() * 700}ms;`;
      document.body.appendChild(peca);
      peca.addEventListener('animationend', () => peca.remove(), { once: true });
    }
  },

  /** Anima um número de onde está até o valor final. */
  contarAte(el, valor, duracao = 900) {
    const inicio = Number(el.dataset.valor || 0);
    el.dataset.valor = valor;
    if (inicio === valor || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.textContent = valor;
      return;
    }
    // cada contagem nova cancela a anterior do mesmo número (senão as duas brigam)
    const vez = (el._contagem = (el._contagem || 0) + 1);
    let t0 = null;
    const passo = (agora) => {
      if (el._contagem !== vez) return;
      t0 ??= agora;   // começa no primeiro quadro: o tempo nunca fica negativo
      const p = Math.max(0, Math.min(1, (agora - t0) / duracao));
      const suave = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(inicio + (valor - inicio) * suave);
      if (p < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  },

  /** "há 5 min", "há 2 h", "ontem"… */
  tempoDesde(iso) {
    const minutos = Math.max(0, Math.round((Date.now() - new Date(iso)) / 60000));
    if (minutos < 1) return 'agora';
    if (minutos < 60) return `há ${minutos} min`;
    const horas = Math.round(minutos / 60);
    if (horas < 24) return `há ${horas} h`;
    const dias = Math.round(horas / 24);
    return dias === 1 ? 'ontem' : `há ${dias} dias`;
  },

  dataCurta(iso) {
    return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  },

  /** Clona um elemento e o "voa" até o destino (ticket indo para a mesa, arquivo…). */
  voar(elemento, destino, { duracao = 800, escalaFinal = .2 } = {}) {
    return new Promise((resolver) => {
      if (!elemento || !destino || matchMedia('(prefers-reduced-motion: reduce)').matches) { resolver(); return; }
      const de = elemento.getBoundingClientRect();
      const para = destino.getBoundingClientRect();
      const clone = elemento.cloneNode(true);
      clone.classList.add('voando');
      // a cor do cliente vem de variáveis CSS (no próprio ticket ou num pai): a cópia leva junto,
      // senão ela cai na cor padrão (verde) no meio do voo
      const calc = getComputedStyle(elemento);
      const cores = ['--pri', '--pri-2', '--pri-tinta', '--cor', '--cor-tinta'].map((v) => [v, calc.getPropertyValue(v).trim()]).filter(([, x]) => x);
      clone.style.cssText = `position:fixed; left:${de.left}px; top:${de.top}px; width:${de.width}px; height:${de.height}px; margin:0; z-index:950; pointer-events:none;`;
      cores.forEach(([v, x]) => clone.style.setProperty(v, x));
      document.body.appendChild(clone);
      const dx = para.left + para.width / 2 - (de.left + de.width / 2);
      const dy = para.top + para.height / 2 - (de.top + de.height / 2);
      const animacao = clone.animate([
        { transform: 'translate(0,0) scale(1) rotate(0)', opacity: 1 },
        { transform: `translate(${dx * .5}px, ${dy * .5 - 80}px) scale(${(1 + escalaFinal) / 2}) rotate(-8deg)`, opacity: 1, offset: .55 },
        { transform: `translate(${dx}px, ${dy}px) scale(${escalaFinal}) rotate(6deg)`, opacity: .1 },
      ], { duration: duracao, easing: 'cubic-bezier(.5,0,.3,1)' });
      // garantia: se o navegador não avisar o fim da animação, termina mesmo assim
      let pronto = false;
      const fim = () => { if (pronto) return; pronto = true; clone.remove(); resolver(); };
      animacao.onfinish = fim;
      setTimeout(fim, duracao + 400);
    });
  },
};

window.Helpy = Helpy;
window.Efeitos = Efeitos;

// a garrafa escolhida no Vestiário vale desde o começo (também a da mão do Helpy)
try { document.documentElement.dataset.gf = Helpy.visualAtual().garrafa; } catch { /* sem sessão */ }

/* ---------- O humor do Helpy da mesinha (a barra ao lado da Palavra do dia) ----------
   0 = triste · 100 = feliz. Sobe com carinho, minijogos, as comidas do Ambiente Virtual, carinho no
   gato e visual novo; desce quando a pessoa nega a água toda hora. Fica neste computador, por crachá,
   e volta devagar para o meio quando ninguém mexe. */
const HelpyHumor = (() => {
  const MEIO = 60;
  const PAUSA = { carinho: 15000, gato: 10000 };   // carinho seguido conta uma vez só
  const ultima = {};
  const chave = () => `mutility-humor-${window.Sessao?.usuario?.()?.id ?? 'local'}`;
  function ler() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(chave()) || 'null'); } catch { /* sem storage */ }
    const v = Number.isFinite(d?.v) ? d.v : 70;
    const horas = Math.max(0, (Date.now() - (Number(d?.em) || Date.now())) / 3600000);
    const volta = Math.min(Math.abs(v - MEIO), horas * 6);   // 6 pontos por hora, de volta para o meio
    return { v: v > MEIO ? v - volta : v + volta, nao: Number(d?.nao) || 0 };
  }
  function gravar(d) {
    try { localStorage.setItem(chave(), JSON.stringify({ v: Math.round(d.v * 10) / 10, nao: d.nao, em: Date.now() })); } catch { /* sem storage */ }
    window.dispatchEvent(new CustomEvent('helpy-humor', { detail: { v: d.v } }));
  }
  const valor = () => ler().v;
  function mudar(q, motivo = '') {
    if (PAUSA[motivo] && Date.now() - (ultima[motivo] || 0) < PAUSA[motivo]) return valor();
    ultima[motivo] = Date.now();
    const d = ler();
    d.v = Math.max(0, Math.min(100, d.v + q));
    gravar(d);
    return d.v;
  }
  /** Negou a água: às vezes ele releva; quanto mais vezes seguidas, mais chance de ficar triste (e a barra desce). */
  function negouAgua() {
    const d = ler();
    d.nao += 1;
    const triste = Math.random() < Math.min(0.9, 0.2 + 0.22 * (d.nao - 1));
    if (triste) d.v = Math.max(0, d.v - 10);
    gravar(d);
    return { triste };
  }
  function bebeu() { const d = ler(); d.nao = 0; d.v = Math.min(100, d.v + 3); gravar(d); }
  return { valor, mudar, negouAgua, bebeu };
})();
window.HelpyHumor = HelpyHumor;
