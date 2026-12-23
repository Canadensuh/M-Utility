/* =========================================================
   ambiente-tempo.js — a hora do dia e o clima do Ambiente Virtual
   Tudo sai do relógio (um dia inteiro a cada 30 minutos, o clima muda a cada 5): todo mundo vê o
   mesmo céu, e em todos os lugares de fora ao mesmo tempo (rua, cobertura, sacada e janelas).
   O desenho de cada lugar usa as classes daqui (tempo-sol, tempo-lua, ceu-a…); o css/fliperama.css
   troca as cores por [data-fase] (dia, tarde, noite) e [data-clima] (limpo, nublado, chuva,
   tempestade, calor, neve), que o salão põe no .sal.
   De noite, o escuro (tempo-fase) cai por cima dos lugares de fora: o que acende (janelas, postes,
   faróis, a lua) vai numa camada .amb-noite por cima dele (gradiente, luz e farol daqui).
   ========================================================= */

const AmbTempo = (() => {
  const DIA = 30 * 60000;
  const BLOCO = 5 * 60000;
  /** Um número de 0 a 1 que é sempre o mesmo para o mesmo n (em qualquer computador). */
  function sorte(n) {
    let x = Math.imul(n | 0, 0x9E3779B1);
    x ^= x >>> 15; x = Math.imul(x, 0x85EBCA6B);
    x ^= x >>> 13; x = Math.imul(x, 0xC2B2AE35);
    x ^= x >>> 16;
    return (x >>> 0) / 4294967296;
  }
  const estado = { forcar: null };   // { fase, clima } para ver um tempo de propósito

  function agora(t = Date.now()) {
    const hora = ((t % DIA) / DIA) * 24;
    const fase = hora < 5 || hora >= 19.5 ? 'noite' : hora < 7 || hora >= 17.5 ? 'tarde' : 'dia';
    const r = sorte(Math.floor(t / BLOCO));
    let clima = r < 0.38 ? 'limpo' : r < 0.52 ? 'nublado' : r < 0.67 ? 'chuva' : r < 0.76 ? 'tempestade' : r < 0.88 ? 'calor' : 'neve';
    if (clima === 'calor' && fase !== 'dia') clima = 'limpo';
    const f = estado.forcar || {};
    return { hora, fase: f.fase || fase, clima: f.clima || clima };
  }

  /** Por cima de um lugar de fora: a cor da hora, a do clima, a chuva, a neve e o relâmpago. */
  const camada = (x, y, w, h, z, classe = '', furado = '') => `<div class="tempo-camada ${classe}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;z-index:${z}" aria-hidden="true"><i class="tempo-fase"${furado ? ` style="-webkit-mask:${furado} 0 0/100% 100% no-repeat;mask:${furado} 0 0/100% 100% no-repeat"` : ''}></i><i class="tempo-clima"></i><i class="tempo-chuva"></i><i class="tempo-chuva b"></i><i class="tempo-neve"></i><i class="tempo-neve b"></i><i class="tempo-raio"></i></div>`;

  /** O sol, a lua e as estrelas de um céu desenhado em SVG (cada um aparece na sua hora). */
  function astros(x, y, w, h) {
    const estrelas = Array.from({ length: Math.round((w * h) / 9000) }, (_, i) => `<circle cx="${(sorte(i * 2 + 11) * w).toFixed(0)}" cy="${(sorte(i * 2 + 12) * h).toFixed(0)}" r="${(1 + sorte(i + 99) * 1.8).toFixed(1)}"/>`).join('');
    return `<g class="tempo-estrela" fill="#FFF8D8">${estrelas}</g>
      <g class="tempo-sol"><circle cx="${x}" cy="${y}" r="104" fill="#FFF1B0" opacity=".45"/><g transform="translate(${x} ${y})"><g class="esc-raios">${Array.from({ length: 12 }, (_, i) => `<path d="M0-72v-22" stroke="#FFD75E" stroke-width="8" stroke-linecap="round" transform="rotate(${i * 30})"/>`).join('')}</g></g><circle cx="${x}" cy="${y}" r="57" fill="#FFD75E" stroke="#E9AE3C" stroke-width="4"/></g>
      <g class="tempo-lua"><circle cx="${x}" cy="${y}" r="70" fill="#F4F1DC" opacity=".18"/><circle cx="${x}" cy="${y}" r="42" fill="#F4F1DC" stroke="#C9C3A3" stroke-width="3"/><circle cx="${x - 12}" cy="${y - 8}" r="8" fill="#DDD7BC"/><circle cx="${x + 14}" cy="${y + 12}" r="6" fill="#DDD7BC"/></g>`;
  }

  /** Por cima do escuro da noite: as mesmas estrelas do astros() mais fortes e a lua brilhando (id: o do halo, único na página). */
  function astrosNoite(x, y, w, h, id) {
    const estrelas = Array.from({ length: Math.round((w * h) / 9000) }, (_, i) => `<circle cx="${(sorte(i * 2 + 11) * w).toFixed(0)}" cy="${(sorte(i * 2 + 12) * h).toFixed(0)}" r="${(1.2 + sorte(i + 99) * 2).toFixed(1)}"/>`).join('');
    return `<defs><radialGradient id="${id}"><stop offset="0" stop-color="#FFF6D2" stop-opacity=".7"/><stop offset=".3" stop-color="#E9EEFF" stop-opacity=".26"/><stop offset=".62" stop-color="#C9D4FF" stop-opacity=".08"/><stop offset="1" stop-color="#C9D4FF" stop-opacity="0"/></radialGradient></defs>
      <g class="tempo-estrela" fill="#FFFBEA">${estrelas}</g>
      <g class="tempo-lua"><circle cx="${x}" cy="${y}" r="210" fill="url(#${id})"/><circle cx="${x}" cy="${y}" r="44" fill="#FFFBEA" stroke="#EDE3BC" stroke-width="3"/><circle cx="${x - 12}" cy="${y - 8}" r="8" fill="#EFE7C8"/><circle cx="${x + 14}" cy="${y + 12}" r="6" fill="#EFE7C8"/><circle cx="${x + 8}" cy="${y - 20}" r="4" fill="#EFE7C8"/></g>`;
  }
  /** O degradê de uma luz acesa (miolo quase branco, halo da cor dela, sumindo nas bordas). */
  const gradiente = (id, cor = '#FFD25E') => `<radialGradient id="${id}"><stop offset="0" stop-color="#FFFBEA" stop-opacity=".95"/><stop offset=".18" stop-color="${cor}" stop-opacity=".62"/><stop offset=".5" stop-color="${cor}" stop-opacity=".2"/><stop offset="1" stop-color="${cor}" stop-opacity="0"/></radialGradient>`;
  /** Onde as luzes iluminam o chão, as paredes e quem passa: buracos suaves no escuro (a máscara do tempo-fase de um lugar
      de fora, w × h). Quem está na luz aparece com as cores dele, sem nenhuma tinta por cima.
      formas: ['e', cx, cy, rx, ry, força] (um halo) ou ['r', x, y, w, h, força] (um retângulo com a borda esfumada). */
  function furos(w, h, formas) {
    const f = formas.map(([t, a, b, c, d, k = 0.8]) => (t === 'e'
      ? `<ellipse cx="${a}" cy="${b}" rx="${c}" ry="${d}" fill="url(#h)" opacity="${k}"/>`
      : `<rect x="${a}" y="${b}" width="${c}" height="${d}" rx="18" opacity="${k}" filter="url(#b)"/>`)).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><radialGradient id="h"><stop offset="0"/><stop offset=".45" stop-opacity=".85"/><stop offset="1" stop-opacity="0"/></radialGradient><filter id="b" x="-25%" y="-25%" width="150%" height="150%"><feGaussianBlur stdDeviation="16"/></filter><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#fff"/>${f}</mask></defs><rect width="${w}" height="${h}" fill="#fff" mask="url(#m)"/></svg>`;
    return `url('data:image/svg+xml,${encodeURIComponent(svg)}')`;
  }
  /** Uma luz: o halo (r) com o degradê id. */
  const luz = (x, y, r, id) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>`;
  /** O facho de um farol (para a direita, saindo de x, y) e a lanterna de trás (em tx). id: o degradê do facho. */
  const farol = (x, y, tx, id, idLuz, idRe) => `<path d="M${x} ${y - 4}L${x + 150} ${y - 26}Q${x + 162} ${y + 1} ${x + 150} ${y + 30}L${x} ${y + 6}z" fill="url(#${id})"/>${luz(x, y, 13, idLuz)}${luz(tx, y + 2, 9, idRe)}`;
  const gradFarol = (id) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFF3C4" stop-opacity=".75"/><stop offset=".45" stop-color="#FFE07A" stop-opacity=".25"/><stop offset="1" stop-color="#FFE07A" stop-opacity="0"/></linearGradient>`;

  /** O céu em volta do prédio: o andar do salão é alto, então lá fora só tem nuvens e vento. x0: onde ele começa (à esquerda do mapa). */
  function ceu(w, h, x0 = 0) {
    const nuvens = Array.from({ length: 52 }, (_, i) => {
      const x = Math.round(x0 + sorte(i * 3 + 1) * (w - x0)); const y = Math.round(sorte(i * 3 + 2) * h); const s = 0.9 + sorte(i * 3 + 3) * 1.6;
      return `<svg class="tempo-nuvem n${i % 3}" style="left:${x}px;top:${y}px;width:${Math.round(110 * s)}px;height:${Math.round(50 * s)}px" viewBox="0 0 110 50" aria-hidden="true"><path d="M20 46q-20 0-18-16t20-14Q30-4 52 0t28 18q26-4 26 14t-22 14z"/></svg>`;
    }).join('');
    const ventos = Array.from({ length: 14 }, (_, i) => {
      const x = Math.round(x0 + sorte(i * 5 + 300) * (w - x0)); const y = Math.round(sorte(i * 5 + 301) * h);
      return `<svg class="tempo-vento" style="left:${x}px;top:${y}px" width="420" height="80" viewBox="0 0 420 80" aria-hidden="true"><path class="esc-vento${i % 3 ? ` w${(i % 3) + 1}` : ''}" pathLength="100" d="M6 50q110-40 220-6t180-14q30-16 12-30-16-8-24 8" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>`;
    }).join('');
    const estrelas = Array.from({ length: Math.round(((w - x0) * h) / 26000) }, (_, i) => `<circle cx="${(x0 + sorte(i * 2 + 501) * (w - x0)).toFixed(0)}" cy="${(sorte(i * 2 + 502) * h).toFixed(0)}" r="${(1.2 + sorte(i + 777) * 1.8).toFixed(1)}"/>`).join('');
    return `<div class="tempo-ceu" style="left:${x0}px;width:${w - x0}px;height:${h}px" aria-hidden="true"><svg class="tempo-estrela" width="${w - x0}" height="${h}" viewBox="${x0} 0 ${w - x0} ${h}" fill="#FFF8D8">${estrelas}</svg>${nuvens.replace(/left:(-?\d+)px/g, (m, v) => `left:${v - x0}px`)}${ventos.replace(/left:(-?\d+)px/g, (m, v) => `left:${v - x0}px`)}</div>`;
  }

  /** A chuva, a neve e o relâmpago do céu em volta do prédio (fica atrás do mapa, do tamanho da tela). */
  const tela = () => '<div class="tempo-camada tempo-tela" aria-hidden="true"><i class="tempo-chuva"></i><i class="tempo-chuva b"></i><i class="tempo-neve"></i><i class="tempo-neve b"></i><i class="tempo-raio"></i></div>';

  /** O vidro de uma janela (w × h): o céu da hora, o sol ou a lua, nuvem, chuva e neve. "meio" entra entre o céu e a chuva. */
  function vidro(w, h, meio = '') {
    const linhas = (n, s, dx) => Array.from({ length: n }, (_, i) => `M${(sorte(i * 3 + s) * (w + dx) - 4).toFixed(0)} ${(-sorte(i * 3 + s + 1) * 24).toFixed(0)}l${-dx} ${h + 30}`).join('');
    const n = Math.max(4, Math.round(w / 9));
    const r = Math.min(w, h);
    return `<rect width="${w}" height="${h}" class="tempo-vidro-ceu"/>
      <g class="tempo-estrela" fill="#FFF8D8">${Array.from({ length: Math.max(4, Math.round((w * h) / 1400)) }, (_, i) => `<circle cx="${(sorte(i * 2 + 41) * w).toFixed(0)}" cy="${(sorte(i * 2 + 42) * h * 0.62).toFixed(0)}" r="1.5"/>`).join('')}</g>
      <g class="tempo-sol"><circle cx="${(w * 0.72).toFixed(0)}" cy="${(h * 0.24).toFixed(0)}" r="${(r * 0.13).toFixed(0)}" fill="#FFE07A"/></g>
      <g class="tempo-lua"><circle cx="${(w * 0.72).toFixed(0)}" cy="${(h * 0.24).toFixed(0)}" r="${(r * 0.1).toFixed(0)}" fill="#F4F1DC"/><circle cx="${(w * 0.72 - r * 0.03).toFixed(0)}" cy="${(h * 0.24 - r * 0.02).toFixed(0)}" r="${(r * 0.025).toFixed(1)}" fill="#DDD7BC"/></g>
      <path class="tempo-vidro-nuvem" d="M${(w * 0.08).toFixed(0)} ${(h * 0.4).toFixed(0)}q0-13 15-13 6-13 22-9 13-7 22 6 13 0 13 16z"/>
      ${meio}
      <g class="tempo-vidro-chuva" fill="none" stroke="#E4F2FA" stroke-width="2.2" stroke-linecap="round">${[0, 1, 2].map((k) => `<path class="r${k}" d="${linhas(n, k * 97 + 7, 5)}"/>`).join('')}</g>
      <g class="tempo-vidro-neve" fill="none" stroke="#FFFFFF">${[0, 1].map((k) => `<path class="r${k}" d="${linhas(Math.round(n / 2), k * 61 + 300, 3)}"/>`).join('')}</g>
      <rect class="tempo-vidro-raio" width="${w}" height="${h}"/>`;
  }

  return { agora, camada, furos, tela, vidro, astros, astrosNoite, gradiente, luz, farol, gradFarol, ceu, sorte, estado };
})();

window.AmbTempo = AmbTempo;
