/* =========================================================
   cep-busca.js — o "cérebro" do Localizador de CEP
   - Mapa (onde fica o endereço): Nominatim, do OpenStreetMap.
   - CEP oficial: ViaCEP (a base dos Correios). Pesquisa pela rua
     (UF + cidade + rua) e escolhe o CEP pela faixa de números
     ("de 612 a 1510 - lado par").
   - Confere o CEP que o cliente colocou: não existe, é de outra rua,
     do outro trecho da mesma rua, de outra cidade… ou está certo.
   Sem chave e sem cadastro. O Nominatim pede no máximo 1 busca por
   segundo: as buscas entram numa fila.
   ========================================================= */

const CepBusca = (() => {
  const NOMINATIM = 'https://nominatim.openstreetmap.org';
  const VIACEP = 'https://viacep.com.br/ws';

  const UFS = {
    AC: 'acre', AL: 'alagoas', AP: 'amapa', AM: 'amazonas', BA: 'bahia', CE: 'ceara', DF: 'distrito federal',
    ES: 'espirito santo', GO: 'goias', MA: 'maranhao', MT: 'mato grosso', MS: 'mato grosso do sul', MG: 'minas gerais',
    PA: 'para', PB: 'paraiba', PR: 'parana', PE: 'pernambuco', PI: 'piaui', RJ: 'rio de janeiro', RN: 'rio grande do norte',
    RS: 'rio grande do sul', RO: 'rondonia', RR: 'roraima', SC: 'santa catarina', SP: 'sao paulo', SE: 'sergipe', TO: 'tocantins',
  };

  /* ---------- Texto ---------- */
  const semAcento = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '');
  const norm = (s) => semAcento(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const ABREV = {
    r: 'rua', av: 'avenida', avd: 'avenida', al: 'alameda', tv: 'travessa', trav: 'travessa', est: 'estrada', rod: 'rodovia',
    pc: 'praca', pca: 'praca', pq: 'parque', lg: 'largo', vl: 'vila', jd: 'jardim', jard: 'jardim', dr: 'doutor', dra: 'doutora',
    prof: 'professor', profa: 'professora', eng: 'engenheiro', gen: 'general', cel: 'coronel', cap: 'capitao', ten: 'tenente',
    sgt: 'sargento', mal: 'marechal', pres: 'presidente', gov: 'governador', dep: 'deputado', sen: 'senador', ver: 'vereador',
    sto: 'santo', sta: 'santa', s: 'sao', n: 'nossa', sra: 'senhora', pe: 'padre', fr: 'frei', d: 'dom', min: 'ministro',
    cmte: 'comandante', brig: 'brigadeiro', alm: 'almirante', maj: 'major', vsc: 'visconde', bar: 'barao', cons: 'conselheiro',
  };
  const TIPOS = new Set(['rua', 'avenida', 'alameda', 'travessa', 'estrada', 'rodovia', 'praca', 'largo', 'viela', 'beco', 'via',
    'ladeira', 'passagem', 'servidao', 'caminho', 'acesso', 'quadra', 'conjunto', 'parque', 'vereda', 'marginal', 'rotatoria', 'trevo', 'viaduto']);
  const MIUDAS = new Set(['de', 'da', 'do', 'dos', 'das', 'e']);
  const palavras = (s) => norm(s).split(' ').filter(Boolean).map((p) => ABREV[p] || p);
  const semTipo = (ps) => (ps.length > 1 && TIPOS.has(ps[0]) ? ps.slice(1) : ps);

  /** Parecença de dois nomes de rua (0 a 100). "Av. Paulista" × "Avenida Paulista" = 100. */
  function parecenca(a, b) {
    const pa = palavras(a), pb = palavras(b);
    if (!pa.length || !pb.length) return 0;
    if (pa.join(' ') === pb.join(' ')) return 100;
    const sa = semTipo(pa).filter((p) => !MIUDAS.has(p)), sb = semTipo(pb).filter((p) => !MIUDAS.has(p));
    if (sa.join(' ') === sb.join(' ')) return 92;
    const A = new Set(sa), B = new Set(sb);
    const comuns = [...A].filter((p) => B.has(p)).length;
    let s = (comuns / new Set([...A, ...B]).size) * 80;
    const ja = sa.join(' '), jb = sb.join(' ');
    if (ja && jb && (` ${ja} `.includes(` ${jb} `) || ` ${jb} `.includes(` ${ja} `))) s = Math.max(s, 70);
    return Math.round(s);
  }
  /**
   * O que vai para a pesquisa do ViaCEP (ele procura o trecho do nome): primeiro o nome sem o tipo
   * ("Avenida Paulista" → "paulista"), depois só a palavra mais comprida (pega nome escrito diferente).
   */
  function nomeParaPesquisa(rua) {
    const ps = semTipo(palavras(rua));
    const inteiro = ps.join(' ').length >= 3 ? ps.join(' ') : palavras(rua).join(' ');
    const longa = ps.filter((p) => !MIUDAS.has(p) && !/^\d+$/.test(p)).sort((x, y) => y.length - x.length)[0] || '';
    return [...new Set([inteiro, longa].filter((t) => t.length >= 3))];
  }

  /* ---------- CEP ---------- */
  const soNumeros = (s) => String(s ?? '').replace(/\D/g, '');
  const formatarCep = (s) => { const d = soNumeros(s); return d.length === 8 ? `${d.slice(0, 5)}-${d.slice(5)}` : String(s ?? ''); };
  const ufDe = (s) => {
    const t = norm(s);
    const sigla = t.toUpperCase();
    if (UFS[sigla]) return sigla;
    return Object.keys(UFS).find((k) => UFS[k] === t) || '';
  };

  /**
   * Lê o endereço digitado: "Rua Fulano, 123 - Bairro, Cidade - SP" → { rua, numero, bairro, cidade, uf, cepNoTexto, limpo }.
   * É só um palpite: o mapa (Nominatim) é quem confirma.
   */
  function lerEndereco(texto) {
    let t = String(texto ?? '').replace(/\s+/g, ' ').trim();
    const cepNoTexto = (t.match(/\b\d{5}-?\d{3}\b/) || [''])[0];
    t = t.replace(/\b(cep:?\s*)?\d{5}-?\d{3}\b/gi, ' ').replace(/\bbrasil\b/gi, ' ');
    // número: "nº 123", "n. 123", "número 123" ou o primeiro número solto depois da rua
    let numero = '';
    const mN = t.match(/\b(?:n[º°o.]?|num(?:ero)?\.?|número)\s*:?\s*(\d{1,6})\b/i);
    if (mN) { numero = mN[1]; t = t.replace(mN[0], `, ${numero}`); }
    const partes = t.split(/\s*,\s*|\s+-\s+|\s*\/\s*|\s*;\s*/).map((p) => p.trim()).filter(Boolean);
    // tudo junto, sem vírgula: "Av. Paulista 1578 Sao Paulo SP" → rua | número | o resto
    if (partes.length === 1) {
      const m = partes[0].match(/^(.*?\D)\s+(\d{1,6})\s+(.+)$/);
      if (m) partes.splice(0, 1, `${m[1]} ${m[2]}`, m[3]);
    }
    // UF: uma parte que é sigla ou nome de estado (ou a última palavra da última parte: "Extrema MG")
    let uf = '', iUf = -1;
    for (let i = partes.length - 1; i >= 1 && !uf; i -= 1) {
      const u = ufDe(partes[i]);
      if (u) { uf = u; iUf = i; break; }
      const ult = partes[i].split(' ');
      if (ult.length > 1 && /^[A-Za-z]{2}$/.test(ult[ult.length - 1]) && UFS[ult[ult.length - 1].toUpperCase()]) {
        uf = ult.pop().toUpperCase(); partes[i] = ult.join(' '); iUf = i + 1; partes.splice(i + 1, 0, uf); break;
      }
    }
    let rua = partes[0] || '';
    // "Rua X 123" (sem vírgula): o número no fim da rua
    const mRua = rua.match(/^(.*\D)\s+(\d{1,6})$/);
    if (mRua) { rua = mRua[1].trim(); if (!numero) numero = mRua[2]; }
    const resto = partes.slice(1, iUf > 0 ? iUf : partes.length).filter((p) => {
      if (!numero && /^\d{1,6}[a-z]?$/i.test(p)) { numero = p.replace(/\D/g, ''); return false; }
      return !/^\d{1,6}[a-z]?$/i.test(p) && !/^(apto?|apartamento|casa|bloco|bl|fundos|sala|lote|lt|qd|quadra)\b/i.test(p);
    });
    // "Rua X, 10, São Paulo" (sem a UF): o nome do estado também é o nome da cidade
    let cidade = resto.length ? resto[resto.length - 1] : '';
    if (!cidade && iUf > 0 && UFS[uf] && norm(partes[iUf]) === UFS[uf]) cidade = partes[iUf];
    const bairro = resto.length > 1 ? resto[resto.length - 2] : '';
    const limpo = [rua, numero, bairro, cidade, uf].filter(Boolean).join(', ');
    return { rua, numero, bairro, cidade, uf, cepNoTexto: soNumeros(cepNoTexto), limpo };
  }

  /**
   * A faixa de números de um CEP, lida do "complemento" dos Correios:
   * "até 610 - lado par", "de 612 a 1510 - lado par", "de 1511/1512 ao fim", "lado ímpar", "2064" (um prédio só)…
   * → { todo } | { exato } | { ini, fim, lado } (lado: 0 par, 1 ímpar, null os dois) | { outro }
   */
  function faixa(complemento) {
    const t = norm(complemento);
    if (!t) return { todo: true };
    if (/^\d+( [a-z])?$/.test(t)) return { exato: parseInt(t, 10) };
    // um prédio ou uma sala: "1374 12 Andar", "37 3 Andar Conjunto 31 e 32"
    if (/^\d+\b/.test(t) && !/\b(ate|a|ao|lado|fim)\b/.test(t)) return { exato: parseInt(t, 10) };
    const lado = /\bimpar\b/.test(t) ? 1 : /\bpar\b/.test(t) ? 0 : null;
    const nums = (s) => (String(s).match(/\d+/g) || []).map(Number);
    const c = semAcento(String(complemento)).toLowerCase();
    let ini = 0, fim = Infinity, achou = false;
    const mAte = c.match(/ate\s+([\d/]+)/);
    if (mAte) { fim = Math.max(...nums(mAte[1])); achou = true; }
    const mDe = c.match(/de\s+([\d/]+)\s+(?:a|ao)\s+([\d/]+|fim)/);
    if (mDe) { ini = Math.min(...nums(mDe[1])); fim = mDe[2] === 'fim' ? Infinity : Math.max(...nums(mDe[2])); achou = true; }
    if (!achou && lado === null) return { outro: true };
    return { ini, fim, lado };
  }
  const naFaixa = (f, n) => f.ini !== undefined && n >= f.ini && n <= f.fim && (f.lado === null || n % 2 === f.lado);
  /** O trecho do CEP em texto curto: "de 612 a 1510, lado par". */
  function trecho(complemento) {
    const t = String(complemento || '').trim();
    return t ? t.replace(/\s+-\s+/g, ', ') : 'a rua toda';
  }

  /** O trecho bem curto, para os botões: "1047 a 1865 · ímpar", "até 609 · ímpar", "2134 em diante · par". */
  function trechoCurto(complemento) {
    const f = faixa(complemento);
    if (f.todo) return 'rua toda';
    if (f.exato !== undefined) return `nº ${f.exato}`;
    if (f.outro) return String(complemento).trim();
    const fim = Number.isFinite(f.fim);
    const nums = f.ini && fim ? `${f.ini} a ${f.fim}` : f.ini ? `${f.ini} em diante` : fim ? `até ${f.fim}` : '';
    const lado = f.lado === 0 ? 'par' : f.lado === 1 ? 'ímpar' : '';
    return [nums, lado].filter(Boolean).join(' · ') || 'rua toda';
  }
  /** Ordem dos trechos: os pares, depois os ímpares, cada lado do começo ao fim da rua. */
  const ordemTrecho = (a, b) => {
    const fa = faixa(a.complemento), fb = faixa(b.complemento);
    return (fa.lado ?? 2) - (fb.lado ?? 2) || (fa.ini ?? 0) - (fb.ini ?? 0);
  };

  /**
   * Escolhe o CEP certo na lista do ViaCEP.
   * → { melhor, opcoes, rua (o nome nos Correios), semNumero (precisa do número para decidir) }
   */
  function escolher(lista, { rua, numero, bairro, cidade }) {
    const n = parseInt(numero, 10);
    let itens = (lista || []).filter((e) => e && e.cep && (!cidade || norm(e.localidade) === norm(cidade)));
    if (!itens.length) itens = (lista || []).filter((e) => e && e.cep);
    const notas = itens.map((e) => ({ e, s: parecenca(e.logradouro, rua) }));
    const topo = Math.max(0, ...notas.map((x) => x.s));
    if (topo < 55) return { melhor: null, opcoes: [] };
    // o bairro (o digitado e o do mapa) só desempata: o cliente, o mapa e os Correios nem sempre chamam o bairro do mesmo jeito
    const bairros = (Array.isArray(bairro) ? bairro : [bairro]).filter(Boolean);
    const doBairro = (e) => (bairros.some((b) => parecenca(e.bairro, b) >= 70) ? 1 : 0);
    const mesmos = notas.filter((x) => x.s >= topo - 4).map((x) => x.e).sort((a, b) => doBairro(b) - doBairro(a));
    const nomeRua = mesmos[0].logradouro;
    const comuns = mesmos.filter((e) => !faixa(e.complemento).exato);
    if (Number.isFinite(n)) {
      const exato = mesmos.find((e) => faixa(e.complemento).exato === n);
      if (exato) return { melhor: exato, opcoes: [exato], rua: nomeRua };
      const dentro = comuns.filter((e) => naFaixa(faixa(e.complemento), n));
      if (dentro.length) return { melhor: dentro[0], opcoes: dentro, rua: nomeRua };
      const todo = comuns.filter((e) => faixa(e.complemento).todo);
      if (todo.length) return { melhor: todo[0], opcoes: todo, rua: nomeRua };
      return { melhor: null, opcoes: comuns, rua: nomeRua };
    }
    if (comuns.length === 1) return { melhor: comuns[0], opcoes: comuns, rua: nomeRua };
    const noBairro = comuns.filter(doBairro);
    if (noBairro.length === 1) return { melhor: noBairro[0], opcoes: comuns, rua: nomeRua };
    return { melhor: null, opcoes: [...comuns].sort(ordemTrecho), rua: nomeRua, semNumero: comuns.length > 1 };
  }

  /** Distância em km entre dois pontos. */
  function distancia(a, b) {
    if (!a || !b) return null;
    const R = 6371, rad = (g) => (g * Math.PI) / 180;
    const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  /* ---------- Serviços ---------- */
  let ultimaNominatim = 0;
  const fila = { p: Promise.resolve() };
  /** Nominatim: no máximo 1 busca por segundo (regra deles). */
  function nominatim(caminho, params) {
    const url = `${NOMINATIM}/${caminho}?${new URLSearchParams({ format: 'jsonv2', addressdetails: '1', 'accept-language': 'pt-BR', ...params })}`;
    const vez = fila.p.then(async () => {
      const espera = ultimaNominatim + 1100 - Date.now();
      if (espera > 0) await new Promise((r) => setTimeout(r, espera));
      ultimaNominatim = Date.now();
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`mapa ${resp.status}`);
      return resp.json();
    });
    fila.p = vez.catch(() => {});
    return vez;
  }
  const cache = new Map();
  async function viacep(caminho) {
    if (cache.has(caminho)) return cache.get(caminho);
    const resp = await fetch(`${VIACEP}/${caminho}/json/`);
    if (resp.status === 400) return null;
    if (!resp.ok) throw new Error(`cep ${resp.status}`);
    const dados = await resp.json();
    cache.set(caminho, dados);
    return dados;
  }

  /** O lugar do mapa, em formato simples. */
  function lugar(r) {
    if (!r) return null;
    const a = r.address || {};
    return {
      lat: Number(r.lat), lon: Number(r.lon),
      rua: a.road || a.pedestrian || a.footway || a.residential || '',
      numero: a.house_number || '',
      bairro: a.suburb || a.neighbourhood || a.quarter || a.city_district || '',
      cidade: a.city || a.town || a.village || a.municipality || a.hamlet || '',
      uf: (String(a['ISO3166-2-lvl4'] || '').match(/^BR-([A-Z]{2})$/) || [])[1] || ufDe(a.state),
      cep: soNumeros(a.postcode),
      // achou só a cidade (ou o estado), não a rua
      soCidade: !(a.road || a.pedestrian || a.footway || a.residential),
      nome: r.display_name || '',
    };
  }

  /** Procura o endereço no mapa (do mais completo ao mais simples). */
  async function noMapa(lido) {
    const tentativas = [
      lido.bairro ? { q: [lido.rua, lido.numero, lido.bairro, lido.cidade, lido.uf].filter(Boolean).join(', ') } : null,
      { q: lido.limpo },
      lido.rua && lido.cidade ? { street: lido.rua, city: lido.cidade, ...(lido.uf ? { state: UFS[lido.uf] } : {}) } : null,
      lido.numero ? { q: [lido.rua, lido.cidade, lido.uf].filter(Boolean).join(', ') } : null,
      lido.cidade ? { q: [lido.cidade, lido.uf].filter(Boolean).join(', ') } : null,
    ].filter(Boolean);
    // o mapa às vezes acha uma rua com o mesmo nome em outra cidade: só vale a da cidade (e UF) digitada
    const daCidade = (l) => (!lido.cidade || norm(l.cidade) === norm(lido.cidade) || parecenca(l.cidade, lido.cidade) >= 70)
      && (!lido.uf || !l.uf || l.uf === lido.uf);
    let cidade = null;
    for (const t of tentativas) {
      const rs = await nominatim('search', { ...t, countrycodes: 'br', limit: '3' });
      const ls = (rs || []).map(lugar).filter((l) => l && daCidade(l));
      const naRua = ls.find((l) => !l.soCidade);
      if (naRua) return naRua;
      if (ls[0] && !cidade) cidade = ls[0];
    }
    return cidade;
  }
  const doPonto = async (lat, lon) => lugar(await nominatim('reverse', { lat: String(lat), lon: String(lon), zoom: '18' }));

  /** Onde fica (mais ou menos) um CEP dos Correios: a rua dele no mapa. */
  async function ondeFica(info) {
    if (!info) return null;
    const p = { countrycodes: 'br', limit: '1' };
    const rs = info.logradouro
      ? await nominatim('search', { ...p, street: info.logradouro, city: info.localidade, state: UFS[info.uf] || info.uf })
      : await nominatim('search', { ...p, city: info.localidade, state: UFS[info.uf] || info.uf });
    return lugar(rs?.[0]);
  }

  /**
   * O CEP certo para um lugar: pesquisa a rua nos Correios e escolhe pela faixa de números.
   * ruas: os nomes para tentar (o do mapa primeiro, depois o digitado).
   */
  async function cepDoLugar({ ruas, numero, bairro, cidade, uf }) {
    if (!cidade || !uf) return { melhor: null, opcoes: [] };
    let melhor = { melhor: null, opcoes: [] };
    const vistos = new Set();
    const buscas = [];
    ruas.filter(Boolean).forEach((rua) => nomeParaPesquisa(rua).forEach((busca) => buscas.push({ rua, busca })));
    for (const { rua, busca } of buscas) {
      if (vistos.has(`${rua}|${busca}`)) continue;
      vistos.add(`${rua}|${busca}`);
      const lista = await viacep(`${uf}/${encodeURIComponent(semAcento(cidade))}/${encodeURIComponent(busca)}`);
      const r = escolher(Array.isArray(lista) ? lista : [], { rua, numero, bairro, cidade });
      if (r.melhor) return r;
      if (!melhor.opcoes.length && r.opcoes.length) melhor = r;
    }
    return melhor;
  }

  /** Consulta um CEP nos Correios. → null (formato errado) | { erro: true } (não existe) | { cep, logradouro, … } */
  async function consultar(cep) {
    const d = soNumeros(cep);
    if (d.length !== 8) return null;
    const r = await viacep(d);
    return !r || r.erro ? { erro: true, cep: formatarCep(d) } : r;
  }

  /**
   * Compara o CEP do cliente com o certo.
   * → { tipo: 'certo' | 'formato' | 'nao-existe' | 'outra-cidade' | 'mesma-rua' | 'outra-rua' | 'geral', info }
   */
  function comparar(certo, info, { rua, cidade } = {}) {
    if (!info) return { tipo: 'formato' };
    if (info.erro) return { tipo: 'nao-existe', info };
    if (certo && soNumeros(info.cep) === soNumeros(certo.cep)) return { tipo: 'certo', info };
    const cidadeCerta = certo?.localidade || cidade;
    if (cidadeCerta && norm(info.localidade) !== norm(cidadeCerta)) return { tipo: 'outra-cidade', info };
    if (!info.logradouro) return { tipo: 'geral', info };
    const ruaCerta = certo?.logradouro || rua;
    if (ruaCerta && parecenca(info.logradouro, ruaCerta) >= 90) return { tipo: 'mesma-rua', info };
    return { tipo: 'outra-rua', info };
  }

  return {
    UFS, norm, parecenca, nomeParaPesquisa, formatarCep, soNumeros, lerEndereco, faixa, naFaixa, trecho, trechoCurto, escolher, distancia,
    noMapa, doPonto, ondeFica, cepDoLugar, consultar, comparar,
  };
})();

window.CepBusca = CepBusca;
