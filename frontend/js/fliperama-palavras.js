/* =========================================================
   fliperama-palavras.js — os jogos de palavras do Ambiente Virtual (as máquinas de lado, na parede da esquerda do salão)
   - Termo do Helpy: uma palavra de 5 letras por dia, 6 tentativas e nenhuma dica.
     Uma chance só: errou, só amanhã. A letra vai em qualquer casa (clica na casa ou ← →);
     o Enter confere as 5 de uma vez. (Fundo verde-escuro.)
   - Conexo do Helpy: 16 palavras em 4 grupos de 4, um desafio por dia (o nº 1 é o de 23/12/2026).
     Dá para jogar os dias que passaram desde então (até o dia 1º do mês passado). (Fundo roxo-escuro.)
     Marcou a 4ª palavra, o palpite já vale (sem botão de confirmar). Pode errar quantas vezes
     quiser; acertou, as 4 cartas voam juntas e viram a barra do grupo.
     Clicar na cabeça do Helpy pede uma dica (ele confirma antes): ele pega o pincel e pinta
     duas palavras do mesmo grupo; a 2ª dica pinta a terceira; a 3ª, duas de outro grupo.
   O Helpy de quem joga fica do lado o tempo todo, procurando a resposta junto.
   As palavras ficam em js/palavras-termo.js e js/palavras-conexo.js (só baixam quando o jogo abre).
   O que já foi jogado fica neste computador e no crachá (conta.jogos.palavras): o Termo
   não dá para jogar duas vezes nem trocando de computador.
   Uso (js/fliperama.js): FlipPalavras.criar(id, tela, ctx) → { tecla(e), voltar(), parar() }
   ========================================================= */

const FlipPalavras = (() => {
  const INICIO = Date.UTC(2026, 10, 1);   // 01/11/2026: a 1ª palavra do Termo (a ordem das palavras e dos desafios conta daqui)
  const INICIO_CONEXO = '2026-12-23';     // o Conexo nº 1 (um por dia; os dias de antes não aparecem)
  const DIA = 86400000;
  const TENTATIVAS = 6;
  const DICAS = 3;
  const CORES = ['#6FBF52', '#F2C14E', '#5B9BE0', '#E5645E'];   // os grupos do Conexo, na ordem em que acha
  const TINTAS = ['#F49AC1', '#7FD6CF'];                       // a tinta do pincel (um grupo de cada cor)
  const TECLADO = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
  const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  const DATA = /^\d{4}-\d{2}-\d{2}$/;
  const PINCEL = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M21 19L36 4" stroke="#23291B" stroke-width="7.5" stroke-linecap="round"/><path d="M21 19L36 4" stroke="#C98B5A" stroke-width="4.2" stroke-linecap="round"/><path d="M14.5 21.5l4 4 6-6-4-4z" fill="#C9D0C2" stroke="#23291B" stroke-width="2.2" stroke-linejoin="round"/><path d="M15 22q-9 1-12.5 15.5Q17 34 18.5 25z" fill="var(--tinta, #F49AC1)" stroke="#23291B" stroke-width="2.2" stroke-linejoin="round"/></svg>';

  // ---------- utilidades ----------
  const dd = (n) => String(n).padStart(2, '0');
  const escolhe = (l) => l[Math.floor(Math.random() * l.length)];
  const semAcento = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
  function sorteador(semente) {
    let a = semente >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function embaralhar(lista, sorteio = Math.random) {
    const l = [...lista];
    for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(sorteio() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
    return l;
  }
  /** Uma animação que sempre termina (mesmo se a tela fechar no meio). */
  const anima = (el, quadros, ms, easing = 'ease-in-out') => Promise.race([
    el.animate(quadros, { duration: ms, easing, fill: 'forwards' }).finished.catch(() => {}),
    new Promise((ok) => { setTimeout(ok, ms + 120); }),
  ]);

  // ---------- os dias (pela hora daqui) ----------
  const dataDe = (num) => { const d = new Date(INICIO + (num - 1) * DIA); return `${d.getUTCFullYear()}-${dd(d.getUTCMonth() + 1)}-${dd(d.getUTCDate())}`; };
  const numDe = (data) => { const [a, m, d] = String(data).split('-').map(Number); return Math.round((Date.UTC(a, m - 1, d) - INICIO) / DIA) + 1; };
  const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${dd(d.getMonth() + 1)}-${dd(d.getDate())}`; };
  const curta = (data) => `${data.slice(8, 10)}/${data.slice(5, 7)}`;
  /** O número do Conexo de um dia (o nº 1 é o INICIO_CONEXO; o desafio de cada dia não muda). */
  const numConexo = (data) => numDe(data) - numDe(INICIO_CONEXO) + 1;
  /** O primeiro dia que ainda dá para jogar no Conexo: o dia 1º do mês passado (nunca antes do nº 1). */
  function primeiroDia() { const d = new Date(); return Math.max(numDe(INICIO_CONEXO), Math.round((Date.UTC(d.getFullYear(), d.getMonth() - 1, 1) - INICIO) / DIA) + 1); }
  /** Quanto falta para a meia-noite (a próxima palavra do Termo). */
  function falta() {
    const d = new Date();
    const s = Math.max(0, Math.ceil((new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) - d) / 1000));
    return `${dd(Math.floor(s / 3600))}:${dd(Math.floor(s / 60) % 60)}:${dd(s % 60)}`;
  }

  // ---------- as palavras (baixam na primeira vez que o jogo abre) ----------
  const ARQUIVOS = { termo: ['js/palavras-termo.js', () => window.PalavrasTermo], conexo: ['js/palavras-conexo.js', () => window.PalavrasConexo] };
  const baixando = {};
  function baixar(id) {
    const [src, pronto] = ARQUIVOS[id];
    if (pronto()) return Promise.resolve();
    baixando[id] ||= new Promise((ok, erro) => {
      const s = Object.assign(document.createElement('script'), { src });
      s.onload = () => (pronto() ? ok() : erro(new Error('sem palavras')));
      s.onerror = () => { s.remove(); erro(new Error('não baixou')); };
      document.head.append(s);
    }).catch((e) => { baixando[id] = null; throw e; });
    return baixando[id];
  }

  let termo = null;   // { respostas, valem: sem acento → com acento }
  function dadosTermo() {
    if (termo) return termo;
    const lista = (txt) => String(txt || '').split(' ').filter(Boolean).map((p) => p.normalize('NFC').toUpperCase());
    const valem = new Map();
    lista(window.PalavrasTermo.aceitas).forEach((p) => valem.set(semAcento(p), p));
    const respostas = lista(window.PalavrasTermo.respostas);
    respostas.forEach((p) => valem.set(semAcento(p), p));   // a resposta manda no acento
    termo = { respostas, valem };
    return termo;
  }
  /** A palavra do dia: as respostas já estão na ordem dos dias (a 1ª é a de 01/11/2026). */
  const palavraDoDia = (num) => { const r = dadosTermo().respostas; return r[(((num - 1) % r.length) + r.length) % r.length]; };

  let conexo = null;  // [[{ nome, palavras }, × 4], …]
  function dadosConexo() {
    conexo ||= window.PalavrasConexo.map((linha) => linha.split(' | ').map((g) => {
      const [nome, resto] = g.split(': ');
      return { nome, palavras: resto.split(', ').map((p) => p.trim().normalize('NFC')) };
    }));
    return conexo;
  }
  /** O desafio de um dia: os primeiros foram montados à mão; depois, 4 grupos do banco sorteados pela data. */
  function desafioDe(num) {
    const todos = dadosConexo();
    if (num >= 1 && num <= todos.length) return todos[num - 1];
    const escolhidos = [];
    const usadas = new Set();
    const temas = new Set();
    for (const g of embaralhar(todos.flat(), sorteador(num * 7919 + 13))) {
      const tema = semAcento(g.nome.split(' ')[0]);
      if (temas.has(tema) || g.palavras.some((p) => usadas.has(semAcento(p)))) continue;
      escolhidos.push(g);
      temas.add(tema);
      g.palavras.forEach((p) => usadas.add(semAcento(p)));
      if (escolhidos.length === 4) break;
    }
    return escolhidos;
  }

  // ---------- o que já foi jogado (este computador; o crachá recebe o termo e os resultados) ----------
  const chave = () => `mutility-palavras-${window.Sessao?.usuario?.()?.id ?? 'local'}`;
  function limpo(s) {
    const o = s && typeof s === 'object' ? s : {};
    const t = o.termo && typeof o.termo === 'object' ? o.termo : {};
    const termoOk = DATA.test(t.d)
      ? { d: t.d, p: (Array.isArray(t.p) ? t.p : []).map(semAcento).filter((p) => /^[A-Z]{5}$/.test(p)).slice(0, TENTATIVAS), f: t.f === 'v' || t.f === 'd' ? t.f : '' }
      : { d: '', p: [], f: '' };
    const de = dataDe(primeiroDia());
    const conexoOk = {};
    // v = resolvido · d = perdido nas regras antigas (4 erros): esse dia volta a dar para jogar
    Object.entries(o.conexo && typeof o.conexo === 'object' ? o.conexo : {}).forEach(([d, v]) => { if (DATA.test(d) && /^[vd]\d[0-3]$/.test(String(v))) conexoOk[d] = String(v); });
    const andamento = {};
    Object.entries(o.andamento && typeof o.andamento === 'object' ? o.andamento : {}).forEach(([d, v]) => { if (DATA.test(d) && d >= de && v && typeof v === 'object') andamento[d] = v; });
    return { termo: termoOk, conexo: conexoOk, andamento };
  }
  function ler() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(chave()) || 'null'); } catch { /* sem storage */ }
    return limpo(s);
  }
  function gravar(s) { try { localStorage.setItem(chave(), JSON.stringify(s)); } catch { /* sem storage */ } }
  /** O que vai para o crachá: o Termo do dia e os resultados do Conexo que ainda dá para jogar. */
  function estado() {
    const s = ler();
    const de = dataDe(primeiroDia());
    return { termo: s.termo, conexo: Object.fromEntries(Object.entries(s.conexo).filter(([d]) => d >= de)) };
  }
  /** O crachá trouxe o que foi jogado em outro computador: fica o que andou mais. */
  function juntar(nuvem) {
    if (!nuvem || typeof nuvem !== 'object') return false;
    const n = limpo(nuvem);
    const s = ler();
    let mudou = false;
    const a = s.termo;
    const b = n.termo;
    if (b.d && (b.d > a.d || (b.d === a.d && !a.f && (b.f || b.p.length > a.p.length)))) { s.termo = b; mudou = true; }
    Object.entries(n.conexo).forEach(([d, v]) => { if (!s.conexo[d] || (s.conexo[d][0] !== 'v' && v[0] === 'v')) { s.conexo[d] = v; mudou = true; } });
    if (mudou) gravar(s);
    return mudou;
  }

  /* =========================================================
     O HELPY (do lado do jogo, sempre)
     ========================================================= */
  function painelHelpy(ctx, extra = '') {
    return `<div class="pal-helpy">
      <div class="pal-pensa" aria-hidden="true"><div class="pal-pensa-in"></div><i></i><i></i></div>
      <div class="pal-boneco">${ctx.desenho(ctx.eu, 'pensando')}</div>
      ${extra}
      <div class="pal-fala" role="status" aria-live="polite" hidden></div>
    </div>`;
  }
  function criarHelpy(raiz, ctx) {
    const av = raiz.querySelector('.pal-boneco .helpy-avatar');
    const fala = raiz.querySelector('.pal-fala');
    const pensa = raiz.querySelector('.pal-pensa-in');
    let base = 'pensando';
    let vez = 0;            // um humor passageiro na tela (a troca pensando/procurando espera)
    let fixo = false;       // acabou o jogo: fica com a cara do resultado
    let timerFala = 0;
    let timerHumor = 0;
    const humor = (h) => { if (!av || av.classList.contains(h)) return; av.classList.remove(...Helpy.HUMORES); av.classList.add(h); };
    // procurando a resposta: pensa, pega a lupa, pensa de novo…
    const troca = setInterval(() => {
      if (fixo || vez) return;
      base = base === 'pensando' ? 'procurando' : 'pensando';
      humor(base);
    }, 4200);
    return {
      /** Um humor por um tempo; depois volta a procurar. */
      reagir(h, ms = 1800) {
        clearTimeout(timerHumor);
        humor(h);
        vez = 1;
        timerHumor = setTimeout(() => { vez = 0; humor(base); }, ms);
      },
      /** Acabou: comemora ou fica triste (até abrir outro desafio). */
      fixar(h) { clearTimeout(timerHumor); vez = 0; fixo = !!h; base = h || 'pensando'; humor(base); },
      dizer(html, { ms = 3600, botoes = '' } = {}) {
        clearTimeout(timerFala);
        fala.innerHTML = `<p><b>${ctx.esc(ctx.nick)}:</b> ${html}</p>${botoes ? `<div class="pal-fala-acoes">${botoes}</div>` : ''}`;
        fala.hidden = false;
        fala.classList.remove('entra'); void fala.offsetWidth; fala.classList.add('entra');
        if (ms) timerFala = setTimeout(() => { fala.hidden = true; }, ms);
      },
      calar() { clearTimeout(timerFala); fala.hidden = true; },
      pensar(html) { if (pensa.innerHTML !== html) pensa.innerHTML = html; },
      parar() { clearInterval(troca); clearTimeout(timerFala); clearTimeout(timerHumor); },
    };
  }
  /** Esperando as palavras chegarem (ou o aviso de que não chegaram). */
  function carregando(raiz, ctx, id, depois) {
    let vivo = true;
    let helpy = null;
    const tentar = () => {
      helpy?.parar();
      raiz.innerHTML = `<div class="pal-palco pal-espera pal-${id}">${painelHelpy(ctx)}<div class="pal-mesa"><span class="pal-roda">${ctx.icone('relogio')}</span></div></div>`;
      helpy = criarHelpy(raiz, ctx);
      helpy.pensar('<span class="pal-pensa-txt">…</span>');
      baixar(id).then(() => { if (vivo) { helpy.parar(); depois(); } }).catch(() => {
        if (!vivo) return;
        helpy.fixar('triste');
        raiz.querySelector('.pal-mesa').innerHTML = `<button type="button" class="btn btn-primary" data-pal="de-novo">${ctx.icone('atualizar')} Tentar de novo</button>`;
        helpy.dizer('Não consegui pegar as palavras agora 😕', { ms: 0 });
        raiz.querySelector('[data-pal="de-novo"]').addEventListener('click', tentar, { once: true });
      });
    };
    tentar();
    return { parar() { vivo = false; helpy?.parar(); } };
  }

  /* =========================================================
     TERMO DO HELPY
     ========================================================= */
  function avaliar(palpite, certa) {   // os dois sem acento
    const r = Array(5).fill('nao');
    const sobra = {};
    for (let i = 0; i < 5; i++) { if (palpite[i] === certa[i]) r[i] = 'certo'; else sobra[certa[i]] = (sobra[certa[i]] || 0) + 1; }
    for (let i = 0; i < 5; i++) { if (r[i] !== 'certo' && sobra[palpite[i]]) { r[i] = 'lugar'; sobra[palpite[i]] -= 1; } }
    return r;
  }

  function criarTermo(raiz, ctx) {
    const data = hoje();
    const num = numDe(data);
    const certa = palavraDoDia(num);
    const plana = semAcento(certa);
    const { valem } = dadosTermo();
    let s = ler().termo;
    if (s.d !== data) s = { d: data, p: [], f: '' };
    let casas = Array(5).fill('');   // a linha que está sendo escrita: dá para pôr a letra em qualquer casa
    let cursor = 0;                  // a casa da vez (clica na casa ou usa ← →)
    let ocupado = false;
    let relogio = 0;
    const timers = [];
    const depois = (fn, ms) => timers.push(setTimeout(fn, ms));

    ctx.hud(`${ctx.icone('calendario')} <b>nº ${num}</b> · ${curta(data)}`);
    raiz.innerHTML = `<div class="pal-palco pal-termo">${painelHelpy(ctx)}
      <div class="pal-mesa">
        <div class="pal-grade">${Array.from({ length: TENTATIVAS }, () => `<div class="pal-linha">${'<span class="pal-casa"></span>'.repeat(5)}</div>`).join('')}</div>
        <div class="pal-baixo"></div>
      </div></div>`;
    const helpy = criarHelpy(raiz, ctx);
    const linhas = [...raiz.querySelectorAll('.pal-linha')];
    const baixo = raiz.querySelector('.pal-baixo');
    const mostra = (p) => [...(valem.get(p) || p)];

    function pintarLinha(l, anima = false) {
      const palpite = s.p[l];
      const res = palpite ? avaliar(palpite, plana) : null;
      const atual = !res && !s.f && l === s.p.length;
      const letras = palpite ? mostra(palpite) : atual ? casas : [];
      [...linhas[l].children].forEach((c, i) => {
        c.textContent = letras[i] || '';
        c.className = `pal-casa${letras[i] ? ' cheia' : ''}${res ? ` ${res[i]}` : ''}${anima ? ' carimba' : ''}${atual && i === cursor ? ' vez' : ''}`;
        c.style.setProperty('--i', i);
        if (atual) c.dataset.casa = i; else delete c.dataset.casa;
      });
      linhas[l].classList.toggle('atual', !s.f && l === s.p.length);
    }
    function letrasVistas() {
      const m = {};
      const peso = { nao: 1, lugar: 2, certo: 3 };
      s.p.forEach((p) => avaliar(p, plana).forEach((r, i) => { if (!m[p[i]] || peso[r] > peso[m[p[i]]]) m[p[i]] = r; }));
      return m;
    }
    function pintarBaixo() {
      clearInterval(relogio);
      if (s.f) { pintarFim(); return; }
      const m = letrasVistas();
      const tecla = (k) => `<button type="button" class="btn pal-tecla ${m[k] || ''}" data-pal="${k}">${k}</button>`;
      baixo.innerHTML = `<div class="pal-teclado">
        <div>${[...TECLADO[0]].map(tecla).join('')}</div>
        <div>${[...TECLADO[1]].map(tecla).join('')}<button type="button" class="btn pal-tecla larga" data-pal="apagar" aria-label="Apagar" title="Apagar">⌫</button></div>
        <div>${[...TECLADO[2]].map(tecla).join('')}<button type="button" class="btn btn-primary pal-tecla larga" data-pal="enviar" aria-label="Enviar" title="Enviar (Enter)">${ctx.icone('enviar')}</button></div>
      </div>`;
    }
    function pintarFim() {
      const ganhou = s.f === 'v';
      baixo.innerHTML = `<div class="pal-fim ${ganhou ? 'ganhou' : 'perdeu'}">
        ${ganhou ? `<span class="flip-selo">${ctx.icone('trofeu')} ${s.p.length}/${TENTATIVAS}</span>` : `<p>${ctx.icone('x')} A palavra era</p>`}
        <b class="pal-fim-palavra">${ctx.esc(certa)}</b>
        <p class="pal-fim-falta">${ctx.icone('relogio')} Próxima palavra em <b class="pal-relogio">${falta()}</b></p>
      </div>`;
      relogio = setInterval(() => {
        const r = baixo.querySelector('.pal-relogio');
        if (hoje() === data) { if (r) r.textContent = falta(); return; }
        clearInterval(relogio);
        baixo.querySelector('.pal-fim-falta').innerHTML = `<button type="button" class="btn btn-primary" data-pal="nova">${ctx.icone('play')} Nova palavra</button>`;
      }, 1000);
    }
    /** O balão de pensamento: as letras que já estão no lugar e as que estão na palavra. */
    function pintarPensa() {
      if (s.f === 'v') { helpy.pensar(`<span class="pal-minis">${mostra(plana).map((x) => `<i class="certo">${x}</i>`).join('')}</span>`); return; }
      const lugar = Array(5).fill('');
      const fora = new Set();
      s.p.forEach((p) => avaliar(p, plana).forEach((r, i) => { if (r === 'certo') lugar[i] = p[i]; else if (r === 'lugar') fora.add(p[i]); }));
      lugar.forEach((x) => fora.delete(x));
      helpy.pensar(`<span class="pal-minis">${lugar.map((x) => `<i class="${x ? 'certo' : ''}">${x || '?'}</i>`).join('')}</span>${fora.size ? `<span class="pal-minis fora">${[...fora].map((x) => `<i class="lugar">${x}</i>`).join('')}</span>` : ''}`);
    }
    function pintarTudo() { linhas.forEach((_, l) => pintarLinha(l)); pintarBaixo(); pintarPensa(); }

    function salvar() {
      const t = ler();
      t.termo = { d: s.d, p: [...s.p], f: s.f };
      gravar(t);
      ctx.salvou();
    }
    function tremer(l) { const n = linhas[l]; if (!n) return; n.classList.remove('treme'); void n.offsetWidth; n.classList.add('treme'); }
    /** A letra vai para a casa da vez; o cursor pula para a próxima casa vazia (se não tiver, para a do lado). */
    function letra(k) {
      if (ocupado || s.f) return;
      casas[cursor] = k;
      const vazia = (de) => casas.findIndex((x, i) => i >= de && !x);
      const prox = vazia(cursor + 1);
      cursor = prox >= 0 ? prox : vazia(0) >= 0 ? vazia(0) : Math.min(4, cursor + 1);
      pintarLinha(s.p.length);
    }
    /** Apaga a casa da vez; se ela já está vazia, volta uma casa e apaga essa. */
    function apagar() {
      if (ocupado || s.f) return;
      if (!casas[cursor] && cursor > 0) cursor -= 1;
      casas[cursor] = '';
      pintarLinha(s.p.length);
    }
    function irPara(i) {
      if (ocupado || s.f) return;
      cursor = Math.max(0, Math.min(4, i));
      pintarLinha(s.p.length);
    }
    function enviar() {
      if (ocupado || s.f) return;
      const l = s.p.length;
      const digitado = casas.join('');
      if (casas.some((x) => !x)) { tremer(l); ctx.som.erro(); helpy.reagir('desconfiado'); helpy.dizer(escolhe(['Faltam letras 👀', 'São 5 letras, hein 😉']), { ms: 2200 }); return; }
      if (!valem.has(digitado)) { tremer(l); ctx.som.erro(); helpy.reagir('desconfiado'); helpy.dizer(escolhe(['Essa eu não conheço 🤔', 'Hmm, essa não tá no meu dicionário 📖', 'Não conheço essa 😅 Tenta outra!']), { ms: 2600 }); return; }
      const res = avaliar(digitado, plana);
      s.p.push(digitado);
      casas = Array(5).fill(''); cursor = 0;
      if (res.every((r) => r === 'certo')) s.f = 'v';
      else if (s.p.length >= TENTATIVAS) s.f = 'd';
      salvar();
      if (s.f) ctx.venceu(s.f === 'v');
      // as letras viram, uma de cada vez (o carimbo)
      ocupado = true;
      helpy.calar();
      pintarLinha(l, true);
      if (l + 1 < TENTATIVAS) pintarLinha(l + 1);
      res.forEach((r, i) => depois(() => (r === 'certo' ? ctx.som.ponto() : ctx.som.baque()), 180 + i * 200));
      depois(() => {
        ocupado = false;
        pintarBaixo();
        pintarPensa();
        reagir(res);
      }, 5 * 200 + 380);
    }
    function reagir(res) {
      const certos = res.filter((r) => r === 'certo').length;
      const achou = certos + res.filter((r) => r === 'lugar').length;
      const palavra = `<b>${ctx.esc(certa)}</b>`;
      if (s.f === 'v') {
        helpy.fixar('comemorando');
        window.Helpy?.som?.('celebracao', { auto: true });
        [...linhas[s.p.length - 1].children].forEach((c) => { c.classList.remove('carimba'); c.classList.add('pula'); });
        helpy.dizer(escolhe([`Acertamos!! 🎉 Era ${palavra}!`, `É ${palavra}!! 🏆 Que dupla!`, `Uhuul! ${palavra} 🥳 Amanhã tem mais!`]), { ms: 6000 });
      } else if (s.f === 'd') {
        helpy.fixar('triste');
        ctx.som.fim();
        helpy.dizer(`Ahh… era ${palavra} 😢 Amanhã a gente pega!`, { ms: 6000 });
      } else if (s.p.length === TENTATIVAS - 1) {
        helpy.reagir('alerta', 2400); helpy.dizer('Última chance! 😬 Capricha!', { ms: 3000 });
      } else if (certos >= 3) {
        helpy.reagir('surpreso'); helpy.dizer(escolhe(['Tá quase! 🔥', 'Faltam pouquinhas! 👀', 'Tô sentindo que é agora! 🤩']));
      } else if (achou >= 3) {
        helpy.reagir('alegre'); helpy.dizer(escolhe(['Opa, tá esquentando! 🌡️', 'Boa! Já tem bastante letra aí 😄']));
      } else if (!achou) {
        helpy.reagir('desconfiado'); helpy.dizer(escolhe(['Nenhuma… menos letras pra testar 😅', 'Nada! Mas agora a gente sabe o que não é 🧐']));
      } else if (Math.random() < 0.5) {
        helpy.reagir('pensando'); helpy.dizer(escolhe(['Hmm… 🤔', 'Deixa eu pensar… 🔎', 'Tá vindo! 💭']), { ms: 2400 });
      }
    }

    raiz.addEventListener('click', (e) => {
      const casa = e.target.closest('[data-casa]');
      if (casa) { irPara(Number(casa.dataset.casa)); return; }
      const b = e.target.closest('[data-pal]');
      if (!b || b.disabled) return;
      b.blur();
      const k = b.dataset.pal;
      if (k === 'apagar') apagar();
      else if (k === 'enviar') enviar();
      else if (k === 'nova') ctx.reabrir();
      else if (/^[A-Z]$/.test(k)) letra(k);
    });

    pintarTudo();
    if (s.f) {
      helpy.fixar(s.f === 'v' ? 'comemorando' : 'triste');
      helpy.dizer(s.f === 'v' ? 'Hoje a gente já acertou! 😎 Volta amanhã pra próxima!' : 'Hoje não deu 😢 Amanhã tem palavra nova!', { ms: 4500 });
    } else if (s.p.length) helpy.dizer('Bora continuar! 💪', { ms: 2600 });
    else helpy.dizer(escolhe(['Bora achar a palavra de hoje? 🔎', 'Palavra nova! Chuta uma aí 😄', 'Cinco letras, seis chances… vamos nessa! 💪']), { ms: 3400 });

    return {
      tecla(e) {
        if (e.key === 'Enter') { if (!e.repeat) enviar(); return true; }
        if (e.key === 'Backspace') { apagar(); return true; }
        if (e.key === 'Delete') { if (!ocupado && !s.f) { casas[cursor] = ''; pintarLinha(s.p.length); } return true; }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { irPara(cursor + (e.key === 'ArrowLeft' ? -1 : 1)); return true; }
        const k = e.key && e.key.length === 1 ? semAcento(e.key) : '';
        if (/^[A-Z]$/.test(k)) { if (!e.repeat) letra(k); return true; }
        return false;
      },
      voltar: () => false,
      parar() { helpy.parar(); clearInterval(relogio); timers.forEach(clearTimeout); },
    };
  }

  /* =========================================================
     CONEXO DO HELPY
     ========================================================= */
  function criarConexo(raiz, ctx) {
    let tela = 'jogo';       // jogo | dias
    let jogo = null;
    let ocupado = false;     // o pincel está pintando
    let perguntando = false; // o Helpy perguntou se quer a dica
    let pensando = 0;
    const timers = [];
    const depois = (fn, ms) => timers.push(setTimeout(fn, ms));

    raiz.innerHTML = `<div class="pal-palco pal-conexo">${painelHelpy(ctx, `
        <button type="button" class="pal-cabeca" data-cx="dica" aria-label="Pedir uma dica" title="Dica"></button>
        <div class="pal-dicas" title="Dicas"></div>`)}
      <div class="pal-mesa"></div></div>`;
    const palco = raiz.querySelector('.pal-palco');
    const mesa = raiz.querySelector('.pal-mesa');
    const helpy = criarHelpy(raiz, ctx);

    // ---------- abrir um dia ----------
    function abrirDia(data) {
      const num = numDe(data);
      const grupos = desafioDe(num);
      const s = ler();
      const a = s.andamento[data] || {};
      const fim = s.conexo[data]?.[0] === 'v' ? s.conexo[data] : '';   // perdido nas regras antigas: continua de onde parou
      const todas = grupos.flatMap((g) => g.palavras);
      const nums = (l, max) => [...new Set((Array.isArray(l) ? l : []).map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= max))];
      const ate = (n, max) => Math.max(0, Math.min(max, Math.round(Number(n) || 0)));
      let achados = nums(a.a, 3);
      if (fim === 'v' && achados.length < 4) achados = [...achados, ...[0, 1, 2, 3].filter((i) => !achados.includes(i))];
      jogo = {
        data, num, grupos, achados,
        erros: fim ? Number(fim[1]) : ate(a.e, 999),
        dicas: fim ? Number(fim[2]) : ate(a.h, DICAS),
        tentativas: new Set((Array.isArray(a.t) ? a.t : []).map(String)),
        pintadas: (Array.isArray(a.p) ? a.p : []).map(String).filter((p) => todas.includes(p)),
        dicaGrupos: nums(a.g, 3),
        fim: fim ? 'v' : '',
        mostra: null,   // quantas barras aparecem (enquanto as cartas voam, a nova ainda não)
        sel: new Set(),
        ordem: embaralhar(todas, sorteador(num * 31 + 7)),
      };
      tela = 'jogo';
      perguntando = false;
      ocupado = false;
      helpy.calar();
      ctx.hud(`${ctx.icone('calendario')} <b>nº ${numConexo(data)}</b> · ${data === hoje() ? 'Hoje' : curta(data)}`);
      pintarJogo();
      pintarDicas();
      if (jogo.fim) helpy.fixar('comemorando');
      else {
        helpy.fixar('');
        if (!jogo.achados.length && !jogo.erros && !jogo.dicas) {
          let visto = false;
          try { visto = !!localStorage.getItem('mutility-conexo-dica'); localStorage.setItem('mutility-conexo-dica', '1'); } catch { /* sem storage */ }
          helpy.dizer(visto ? escolhe(['Bora achar os 4 grupos? 🔎', 'Desafio novo! Vamos nessa 💪', 'Hmm… tem coisa escondida aqui 🧐']) : 'Bora achar os 4 grupos? 🔎 Se travar, clica na minha cabeça 😉', { ms: visto ? 3000 : 5200 });
        }
      }
      pensar();
    }
    const andamentoDe = () => ({ a: [...jogo.achados], e: jogo.erros, h: jogo.dicas, t: [...jogo.tentativas].slice(-40), p: [...jogo.pintadas], g: [...jogo.dicaGrupos] });
    function salvarAndamento() { const s = ler(); s.andamento[jogo.data] = andamentoDe(); gravar(s); }
    /** Os grupos que já viraram barra na tela (enquanto as cartas voam, o grupo novo ainda não). */
    const feitos = () => jogo.achados.slice(0, jogo.mostra ?? jogo.achados.length);
    const noTabuleiro = () => jogo.ordem.filter((p) => !feitos().some((gi) => jogo.grupos[gi].palavras.includes(p)));
    const tintaDe = (p) => { const k = jogo.dicaGrupos.findIndex((gi) => jogo.grupos[gi].palavras.includes(p)); return TINTAS[Math.max(0, k) % TINTAS.length]; };

    // ---------- desenhar ----------
    function barra(gi, cor) {
      const g = jogo.grupos[gi];
      return `<div class="pal-barra" style="--cor:${cor}"><b>${ctx.esc(g.nome)}</b><span>${g.palavras.map(ctx.esc).join(' · ')}</span></div>`;
    }
    function carta(p) {
      const sel = jogo.sel.has(p);
      const pint = jogo.pintadas.includes(p);
      return `<button type="button" class="btn pal-carta ${sel ? 'btn-primary' : ''} ${pint ? 'pintada' : ''}" data-carta="${ctx.esc(p)}" aria-pressed="${sel}" style="--n:${Math.max(6, [...p].length)}${pint ? `;--tinta:${tintaDe(p)}` : ''}">${ctx.esc(p)}</button>`;
    }
    function pintarJogo() {
      const barras = feitos().map((gi, k) => barra(gi, CORES[k % CORES.length])).join('');
      const cartas = jogo.fim ? '' : noTabuleiro().map(carta).join('');
      mesa.innerHTML = `<div class="pal-cx">
        <div class="pal-cx-grade">${barras}${cartas}</div>
        <div class="pal-acoes">${jogo.fim ? fimHtml() : `
          <span class="pal-erros" title="Erros"><small>Erros</small><b>${jogo.erros}</b></span>
          <button type="button" class="btn" data-cx="embaralhar">${ctx.icone('atualizar')} Embaralhar</button>
          <button type="button" class="btn" data-cx="desmarcar">${ctx.icone('x')} Desmarcar</button>
          <button type="button" class="btn key--icon" data-cx="dias" aria-label="Outros dias" title="Outros dias">${ctx.icone('calendario')}</button>`}
        </div></div>`;
      pintarBotoes();
    }
    function fimHtml() {
      const conta = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
      return `<span class="pal-resultado ganhou">${ctx.icone('trofeu')} <b>Resolvido!</b>
        <small>${conta(jogo.erros, 'erro', 'erros')} · ${conta(jogo.dicas, 'dica', 'dicas')}</small></span>
        <button type="button" class="btn btn-primary" data-cx="dias">${ctx.icone('calendario')} Outros dias</button>`;
    }
    function pintarBotoes() {
      const n = jogo?.sel.size || 0;
      mesa.querySelectorAll('[data-carta]').forEach((c) => {
        const sel = jogo.sel.has(c.dataset.carta);
        c.classList.toggle('btn-primary', sel);
        c.setAttribute('aria-pressed', String(sel));
      });
      const des = mesa.querySelector('[data-cx="desmarcar"]');
      if (des) des.disabled = !n || ocupado;
    }
    function pintarDicas() {
      const usadas = tela === 'jogo' && jogo ? jogo.dicas : 0;
      raiz.querySelector('.pal-dicas').innerHTML = Array.from({ length: DICAS }, (_, i) => `<span class="pal-dica ${i < usadas ? 'usada' : ''}" style="--tinta:${TINTAS[0]}">${PINCEL}</span>`).join('');
      raiz.querySelector('.pal-dicas').hidden = tela !== 'jogo' || !!jogo?.fim;
    }
    /** O balão de pensamento: o Helpy olhando uma palavra de cada vez. */
    function pensar() {
      clearInterval(pensando);
      const mostrar = () => {
        if (tela !== 'jogo' || !jogo) { helpy.pensar(`<span class="pal-pensa-ico">${ctx.icone('calendario')}</span>`); return; }
        if (jogo.fim) { helpy.pensar(`<span class="pal-pensa-ico">${ctx.icone(jogo.fim === 'v' ? 'trofeu' : 'x')}</span>`); return; }
        const sobra = noTabuleiro();
        helpy.pensar(`<span class="pal-pensa-txt">${ctx.esc(escolhe(sobra) || '')}?</span>`);
      };
      mostrar();
      pensando = setInterval(mostrar, 2600);
    }

    // ---------- jogar ----------
    function marcar(p) {
      if (ocupado || jogo.fim) return;
      if (jogo.sel.has(p)) jogo.sel.delete(p);
      else if (jogo.sel.size < 4) jogo.sel.add(p);
      else return;
      ctx.som.ponto();
      pintarBotoes();
      // a 4ª palavra marcada já é o palpite (o Helpy espera um tiquinho para a carta aparecer marcada)
      if (jogo.sel.size === 4) { ocupado = true; pintarBotoes(); depois(() => { ocupado = false; palpite(); }, 280); }
    }
    /** Não era: as 4 tremem e desmarcam sozinhas. */
    function naoEra() {
      ocupado = true;
      pintarBotoes();
      mesa.querySelectorAll('.pal-carta.btn-primary').forEach((c) => { c.classList.remove('treme'); void c.offsetWidth; c.classList.add('treme'); });
      depois(() => { ocupado = false; jogo.sel.clear(); pintarBotoes(); }, 480);
    }
    function palpite() {
      if (ocupado || jogo.fim || jogo.sel.size !== 4) return;
      const sel = [...jogo.sel];
      const chaveSel = sel.map(semAcento).sort().join('|');
      if (jogo.tentativas.has(chaveSel)) { naoEra(); helpy.reagir('desconfiado'); helpy.dizer('Essa a gente já tentou 🙈', { ms: 2400 }); return; }
      jogo.tentativas.add(chaveSel);
      const gi = jogo.grupos.findIndex((g) => sel.every((p) => g.palavras.includes(p)));
      if (gi >= 0) { acertou(gi); return; }
      jogo.erros += 1;
      const quase = jogo.grupos.some((g) => sel.filter((p) => g.palavras.includes(p)).length === 3);
      ctx.som.erro();
      naoEra();
      const conta = mesa.querySelector('.pal-erros b');
      if (conta) { conta.textContent = jogo.erros; conta.classList.remove('soma'); void conta.offsetWidth; conta.classList.add('soma'); }
      salvarAndamento();
      if (quase) { helpy.reagir('surpreso'); helpy.dizer(escolhe(['Quase! Só uma tá sobrando 👀', 'Opa, três dessas combinam! 🤏']), { ms: 3000 }); } else { helpy.reagir('desconfiado'); helpy.dizer(escolhe(['Hmm, não é isso 😅', 'Não foi… mas a gente acha! 💪', 'Essa não 🙈', 'Tenta outra, sem pressa 😉']), { ms: 2600 }); }
    }
    const esperar = (ms) => new Promise((ok) => { depois(ok, ms); });
    const reduzido = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    /** As 4 cartas do grupo voam para a linha da barra, se juntam no meio e viram a barra; as outras escorregam para o lugar novo. */
    async function juntar(gi) {
      const grade = mesa.querySelector('.pal-cx-grade');
      const k = jogo.achados.indexOf(gi);
      const cor = CORES[k % CORES.length];
      const cartas = jogo.grupos[gi].palavras.map((p) => [...grade.querySelectorAll('[data-carta]')].find((c) => c.dataset.carta === p)).filter(Boolean);
      const antes = new Map([...grade.querySelectorAll('[data-carta]')].map((c) => [c.dataset.carta, c.getBoundingClientRect()]));
      if (!reduzido() && cartas.length === 4) {
        const g = grade.getBoundingClientRect();
        const cs = getComputedStyle(grade);
        const gx = parseFloat(cs.columnGap) || 0; const gy = parseFloat(cs.rowGap) || 0;
        const larg = (g.width - gx * 3) / 4; const alto = (g.height - gy * 3) / 4;
        const topo = g.top + k * (alto + gy);
        const meio = g.left + (g.width - larg) / 2;
        const em = (c, x, extra = '') => { const r = antes.get(c.dataset.carta); return `translate(${x - r.left}px, ${topo - r.top}px) ${extra}`; };
        cartas.forEach((c) => { c.classList.add('voa'); c.style.setProperty('--cor', cor); });
        ctx.som.mola();
        // 1) cada uma vai para o seu lugar na linha da barra (subindo um pouco no caminho)
        await Promise.all(cartas.map((c, i) => { const r = antes.get(c.dataset.carta); const x = g.left + i * (larg + gx); return anima(c, [{ transform: 'none' }, { transform: `translate(${(x - r.left) / 2}px, ${(topo - r.top) / 2 - alto * 0.5}px) scale(1.08)`, offset: 0.5 }, { transform: em(c, x) }], 420, 'cubic-bezier(.45, 0, .2, 1)'); }));
        // 2) se espremem no meio
        ctx.som.pulo2();
        await Promise.all(cartas.map((c, i) => anima(c, [{ transform: em(c, g.left + i * (larg + gx)) }, { transform: em(c, meio, 'scale(.92, 1.06)') }], 220, 'cubic-bezier(.6, 0, .9, .5)')));
      }
      if (tela !== 'jogo') return;
      // 3) vira a barra
      jogo.mostra = (jogo.mostra ?? 0) + 1;
      pintarJogo();
      const nova = mesa.querySelectorAll('.pal-barra')[k];
      nova?.classList.add('junta');
      ctx.som.moeda();
      if (!reduzido()) {
        mesa.querySelectorAll('[data-carta]').forEach((c) => {
          const a = antes.get(c.dataset.carta); const b = c.getBoundingClientRect();
          if (a && (Math.abs(a.left - b.left) > 1 || Math.abs(a.top - b.top) > 1)) anima(c, [{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: 'none' }], 380, 'cubic-bezier(.3, 1.25, .5, 1)');
        });
      }
      await esperar(reduzido() ? 60 : 460);
    }
    async function acertou(gi) {
      ocupado = true;
      pintarBotoes();
      // já fica guardado (as cartas ainda voam antes de virar a barra)
      jogo.mostra = jogo.achados.length;
      jogo.achados.push(gi);
      jogo.sel.clear();
      const resto = jogo.achados.length === 3 ? [0, 1, 2, 3].find((i) => !jogo.achados.includes(i)) : undefined;   // o que sobrou é o último grupo
      if (resto !== undefined) { jogo.achados.push(resto); guardarFim(); } else salvarAndamento();
      helpy.reagir('comemorando', 2400);
      await juntar(gi);
      if (tela !== 'jogo') return;
      if (resto !== undefined) {
        helpy.dizer(`Isso! <b>${ctx.esc(jogo.grupos[gi].nome)}</b>… e o que sobrou vai junto! 🎉`, { ms: 2400 });
        await esperar(320);
        await juntar(resto);
        if (tela !== 'jogo') return;
        await esperar(420);
        mostrarFim();
        return;
      }
      jogo.mostra = null;
      ocupado = false;
      pintarBotoes();
      helpy.dizer(escolhe([`Isso! <b>${ctx.esc(jogo.grupos[gi].nome)}</b> 🎉`, `Achamos! <b>${ctx.esc(jogo.grupos[gi].nome)}</b> ✅`, `Boa!! <b>${ctx.esc(jogo.grupos[gi].nome)}</b> 😎`]), { ms: 2800 });
    }
    /** Resolveu: fica guardado na hora e já conta no ranking. */
    function guardarFim() {
      const s = ler();
      s.conexo[jogo.data] = `v${Math.min(9, jogo.erros)}${jogo.dicas}`;
      s.andamento[jogo.data] = andamentoDe();
      gravar(s);
      ctx.venceu(true);
      perguntando = false;
    }
    function mostrarFim() {
      jogo.fim = 'v';
      jogo.mostra = null;
      jogo.sel.clear();
      ocupado = false;
      pintarJogo();
      mesa.querySelector('.pal-resultado')?.classList.add('chega');
      pintarDicas();
      pensar();
      helpy.fixar('comemorando');
      window.Helpy?.som?.('celebracao', { auto: true });
      helpy.dizer(escolhe(['Conseguimos!! 🏆🎉', 'Os 4 grupos! Que dupla! 🥳', `Resolvido${jogo.erros ? '' : ' sem errar nada'}! 😎🏆`]), { ms: 5000 });
    }
    function embaralharCartas() {
      if (ocupado || jogo.fim) return;
      const fora = jogo.ordem.filter((p) => !noTabuleiro().includes(p));
      jogo.ordem = [...fora, ...embaralhar(noTabuleiro())];
      ctx.som.pulo();
      pintarJogo();
      mesa.querySelectorAll('.pal-carta').forEach((c, i) => { c.style.setProperty('--i', i); c.classList.add('chega'); });
    }

    // ---------- a dica: o Helpy pinta com o pincel ----------
    function pedirDica() {
      if (ocupado) return;
      if (tela !== 'jogo' || !jogo) { helpy.reagir('alegre', 1200); return; }
      if (jogo.fim) { helpy.reagir('piscando', 1400); helpy.dizer(jogo.fim === 'v' ? 'Esse a gente já resolveu 😎' : 'Esse já foi… escolhe outro dia 📅', { ms: 2600 }); return; }
      if (jogo.dicas >= DICAS) { helpy.reagir('vergonha', 2000); helpy.dizer('Acabaram as minhas dicas desse 🙈 Agora é com você!', { ms: 3000 }); return; }
      perguntando = true;
      helpy.reagir('pensando', 60000);
      const resta = DICAS - jogo.dicas;
      helpy.dizer(`Tem certeza que quer uma dica? 🤔 ${resta === 1 ? 'É a <b>última</b>!' : `Ainda tenho <b>${resta}</b>.`}`, {
        ms: 0,
        botoes: `<button type="button" class="btn btn-sm btn-primary" data-cx="dica-sim">${ctx.icone('check')} Sim</button><button type="button" class="btn btn-sm" data-cx="dica-nao">${ctx.icone('x')} Não</button>`,
      });
      raiz.querySelector('[data-cx="dica-sim"]')?.focus({ preventScroll: true });
    }
    function negarDica() {
      perguntando = false;
      helpy.calar();
      helpy.reagir('piscando', 1200);
    }
    async function darDica() {
      if (!perguntando || ocupado || !jogo || jogo.fim) return;
      perguntando = false;
      helpy.calar();
      const falta = (gi) => !jogo.achados.includes(gi);
      const pintadasDe = (gi) => jogo.grupos[gi].palavras.filter((p) => jogo.pintadas.includes(p));
      // o grupo da dica passada (se ainda falta e tem menos de 3 pintadas): mais uma; senão, um grupo novo: duas
      let gi = jogo.dicaGrupos[jogo.dicaGrupos.length - 1];
      let quantas = 1;
      if (gi === undefined || !falta(gi) || pintadasDe(gi).length >= 3) {
        const novos = [0, 1, 2, 3].filter((i) => falta(i) && !jogo.dicaGrupos.includes(i));
        gi = escolhe(novos.length ? novos : [0, 1, 2, 3].filter((i) => falta(i) && pintadasDe(i).length < 3));
        if (gi === undefined) return;
        if (!jogo.dicaGrupos.includes(gi)) jogo.dicaGrupos.push(gi);
        quantas = 2;
      }
      const novas = embaralhar(jogo.grupos[gi].palavras.filter((p) => !jogo.pintadas.includes(p))).slice(0, quantas);
      jogo.dicas += 1;
      jogo.pintadas.push(...novas);
      salvarAndamento();
      pintarDicas();
      ocupado = true;
      pintarBotoes();
      helpy.reagir('piscando', 60000);
      await pincelar(novas, tintaDe(novas[0]));
      if (tela !== 'jogo') return;
      ocupado = false;
      pintarBotoes();
      helpy.reagir('lingua', 1600);
      helpy.dizer(quantas === 1 ? escolhe(['Mais uma desse grupo 🖌️😉', 'E essa aqui também é da turma! 🖌️']) : escolhe(['Essas duas andam juntas 😉🖌️', 'Pintei duas que combinam! 🎨', 'Olha essas duas… 👀🖌️']), { ms: 3200 });
    }
    /** O pincel sai da mão do Helpy, pinta as palavras e volta. */
    async function pincelar(palavras, tinta) {
      const pincel = document.createElement('div');
      pincel.className = 'pal-pincel';
      pincel.style.setProperty('--tinta', tinta);
      pincel.innerHTML = PINCEL;
      palco.append(pincel);
      const caixa = palco.getBoundingClientRect();
      const boneco = raiz.querySelector('.pal-boneco').getBoundingClientRect();
      const mao = { x: boneco.left - caixa.left + boneco.width * 0.8, y: boneco.top - caixa.top + boneco.height * 0.84 };
      const em = (p, extra = '') => `translate(${p.x}px, ${p.y}px) ${extra}`;
      ctx.som.poder();
      await anima(pincel, [{ transform: em(mao, 'scale(0) rotate(-60deg)') }, { transform: em(mao, 'scale(1) rotate(0deg)') }], 300, 'cubic-bezier(.3, 1.5, .5, 1)');
      let onde = mao;
      for (const p of palavras) {
        const carta = [...mesa.querySelectorAll('.pal-carta')].find((c) => c.dataset.carta === p);
        if (!carta || !carta.isConnected) continue;
        const r = carta.getBoundingClientRect();
        const ini = { x: r.left - caixa.left + r.width * 0.1, y: r.top - caixa.top + r.height * 0.62 };
        const fim = { x: r.left - caixa.left + r.width * 0.9, y: r.top - caixa.top + r.height * 0.5 };
        ctx.som.mola();
        await anima(pincel, [{ transform: em(onde) }, { transform: em({ x: (onde.x + ini.x) / 2, y: Math.min(onde.y, ini.y) - 60 }, 'rotate(-20deg)') }, { transform: em(ini, 'rotate(-8deg)') }], 460);
        carta.style.setProperty('--tinta', tinta);
        carta.classList.add('pintada', 'pintando');
        ctx.som.pulo2();
        const meio = (f, dy) => em({ x: ini.x + (fim.x - ini.x) * f, y: ini.y + (fim.y - ini.y) * f + dy }, `rotate(${-8 + 20 * f}deg)`);
        await anima(pincel, [{ transform: em(ini, 'rotate(-8deg)') }, { transform: meio(0.25, -10) }, { transform: meio(0.5, 8) }, { transform: meio(0.75, -8) }, { transform: em(fim, 'rotate(12deg)') }], 520, 'linear');
        onde = fim;
      }
      await anima(pincel, [{ transform: em(onde) }, { transform: em(mao, 'scale(.4) rotate(-40deg)') }], 420);
      await anima(pincel, [{ transform: em(mao, 'scale(.4)'), opacity: 1 }, { transform: em(mao, 'scale(0)'), opacity: 0 }], 160);
      pincel.remove();
    }

    // ---------- os outros dias ----------
    function pintarDias() {
      tela = 'dias';
      perguntando = false;
      helpy.calar();
      helpy.fixar('');
      const s = ler();
      const ultimo = numDe(hoje());
      let html = '';
      let mes = '';
      for (let n = ultimo; n >= primeiroDia(); n--) {
        const d = dataDe(n);
        if (d.slice(0, 7) !== mes) {
          html += `${mes ? '</div>' : ''}<h4>${MESES[Number(d.slice(5, 7)) - 1]}</h4><div class="pal-dias">`;
          mes = d.slice(0, 7);
        }
        const r = s.conexo[d];
        const st = r?.[0] === 'v' ? 'ganhou' : r || s.andamento[d] ? 'jogando' : '';
        const ico = { ganhou: 'trofeu', jogando: 'relogio' }[st];
        html += `<button type="button" class="btn pal-dia ${st} ${n === ultimo ? 'hoje' : ''}" data-cx-dia="${d}"><b>${n === ultimo ? 'Hoje' : curta(d)}</b><small>nº ${numConexo(d)}</small>${ico ? `<span class="pal-dia-st">${ctx.icone(ico)}</span>` : ''}</button>`;
      }
      mesa.innerHTML = `<div class="pal-arquivo">${html}</div></div>`;
      ctx.hud(`${ctx.icone('calendario')} <b>Desafios</b>`);
      pintarDicas();
      pensar();
      const atual = jogo && mesa.querySelector(`[data-cx-dia="${jogo.data}"]`);
      (atual || mesa.querySelector('.pal-dia'))?.focus({ preventScroll: true });
    }

    raiz.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || b.disabled || !raiz.contains(b)) return;
      b.blur();
      if (b.dataset.carta) { marcar(b.dataset.carta); return; }
      if (b.dataset.cxDia) { abrirDia(b.dataset.cxDia); return; }
      const a = b.dataset.cx;
      if (a === 'dica') pedirDica();
      else if (a === 'dica-sim') darDica();
      else if (a === 'dica-nao') negarDica();
      else if (a === 'embaralhar') embaralharCartas();
      else if (a === 'desmarcar') { if (!ocupado) { jogo.sel.clear(); pintarBotoes(); } }
      else if (a === 'dias') { if (!ocupado) pintarDias(); }
    });

    abrirDia(hoje());

    return {
      tecla() { return false; },
      voltar() {
        if (perguntando) { negarDica(); return true; }
        if (tela === 'jogo') { if (!ocupado) pintarDias(); return true; }
        return false;
      },
      parar() { helpy.parar(); clearInterval(pensando); timers.forEach(clearTimeout); tela = ''; },
    };
  }

  /** Abre o jogo na tela (o Termo ou o Conexo), esperando as palavras chegarem. */
  function criar(id, raiz, ctx) {
    let jogo = null;
    let parado = false;
    const espera = carregando(raiz, ctx, id, () => {
      if (parado) return;
      jogo = id === 'termo' ? criarTermo(raiz, ctx) : criarConexo(raiz, ctx);
    });
    return {
      tecla: (e) => !!jogo?.tecla(e),
      voltar: () => !!jogo?.voltar(),
      parar() { parado = true; espera.parar(); jogo?.parar(); },
    };
  }

  return { criar, estado, juntar, hoje, numDe };
})();

window.FlipPalavras = FlipPalavras;
