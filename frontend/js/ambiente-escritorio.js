/* =========================================================
   ambiente-escritorio.js — a sala do ESCRITÓRIO do Ambiente Virtual
   Fica à direita da sala dos sofás: 4 computadores (um de cada pessoa), café,
   água, impressora, arquivo e quadros. Aqui só tem o desenho e as medidas;
   quem anda, senta e usa o computador é o js/fliperama-salao.js.
   ========================================================= */

const AmbEscritorio = (() => {
  const X0 = 1900;           // onde a sala começa
  const X1 = 3120;           // e onde o ambiente termina
  const TINTA = '#23291B';
  const traco = (l = 4) => `stroke="${TINTA}" stroke-width="${l}" stroke-linejoin="round" stroke-linecap="round"`;

  /** Cada mesa: x do meio e y da base. O Helpy senta atrás dela, de frente para nós. */
  const MESAS = [{ x: 2250, y: 640 }, { x: 2720, y: 640 }, { x: 2250, y: 940 }, { x: 2720, y: 940 }]
    .map((m, i) => ({ ...m, pc: i, cor: ['#5E9C45', '#C58CF0', '#5B9BE0', '#F0A640'][i] }));
  const DX = 30;             // o Helpy fica um pouco à direita do monitor
  const LUGARES = MESAS.map((m) => ({ x: m.x + DX, y: m.y - 58, z: m.y - 1, sx: m.x + DX, sy: m.y + 42, pc: m.pc }));
  const CAFE = { x: 2806, y: 400 };

  const PAREDES = [
    [X0 - 14, 250, 28, 312], [X0 - 14, 770, 28, 390],   // a parede de vidro, com a passagem no meio
    ...MESAS.map((m) => [m.x - 138, m.y - 108, 276, 108]),
    [2190, 250, 160, 104],                      // estante
    [2590, 250, 130, 104],                      // impressora
    [2756, 250, 236, 116],                      // bancada do café
    [3012, 250, 70, 116],                       // água
    [1930, 280, 60, 50], [3040, 1070, 60, 60],  // plantas
    [2934, 760, 132, 74],                       // mesinha de reunião
    [2010, 1070, 120, 62],                      // caixas
  ];

  function fundo(A, PAREDE) {
    const w = X1 - X0;
    let piso = '';
    for (let y = PAREDE, l = 0; y < A; y += 75, l++) for (let x = X0; x < X1; x += 75) if ((l + (x - X0) / 75) % 2) piso += `<rect x="${x}" y="${y}" width="${Math.min(75, X1 - x)}" height="${Math.min(75, A - y)}"/>`;
    const janela = (x, lg) => `<g transform="translate(${x} 48)"><rect width="${lg}" height="132" rx="8" fill="#9AD6F2" ${traco(6)}/><path d="M4 128V92h20V70h26v28h18V54h28v44h16V80h26v48z" fill="#7FA9C4"/><circle cx="${lg - 32}" cy="30" r="14" fill="#FFE07A"/><path d="M14 40h34M58 26h26" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path d="M${lg / 2} 0v132M0 66h${lg}" ${traco(5)}/><rect x="-8" y="128" width="${lg + 16}" height="13" rx="4" fill="#F4EBD5" ${traco()}/></g>`;
    const recado = (x, y, cor, g) => `<rect x="${x}" y="${y}" width="24" height="24" fill="${cor}" ${traco(2)} transform="rotate(${g} ${x + 12} ${y + 12})"/>`;
    return `<linearGradient id="escParede" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9D8DC"/><stop offset="1" stop-color="#E6EDE8"/></linearGradient>
      <rect x="${X0}" y="${PAREDE}" width="${w}" height="${A - PAREDE}" fill="#8FA3A8"/><g fill="#849A9F">${piso}</g>
      <rect x="${X0}" width="${w}" height="${PAREDE}" fill="url(#escParede)"/>
      <path d="M${X0} ${PAREDE - 18}H${X1}" stroke="#5F7378" stroke-width="12"/>
      ${janela(1972, 164)}${janela(2788, 172)}
      <g transform="translate(2470 52)"><rect x="-146" y="-30" width="292" height="58" rx="12" fill="#2E3A22" ${traco(5)}/><text y="11" text-anchor="middle" class="esc-placa">ESCRITÓRIO</text></g>
      <g transform="translate(2376 104)"><rect width="188" height="122" rx="6" fill="#FFFDF7" ${traco(5)}/><path d="M18 96V62h20v34M46 96V44h20v52M74 96V26h20v70" fill="none" stroke="#5E9C45" stroke-width="5"/><path d="M14 98h88" ${traco(3)}/><path d="M18 52l26-16 24 8 28-26" fill="none" stroke="#E5645E" stroke-width="4" stroke-linecap="round"/>${recado(116, 18, '#FFE07A', -4)}${recado(148, 22, '#F7A8B8', 5)}${recado(118, 54, '#9FE0F2', 3)}<path d="M118 94h54M118 104h34" stroke="#8B836B" stroke-width="4" stroke-linecap="round"/></g>
      <g transform="translate(2654 84)"><circle r="34" fill="#FFF8EE" ${traco(5)}/><path d="M0-25v6M0 19v6M-25 0h6M19 0h6" ${traco(3)}/><path d="M0 0v-17" ${traco(4)}/><path d="M0 0l13 8" ${traco(4)}/><path class="esc-ponteiro" d="M0 6v-28" stroke="#E5645E" stroke-width="2.5" stroke-linecap="round"/><circle r="4" fill="${TINTA}"/></g>
      <g transform="translate(3046 60)"><rect x="-26" width="62" height="82" rx="5" fill="#FFF8EE" ${traco()}/><path d="M-26 18h62" ${traco(3)}/><rect x="-24" y="2" width="58" height="15" fill="#E5645E"/>${[0, 1, 2].map((l) => [0, 1, 2, 3].map((c) => `<rect x="${-18 + c * 13}" y="${27 + l * 17}" width="8" height="8" rx="2" fill="${l === 1 && c === 2 ? '#5E9C45' : '#C9BFA3'}"/>`).join('')).join('')}</g>
      <rect x="2050" y="500" width="870" height="520" rx="34" fill="#5F7D8C" ${traco()}/><rect x="2070" y="520" width="830" height="480" rx="24" fill="none" stroke="#89A8B5" stroke-width="6" stroke-dasharray="20 12"/>`;
  }

  function mesa(m) {
    return `<ellipse cx="138" cy="146" rx="136" ry="9" fill="rgba(0,0,0,.28)"/>
      <rect x="12" y="76" width="252" height="70" rx="6" fill="#A9774A" ${traco(5)}/><path d="M208 84v56" ${traco(3)}/><path d="M228 104h18M228 126h18" ${traco(4)}/>
      <rect x="2" y="50" width="272" height="34" rx="10" fill="#D9A56E" ${traco(5)}/><path d="M16 59h244" stroke="rgba(255,255,255,.35)" stroke-width="5" stroke-linecap="round"/>
      <path d="M58 40v20M38 63h42" ${traco(9)}/>
      <g class="esc-monitor" data-monitor="${m.pc}"><rect class="esc-luz" x="4" y="-36" width="110" height="80" rx="12" fill="${m.cor}"/><rect x="8" y="-32" width="102" height="72" rx="9" fill="#3C4334" ${traco(5)}/><rect x="17" y="-23" width="84" height="54" rx="5" fill="#2D3227"/><circle cx="59" cy="4" r="13" fill="${m.cor}" ${traco(3)}/><path d="M53 9V0l6 6 6-6v9" fill="none" stroke="#FFF8EE" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>
      <path d="M130 62h66l6 12h-78z" fill="#F4EBD5" ${traco(3)}/><path d="M136 66h56M133 70h60" stroke="#B9AE90" stroke-width="2" stroke-dasharray="6 3"/>
      <path d="M214 52h34l5 9h-36z" fill="#fff" ${traco(2.5)}/><path d="M212 58h34l5 9h-36z" fill="#FFF8EE" ${traco(2.5)}/>
      <rect x="252" y="42" width="15" height="17" rx="3" fill="${m.cor}" ${traco(3)}/><path d="M256 36q3-5 0-9M263 36q3-5 0-9" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="2.5" stroke-linecap="round"/>
      <rect x="22" y="94" width="176" height="38" rx="8" fill="#FFF8EE" ${traco(4)}/><rect x="28" y="100" width="7" height="26" rx="3" fill="${m.cor}"/><text x="116" y="120" text-anchor="middle" class="esc-nome" data-pc="${m.pc}"></text>`;
  }
  const cadeira = (cor) => `<path d="M55 118v20M30 142h50" ${traco(8)}/><rect x="3" y="4" width="104" height="104" rx="26" fill="${cor}" ${traco(5)}/><rect x="17" y="18" width="76" height="64" rx="16" fill="rgba(0,0,0,.16)"/>`;
  const vidro = (h) => `<rect x="3" y="3" width="28" height="${h - 6}" rx="4" fill="#5F7378" ${traco(5)}/><rect x="8" y="10" width="18" height="${h - 64}" rx="3" fill="#CDEBF3" ${traco(3)}/><path d="M14 22v${h - 100}" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`;
  const planta = `<ellipse cx="45" cy="112" rx="34" ry="8" fill="rgba(0,0,0,.25)"/><path d="M45 78Q10 66 6 28q32 6 39 44Q40 26 62 4q17 30-8 68 6-30 34-32-4 30-43 38z" fill="#5E9C45" ${traco(3.5)}/><path d="M22 74h46l-6 38H28z" fill="#F4EBD5" ${traco()}/><path d="M19 70h52v12H19z" fill="#fff" ${traco()}/>`;

  function moveis(movel) {
    const pastas = (y, n) => Array.from({ length: n }, (_, i) => `<rect x="${17 + i * 19}" y="${y + (i % 3) * 4}" width="16" height="${46 - (i % 3) * 4}" rx="2" fill="${['#E5645E', '#5B9BE0', '#F2C14E', '#6FBF52', '#8A63C9'][(i * 2 + y) % 5]}" ${traco(2.5)}/><path d="M${21 + i * 19} ${y + 16}h8" stroke="#fff" stroke-width="4"/>`).join('');
    return [
      movel(X0, 566, 34, 330, vidro(330)), movel(X0, 1158, 34, 390, vidro(390)),
      ...MESAS.flatMap((m) => [movel(m.x + DX, m.y - 26, 110, 150, cadeira(m.cor), m.y - 3), movel(m.x, m.y + 6, 276, 152, mesa(m), m.y)]),
      // a estante de pastas
      movel(2270, 356, 160, 236, `<ellipse cx="80" cy="230" rx="76" ry="7" fill="rgba(0,0,0,.3)"/><rect x="5" y="5" width="150" height="224" rx="8" fill="#8A6038" ${traco(5)}/>${[15, 85, 155].map((y) => `<rect x="14" y="${y}" width="132" height="62" fill="#5E3F22" ${traco(3)}/>`).join('')}${pastas(30, 6)}${pastas(100, 4)}<circle cx="118" cy="133" r="13" fill="#5B9BE0" ${traco(3)}/><path d="M118 146h-9h18" ${traco(3)}/><rect x="22" y="180" width="54" height="36" rx="3" fill="#C98B5A" ${traco(3)}/><path d="M22 192h54M49 180v12" ${traco(2.5)}/><path d="M88 204h48v12H88zM92 192h42v12H92z" fill="#fff" ${traco(2.5)}/>`),
      // a impressora em cima do gaveteiro
      movel(2655, 356, 130, 160, `<ellipse cx="65" cy="154" rx="62" ry="7" fill="rgba(0,0,0,.3)"/><rect x="10" y="70" width="110" height="84" rx="6" fill="#7C8C90" ${traco(5)}/><path d="M10 111h110M54 90h22M54 132h22" ${traco(4)}/><path d="M36 30V4h58v26z" fill="#fff" ${traco(3)}/><path d="M44 12h40M44 20h28" stroke="#B9AE90" stroke-width="3"/><rect x="12" y="26" width="106" height="46" rx="9" fill="#F4EBD5" ${traco(5)}/><rect x="28" y="50" width="74" height="10" rx="3" fill="${TINTA}"/><path class="esc-papel" d="M34 54h62v22H34z" fill="#fff" ${traco(3)}/><circle cx="104" cy="39" r="4" fill="#6FBF52"/>`),
      // a bancada do café
      movel(2874, 368, 236, 176, `<ellipse cx="118" cy="170" rx="114" ry="8" fill="rgba(0,0,0,.3)"/><rect x="8" y="92" width="220" height="78" rx="6" fill="#8A6038" ${traco(5)}/><path d="M82 98v68M156 98v68" ${traco(3)}/><path d="M66 128v12M98 128v12M172 128v12" ${traco(5)}/><rect x="2" y="78" width="232" height="20" rx="7" fill="#F4EBD5" ${traco(5)}/>
        <rect x="20" y="0" width="78" height="80" rx="9" fill="#C8483F" ${traco(5)}/><rect x="31" y="11" width="56" height="17" rx="4" fill="${TINTA}"/><circle cx="41" cy="19.5" r="4" fill="#9FE870"/><path d="M53 20h26" stroke="#F2C14E" stroke-width="4" stroke-linecap="round"/><rect x="33" y="36" width="52" height="36" rx="4" fill="#5A2320" ${traco(3)}/><path d="M59 36v9" ${traco(7)}/><path class="esc-cafe" d="M59 47v11" stroke="#8A5A2E" stroke-width="4"/><path d="M48 56h22v15H48z" fill="#fff" ${traco(3)}/><path class="esc-vapor" d="M54 50q4-6 0-12M65 50q4-6 0-12" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
        ${[[118, 60], [142, 60], [130, 42]].map(([x, y]) => `<path d="M${x} ${y}h18v18h-18z" fill="#fff" ${traco(3)}/><path d="M${x + 18} ${y + 4}q8 5 0 10" fill="none" ${traco(3)}/>`).join('')}<rect x="180" y="38" width="36" height="42" rx="8" fill="#DDF0F7" ${traco()}/><rect x="177" y="30" width="42" height="12" rx="4" fill="#E39B3B" ${traco(3)}/><circle cx="191" cy="66" r="7" fill="#D9A56E" ${traco(2.5)}/><circle cx="205" cy="68" r="7" fill="#B9783F" ${traco(2.5)}/><circle cx="198" cy="55" r="7" fill="#D9A56E" ${traco(2.5)}/>`),
      // o galão de água
      movel(3047, 368, 76, 190, `<ellipse cx="38" cy="184" rx="36" ry="7" fill="rgba(0,0,0,.3)"/><path d="M18 66V18q0-12 12-12h16q12 0 12 12v48z" fill="#9AD6F2" ${traco()}/><path d="M20 34q9-6 18 0t18 0v32H20z" fill="#5B9BE0"/><circle class="esc-bolha" cx="38" cy="58" r="4" fill="#fff"/><rect x="8" y="64" width="60" height="120" rx="8" fill="#F4FAFF" ${traco(5)}/><rect x="18" y="80" width="40" height="34" rx="5" fill="#C9D8DC" ${traco(3)}/><path d="M29 84v9M47 84v9" stroke="#5B9BE0" stroke-width="6"/><path d="M47 84v9" stroke="#E5645E" stroke-width="6"/>`),
      // a mesinha de reunião com papéis
      movel(3000, 846, 150, 104, `<ellipse cx="75" cy="96" rx="62" ry="8" fill="rgba(0,0,0,.28)"/><path d="M75 50v44M50 96h50" ${traco(10)}/><ellipse cx="75" cy="38" rx="70" ry="30" fill="#A9774A" ${traco(5)}/><ellipse cx="75" cy="32" rx="70" ry="28" fill="#D9A56E" ${traco(5)}/><path d="M30 26l32-8 8 18-34 8z" fill="#fff" ${traco(2.5)}/><path d="M39 28l18-4M42 34l18-4" stroke="#8B836B" stroke-width="2.5"/><path d="M84 20l30 6-6 18-30-6z" fill="#FFF3C4" ${traco(2.5)}/><path d="M90 40l28 12" stroke="#E5645E" stroke-width="5" stroke-linecap="round"/>`),
      // caixas para despachar
      movel(2070, 1138, 126, 118, `<ellipse cx="63" cy="112" rx="60" ry="7" fill="rgba(0,0,0,.28)"/><rect x="5" y="54" width="70" height="56" rx="4" fill="#D9A56E" ${traco()}/><path d="M34 54h13v56H34z" fill="#F2D9A8"/><rect x="79" y="66" width="42" height="44" rx="4" fill="#C98B5A" ${traco()}/><path d="M94 66h11v14H94z" fill="#F2D9A8"/><rect x="22" y="10" width="54" height="44" rx="4" fill="#C98B5A" ${traco()}/><path d="M43 10h12v44H43z" fill="#F2D9A8"/><rect x="58" y="34" width="14" height="12" fill="#fff" ${traco(2)}/>`),
      movel(1960, 336, 90, 122, planta), movel(3070, 1132, 90, 122, planta),
    ].join('');
  }

  return { X0, X1, MESAS, LUGARES, PAREDES, CAFE, fundo, moveis };
})();

window.AmbEscritorio = AmbEscritorio;
