/* =========================================================
   ambiente-gato.js — o gatinho do escritório
   Ele passeia sozinho (sala dos sofás, escritório e sacada), come no potinho do canto da sala (perto do vaso,
   à direita do quadro do ranking) e dorme por aí, quase sempre no tapete da sacada. Nada disso passa pela rede: o dia dele
   sai do relógio, em pedacinhos de 50 s, então todo mundo vê o gato no mesmo lugar.
   Uso (js/fliperama-salao.js): const gato = AmbGato.criar({ livre, caixa, tapete, comer });
   gato.em(Date.now()) → { x, y, estado, vista } · AmbGato.svg(estado) → o desenho.
   ========================================================= */

const AmbGato = (() => {
  const TINTA = '#23291B';
  const traco = (l = 3) => `stroke="${TINTA}" stroke-width="${l}" stroke-linejoin="round" stroke-linecap="round"`;
  const SEG = 50000;
  const VEL = 80;
  const COR = '#F0A640'; const LISTRA = '#C97A2A'; const CLARO = '#FFE3B8';
  const sorte = (n) => window.AmbTempo.sorte(n);

  function criar({ livre, caixa, passo = 80, tapete, comer }) {
    const [x0, y0, x1, y1] = caixa;
    let nos = [];
    for (let y = y0; y <= y1; y += passo) for (let x = x0; x <= x1; x += passo) if (livre(x, y)) nos.push({ x, y, viz: [] });
    const reto = (a, b) => {
      const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 10);
      for (let i = 1; i < n; i++) if (!livre(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return false;
      return true;
    };
    nos.forEach((a, i) => { for (let j = i + 1; j < nos.length; j++) { const b = nos[j]; if (Math.abs(a.x - b.x) <= passo && Math.abs(a.y - b.y) <= passo && reto(a, b)) { a.viz.push(j); b.viz.push(i); } } });
    // fica só o maior pedaço ligado: de qualquer ponto dele, o gato chega em todos
    const grupo = new Int32Array(nos.length).fill(-1);
    let maior = -1; let tam = 0;
    for (let i = 0, g = 0; i < nos.length; i++, g++) {
      if (grupo[i] >= 0) continue;
      const fila = [i]; grupo[i] = g; let n = 0;
      while (fila.length) { const u = fila.pop(); n++; nos[u].viz.forEach((v) => { if (grupo[v] < 0) { grupo[v] = g; fila.push(v); } }); }
      if (n > tam) { tam = n; maior = g; }
    }
    const novo = new Int32Array(nos.length).fill(-1);
    nos = nos.filter((_, i) => grupo[i] === maior);
    { let k = 0; grupo.forEach((g, i) => { if (g === maior) novo[i] = k++; }); }
    nos.forEach((n) => { n.viz = n.viz.map((v) => novo[v]).filter((v) => v >= 0); });

    function caminho(i, j) {
      const n = nos.length;
      const dist = new Float64Array(n).fill(Infinity); const de = new Int32Array(n).fill(-1); const feito = new Uint8Array(n);
      dist[i] = 0;
      for (;;) {
        let u = -1; let m = Infinity;
        for (let k = 0; k < n; k++) if (!feito[k] && dist[k] < m) { m = dist[k]; u = k; }
        if (u < 0 || u === j) break;
        feito[u] = 1;
        nos[u].viz.forEach((v) => { const d = m + Math.hypot(nos[u].x - nos[v].x, nos[u].y - nos[v].y); if (d < dist[v]) { dist[v] = d; de[v] = u; } });
      }
      const lista = [];
      for (let k = j; k >= 0; k = de[k]) { lista.unshift(nos[k]); if (k === i) break; }
      return lista[0] === nos[i] ? lista : [nos[i], nos[j]];
    }
    const perto = (p) => nos.map((n, i) => [Math.hypot(n.x - p.x, n.y - p.y), i]).sort((a, b) => a[0] - b[0]).find(([, i], k) => k > 6 || reto(p, nos[i]))[1];

    function destino(k) {
      if (sorte(Math.floor(k / 3) * 31 + 7) < 0.3) return { p: tapete, estado: 'dorme' };   // a soneca na sacada (uns minutos seguidos)
      const r = sorte(k * 7 + 1);
      const qual = nos[Math.floor(sorte(k * 13 + 5) * nos.length)];
      if (r < 0.17) return { p: comer, estado: 'come', vista: comer.vista };
      if (r < 0.36) return { p: tapete, estado: 'dorme' };
      if (r < 0.5) return { p: qual, estado: 'dorme' };
      return { p: qual, estado: 'senta' };
    }
    const guardados = new Map();
    function pedaco(k) {
      if (guardados.has(k)) return guardados.get(k);
      const a = destino(k - 1).p; const fim = destino(k);
      const pts = Math.hypot(a.x - fim.p.x, a.y - fim.p.y) < 4 ? [a] : [a, ...caminho(perto(a), perto(fim.p)), fim.p];
      const acum = [0];
      for (let i = 1; i < pts.length; i++) acum.push(acum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
      const comp = acum[acum.length - 1];
      let vista = 'direita';
      for (let i = 1; i < pts.length; i++) if (Math.abs(pts[i].x - pts[i - 1].x) > 2) vista = pts[i].x > pts[i - 1].x ? 'direita' : 'esquerda';
      const s = { pts, acum, comp, dur: Math.min(SEG * 0.7, (comp / VEL) * 1000), fim, vista };
      guardados.set(k, s);
      if (guardados.size > 6) guardados.delete(guardados.keys().next().value);
      return s;
    }

    function em(t) {
      const k = Math.floor(t / SEG); const u = t - k * SEG;
      const s = pedaco(k);
      if (s.comp > 0 && u < s.dur) {
        const d = (u / s.dur) * s.comp;
        let i = 1;
        while (i < s.acum.length - 1 && s.acum[i] < d) i++;
        const a = s.pts[i - 1]; const b = s.pts[i]; const f = (d - s.acum[i - 1]) / Math.max(1, s.acum[i] - s.acum[i - 1]);
        let vista = 'direita';
        for (let j = 1; j <= i; j++) if (Math.abs(s.pts[j].x - s.pts[j - 1].x) > 2) vista = s.pts[j].x > s.pts[j - 1].x ? 'direita' : 'esquerda';
        return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, estado: 'anda', vista };
      }
      return { x: s.fim.p.x, y: s.fim.p.y, estado: s.fim.estado, vista: s.fim.vista || s.vista };
    }
    return { em, nos };
  }

  // ---------- o desenho (de lado, olhando para a direita) ----------
  const rabo = (d, cls = '') => `<g class="gato-rabo ${cls}"><path d="${d}" fill="none" stroke="${TINTA}" stroke-width="10" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${COR}" stroke-width="5" stroke-linecap="round"/></g>`;
  const OLHOS = {
    abertos: (x, y) => `<ellipse cx="${x - 4}" cy="${y - 1}" rx="2.3" ry="3.3" fill="${TINTA}"/><ellipse cx="${x + 6}" cy="${y - 1}" rx="2.3" ry="3.3" fill="${TINTA}"/><circle cx="${x - 3.4}" cy="${y - 2.4}" r=".9" fill="#fff"/><circle cx="${x + 6.6}" cy="${y - 2.4}" r=".9" fill="#fff"/>`,
    feliz: (x, y) => `<path d="M${x - 7} ${y}q3-4 6 0M${x + 3} ${y}q3-4 6 0" fill="none" ${traco(2)}/><ellipse cx="${x - 7}" cy="${y + 5}" rx="3" ry="1.8" fill="#F7A8B8"/><ellipse cx="${x + 10}" cy="${y + 5}" rx="3" ry="1.8" fill="#F7A8B8"/>`,
    dormindo: (x, y) => `<path d="M${x - 7} ${y - 1}q3 3 6 0M${x + 3} ${y - 1}q3 3 6 0" fill="none" ${traco(2)}/>`,
  };
  const cabeca = (x, y, olhos) => `<path d="M${x - 12} ${y - 5}l1-14 10 8zM${x + 2} ${y - 11}l10-7 1 14z" fill="${COR}" ${traco(2.5)}/><path d="M${x - 9} ${y - 9}l1-6 4 4zM${x + 6} ${y - 12}l4-3 1 6z" fill="#F7A8B8"/>
    <circle cx="${x}" cy="${y}" r="14" fill="${COR}" ${traco(3)}/><path d="M${x - 5} ${y - 13}q2 4 0 7M${x + 1} ${y - 14}q2 4 0 7" stroke="${LISTRA}" stroke-width="2.5" fill="none" stroke-linecap="round"/><ellipse cx="${x + 2}" cy="${y + 7}" rx="7.5" ry="5" fill="${CLARO}"/>
    ${OLHOS[olhos](x, y)}<path d="M${x + 1} ${y + 3}l-2.6 2.6h5.2z" fill="#E5645E"/><path d="M${x + 9} ${y + 5}h9M${x + 9} ${y + 8}l8 2.4M${x - 6} ${y + 5}h-9" stroke="${TINTA}" stroke-width="1.3" stroke-linecap="round"/>`;
  const pata = (x, cls) => `<g class="gato-pata ${cls}"><path d="M${x} 44v14" stroke="${TINTA}" stroke-width="8" stroke-linecap="round"/><path d="M${x} 44v14" stroke="${COR}" stroke-width="4" stroke-linecap="round"/></g>`;
  const corpo = `<ellipse cx="42" cy="41" rx="25" ry="12" fill="${COR}" ${traco(3)}/><path d="M32 31q3 7 0 14M42 30q3 7 0 15M52 31q2 6 0 12" stroke="${LISTRA}" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M28 48q14 5 30 0" stroke="${CLARO}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  const sombra = (rx = 30) => `<ellipse cx="44" cy="60" rx="${rx}" ry="4.5" fill="rgba(0,0,0,.22)"/>`;
  const sentado = (olhos) => `${sombra(24)}${rabo('M32 57Q12 60 14 45', 'mexe')}<ellipse cx="42" cy="42" rx="15" ry="17" fill="${COR}" ${traco(3)}/><path d="M36 30q3 6 0 12M44 29q3 6 0 13" stroke="${LISTRA}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M44 36q7 8 1 20" stroke="${CLARO}" stroke-width="6" fill="none" stroke-linecap="round"/>${[44, 52].map((x) => `<path d="M${x} 46v12" stroke="${TINTA}" stroke-width="8" stroke-linecap="round"/><path d="M${x} 46v12" stroke="${COR}" stroke-width="4" stroke-linecap="round"/>`).join('')}${cabeca(48, 22, olhos)}`;
  const DESENHOS = {
    anda: () => `${sombra()}${rabo('M20 40Q6 36 8 18', 'mexe')}${pata(26, 'a')}${pata(34, 'b')}${pata(52, 'b')}${pata(60, 'a')}${corpo}${cabeca(68, 28, 'abertos')}`,
    come: () => `${sombra()}${rabo('M20 40Q8 30 12 14', 'mexe')}${pata(26, '')}${pata(34, '')}${pata(52, '')}${pata(60, '')}${corpo}<g class="gato-come">${cabeca(70, 40, 'feliz')}</g>`,
    senta: () => sentado('abertos'),
    carinho: () => `<g class="gato-ronrona">${sentado('feliz')}</g>`,
    dorme: () => `${sombra(32)}<g class="gato-respira">${rabo('M16 50q26 14 54 2')}<ellipse cx="44" cy="46" rx="29" ry="13" fill="${COR}" ${traco(3)}/><path d="M30 36q3 7 0 14M40 34q3 8 0 16M50 35q2 7 0 13" stroke="${LISTRA}" stroke-width="3.5" fill="none" stroke-linecap="round"/>${cabeca(66, 42, 'dormindo')}</g><text class="gato-z" x="74" y="16">z</text><text class="gato-z b" x="82" y="6">z</text>`,
  };
  const svg = (estado) => `<svg viewBox="0 0 90 64" width="90" height="64" overflow="visible" aria-hidden="true">${(DESENHOS[estado] || DESENHOS.senta)()}</svg>`;

  return { criar, svg };
})();

window.AmbGato = AmbGato;
