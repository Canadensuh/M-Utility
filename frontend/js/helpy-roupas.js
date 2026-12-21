/* =========================================================
   helpy-roupas.js — as roupas, os chapéus e as orelhas do Helpy de COSTAS e de LADO
   A frente não está aqui: ela é o próprio desenho do Vestiário (js/helpy.js), lido por helpy-vistas.js.
   O lado é desenhado virado para a direita (o esquerdo é o espelho).
   ========================================================= */

const HelpyRoupas = (() => {
  const BASE = window.HELPY_BASE || '';
  const estrela = (x, y, r) => Helpy.estrela(x, y, r);
  const linha = (d, cor, l = 2) => `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${l}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const forma = (d, cor, l = 1.4) => `<path d="${d}" fill="${cor}" stroke="#23291B" stroke-width="${l}" stroke-linejoin="round"/>`;
  const bolas = (cor, r, ...ps) => ps.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${cor}"/>`).join('');
  const espelho = (svg) => (svg ? `<g transform="translate(120 0) scale(-1 1)">${svg}</g>` : '');
  /** A cabeça de lado é mais fina que a de frente: o chapéu aperta junto. */
  const estreito = (svg, s = 0.85) => (svg ? `<g transform="translate(60 0) scale(${s} 1) translate(-60 0)">${svg}</g>` : '');

  /* ---------- ROUPAS ----------
     base = classe da cor do tronco · manga = [cor, quanto do braço cobre] · calca, pe (F = a versão da menina)
     costas / lado = o desenho por cima do tronco (texto, ou função que recebe se é a menina) */
  const ROUPAS = {
    padrao: { bateria: true },
    natal: { base: 'sk-natal-casaco', manga: ['#D23A2C', 74], calca: '#D23A2C', pe: '#3A2A20',
      costas: '<path class="sk-natal-gola" d="M42 88.6q18 6 36 0"/><rect class="sk-natal-cinto" x="30" y="100" width="60" height="4.6"/><rect class="sk-natal-pelo" x="28" y="106" width="64" height="5"/>',
      lado: '<path class="sk-natal-pelo" d="M75.5 87h5v24h-5z"/><rect class="sk-natal-cinto" x="40" y="100" width="42" height="4.6"/><rect class="sk-natal-fivela" x="75" y="99.2" width="8" height="6.2" rx="1.2"/><path class="sk-natal-gola" d="M50 88.6q13 5 27 0"/>' },
    terno: { base: 'sk-paleto', manga: ['#3A3B36', 72], calca: '#3A3B36', pe: '#111310',
      costas: `${linha('M49 88.5q11 4 22 0', '#FFFDF6', 2.6)}${linha('M60 97v13', '#5A5B54', 1.8)}${linha('M52 104.5h16', '#5A5B54', 1.8)}`,
      lado: `<path class="sk-camisa" d="M69 87h12v14z"/><path class="sk-lapela" d="M67 87l12 15-10-4z"/><path class="sk-gravata" d="M76 89l5 1v7l-5 0z"/>${linha('M66 104h7', '#5A5B54', 1.8)}` },
    verao: { pe: '#F2C230', peF: '#F07AA8', bateria: true,
      costas: (f) => (f
        ? `${linha('M31 95.5h58', '#C2457A', 1.8)}<path class="sk-biquini" d="M28 104h64v8H28z"/>`
        : `<path class="sk-bermuda" d="M28 101h64v10H28z"/><g class="sk-bermuda-flor">${bolas('#F2C230', 1.7, [37, 105.5], [50, 104.5], [70, 106], [83, 104.5])}</g>`),
      lado: (f) => (f
        ? `${linha('M41 95.5h28', '#C2457A', 1.8)}<path class="sk-biquini" d="M68 91q10-1 13 2v7q-9 2-13-9z"/><path class="sk-biquini" d="M39 104h44v8H39z"/>`
        : `<path class="sk-bermuda" d="M39 101h44v10H39z"/><g class="sk-bermuda-flor">${bolas('#F2C230', 1.7, [46, 105.5], [57, 104.5], [70, 106])}</g>`) },
    junino: { base: 'sk-xadrez', manga: ['#C0392B', 72], mangaF: ['#E26C9C', 72], calca: '#3F6FA8', pe: '#8A5A2B', saia: '#E26C9C',
      costas: '<path class="sk-xadrez-linha" d="M28 93h64M28 98h64M28 103h64M38 87v24M46 87v24M54 87v24M66 87v24M74 87v24M82 87v24"/><path class="sk-lenco" d="M46 86h28l-14 8z"/>',
      lado: '<path class="sk-xadrez-linha" d="M39 93h43M39 98h43M39 103h43M47 87v24M55 87v24M63 87v24M71 87v24"/><path class="sk-lenco" d="M52 86h29l-3 10q-9-6-26-10z"/>' },
    copa: { base: 'sk-camisa-copa', manga: ['#F2C230', 42], calca: '#2F5DA8', pe: '#FFFDF6',
      costas: '<path class="sk-gola" d="M48 88q12 4 24 0"/><text class="sk-numero" x="60" y="107.5" text-anchor="middle" style="font-size:17px">10</text>',
      lado: '<path class="sk-gola" d="M54 88q14 5 25 0"/>' },
    total: { base: 'sk-total-camisa', manga: ['#e11e25', 42], calca: '#26315A', pe: '#2D3227', sem: '.sk-total-manga-braco',
      costas: `<path class="sk-total-manga" d="M29 87h11v11H29zM80 87h11v11H80z"/><path class="sk-total-gola" d="M48 88q12 4 24 0"/><image class="sk-total-logo-bone" href="${BASE}assets/total-express.png" x="43" y="93" width="34" height="13" preserveAspectRatio="xMidYMid meet"/>`,
      lado: '<path class="sk-total-gola" d="M54 88q14 5 25 0"/><path class="sk-total-manga" d="M50 87h19v9q-9 4-19 0z"/>' },
    pirata: { base: 'sk-pirata-camisa', manga: ['#F4EFE2', 72], calca: '#5A4632', pe: '#6B4A2B',
      costas: '<path class="sk-pirata-listra" d="M28 95.5h64M28 102h64"/>', lado: '<path class="sk-pirata-listra" d="M39 95.5h43M39 102h43"/>' },
    chef: { base: 'sk-chef-dolma', manga: ['#FFFDF6', 74], calca: '#5B6570', pe: '#2D3227',
      costas: `<path class="sk-chef-lenco" d="M46 86h28l-14 6z"/>${linha('M28 101h64', '#B9BDB0', 2.4)}${linha('M60 101l-6 7M60 101l6 7', '#B9BDB0', 2.4)}${forma('M60 101l-7-3.5v7zM60 101l7-3.5v7z', '#F2EFE6', 1)}`,
      lado: '<path class="sk-chef-lenco" d="M54 86h27l-2 9q-9-6-25-9z"/><g class="sk-chef-botao"><circle cx="74.5" cy="100" r="1.6"/><circle cx="74.5" cy="105.4" r="1.6"/></g>' },
    astro: { base: 'sk-astro-traje', manga: ['#E9ECEF', 78], calca: '#E9ECEF', pe: '#B8BEC6', tanque: true,
      costas: '', lado: '<rect class="sk-astro-painel" x="70" y="94" width="14" height="9" rx="2"/><circle class="sk-astro-led" cx="74" cy="98.5" r="1.6"/><circle class="sk-astro-led sk-astro-led-3" cx="78" cy="98.5" r="1.4"/>' },
    mago: { base: 'sk-mago-manto', manga: ['#5B47A8', 74], calca: '#4B3A8F', pe: '#8A5A2B',
      costas: () => `<path class="sk-mago-estrela" d="${estrela(60, 99, 5.5)} ${estrela(41, 103, 2.4)} ${estrela(78, 94, 2.6)}"/>`,
      lado: () => `<path class="sk-mago-estrela" d="${estrela(48, 103, 2.6)} ${estrela(72, 96, 3)} ${estrela(69, 105, 1.8)}"/>` },
    ninja: { base: 'sk-ninja-gi', manga: ['#3E444D', 78], calca: '#3E444D', pe: '#2E3238',
      costas: `<rect class="sk-ninja-cinto" x="28" y="101" width="64" height="4"/>${linha('M60 103l-5 7M60 103l6 6', '#C0392B', 3)}<rect x="56" y="100" width="8" height="6" rx="2" fill="#C0392B" stroke="#23291B"/>`,
      lado: '<path class="sk-ninja-gola" d="M66 88l13 11"/><rect class="sk-ninja-cinto" x="39" y="101" width="43" height="4"/>' },
    rei: { base: 'sk-rei-capa', manga: ['#B0202A', 72], calca: '#F4EFE2', pe: '#8A6512', capa: true, costas: '',
      lado: `<path class="sk-rei-arminho" d="M46 86h34q0 9-10 9T46 86z"/>${bolas('#23291B', 1.1, [58, 90.5], [67, 92], [74, 90])}` },
    cientista: { base: 'sk-jaleco', manga: ['#FFFFFF', 76], calca: '#5B6570', pe: '#3A3F46',
      costas: `${linha('M48 88.5q12 4 24 0', '#BFC3B8')}${linha('M60 101v9', '#BFC3B8')}${linha('M47 100h26', '#BFC3B8', 3)}${bolas('#8B8F84', 1.3, [49, 100], [71, 100])}`,
      lado: '<path class="sk-jaleco-lapela" d="M68 88l9 11v11"/>' },
    halloween: { base: 'sk-abobora', manga: ['#3B2E4A', 74], calca: '#3B2E4A', pe: '#8E5CD6',
      costas: linha('M60 88v21M47 88q-6 10 0 21M73 88q6 10 0 21M35 91q-4 8 1 17M85 91q4 8-1 17', '#C25F15'),
      lado: `${linha('M54 88q-5 10 0 21M46 90q-4 8 1 18', '#C25F15')}<path class="sk-abobora-cara" d="M69 97l4-4.5 4 4.5zM67 101.5q7 4 16 1v4l-3-2-3 2-3-2.6-3 2z"/>` },
    policial: { base: 'sk-pol-farda', manga: ['#2B4A7E', 74], calca: '#1F3A68', pe: '#1A1A1A',
      costas: '<path class="sk-pol-gola" d="M48 88q12 5 24 0"/><text x="60" y="100" text-anchor="middle" textLength="38" lengthAdjust="spacingAndGlyphs" style="font:900 8px system-ui,sans-serif;fill:#F2C230">POLÍCIA</text><rect class="sk-pol-cinto" x="28" y="103" width="64" height="3.6"/>',
      lado: '<path class="sk-pol-gola" d="M66 88l12 7"/><rect class="sk-pol-cinto" x="39" y="103" width="43" height="3.6"/><rect class="sk-pol-fivela" x="77" y="102.4" width="6" height="4.8" rx="1"/>' },
  };

  /** O que fica por fora do tronco: capa de rei, tanque do astronauta, bateria do Helpy, vestido de quadrilha. */
  function atras(r, costas) {
    if (r.bateria) {
      return costas ? '<rect class="hv-metal hv-traco" x="47" y="89" width="26" height="13" rx="4"/><path class="hv-risco" d="M52 93.5h9M52 98h9"/><circle class="hv-led" cx="68" cy="95.5" r="2.4"/>'
        : '<rect class="hv-metal hv-traco" x="34" y="89" width="12" height="14" rx="4"/>';
    }
    if (r.tanque) {
      return costas ? '<rect class="hv-traco" x="42" y="91" width="36" height="17" rx="5" fill="#B8BEC6"/><path class="hv-risco" d="M60 93v13"/><g class="pc"><circle class="sk-astro-led" cx="51" cy="99.5" r="2.2"/><circle class="sk-astro-led sk-astro-led-2" cx="69" cy="99.5" r="2.2"/></g><rect class="sk-astro-gola" x="32" y="84" width="56" height="8" rx="4"/>'
        : '<rect class="hv-traco" x="29" y="88" width="17" height="19" rx="5" fill="#B8BEC6"/>';
    }
    if (r.capa) {
      return costas ? `${forma('M34 87h52l7 24q-33 7-66 0z', '#B0202A', 2)}${linha('M48 95l-3 12M72 95l3 12M60 96v12', 'rgba(0,0,0,.25)')}<path d="M28 107l-1.5 4.500q33.5 7 67 0l-1.5-4.500q-32 6-64 0z" fill="#FFFDF6" stroke="#23291B" stroke-width="1.4"/><path class="sk-rei-arminho" d="M32 86h56q-3 9-28 9t-28-9z"/>${bolas('#23291B', 1.1, [43, 89.5], [54, 92], [66, 92], [77, 89.5])}`
        : `${forma('M54 87q-14 2-22 24 9 4 18 2z', '#B0202A', 2)}${linha('M33 109.5q8 4 16 2.5', '#FFFDF6', 3.6)}`;
    }
    return '';
  }

  /* ---------- CHAPÉUS ----------
     o.f(sem) = o desenho da frente, sem as peças citadas · o.esq = é o lado esquerdo do Helpy
     Sem "costas" ou "lado", vale o da frente (o de lado, mais estreito). */
  const buraco = (cor) => `<path d="M51 31a9 8 0 0 1 18 0z" fill="${cor}" stroke="#23291B" stroke-width="1.6"/><path d="M50 30.5h20" stroke="#23291B" stroke-width="2.6"/>`;
  const abaLado = (cls) => `<path class="${cls}" d="M66 31q26-5 43 4q-20 6-43 0z"/>`;
  const CHAPEUS = {
    natal: { costas: (o) => espelho(o.f()), lado: (o) => espelho(estreito(o.f())) },
    junino: { costas: (o) => o.f('.sk-remendo'), lado: (o) => estreito(o.f('.sk-remendo')) },
    verao: { costas: () => '', lado: () => '<path class="sk-armacao" d="M72 47L47 45.5M83 48.5h5"/><rect class="sk-lente" x="69" y="43" width="16" height="15" rx="6"/><path class="sk-lente" d="M94 43h-2q-5 0-5 7.5t5 7.5h2z"/><path class="sk-reflexo" d="M73 47h5"/>' },
    pirata: {
      costas: (o) => `${espelho(o.f('.sk-tapa, .sk-tapa-fio'))}<path class="sk-tapa-fio" d="M22 45L98 38"/>`,
      lado: (o) => `${o.esq ? '<path class="sk-bandana" d="M31 33l-13-5 1.5 11zM31 37l-10 9 11 2z"/>' : ''}${estreito(o.f('.sk-tapa, .sk-tapa-fio, .sk-bandana + .sk-bandana'))}${o.esq
        ? '<path class="sk-tapa-fio" d="M28 42L72 46M83 46l10-4"/><ellipse class="sk-tapa" cx="77" cy="51" rx="8" ry="8.6"/>'
        : '<path class="sk-tapa-fio" d="M28 36L90 46"/><ellipse class="sk-tapa" cx="90.5" cy="51" rx="3.8" ry="8.6"/>'}` },
    mago: { costas: (o) => espelho(o.f()), lado: (o) => espelho(estreito(o.f())) },
    ninja: {
      costas: () => '<rect class="sk-ninja-faixa" x="19" y="27" width="82" height="7" rx="3"/><g class="pc"><path class="sk-ninja-pontas" d="M59 32q-7 5-6 15M62 32q7 4 8 12"/></g><rect class="sk-ninja-faixa" x="54" y="26" width="12" height="9" rx="3"/>',
      lado: () => '<g class="pc"><path class="sk-ninja-pontas" d="M27 30q-11 0-17 8M27 32q-9 5-11 14"/></g><path class="sk-ninja-mascara" d="M63 58h31v5q-1 7-8 7H74q-11 0-11-10z"/><rect class="sk-ninja-faixa" x="25" y="27" width="70" height="7" rx="3"/><path class="sk-ninja-placa" d="M84 25.5h9q3 0 3 3v4q0 3-3 3h-9z"/><path class="sk-ninja-risco" d="M87 30.5h6"/>' },
    cientista: {
      costas: () => '<rect class="sk-oculos-tira" x="20" y="27" width="80" height="5" rx="2.5"/><rect x="54" y="26" width="12" height="7" rx="2" fill="#5B6570" stroke="#23291B"/>',
      lado: () => '<rect class="sk-oculos-tira" x="26" y="27" width="62" height="5" rx="2.5"/><ellipse class="sk-oculos-lab" cx="93" cy="29.5" rx="3.5" ry="7"/><circle class="sk-oculos-lab" cx="83" cy="29.5" r="7"/><circle class="sk-oculos-lente" cx="83.5" cy="29.5" r="4.4"/>' },
    policial: {
      costas: (o) => o.f('.sk-pol-aba, .sk-pol-escudo, .sk-pol-escudo-estrela'),
      lado: (o) => `${estreito(o.f('.sk-pol-aba, .sk-pol-escudo, .sk-pol-escudo-estrela'))}<path class="sk-pol-aba" d="M66 31h23q15 1 18 7q-21 3-41-7z"/>` },
    bone: { costas: (o) => `${o.f('.chx-bone-aba')}${buraco('var(--hp-2)')}`, lado: (o) => `${estreito(o.f('.chx-bone-aba'))}${abaLado('chx-bone-aba')}` },
    total: { costas: (o) => `${o.f('.sk-total-aba, image')}${buraco('var(--hp-2)')}`, lado: (o) => `${estreito(o.f('.sk-total-aba, image'))}${abaLado('sk-total-aba')}` },
    cowboy: { costas: (o) => o.f('.chx-estrela'), lado: (o) => estreito(o.f('.chx-estrela')) },
    boina: { costas: (o) => espelho(o.f()) },
    formatura: { costas: (o) => espelho(o.f()) },
    viking: { lado: (o) => `${estreito(o.f('.chx-chifre'))}<path class="chx-chifre" d="M52 27q-13-7-9-25q7 14 21 17z"/>` },
    coelho: {
      costas: (o) => o.f('.chx-orelha-dentro'),
      lado: () => '<g class="pc"><ellipse class="chx-orelha" cx="67" cy="12" rx="6" ry="14" transform="rotate(8)"/></g><path class="chx-tiara" d="M34 31q26-17 52 0"/><g class="pc"><ellipse class="chx-orelha" cx="54" cy="13" rx="6.5" ry="15" transform="rotate(-10)"/><ellipse class="chx-orelha-dentro" cx="56" cy="14" rx="2.6" ry="9.5" transform="rotate(-10)"/></g>' },
    marinheiro: {
      costas: (o) => `${linha('M57 32l-4 12M63 32l5 11', '#2F5D8A', 3.4)}${o.f('.chx-ancora')}`,
      lado: (o) => `${linha('M31 32l-7 10M34 32l-3 13', '#2F5D8A', 3.2)}${estreito(o.f('.chx-ancora'))}` },
  };

  /* ---------- A ORELHA vista de lado (inteira, no meio da cabeça) ---------- */
  const ORELHAS = {
    nenhuma: '',
    classicas: '<rect class="hv-escuro" x="42" y="43" width="13" height="22" rx="6"/><circle class="hv-metal" cx="48.5" cy="54" r="3.4"/>',
    fones: '<path class="mo-fone-arco" d="M49 46V30Q49 12 60 10"/><rect class="mo-fone" x="39" y="41" width="19" height="26" rx="9"/><circle class="mo-fone-luz" cx="48.5" cy="54" r="4"/>',
    parafusos: '<circle class="mo-parafuso" cx="48.5" cy="54" r="7.5"/><path class="mo-parafuso-risco" d="M44.5 54h8M48.5 50v8"/>',
    radar: '<ellipse class="mo-radar" cx="48.5" cy="54" rx="10" ry="11.5"/><ellipse cx="48.5" cy="54" rx="5.5" ry="6.5" fill="none" stroke="#9A9A90" stroke-width="1.6"/><circle class="mo-radar-ponto" cx="48.5" cy="54" r="2.2"/>',
    luzes: '<rect class="mo-luz-base" x="41" y="45" width="15" height="18" rx="4"/><circle class="mo-luz-orel" cx="48.5" cy="54" r="5.2"/>',
    asas: '<g class="pc"><path class="mo-asa mo-asa-esq" d="M54 52q-13-17-27-5q7-1 10 2q-8 0-10 8q15 4 27-5z"/></g><path class="mo-asa-pena" d="M47 48q-7-4-13-2M46 53q-7 0-12 3"/>',
    engrenagem: '<g class="pc"><circle class="mo-engrenagem" cx="48.5" cy="54" r="8"/></g><circle class="mo-engrenagem-miolo" cx="48.5" cy="54" r="3"/>',
  };

  return { BASE, ROUPAS, CHAPEUS, ORELHAS, atras, linha, forma, espelho, estreito };
})();
