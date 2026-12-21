/* =========================================================
   helpy-vistas.js — o Helpy de corpo inteiro, em 4 posições (frente, costas e os dois lados)
   Precisa do js/helpy.js (a frente das peças: Helpy.pecas), do js/helpy-roupas.js (costas e lados) e do css/helpy-vistas.css.
   No site ele é a tag <helpy-bot> (Helpy.avatar): as classes dizem a roupa, o modelo e o humor.
     HelpyVistas.html(helpy, vistas)          helpy = { cor, genero, skin, visual: { cabeca, olhos, antena, boca, orelhas, chapeu } }
     HelpyVistas.expressar(el, helpy, 'raiva')   troca a cara ('' volta ao normal)
     no .hv: data-vista = frente | costas | esquerda | direita · data-pose = '' | sentado | dormindo · classe anda
   Medidas: viewBox 120 x 136, o chão em y = 126.
   ========================================================= */

const HelpyVistas = (() => {
  const { BASE, ROUPAS, CHAPEUS, ORELHAS, atras, linha, forma, espelho, estreito } = HelpyRoupas;
  const VISTAS = ['frente', 'costas', 'esquerda', 'direita'];
  const TRONCO_ORIGINAL = 'M40 88h40a10 10 0 0 1 10 10v10H30v-10a10 10 0 0 1 10-10z';
  const TRONCO = 'M40 87.5h40a10 10 0 0 1 10 10v5a7 7 0 0 1-7 7H37a7 7 0 0 1-7-7v-5a10 10 0 0 1 10-10z';
  const TRONCO_LADO = 'M50 87.5h20a10 10 0 0 1 10 10v5a7 7 0 0 1-7 7H48a7 7 0 0 1-7-7v-6a9 9 0 0 1 9-9z';
  // os cantos de cada cabeça: [cabeça, visor]
  const CANTOS = { redonda: [24, 15], quadrada: [10, 7], bolha: [31, 17.5], tv: [5, 10], retro: [14, 4], gato: [26, 15], blindada: [8, 9], cupula: [20, 15] };
  // estes deixam a antena de fora
  const COM_ANTENA = ['nenhum', 'verao', 'astro', 'ninja', 'cientista'];

  let original = null;
  /** O desenho do Vestiário de uma peça, sem o que casa com `sem`. */
  function peca(seletor, { sem = '', genero = 'm' } = {}) {
    if (!original) {
      original = document.createElement('template');
      original.innerHTML = Helpy.pecas();
    }
    return [...original.content.querySelectorAll(seletor)].map((n) => {
      const c = n.cloneNode(true);
      if (sem) c.querySelectorAll(sem).forEach((x) => x.remove());
      c.querySelectorAll(genero === 'f' ? '.hg-masc' : '.hg-fem').forEach((x) => x.remove());
      c.querySelectorAll('.hg-masc, .hg-fem').forEach((x) => x.classList.remove('hg-masc', 'hg-fem'));
      return c.outerHTML;
    }).join('').replaceAll(TRONCO_ORIGINAL, TRONCO).replaceAll('"assets/', `"${BASE}assets/`);
  }
  const pc = (svg) => (svg ? `<g class="pc">${svg}</g>` : '');   // as peças do Vestiário giram em volta do próprio centro

  /** A logo do M-Utility em traço; a cor é a do personagem. */
  const logo = (x, y, w, aperta = 1) => `<g class="hv-logo" transform="translate(${x} ${y}) scale(${(w / 435 * aperta).toFixed(4)} ${(w / 435).toFixed(4)}) translate(-240 -195)"><path d="M57 306V131a91 91 0 0 1 182 0v109M239 131a91 91 0 0 1 182 0v163M112 240V123a35 35 0 0 1 70 0v147M297 270V123a34 34 0 0 1 68 0v117"/><circle cx="58" cy="329" r="23"/><circle cx="181" cy="293" r="23"/><circle cx="297" cy="293" r="23"/><circle cx="422" cy="317" r="23"/></g>`;

  /* ---------- REAÇÕES ----------
     o(cx, i, modelo) = cada olho (i 0 = esquerda da tela) · b = boca · fora = em volta da cabeça · luz = cor do rosto */
  const t = (d, cls = '') => `<path class="helpy-olho mo-traco ${cls}" d="${d}"/>`;
  const cheio = (d, cls = '') => `<path class="helpy-olho ${cls}" d="${d}"/>`;
  const boca = (d, aberta = false) => `<path class="hv-boca ${aberta ? 'aberta' : ''}" d="${d}"/>`;
  const lingua = '<path class="hv-lingua" d="M54 66.5q6-4 12 0q-6 3.6-12 0z"/>';
  const gota = (x, y, cls = '') => `<path class="hv-gota ${cls}" d="M${x} ${y}q-4.5 6.5 0 9q4.5-2.5 0-9z"/>`;
  const REACOES = [
    { id: 'alegre', nome: 'Feliz', corado: 'corado', o: (c) => t(`M${c - 6} 53.5q6-9.5 12 0`), b: boca('M50 60.5q10 8 20 0') },
    { id: 'rindo', nome: 'Rindo', corado: 'corado', o: (c, i) => t(i ? `M${c + 6} 46.5l-10 5 10 5` : `M${c - 6} 46.5l10 5-10 5`) + gota(i ? c + 9 : c - 9, 55, 'pinga'), b: boca('M48 58h24q-1 11-12 11t-12-11z', true) + lingua },
    { id: 'apaixonado', nome: 'Amei', corado: 'corado', o: (c) => cheio(Helpy.coracao(c, 50.5, 7.6), 'mo-olho-rosa pulsa'), b: boca('M50 60.5q10 8 20 0'),
      fora: [[20, 18, 5], [102, 26, 5.6], [88, 6, 4.2]].map(([x, y, r], i) => `<path class="hv-solta s${i}" d="${Helpy.coracao(x, y, r)}"/>`).join('') },
    { id: 'piscando', pisca: true, nome: 'Piscadinha', corado: 'corado', o: (c, i, m) => (i ? t(`M${c - 6} 52.5q6-6 12 0`) : m), b: boca('M51 60.5q10 7.5 18-2') },
    { id: 'lingua', pisca: true, nome: 'Língua', o: (c, i) => (i ? t(`M${c + 6} 46.5l-10 5 10 5`) : `<ellipse class="helpy-olho" cx="${c}" cy="51" rx="6.5" ry="7.5"/>`),
      b: `${boca('M50 60q10 5 20 0')}<path class="hv-lingua" stroke="#23291B" stroke-width="1.2" d="M57 62h10v3.5q0 4.5-5 4.5t-5-4.5z"/>` },
    { id: 'vergonha', nome: 'Vergonha', corado: 'corado muito', o: (c) => `<ellipse class="helpy-olho" cx="${c - 3}" cy="53" rx="4.6" ry="5"/>`, b: boca('M53 64q3.5-3 7 0t7 0'), fora: gota(94, 27, 'pinga') },
    { id: 'pensando', nome: 'Pensando', o: (c, i, m) => `<g transform="translate(3 -3.5)">${m}</g>`, b: boca('M55 63.5q6-2.5 11 0'), fora: '<g class="hv-ideia"><circle cx="97" cy="22" r="2.6"/><circle cx="103" cy="13" r="3.8"/><circle cx="111" cy="1" r="5.4"/></g>' },
    { id: 'surpreso', nome: 'Susto', o: (c) => `<circle class="helpy-olho" cx="${c}" cy="49.5" r="8.5"/><circle cx="${c}" cy="49.5" r="3.2" fill="#10140C"/>`, b: boca('M55.5 63.5a4.5 4.8 0 1 0 9 0a4.5 4.8 0 1 0-9 0z', true), fora: linha('M14 30L5 24M20 18l-6-9M106 30l9-6M100 18l6-9', '#FFE07A', 3.4) },
    { id: 'triste', nome: 'Triste', luz: '#8FD4F5', o: (c, i) => cheio(i ? `M${c - 6} 46l12 6v2a6 5.5 0 0 1-12 0z` : `M${c + 6} 46l-12 6v2a6 5.5 0 0 0 12 0z`) + (i ? gota(c + 3, 58, 'pinga') : ''), b: boca('M52 65.5q8-6 16 0') },
    { id: 'raiva', nome: 'Raiva', luz: '#FF7A5C', rubor: true, o: (c, i) => cheio(i ? `M${c + 7} 44l-14 8v2.5a6.5 5 0 0 0 14 0z` : `M${c - 7} 44l14 8v2.5a6.5 5 0 0 1-14 0z`), b: `${boca('M50 67.5q1-7 10-7t10 7z', true)}<path class="hv-dentes" d="M55.5 62v5M60 61v6M64.5 62v5"/>`,
      fora: `${linha('M80 26q1 4-3 5M87 26q0 4 4 5M77 36q4 0 4 4M91 36q-4 0-4 4', '#A81B12', 2.6)}<g class="hv-fumaca e"><circle cx="11" cy="40" r="5"/><circle cx="5" cy="33" r="3.6"/></g><g class="hv-fumaca d"><circle cx="109" cy="40" r="5"/><circle cx="115" cy="33" r="3.6"/></g>` },
    { id: 'tonto', nome: 'Tonto', o: (c) => `<path class="hv-espiral" d="M${c} 51a2 2 0 0 1 4 0a4.2 4.2 0 0 1-8.2 0a6.2 6.2 0 0 1 12 0"/>`, b: boca('M51 64q3-3.5 6 0t6 0 6 0'), fora: `<g class="hv-estrelas">${[0, 1, 2].map((i) => `<path class="s${i}" d="${Helpy.estrela(60, 14, 5.5)}"/>`).join('')}</g>` },
  ];
  // as que não estão na roda: o Helpy da mesinha usa sozinho
  const OUTRAS = [
    { id: 'sonolento', o: (c) => cheio(`M${c - 6.5} 52h13a6.5 5 0 0 1-13 0z`), b: boca('M55 64a5 4 0 1 0 10 0a5 4 0 1 0-10 0z', true) },
    { id: 'dormindo', o: (c) => t(`M${c - 6} 52q6 4.5 12 0`, 'apagado'), b: boca('M56 64q4 2.5 8 0') },
    { id: 'carinho', corado: 'corado', o: (c) => t(`M${c - 6} 53.5q6-9.5 12 0`), b: boca('M50 60.5q10 8 20 0') },
    { id: 'cantando', o: (c) => t(`M${c - 6} 53.5q6-8 12 0`), b: boca('M49 59q11 14 22 0z', true) + lingua },
    { id: 'alerta', o: (c, i, m) => `<g transform="scale(1.12)">${m}</g>`, b: boca('M51 60q9 9 18 0z', true) },
    { id: 'desconfiado', o: (c, i, m) => `<g transform="translate(-5 1) scale(1 .45)">${m}</g>`, b: boca('M51 64q4.5-3 9 0t9 0'), fora: gota(95, 28, 'pinga') },
    { id: 'faminto', corado: 'corado', o: (c, i, m) => `<g transform="translate(0 -1) scale(1 .55)">${m}</g>`, b: boca('M50 60q10 11 20 0z', true) + '<ellipse class="hv-lingua hv-lambe" cx="60" cy="65" rx="3.6" ry="2.4"/>' },
    // fecha um olho, segura a lupa na frente do outro e olha para a esquerda (o mapa)
    { id: 'procurando', o: (c, i) => (i ? t(`M${c - 10} 52.5h12`) : `<ellipse class="helpy-olho" cx="${c - 4}" cy="52" rx="7" ry="8"/>`), b: boca('M52 62q7.5 3.5 15-1.5'),
      fora: '<g class="hv-lupa"><path class="hv-braco" d="M32 96q-6.5-8-2.5-19"/><path class="hl-cabo" d="M37.5 61.5L29.5 77"/><circle class="hl-lente" cx="44" cy="52" r="11"/><path class="hl-brilho" d="M37.5 47.5q2.6-4.3 7.5-4.8"/></g>' },
  ];
  const reacao = (id) => [...REACOES, ...OUTRAS].find((r) => r.id === id) || null;

  /** Os olhos do modelo escolhido, da esquerda para a direita (o visor único tem um só). */
  function olhosDoModelo(id) {
    const n = document.createElement('div');
    n.innerHTML = `<svg>${peca(`.mo-olho-${id}`)}</svg>`;
    const olhos = [...n.querySelectorAll('.helpy-olho')].map((x) => x.outerHTML);
    const brilhos = [...n.querySelectorAll('.mo-brilho circle')].map((x) => `<g class="mo-brilho">${x.outerHTML}</g>`);
    return brilhos.length ? olhos.map((x, i) => x + brilhos[i] + brilhos[i + 2]) : olhos;
  }
  function rosto(h, lado, id) {
    const r = reacao(id);
    const m = olhosDoModelo(h.visual.olhos);
    const cilios = h.genero === 'f' && !r;
    const naBoca = !r || ['bigode', 'barbicha'].includes(h.visual.boca) ? peca(`.mo-boca-${h.visual.boca}`) : '';
    const bocaSvg = (r ? r.b : '<path class="helpy-boca" d="M51 61q9 6.5 18 0"/><ellipse class="helpy-lingua" cx="60" cy="66" rx="3.6" ry="2.6"/>') + naBoca;
    const olho = (i) => (r ? r.o(i ? 72 : 48, i, m[i] || '') : m[i]);
    const unico = m.length === 1 && (!r || ['pensando', 'piscando', 'alerta', 'desconfiado', 'faminto'].includes(r.id));
    const umSo = r ? r.o(60, 0, m[0]) : m[0];   // o visor único
    const bochecha = (x) => `<circle class="helpy-bochecha ${r?.corado || ''}" cx="${x}" cy="63" r="3"/>`;
    if (!lado) return pc(`${unico ? umSo : olho(0) + olho(1)}${cilios ? '<path class="hg-cilios" d="M43.6 45.6l-3.2-2.4M46.2 44.5l-1.6-3.1M76.4 45.6l3.2-2.4M73.8 44.5l1.6-3.1"/>' : ''}${bocaSvg}${bochecha(38)}${bochecha(82)}`);
    // de lado: o olho de cá inteiro, o de lá fininho na beirada, a boca apertada (a piscadela fica no olho de cá)
    const [ca, la] = r?.pisca ? [1, 0] : [0, 1];
    const olhos = unico ? `<g transform="translate(84 0) scale(.72 1) translate(-60 0)">${pc(umSo)}</g>`
      : `<g transform="translate(90.5 0) scale(.45 1) translate(${la ? -72 : -48} 0)">${pc(olho(la))}</g><g transform="translate(${ca ? 5 : 29} 0)">${pc(olho(ca))}</g>`;
    return `${olhos}${cilios ? '<path class="hg-cilios" d="M73.5 45.6l-3-2.4M76 44.2l-1.3-3.2"/>' : ''}<g transform="translate(83 0) scale(.72 1) translate(-60 0)">${pc(bocaSvg)}</g>${pc(bochecha(69.5))}`;
  }

  /** A garrafa na mão (o convite do Desafio da Água). */
  const GARRAFA = '<g class="hv-garrafa-mao"><rect class="hg-vidro" x="98" y="61" width="12" height="21" rx="3.5"/><rect class="hg-agua" x="99.5" y="68" width="9" height="12.5" rx="2.5"/><rect class="hg-tampa" x="100.5" y="56" width="7" height="6" rx="1.5"/></g>';

  /** O que ele segura (café, cookie…): a mão fica por cima; (x, y) = a mão. O desenho entra em [data-item] (44 x 44). */
  const mao = (braco, x, y) => `<g class="hv-segura">${braco}<g transform="translate(${x - 13} ${y - 21}) scale(.6)" data-item></g><circle class="hv-escuro" cx="${x}" cy="${y}" r="3.8"/></g>`;

  // ---------- montar ----------
  let nDesenho = 0;
  const normalizar = (h) => ({
    cor: h.cor || 'mostarda', genero: h.genero === 'f' ? 'f' : 'm', skin: ROUPAS[h.skin] ? h.skin : 'padrao',
    visual: Helpy.visualValido({ chapeu: 'nenhum', ...(h.visual || {}) }),
  });

  function cabecaSvg(vista, h, id) {
    const v = h.visual;
    const lado = vista === 'esquerda' || vista === 'direita';
    const costas = vista === 'costas';
    const [cantos, cantosVisor] = CANTOS[v.cabeca];
    const [x, w] = lado ? [26, 68] : [20, 80];
    const chapeu = h.skin === 'total' ? 'total' : v.chapeu;   // o uniforme já vem com o boné
    const cobre = !COM_ANTENA.includes(chapeu);
    const vira = (svg) => (costas ? espelho(svg) : svg);

    const antena = cobre ? '' : lado && v.antena === 'dupla'
      ? '<path class="helpy-antena" d="M57 24l-3-12M63 24l3-12"/><circle class="helpy-luz" cx="54" cy="9.5" r="4.2"/><circle class="helpy-luz" cx="67" cy="9.5" r="4.2"/>'
      : vira(pc(peca(`.mo-ant-${v.antena}`)));
    const some = (['gato', 'cupula'].includes(v.cabeca) && ((cobre && chapeu !== 'flores') || chapeu === 'astro')) || (v.cabeca === 'tv' && vista !== 'frente');
    const enfeite = some ? '' : (lado ? estreito : (s) => s)(peca(`.mo-cab-${v.cabeca}`, { sem: costas ? '.mo-gato-dentro' : '' }));

    const f = (sem) => pc(chapeu === 'total' ? peca('.sk-total-cabeca', { sem }) : peca(`.ch-${chapeu}`, { sem, genero: h.genero }));
    const o = { f, esq: vista === 'esquerda' };
    const c = CHAPEUS[chapeu];
    let naCabeca = '';
    if (chapeu !== 'nenhum') naCabeca = lado ? (c?.lado ? c.lado(o) : estreito(f())) : costas && c?.costas ? c.costas(o) : f();

    const sobe = cobre && chapeu !== 'flores' ? 4 : 0;   // com chapéu, o laço fica preso em cima dele
    const laco = (lx, ly) => (h.genero === 'f' ? `<g class="hg-laco"><path d="M${lx} ${ly - sobe}l-10-7.5v14zM${lx} ${ly - sobe}l10-7.5v14z"/><circle cx="${lx}" cy="${ly - sobe}" r="3.4"/></g>` : '');

    return `<g class="hv-cabeca">${vista === 'direita' ? laco(58, 23) : ''}<g class="hv-haste">${antena}</g>${lado ? '' : vira(pc(peca(`.mo-orel-${v.orelhas}`)))}${v.cabeca === 'gato' ? enfeite : ''}
      <rect x="${x}" y="22" width="${w}" height="62" rx="${cantos}" fill="url(#${id}c)"/><rect class="hv-rubor" x="${x}" y="22" width="${w}" height="62" rx="${cantos}" fill="url(#${id}r)"/>
      ${costas ? `<g clip-path="url(#${id}f)"><path class="hv-sombreado" d="M10 60q10 14 50 14t50-14v30H10z"/></g><rect x="40" y="38" width="40" height="28" rx="${Math.min(9, cantos)}" fill="rgba(255,255,255,.14)" stroke="#23291B" stroke-width="2" stroke-opacity=".5"/><path class="hv-risco" d="M50 46h20M50 52h20M50 58h20"/>` : ''}
      ${v.cabeca === 'gato' ? '' : enfeite}
      ${vista === 'frente' ? `<rect class="hv-visor" x="31" y="35" width="58" height="35" rx="${cantosVisor}"/><path class="hv-reflexo" d="M39 45q2-4 7-5"/><g data-rosto="frente">${rosto(h, false, '')}</g>` : ''}
      ${lado ? `<g clip-path="url(#${id}l)"><rect class="hv-visor" x="63" y="35" width="44" height="35" rx="${cantosVisor}"/><g data-rosto="lado">${rosto(h, true, '')}</g></g>${ORELHAS[v.orelhas]}` : ''}
      ${naCabeca}${vista === 'frente' ? laco(88, 27) : costas ? laco(32, 27) : vista === 'esquerda' ? laco(53, 26) : ''}<g data-fora class="pc"></g></g>`;
  }

  function vistaSvg(vista, h, id) {
    const menina = h.genero === 'f';
    const lado = vista === 'esquerda' || vista === 'direita';
    const costas = vista === 'costas';
    const r = ROUPAS[h.skin];
    const manga = (menina && r.mangaF) || r.manga;
    const saia = menina && r.saia ? forma(lado ? 'M42 103h37l5 10q-23 5-47 0z' : 'M31 103h58l5 10q-34 6-68 0z', r.saia, 2) : '';
    const de = (x) => (typeof x === 'function' ? x(menina) : x || '');

    // braços e pernas: o contorno escuro, com a manga ou a calça por cima
    const braco = (d) => `<path class="hv-braco" d="${d}"/>${manga ? `<path class="hv-manga" pathLength="100" stroke="${manga[0]}" stroke-dasharray="${manga[1]} 200" d="${d}"/>` : ''}`;
    const perna = (d) => `<path class="hv-perna" d="${d}"/>${r.calca && !saia ? `<path class="hv-calca" stroke="${r.calca}" d="${d}"/>` : ''}`;

    let roupa = costas ? de(r.costas) : lado ? de(r.lado) : '';
    if (vista === 'frente' && h.skin !== 'padrao') {
      roupa = pc(peca(`.sk-${h.skin}:not(.sk-total-cabeca)`, { genero: h.genero, sem: r.sem || '' })).replace('M30 101h60v7H30z', 'M28 101h64v10H28z').replace('M32 103h56v5H32z', 'M28 104h64v8H28z');
    }
    // a logo na barriga: inteira na frente, apertada na beirada do lado; de bermuda, menor (em cima do cós)
    if (!costas && h.skin === 'padrao') roupa += lado ? logo(75, 98.5, 13, 0.55) : logo(60, 98.5, 13.5);
    if (!costas && h.skin === 'verao' && !menina) roupa += lado ? logo(75, 94.4, 10, 0.55) : logo(60, 94.4, 10);
    const forma0 = lado ? TRONCO_LADO : TRONCO;
    const tronco = `<path class="${r.base || 'hv-tronco'}" d="${forma0}" style="stroke:none"/><g clip-path="url(#${id}${lado ? 'tl' : 't'})">${roupa}</g><path class="hv-contorno" d="${forma0}"/>`;
    const cabeca = cabecaSvg(vista, h, id);

    if (!lado) {
      const pe = (x) => (costas ? `<path class="hv-pe" d="M${x - 8} 125q-1-10 8-10t8 10z"/><path class="hv-risco" d="M${x} 118v5"/>` : `<path class="hv-pe" d="M${x - 9} 126q-1.5-10 9-10t9 10z"/>`);
      const passo = (l, x) => `<g class="hv-pisa ${l}">${perna(`M${x} 106v12`)}${pe(x)}</g>`;
      const solas = costas ? '' : [36, 84].map((x) => `<ellipse class="hv-pe" cx="${x}" cy="121" rx="8.5" ry="8"/><ellipse class="hv-sola" cx="${x}" cy="121.5" rx="4.8" ry="4.6"/>`).join('');
      return `<g class="hv-gingado"><g class="hv-em-pe">${passo('a', 48)}${passo('b', 72)}</g>
        <g class="hv-reage"><g class="hv-postura"><g class="hv-cima">${costas ? mao(braco('M33 95q-11 1-17-9'), 15, 84) : ''}<g class="hv-balanca a">${braco('M33 94q-11 3-11 15')}</g><g class="hv-balanca b">${braco('M87 94q11 3 11 15')}</g>${saia}${tronco}${costas ? atras(r, true) : ''}${cabeca}${costas ? '' : `<g class="hv-garrafa">${braco('M88 96q12-2 16-14')}${GARRAFA}</g>${mao(braco('M87 95q11 1 17-9'), 105, 84)}`}</g></g></g>
        <g class="hv-no-chao">${solas}</g></g>`;
    }
    const pe = '<path class="hv-pe" d="M52 126q-1-10 8-10 11 1 13 10z"/>';
    const sentada = `${perna('M62 119.5h22')}<path class="hv-pe" d="M83 126v-13q9-1.5 9 6v7z"/>`;
    const bracoLado = braco('M59 93q-2 9 2 17');
    const gola = r.tanque ? '<rect class="sk-astro-gola" x="42" y="84" width="38" height="8" rx="4"/>' : '';
    return `<g class="hv-inclina"><g class="hv-em-pe hv-longe"><g class="hv-quadril b">${perna('M60 106v12')}${pe}</g></g><g class="hv-no-chao hv-longe"><g transform="translate(5 -3)">${sentada}</g></g>
      <g class="hv-reage hv-longe"><g class="hv-postura"><g class="hv-cima"><g class="hv-ombro b">${bracoLado}</g></g></g></g>
      <g class="hv-em-pe"><g class="hv-quadril a">${perna('M60 106v12')}${pe}</g></g><g class="hv-no-chao">${sentada}</g>
      <g class="hv-reage"><g class="hv-postura"><g class="hv-cima">${atras(r, false)}${saia}${tronco}${gola}<g class="hv-ombro a">${bracoLado}</g>${cabeca}${mao(braco('M59 94q8 11 25 4'), 86, 97)}</g></g></g></g>`;
  }

  function svg(h, vistas) {
    const id = `hv${nDesenho += 1}`;
    const r = ROUPAS[h.skin];
    const pe = (h.genero === 'f' && r.peF) || r.pe;
    const cantos = CANTOS[h.visual.cabeca][0];
    return `<svg class="hv-svg" viewBox="0 0 120 136" aria-hidden="true" ${pe ? `style="--pe:${pe}"` : ''}>
      <defs><linearGradient id="${id}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="hp-grad-1"/><stop offset="1" class="hp-grad-2"/></linearGradient>
      <linearGradient id="${id}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E0301E" stop-opacity=".85"/><stop offset="1" stop-color="#E0301E" stop-opacity=".1"/></linearGradient>
      <clipPath id="${id}l"><rect x="26" y="22" width="68" height="62" rx="${cantos}"/></clipPath><clipPath id="${id}f"><rect x="20" y="22" width="80" height="62" rx="${cantos}"/></clipPath>
      <clipPath id="${id}t"><path d="${TRONCO}"/></clipPath><clipPath id="${id}tl"><path d="${TRONCO_LADO}"/></clipPath></defs>
      <ellipse class="hv-sombra" cx="60" cy="126" rx="30" ry="5"/>
      ${vistas.map((v) => `<g data-v="${v}" ${v === 'esquerda' ? 'transform="translate(120 0) scale(-1 1)"' : ''}>${vistaSvg(v, h, id)}</g>`).join('')}
      <g class="hv-zzz"><text x="96" y="42">z</text><text x="104" y="31">z</text><text x="112" y="18">Z</text></g>
    </svg>`;
  }
  function html(helpy, vistas = VISTAS) {
    const h = normalizar(helpy);
    return `<div class="hv m-boca-${h.visual.boca}" data-vista="${vistas[0]}" data-pose="" data-reacao="" style="${Helpy.estiloCor(h.cor)}">${svg(h, vistas)}</div>`;
  }

  /** Troca a cara: uma das REACOES, 'sonolento', 'dormindo' ou '' (o rosto de sempre). */
  function expressar(el, helpy, id = '') {
    const h = normalizar(helpy);
    const r = reacao(id);
    el.dataset.reacao = r ? r.id : '';
    el.style.setProperty('--luz', r?.luz || '#A6F08A');
    el.querySelectorAll('[data-rosto]').forEach((g) => { g.innerHTML = rosto(h, g.dataset.rosto === 'lado', id); });
    el.querySelectorAll('[data-fora]').forEach((g) => { g.innerHTML = r?.fora || ''; });
  }

  /* ---------- <helpy-bot>: o Helpy do site (Helpy.avatar) ---------- */
  const HUMOR = { comemorando: 'alegre' };                              // os outros humores têm o nome da reação
  const ANTES = ['carinho', 'cantando'];                                // estes valem por cima do humor
  class HelpyBot extends HTMLElement {
    static observedAttributes = ['class'];

    connectedCallback() { if (!this._montado) this._atualizar(); }

    // as páginas trocam várias classes de uma vez: redesenha uma vez só, no fim
    attributeChangedCallback() {
      if (!this._montado || this._fila) return;
      this._fila = true;
      queueMicrotask(() => { this._fila = false; this._atualizar(); });
    }

    /** Põe algo na mão dele (um desenho de 44 x 44) ou, vazio, tira. */
    segurar(desenho = '') { this._item = desenho; this._porItem(); this.classList.toggle('com-item', !!desenho); }

    _porItem() { this.querySelectorAll('[data-item]').forEach((g) => { g.innerHTML = this._item || ''; }); }

    _atualizar() {
      const c = this.classList;
      const tem = (comeco) => [...c].find((x) => x.startsWith(comeco))?.slice(comeco.length);
      const h = normalizar({ genero: c.contains('genero-f') ? 'f' : 'm', skin: tem('skin-'),
        visual: Object.fromEntries(Helpy.PARTES.map((p) => [p, tem(`m-${Helpy.PREFIXO_PARTE[p]}-`)])) });
      const desenho = JSON.stringify([h.genero, h.skin, h.visual]);
      if (desenho !== this._montado) {
        this.querySelector(':scope > svg.hv-svg')?.remove();
        this.insertAdjacentHTML('afterbegin', svg(h, this.dataset.quatro === undefined ? ['frente'] : VISTAS));
        this._montado = desenho;
        this._cara = '';
        this._porItem();
        if (!this.dataset.vista) this.dataset.vista = 'frente';
      }
      const pose = c.contains('dormindo') ? 'dormindo' : c.contains('sonolento') || c.contains('sentado') ? 'sentado' : '';
      if (this.dataset.pose !== pose) this.dataset.pose = pose;
      const humor = ANTES.find((x) => c.contains(x)) || Helpy.HUMORES.find((x) => c.contains(x)) || '';
      const cara = reacao(HUMOR[humor] || humor)?.id || '';
      if (this._cara !== cara || this.dataset.reacao === undefined) { this._cara = cara; expressar(this, h, cara); }
    }
  }
  customElements.define('helpy-bot', HelpyBot);

  return { html, expressar, REACOES, VISTAS };
})();
