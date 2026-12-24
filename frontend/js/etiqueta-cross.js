/* =========================================================
   etiqueta-cross.js — a etiqueta de ROTA do Crossdocking
   O padrão (igual à etiqueta da Total Express que já usamos):
   ┌──────────────────────────────────────────┐
   │              SAO          [TOTAL express] │  ← rota gigante + logo P&B
   │ ┌───────────────────────┐ ┌─────────────┐ │
   │ │ ||||| código |||||||| │ │ETR EXTREMA MG│ │
   │ └───────────────────────┘ │ QUARTA-FEIRA│ │
   │       etr9502482          │ 02/12/2026  │ │
   │                           │   EXTREMA   │ │
   └──────────────────────────────────────────┘
   Sai preto e branco na Zebra (ZPL) ou pela janela de impressão.
   O código de barras é Code 128 (bipável): o leitor lê "etr9502482".
   Tamanho: 100 × 50 mm (padrão, como a etiqueta de exemplo); dá para
   mudar nas configurações do Helpy (engrenagem › Tamanho da etiqueta).
   Precisa de: js/impressao.js (envio para a Zebra) e js/logo-total-zebra.js.

   Etiqueta de IDENTIFICAÇÃO (o outro card do Gerar etiqueta): toda preta, só a logo da Total
   no canto de cima, à direita, e o que foi escrito bem no meio (sem código de barras, data
   nem local). Texto comprido quebra em duas linhas. Ela é desenhada num canvas, e a mesma
   imagem vai para a tela, para a janela de impressão e para a Zebra (^GFA): sai igualzinha.
   ┌──────────────────────────────────────────┐
   │                           [TOTAL express] │
   │                EXPRESSO                   │
   │                                           │
   └──────────────────────────────────────────┘
   ========================================================= */

const EtiquetaCross = {
  CHAVE: 'mutility-cross-etiqueta',
  PADRAO: { w: 100, h: 50 },
  TAMANHOS: [
    { w: 100, h: 50, nome: '100 × 50 mm', dica: 'Padrão · igual à etiqueta de exemplo' },
    { w: 100, h: 60, nome: '100 × 60 mm', dica: 'Um pouco mais alta' },
    { w: 100, h: 75, nome: '100 × 75 mm', dica: '4" × 3"' },
    { w: 80, h: 40, nome: '80 × 40 mm', dica: 'Menor, mesmo formato' },
    { w: 60, h: 30, nome: '60 × 30 mm', dica: 'Pequena' },
  ],
  LIMITES: { w: [40, 104], h: [20, 150] },   // a ZT410 imprime até 104 mm de largura

  tamanho() {
    try {
      const t = JSON.parse(localStorage.getItem(this.CHAVE) || 'null');
      if (t && Number(t.w) && Number(t.h)) return this.ajustar(t);
    } catch { /* sem preferência */ }
    return { ...this.PADRAO };
  },
  ajustar(t) {
    const [wa, wb] = this.LIMITES.w; const [ha, hb] = this.LIMITES.h;
    return { w: Math.min(wb, Math.max(wa, Math.round(Number(t.w)))), h: Math.min(hb, Math.max(ha, Math.round(Number(t.h)))) };
  },
  salvarTamanho(t) {
    try { localStorage.setItem(this.CHAVE, JSON.stringify(this.ajustar(t))); } catch { /* sem espaço */ }
  },

  /* ---------- O que vai escrito ---------- */
  DIAS: ['DOMINGO', 'SEGUNDA-FEIRA', 'TERÇA-FEIRA', 'QUARTA-FEIRA', 'QUINTA-FEIRA', 'SEXTA-FEIRA', 'SÁBADO'],
  dados(e) {
    const b = (window.Sessao?.BASES || []).find((x) => x.id === e.base) || {};
    const d = new Date(e.em || Date.now());
    const p = (n) => String(n).padStart(2, '0');
    return {
      rota: String(e.rota || '').toUpperCase(),
      codigo: String(e.codigo || ''),
      base: b.nomeEtiqueta || String(b.titulo || e.base || '').toUpperCase(),
      dia: this.DIAS[d.getDay()],
      data: `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`,
      cidade: b.cidade || String(b.nome || '').toUpperCase(),
    };
  },

  /* ---------- Code 128 (B para as letras, C para os pares de números) ---------- */
  PADROES: ('212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 '
    + '123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 '
    + '232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 '
    + '313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 '
    + '111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 '
    + '111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 '
    + '114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112').split(' '),

  /** Os valores do Code 128 (com início, verificador e fim). */
  valores128(texto) {
    const s = String(texto).replace(/[^\x20-\x7E]/g, '');
    const m = /(\d+)$/.exec(s);
    let letras = s; let numeros = '';
    if (m && m[1].length >= 4) {           // o final numérico vai em pares (subconjunto C): barras mais curtas
      numeros = m[1].length % 2 ? m[1].slice(1) : m[1];
      letras = s.slice(0, s.length - numeros.length);
    }
    const v = [];
    if (letras) {
      v.push(104);                           // Start B
      for (const c of letras) v.push(c.charCodeAt(0) - 32);
      if (numeros) v.push(99);               // Code C
    } else {
      v.push(105);                           // Start C
    }
    for (let i = 0; i < numeros.length; i += 2) v.push(Number(numeros.slice(i, i + 2)));
    const soma = v.reduce((t, x, i) => t + x * (i || 1), 0);
    v.push(soma % 103, 106);
    return v;
  },
  /** As barras como [x, largura] em módulos; total = largura em módulos (sem a zona de silêncio). */
  barras128(texto) {
    const barras = []; let x = 0;
    for (const valor of this.valores128(texto)) {
      [...this.PADROES[valor]].forEach((w, i) => { const n = Number(w); if (i % 2 === 0) barras.push([x, n]); x += n; });
    }
    return { barras, total: x };
  },
  svg128(texto) {
    const { barras, total } = this.barras128(texto);
    return `<svg class="etqx-svg" viewBox="0 0 ${total} 10" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true">${barras.map(([x, w]) => `<rect x="${x}" y="0" width="${w}" height="10"/>`).join('')}</svg>`;
  },

  /** Tamanho da letra da ROTA (em fração da altura): 3 letras = 0,44; rota longa (até 10) diminui para caber no meio, sem bater na logo. */
  escalaRota(rota) { return Math.min(.44, 1.75 / Math.max(1, String(rota || '').length)); },

  /* ---------- HTML (tela e janela de impressão) ---------- */
  /**
   * A etiqueta em HTML. unidade 'mm' para imprimir; na tela, pxPorMm (ex.: 3.4) deixa ela do tamanho certo.
   */
  html(e, { tamanho = this.tamanho(), pxPorMm = 0, classe = '' } = {}) {
    const d = this.dados(e);
    const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const un = (mm) => (pxPorMm ? `${(mm * pxPorMm).toFixed(2)}px` : `${mm}mm`);
    return `
      <div class="etqx ${classe}" style="--w:${un(tamanho.w)}; --h:${un(tamanho.h)}" role="img" aria-label="Etiqueta ${esc(d.codigo)}, rota ${esc(d.rota)}, ${esc(d.base)}, ${esc(d.dia)} ${esc(d.data)}">
        <div class="etqx-rota" style="--k:${this.escalaRota(d.rota).toFixed(3)}">${esc(d.rota)}</div>
        <div class="etqx-logo"><img src="assets/total-express.png" alt="" /></div>
        <div class="etqx-barras">${this.svg128(d.codigo)}</div>
        <div class="etqx-codigo">${esc(d.codigo)}</div>
        <div class="etqx-base">${esc(d.base)}</div>
        <div class="etqx-dia">${esc(d.dia)}</div>
        <div class="etqx-data">${esc(d.data)}</div>
        <div class="etqx-cidade">${esc(d.cidade)}</div>
      </div>`;
  },

  /* ---------- ZPL (Zebra) ---------- */
  /** Logo da Total Express PRETA (^GFA), reduzida para a altura pedida em pontos. */
  logoZpl(x, y, larguraMax, alturaMax) {
    const L = window.LOGO_TOTAL_ZEBRA;
    if (!L) return '';
    const bin = atob(L.b64);
    const origemBpr = Math.ceil(L.w / 8);
    const k = Math.min(larguraMax / L.w, alturaMax / L.h);
    const w = Math.max(8, Math.round(L.w * k)); const h = Math.max(4, Math.round(L.h * k));
    const bpr = Math.ceil(w / 8);
    let hex = '';
    for (let yy = 0; yy < h; yy++) {
      const sy = Math.min(L.h - 1, Math.floor(yy * L.h / h));
      for (let bx = 0; bx < bpr; bx++) {
        let byte = 0;
        for (let bit = 0; bit < 8; bit++) {
          const xx = bx * 8 + bit;
          if (xx >= w) continue;
          const sx = Math.min(L.w - 1, Math.floor(xx * L.w / w));
          if (bin.charCodeAt(sy * origemBpr + (sx >> 3)) & (0x80 >> (sx & 7))) byte |= 0x80 >> bit;
        }
        hex += byte.toString(16).padStart(2, '0').toUpperCase();
      }
    }
    const total = bpr * h;
    return `^FO${Math.round(x + (larguraMax - w) / 2)},${Math.round(y + (alturaMax - h) / 2)}^GFA,${total},${total},${bpr},${hex}^FS`;
  },

  /** Uma etiqueta em ZPL. As medidas seguem a etiqueta de exemplo (em % da largura e da altura). */
  zpl(e, { tamanho = this.tamanho(), dpi = window.Impressao?.config().dpi || 203, copias = 1 } = {}) {
    const d = this.dados(e);
    const k = Number(dpi) / 25.4;
    const W = Math.round(tamanho.w * k); const H = Math.round(tamanho.h * k);
    const X = (p) => Math.round(W * p / 100); const Y = (p) => Math.round(H * p / 100);
    const txt = (t) => String(t ?? '').replace(/[\^~\\]/g, ' ');
    const caixa = (x, y, w, h, raio = 0) => `^FO${X(x)},${Y(y)}^GB${X(w)},${Y(h)},${Math.min(X(w), Y(h))},W,${raio}^FS`;
    // texto centralizado num bloco (^FB): fonte 0 (Swiss, escalável), altura em % da etiqueta
    // a fonte acompanha o lado menor (numa etiqueta mais alta, o texto não estoura a largura)
    const F = (p) => Math.min(Y(p), X(p / 2));
    const texto = (x, y, w, alt, valor, { inverso = false, largura = alt } = {}) =>
      `^FO${X(x)},${Y(y) + Math.round((Y(alt) - F(alt)) / 2)}^A0N,${F(alt)},${F(largura)}^FB${X(w)},1,0,C${inverso ? '^FR' : ''}^FD${txt(valor)}^FS`;
    const rotaAlt = 38 * this.escalaRota(d.rota) / .44;   // rota longa: a letra diminui para caber
    // módulo do código de barras: o maior que cabe na caixa (largura 52% menos as margens)
    const modulos = this.barras128(d.codigo).total;
    const mod = Math.max(1, Math.min(6, Math.floor((X(52) - X(4)) / modulos)));
    const xBarras = X(3) + Math.round((X(54) - modulos * mod) / 2);
    return [
      '^XA', '^CI28', `^PW${W}`, `^LL${H}`, '^LH0,0', `^PQ${Math.min(99, Math.max(1, Number(copias) || 1))}`,   // ^PQ: quantas vezes a mesma etiqueta
      `^FO0,0^GB${W},${H},${Math.max(W, H)},B,0^FS`,                       // fundo preto
      texto(0, 3.5, 100, rotaAlt, d.rota, { inverso: true, largura: rotaAlt * 1.02 }),   // a ROTA (branca)
      caixa(77, 22, 21, 14, 2), this.logoZpl(X(78), Y(23.2), X(19), Y(11.6)),          // logo da Total no quadrinho branco
      caixa(3, 42, 54, 33),                                                     // código de barras
      `^FO${xBarras},${Y(45)}^BY${mod},3,${Y(27)}^BCN,${Y(27)},N,N,N,A^FD${txt(d.codigo)}^FS`,
      texto(3, 80, 54, 12.5, d.codigo, { inverso: true, largura: 10.5 }),          // etr9502482 (branco)
      caixa(59, 42, 38, 21),
      texto(59, 47.5, 38, 10.5, d.base, { largura: 9 }),                        // ETR EXTREMA MG
      texto(59, 65.5, 38, 9.5, d.dia, { inverso: true, largura: 8.6 }),         // QUARTA-FEIRA (branco)
      caixa(59, 76.5, 38, 12.5),
      texto(59, 78, 38, 11, d.data, { largura: 9.6 }),                          // 02/12/2026
      texto(59, 90.6, 38, 6.4, d.cidade, { inverso: true, largura: 6 }),        // EXTREMA (branco)
      '^XZ',
    ].join('\n');
  },

  /* ---------- Etiqueta de identificação ---------- */
  FONTE_ID: '"Barlow Condensed", "Arial Narrow", "Roboto Condensed", Arial, sans-serif',
  MAX_ID: 30,
  /** O que dá para escrever: maiúsculas, números, acentos e pontuação comum (até 30). */
  limparId(t) { return String(t ?? '').toUpperCase().replace(/[^\x20-\x7EÀ-ÖØ-Ý]/g, '').replace(/\s{2,}/g, ' ').slice(0, this.MAX_ID); },
  /** Espera a letra da etiqueta carregar (sem ela, o canvas usaria a letra reserva). */
  async fontePronta() { try { await document.fonts?.load(`800 40px ${this.FONTE_ID}`, 'A'); } catch { /* fica com a reserva */ } },
  fonteCarregada() { try { return !document.fonts || document.fonts.check(`800 40px ${this.FONTE_ID}`, 'A'); } catch { return true; } },

  /** A logo de 1 bit (js/logo-total-zebra.js) num canvas: preta, fundo transparente. Feita uma vez só. */
  logoCanvas() {
    if (this._logo) return this._logo;
    const L = window.LOGO_TOTAL_ZEBRA;
    if (!L) return null;
    const bin = atob(L.b64); const bpr = Math.ceil(L.w / 8);
    const c = document.createElement('canvas'); c.width = L.w; c.height = L.h;
    const g = c.getContext('2d'); const img = g.createImageData(L.w, L.h);
    for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) if (bin.charCodeAt(y * bpr + (x >> 3)) & (0x80 >> (x & 7))) img.data[(y * L.w + x) * 4 + 3] = 255;
    g.putImageData(img, 0, 0);
    this._logo = c;
    return c;
  },

  /** As linhas do texto e o tamanho da letra: o maior que cabe; comprido, quebra em duas se a letra fica maior. */
  layoutId(g, texto, W, H) {
    const t = String(texto || '').trim();
    const largura = W * .9;
    const fonte = (s) => `800 ${s.toFixed(1)}px ${this.FONTE_ID}`;
    g.font = fonte(100);
    const capRef = (g.measureText('H').actualBoundingBoxAscent || 70) / 100;   // a altura da maiúscula, por px de letra
    const caber = (linhas, cap) => {
      let s = cap / capRef;
      g.font = fonte(s);
      const maior = Math.max(1, ...linhas.map((l) => g.measureText(l).width));
      if (maior > largura) s *= largura / maior;
      return { s, cap: s * capRef };
    };
    let linhas = [t];
    let medida = caber(linhas, H * .36);
    const meio = t.length / 2;
    const quebra = [...t].reduce((m, c, i) => (c === ' ' && (m < 0 || Math.abs(i - meio) < Math.abs(m - meio)) ? i : m), -1);
    if (quebra > 0) {
      const duas = [t.slice(0, quebra).trim(), t.slice(quebra + 1).trim()];
      const m2 = caber(duas, H * .22);
      if (m2.s > medida.s * 1.15) { linhas = duas; medida = m2; }
    }
    const passo = medida.cap * 1.45;   // de uma linha para a outra
    const topo = (H - (medida.cap + passo * (linhas.length - 1))) / 2;   // o bloco bem no meio
    return { fonte: fonte(medida.s), linhas: linhas.map((txt, i) => ({ txt, y: topo + medida.cap + i * passo })) };
  },

  /** A etiqueta de identificação num canvas (pxPorMm = a resolução). */
  canvasId(texto, { tamanho = this.tamanho(), pxPorMm = 8 } = {}) {
    const W = Math.max(8, Math.round(tamanho.w * pxPorMm)); const H = Math.max(4, Math.round(tamanho.h * pxPorMm));
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    // a logo da Total no quadrinho branco, no canto de cima à direita (o mesmo quadrinho da master)
    const bx = W * .77; const by = H * .07; const bw = W * .21; const bh = H * .14;
    g.fillStyle = '#fff'; g.beginPath();
    if (g.roundRect) g.roundRect(bx, by, bw, bh, Math.min(H, W / 2) * .025); else g.rect(bx, by, bw, bh);
    g.fill();
    const logo = this.logoCanvas();
    if (logo) {
      const k = Math.min(bw * .88 / logo.width, bh * .8 / logo.height);
      g.imageSmoothingQuality = 'high';
      g.drawImage(logo, bx + (bw - logo.width * k) / 2, by + (bh - logo.height * k) / 2, logo.width * k, logo.height * k);
    }
    // a identificação, branca, bem no meio
    const l = this.layoutId(g, texto, W, H);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = l.fonte;
    l.linhas.forEach((x) => g.fillText(x.txt, W / 2, x.y));
    return c;
  },

  /** Para a tela: a etiqueta em HTML (a imagem do canvas, nítida em qualquer zoom). */
  htmlId(texto, { tamanho = this.tamanho(), pxPorMm = 3.4, classe = '' } = {}) {
    const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const nitido = Math.max(4, pxPorMm * Math.min(3, Math.max(2, window.devicePixelRatio || 1)));
    const src = this.canvasId(texto, { tamanho, pxPorMm: nitido }).toDataURL('image/png');
    return `<div class="etqx etqx-id ${classe}" style="--w:${(tamanho.w * pxPorMm).toFixed(2)}px; --h:${(tamanho.h * pxPorMm).toFixed(2)}px" role="img" aria-label="Etiqueta de identificação ${esc(String(texto || '').trim())}"><img src="${src}" alt="" /></div>`;
  },

  /** Para a Zebra: a etiqueta inteira como imagem de 1 bit (^GFA), na resolução da impressora. */
  zplId(texto, { tamanho = this.tamanho(), dpi = window.Impressao?.config().dpi || 203, copias = 1 } = {}) {
    const c = this.canvasId(texto, { tamanho, pxPorMm: Number(dpi) / 25.4 });
    const W = c.width; const H = c.height;
    const px = c.getContext('2d').getImageData(0, 0, W, H).data;
    const bpr = Math.ceil(W / 8);
    const linhas = [];
    for (let y = 0; y < H; y++) {
      let linha = '';
      for (let bx = 0; bx < bpr; bx++) {
        let byte = 0;
        for (let bit = 0; bit < 8; bit++) {
          const x = bx * 8 + bit;
          const i = (y * W + x) * 4;
          if (x < W && px[i] + px[i + 1] + px[i + 2] < 383) byte |= 0x80 >> bit;   // escuro = ponto preto
        }
        linha += byte.toString(16).padStart(2, '0');
      }
      linhas.push(linha);
    }
    const total = bpr * H;
    return ['^XA', '^CI28', `^PW${W}`, `^LL${H}`, '^LH0,0', `^PQ${Math.min(99, Math.max(1, Number(copias) || 1))}`,
      `^FO0,0^GFA,${total},${total},${bpr},${linhas.join('').toUpperCase()}^FS`, '^XZ'].join('\n');
  },

  /** Imprime a etiqueta de identificação (copias = quantas, todas iguais). */
  async imprimirId(texto, { copias = 1 } = {}) {
    const t = this.limparId(texto).trim();
    if (!t) return { ok: false, erro: 'Escreva a identificação.' };
    await this.fontePronta();
    const tamanho = this.tamanho();
    const n = Math.min(99, Math.max(1, Number(copias) || 1));
    return this.enviar((cfg) => this.zplId(t, { tamanho, dpi: cfg.dpi, copias: n }), () => {
      const src = this.canvasId(t, { tamanho, pxPorMm: 12 }).toDataURL('image/png');   // uns 300 dpi na janela
      return this.abrirJanela(Array.from({ length: n }, () => `<img class="etqx-img" src="${src}" alt="" style="width:${tamanho.w}mm;height:${tamanho.h}mm" />`), tamanho);
    });
  },

  /* ---------- Imprimir (as mesmas formas do ticket: Browser Print → rede → janela) ---------- */
  /** copias: quantas vezes cada uma (o botão 4 = 4 etiquetas com o MESMO código). Sem copias, vale a da etiqueta. */
  async imprimir(lista, { copias = null } = {}) {
    const etiquetas = (lista || []).filter(Boolean);
    if (!etiquetas.length) return { ok: false, erro: 'Nenhuma etiqueta.' };
    const tamanho = this.tamanho();
    const vezes = (e) => Math.min(99, Math.max(1, Number(copias ?? e.copias) || 1));
    return this.enviar((cfg) => etiquetas.map((e) => this.zpl(e, { tamanho, dpi: cfg.dpi, copias: vezes(e) })).join('\n'),
      () => this.janela(etiquetas.flatMap((e) => Array.from({ length: vezes(e) }, () => e)), tamanho));
  },

  /** Manda o ZPL (fazerZpl(cfg)) pela Zebra; sem Zebra, abre a janela de impressão (janela()). */
  async enviar(fazerZpl, janela) {
    const I = window.Impressao;
    const cfg = I ? I.config() : { metodo: 'janela', dpi: 203 };
    if (cfg.metodo === 'nenhum') return { ok: true, via: 'nenhum' };
    const zpl = cfg.metodo === 'janela' ? '' : fazerZpl(cfg);
    if (I && (cfg.metodo === 'auto' || cfg.metodo === 'browserprint')) {
      try {
        const dispositivo = await I.enviarZpl(zpl);
        return { ok: true, via: 'zebra', impressora: dispositivo.name || 'Zebra' };
      } catch (erro) {
        if (cfg.metodo === 'browserprint') return { ok: false, via: 'zebra', erro: erro.message };
      }
    }
    if (I && (cfg.metodo === 'rede' || (cfg.metodo === 'auto' && cfg.ip))) {
      try {
        await I.enviarRede(zpl, cfg.ip);
        return { ok: true, via: 'zebra', impressora: `ZT410 (${cfg.ip})` };
      } catch (erro) {
        if (cfg.metodo === 'rede') return { ok: false, via: 'rede', erro: erro.message };
      }
    }
    await janela();
    return { ok: true, via: 'janela' };
  },

  /** Janela de impressão: uma página por etiqueta, no tamanho exato. */
  janela(etiquetas, tamanho = this.tamanho()) {
    return this.abrirJanela(etiquetas.map((e) => this.html(e, { tamanho })), tamanho);
  },
  async abrirJanela(paginas, tamanho = this.tamanho()) {
    let area = document.getElementById('areaImpressao');
    if (!area) { area = document.createElement('div'); area.id = 'areaImpressao'; document.body.appendChild(area); }
    let pagina = document.getElementById('paginaEtiqueta');
    if (!pagina) { pagina = document.createElement('style'); pagina.id = 'paginaEtiqueta'; document.head.appendChild(pagina); }
    pagina.textContent = `@page { size: ${tamanho.w}mm ${tamanho.h}mm; margin: 0; }`;
    area.innerHTML = paginas.map((p) => `<div class="etqx-pagina">${p}</div>`).join('');
    if (window.Impressao?.esperarImagens) await Impressao.esperarImagens(area);   // a logo precisa estar carregada
    document.body.classList.add('imprimindo-etiqueta', 'imprimindo-cross');
    window.print();
    document.body.classList.remove('imprimindo-etiqueta', 'imprimindo-cross');
  },

  /** Etiqueta de exemplo (a mesma da foto). */
  exemplo() {
    return { codigo: 'etr9502482', numero: 9502482, rota: 'SAO', base: 'etr', em: new Date().toISOString() };
  },
};

window.EtiquetaCross = EtiquetaCross;
try { new Image().src = 'assets/total-express.png'; } catch { /* */ }
