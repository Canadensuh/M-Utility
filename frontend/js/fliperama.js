/* =========================================================
   fliperama.js — o AMBIENTE VIRTUAL (botão do controle na mesinha e o 2º item do menu)
   Abre as salas por cima da mesa (js/fliperama-salao.js), com o Helpy de cada pessoa, chat,
   sofás, as máquinas de jogo e o escritório com os computadores. Este arquivo cuida do resto:
   - o computador: pede o PIN de 4 dígitos do dono e abre a Página inicial (quem entra continua
     com o próprio crachá, então só vê os módulos dele);
   - os móveis que abrem um módulo (só se o crachá tem acesso) e o bebedouro (Desafio da Água);
   - a ficha da máquina (jogar sozinho ou chamar alguém), a partida e o fim de jogo;
   - os DUELOS ao vivo (Esteira Maluca e Torre de Pallet): cada duelo tem a sala dele
     (Nuvem.sala, só repassa mensagens) e cada computador julga só o próprio jogador;
   - o RANKING do mês (como o do Desafio da Água): o recorde de cada jogo jogado sozinho
     vai no crachá (conta.jogos).
   Os jogos ficam em js/fliperama-jogos.js; os de palavras (Termo e Conexo, a fileira do meio),
   em js/fliperama-palavras.js: eles contam vitórias. Tudo só baixa no primeiro clique no controle.
   Uso: Fliperama.abrir();
   ========================================================= */

const Fliperama = (() => {
  const { W, H, JOGOS, ARTES, SOM, FABRICAS } = window.FlipJogos;
  const jogoDe = (id) => JOGOS.find((j) => j.id === id) || JOGOS[0];

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (n) => Number(n || 0).toLocaleString('pt-BR');
  const icone = (n) => (window.ic ? ic(n) : '');
  const usuario = () => window.Sessao?.usuario?.() || null;
  const primeiro = (nome) => String(nome || '').trim().split(/\s+/)[0] || '';
  const escolhe = (lista) => lista[Math.floor(Math.random() * lista.length)];
  const mesAtual = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
  const falar = (html, op) => { try { if (typeof helpy !== 'undefined') helpy.dizer(html, op); } catch { /* sem Helpy */ } };

  const SVG_AMBIENTE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.5 7h9a5 5 0 0 1 4.9 4l.9 4.6a2.6 2.6 0 0 1-4.6 2.1L16 15.5H8l-1.7 2.2a2.6 2.6 0 0 1-4.6-2.1l.9-4.6a5 5 0 0 1 4.9-4z"/><path d="M7.5 10v3M6 11.5h3"/><circle cx="15.5" cy="10.5" r=".6" fill="currentColor"/><circle cx="17.5" cy="12.5" r=".6" fill="currentColor"/></svg>';
  const SVG_GUITARRA = '<svg class="flip-guitarra" viewBox="0 0 120 60" aria-hidden="true"><path d="M52 27l58-17" stroke="#23291B" stroke-width="10" stroke-linecap="round"/><path d="M52 27l58-17" stroke="#8A6038" stroke-width="6" stroke-linecap="round"/><path d="M66 23l1.4 4.6M78 19.6l1.4 4.6M90 16l1.4 4.6" stroke="#F2D27A" stroke-width="1.6"/><path d="M104 6l12-4 3 10-11 4z" fill="#2D3227" stroke="#23291B" stroke-width="2.5" stroke-linejoin="round"/><path d="M10 30q-2-16 14-16 8 0 12 5 6-3 12 0 7 4 4 11 6 5 2 13-6 9-20 6-8 6-18 3Q4 48 6 40q-4-6 4-10z" fill="#D64C62" stroke="#23291B" stroke-width="3.5" stroke-linejoin="round"/><path d="M18 33q2-8 12-8" stroke="#FFF8EE" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".55"/><circle cx="30" cy="33" r="5.5" fill="#23291B"/><path d="M38 31l14-4" stroke="#C9C1A8" stroke-width="1.5"/><rect x="40" y="33" width="9" height="5" rx="1.5" transform="rotate(-16 44 35)" fill="#F2C14E" stroke="#23291B" stroke-width="1.6"/></svg>';
  const SVG_MICROFONE = '<svg class="flip-mic" viewBox="0 0 40 60" aria-hidden="true"><path d="M20 24l6 30" stroke="#23291B" stroke-width="10" stroke-linecap="round"/><path d="M20 24l6 30" stroke="#5B6350" stroke-width="5" stroke-linecap="round"/><circle cx="18" cy="14" r="11" fill="#C9D0C2" stroke="#23291B" stroke-width="3"/><path d="M9 11h18M9 17h18M14 5v18M22 5v18" stroke="#23291B" stroke-width="1.4" opacity=".55"/></svg>';

  // ---------- os recordes (este computador + o crachá) ----------
  const chave = () => `mutility-fliperama-${usuario()?.id ?? 'local'}`;
  function lerPlacar() {
    let p = null;
    try { p = JSON.parse(localStorage.getItem(chave()) || 'null'); } catch { /* sem storage */ }
    if (!p || typeof p !== 'object') p = {};
    const mes = mesAtual();
    const limpo = (o) => Object.fromEntries(JOGOS.map((j) => [j.id, Math.max(0, Math.round(Number(o?.[j.id]) || 0))]));
    return { mes, rec: p.mes === mes ? limpo(p.rec) : limpo({}), sempre: limpo(p.sempre) };
  }
  let placar = lerPlacar();
  const guardar = () => { try { localStorage.setItem(chave(), JSON.stringify(placar)); } catch { /* sem storage */ } };
  /** O crachá já tem um recorde maior (jogou em outro computador): fica o maior. */
  function juntar(nuvem) {
    if (!nuvem || typeof nuvem !== 'object') return false;
    let mudou = false;
    JOGOS.forEach(({ id }) => {
      const s = Math.round(Number(nuvem.sempre?.[id]) || 0);
      if (s > placar.sempre[id]) { placar.sempre[id] = s; mudou = true; }
      const r = nuvem.mes === placar.mes ? Math.round(Number(nuvem.rec?.[id]) || 0) : 0;
      if (r > placar.rec[id]) { placar.rec[id] = r; mudou = true; }
    });
    window.FlipPalavras?.juntar(nuvem.palavras);   // o Termo de hoje e os Conexos jogados em outro computador
    if (mudou) guardar();
    return mudou;
  }
  let timerPublicar = null;
  function publicar() {
    if (!window.API?.salvarJogos || !usuario()) return;
    clearTimeout(timerPublicar);
    timerPublicar = setTimeout(async () => {
      try {
        const r = await API.salvarJogos({ mes: placar.mes, rec: placar.rec, sempre: placar.sempre, palavras: window.FlipPalavras?.estado() });
        if (r?.ok) Sessao.atualizarUsuario?.({ jogos: r.dados });
      } catch { /* sem internet: vai na próxima */ }
    }, 1200);
  }

  // ---------- o ranking (o crachá de todo mundo) ----------
  let ranking = [];
  let rankingCarregado = false;
  async function carregarContas() {
    await carregarRanking();
    try { const r = await API.computadores(); if (r?.ok) mesas = r.dados; } catch { /* sem banco: computadores sem dono */ }
    return ranking;
  }
  async function carregarRanking() {
    try {
      const r = await API.rankingJogos();
      if (r?.ok) {
        ranking = r.dados || [];
        rankingCarregado = true;
        const meu = ranking.find((p) => p.id === usuario()?.id);
        if (juntar(meu?.jogos)) publicar();
      }
    } catch { /* sem banco: só você */ }
    if (vista === 'ranking') pintarRanking();
    salao?.pintarPlacas();
  }
  const meuHelpy = () => ({ ...Helpy.perfil(), nome: usuario()?.helpy?.nome || '', visual: Helpy.visualAtual(), skin: Helpy.skinAtual() });
  function linhasRanking(jogo) {
    const eu = usuario();
    const lista = ranking
      .filter((p) => p.id !== eu?.id && p.jogos?.mes === placar.mes && (Number(p.jogos?.rec?.[jogo]) || 0) > 0)
      .map((p) => ({ ...p, pts: Math.round(Number(p.jogos.rec[jogo]) || 0), eu: false }));
    if (placar.rec[jogo] > 0 || !lista.length) lista.push({ ...(eu || { nome: 'Você' }), helpy: meuHelpy(), pts: placar.rec[jogo], eu: true });
    lista.sort((a, b) => b.pts - a.pts || (a.eu ? -1 : 1));
    return lista.map((p, i) => ({ ...p, pos: i + 1 }));
  }
  /** O desenho do Helpy de alguém (só entra o que existe nas listas do Vestiário). */
  function desenhoDe(p, humor = 'feliz', quatro = false) {
    const h = p.helpy || {};
    const skin = h.skin || h.visual?.skin;
    return Helpy.avatar(humor, {
      genero: h.genero === 'f' ? 'f' : 'm', cor: h.cor || '', skin: Helpy.SKINS.some((x) => x.id === skin) ? skin : 'padrao', modelo: Helpy.visualValido(h.visual || {}), quatro,
    });
  }
  const avatarDe = (p, cls = '') => `<span class="flip-helpy ${cls}" title="${esc(p.nome || '')}">${desenhoDe(p)}</span>`;
  const nomeHelpy = (p) => esc(String(p.helpy?.nome || '').trim()) || `Helpy BOT <i>· ${esc(primeiro(p.nome))}</i>`;

  /* =========================================================
     A TELA (por cima da mesa)
     ========================================================= */
  let el = null;
  let palco = null;
  let salao = null;
  let vista = 'salao';         // salao | jogo | ranking
  let ficha = '';              // a máquina aberta no salão
  let computador = null;       // o computador aberto: { i, dono, meu, modo, digitos, novo }
  let mesas = [null, null, null, null];   // de quem é cada computador
  let abaRanking = JOGOS[0].id;
  let partida = null;
  let quadro = 0;
  let relogioRanking = null;
  let relogioEscondido = null;

  const identidade = () => { const u = usuario(); return { sid: salao?.sid || '', uid: u?.id || 0, nome: primeiro(u?.nome) || 'Você', perfil: u?.perfil || 'usuario', helpy: meuHelpy() }; };
  /** O nick do Helpy de alguém; na plaquinha do computador, quem ainda não deu um nick aparece com o primeiro nome. */
  const nickDe = (m) => (m.id === usuario()?.id ? usuario()?.helpy?.nome : ranking.find((p) => p.id === m.id)?.helpy?.nome) || primeiro(m.nome);
  const corpoEl = () => el?.querySelector('.flip-corpo');

  function abrir() {
    if (el || document.querySelector('.hloja, .agua-tela')) return;
    try { if (typeof helpy !== 'undefined') helpy.calar(); } catch { /* sem Helpy */ }
    placar = lerPlacar();
    juntar(usuario()?.jogos);
    palco = document.querySelector('.mesa > .centro') || document.querySelector('.mesa > .tampo') || document.querySelector('main') || document.body;
    palco.classList.add('com-fliperama');
    document.activeElement?.blur?.();
    el = document.createElement('div');
    el.className = 'flip';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Ambiente Virtual');
    el.innerHTML = `
      <div class="flip-moldura">
        <header class="flip-topo">
          <button type="button" class="btn key--icon flip-voltar" data-flip="voltar" aria-label="Voltar ao ambiente" title="Voltar ao ambiente">←</button>
          <h2 class="flip-titulo"><span class="flip-placa">${SVG_AMBIENTE}<span class="flip-placa-txt">Ambiente Virtual</span></span></h2>
          <button type="button" class="btn flip-btn-ranking" data-flip="ranking">${icone('trofeu')} Ranking</button>
          <button type="button" class="btn key--red key--icon flip-fechar" data-flip="fechar" aria-label="Fechar o ambiente" title="Fechar (Esc)">${icone('x')}</button>
        </header>
        <div class="flip-corpo"></div>
        <div class="flip-avisos" aria-live="polite"></div>
      </div>`;
    palco.appendChild(el);
    requestAnimationFrame(() => el?.classList.add('aberta'));
    el.addEventListener('click', aoClicar);
    el.addEventListener('keydown', (e) => e.stopPropagation());   // os atalhos da tela de trás não escutam
    document.addEventListener('keydown', aoTeclar, true);
    document.addEventListener('keyup', aoSoltar, true);
    document.addEventListener('visibilitychange', aoSairDaJanela);
    window.addEventListener('blur', aoSairDaJanela);
    salao = window.FlipSalao.criar({
      jogos: JOGOS, artes: ARTES, som: SOM, esc, icone, avatar: avatarDe, desenho: desenhoDe, eu: identidade, toast,
      avisos: () => el?.querySelector('.flip-avisos'),
      ocupado: () => vista === 'jogo',
      contas: carregarContas, mesas: () => mesas, nick: nickDe,
      aoModulo: abrirModulo, aoAgua: abrirAgua,
      aoComputador: abrirComputador, aoMaquina: abrirFicha, aoRanking: () => abrirRanking(), aoDuelo: abrirDuelo,
      aoMudar: () => { if (ficha) pintarFicha(); },
    });
    salao.entrar();
    irSalao();
    relogioRanking = setInterval(carregarRanking, 30000);
    window.Helpy?.som?.('anuncio', { auto: true });
  }

  function fechar() {
    if (!el) return;
    pararPartida();
    salao.sair();
    salao = null; ficha = ''; computador = null;
    clearInterval(relogioRanking);
    document.removeEventListener('keydown', aoTeclar, true);
    document.removeEventListener('keyup', aoSoltar, true);
    document.removeEventListener('visibilitychange', aoSairDaJanela);
    window.removeEventListener('blur', aoSairDaJanela);
    const sai = el;
    const p = palco;
    el = null;
    sai.classList.add('saindo');
    setTimeout(() => { sai.remove(); p?.classList.remove('com-fliperama'); }, 220);
    document.getElementById('botaoFliperama')?.focus();
  }

  /** O X e o Esc: na página do menu (ambiente-virtual.html), sair é ir para a Página inicial. */
  const naPagina = () => document.body.classList.contains('tela-ambiente');
  let indo = false;            // já está trocando de página
  function sair() { if (naPagina()) irPara(Sessao.INICIO); else fechar(); }

  function mostrarVista(v) {
    vista = v;
    el.dataset.vista = v;
    el.querySelector('.flip-voltar').hidden = v === 'salao';
    el.querySelector('.flip-btn-ranking').hidden = v !== 'salao';
  }
  function irSalao() {
    pararPartida();
    ficha = ''; computador = null;
    mostrarVista('salao');
    salao.situacao({ jogo: '', espera: '' });
    salao.montar(corpoEl());
  }
  function toast(html, ico = 'sino') {
    const caixa = el?.querySelector('.flip-avisos');
    if (!caixa) return;
    const n = document.createElement('div');
    n.className = 'flip-toast';
    n.innerHTML = `${icone(ico)} ${html}`;
    caixa.append(n);
    setTimeout(() => n.remove(), 3500);
  }

  // ---------- o computador (PIN de 4 dígitos) ----------
  function abrirComputador(i) {
    const dono = mesas[i];
    if (vista !== 'salao') return;
    if (!dono) { toast('Esse computador ainda não tem dono', 'monitor'); return; }
    computador = { i, dono, meu: dono.id === usuario()?.id, modo: 'entrar', digitos: '', novo: '' };
    pintarComputador();
  }
  function fecharComputador() { computador = null; el?.querySelector('.esc-tela')?.remove(); }
  const TITULO_PIN = { entrar: 'Digite o PIN', novo: 'Novo PIN', confirma: 'Repita o novo PIN' };
  function pintarComputador() {
    const c = computador;
    if (!el || !c) return;
    let caixa = el.querySelector('.esc-tela');
    if (!caixa) { caixa = document.createElement('div'); caixa.className = 'flip-ficha esc-tela'; corpoEl().append(caixa); }
    const pessoa = c.meu ? identidade() : { ...(ranking.find((p) => p.id === c.dono.id) || {}), nome: c.dono.nome };
    caixa.innerHTML = `<div class="esc-pc"><div class="esc-pc-tela">
      <button type="button" class="btn key--red key--icon btn-sm flip-ficha-x" data-flip="fechar-pc" aria-label="Fechar" title="Fechar (Esc)">${icone('x')}</button>
      ${avatarDe(pessoa, 'grande')}<h3>${esc(nickDe(c.dono))}</h3>
      <p class="esc-pin-titulo">${icone('cadeado')} <span>${TITULO_PIN[c.modo]}</span></p>
      <div class="esc-pin" role="status" aria-label="PIN">${[0, 1, 2, 3].map(() => '<i></i>').join('')}</div>
      <div class="esc-teclado">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" class="btn" data-pin="${n}">${n}</button>`).join('')}
        <button type="button" class="btn key--icon" data-pin="limpar" aria-label="Limpar" title="Limpar">${icone('x')}</button><button type="button" class="btn" data-pin="0">0</button>
        ${c.meu ? `<button type="button" class="btn key--icon" data-flip="trocar-pin" aria-label="${c.modo === 'entrar' ? 'Trocar o PIN' : 'Voltar'}" title="${c.modo === 'entrar' ? 'Trocar o PIN' : 'Voltar'}">${c.modo === 'entrar' ? icone('chave') : '←'}</button>` : '<span></span>'}</div>
    </div><span class="esc-pc-pe" aria-hidden="true"></span></div>`;
    pintarDigitos();
  }
  const pintarDigitos = () => el?.querySelectorAll('.esc-pin i').forEach((n, i) => n.classList.toggle('cheio', i < (computador?.digitos.length || 0)));
  function pinErrado(txt) {
    if (!computador) return;
    computador.digitos = '';
    SOM.erro();
    pintarDigitos();
    const t = el.querySelector('.esc-pin-titulo span');
    if (t) t.textContent = txt;
    const p = el.querySelector('.esc-pin');
    p?.classList.remove('errou'); void p?.offsetWidth; p?.classList.add('errou');
  }
  async function digitar(k) {
    const c = computador;
    if (!c || c.ocupado) return;
    if (k === 'limpar') { c.digitos = ''; pintarDigitos(); return; }
    if (k === 'apagar') { c.digitos = c.digitos.slice(0, -1); pintarDigitos(); return; }
    if (c.digitos.length > 3) return;
    c.digitos += k;
    SOM.ponto();
    pintarDigitos();
    if (c.digitos.length < 4) return;
    c.ocupado = true;
    const pin = c.digitos;
    let r = null;
    if (c.modo === 'entrar') r = await API.entrarNoComputador(c.dono.id, pin);
    else if (c.modo === 'confirma' && pin === c.novo) r = await API.trocarPinComputador(pin);
    await new Promise((ok) => setTimeout(ok, 160));   // dá para ver o quarto número
    if (computador !== c) return;
    c.ocupado = false;
    if (c.modo === 'novo') { Object.assign(c, { modo: 'confirma', novo: pin, digitos: '' }); pintarComputador(); return; }
    if (c.modo === 'confirma') {
      if (!r) { Object.assign(c, { modo: 'novo', novo: '', digitos: '' }); pintarComputador(); pinErrado('Não bateu. Novo PIN'); return; }
      if (!r.ok) { pinErrado('Não deu para salvar'); return; }
      Object.assign(c, { modo: 'entrar', novo: '', digitos: '' }); pintarComputador(); toast('PIN trocado', 'check'); return;
    }
    if (!r?.ok) { pinErrado(r?.status === 403 ? 'PIN errado' : 'Computador indisponível'); return; }
    ligarComputador(c);
  }
  /** PIN certo: a tela acende e abre a Página inicial, com os módulos do crachá de quem entrou. */
  function ligarComputador(c) {
    c.ocupado = true;
    SOM.poder();
    el.querySelector('.esc-pc-tela').innerHTML = `<div class="esc-ligando"><img src="assets/logo.png" alt="" /><b>M-Utility</b><i></i></div>`;
    setTimeout(() => {
      if (computador !== c) return;
      irPara(Sessao.INICIO);
    }, 1100);
  }

  // ---------- os móveis que levam para um módulo ----------
  function irPara(pagina) {
    const jaEstou = (location.pathname.split('/').pop() || '') === pagina;
    fechar();
    if (!jaEstou) { indo = true; location.href = pagina; }
  }
  /** Vale o que o crachá vê: a mesma lista do trilho e da Página inicial. */
  function abrirModulo(pagina, nome) {
    const pode = Navegacao.modulos(usuario()).some((g) => g.itens.some((i) => i.href === pagina));
    if (pode) irPara(pagina); else toast(`Seu crachá não tem acesso: ${esc(nome)}`, 'cadeado');
  }
  function abrirAgua() {
    const agua = typeof helpy !== 'undefined' ? helpy.agua : null;
    if (agua?.abrirTela) { fechar(); setTimeout(() => agua.abrirTela(), 260); return; }
    if (agua || Helpy.serio?.()) { toast('O Desafio da Água está desligado no seu crachá', 'gota'); return; }
    indo = true;
    location.href = `${Sessao.INICIO}#agua`;   // esta página não carrega o jogo
  }

  // ---------- a ficha da máquina ----------
  function abrirFicha(id) {
    if (vista !== 'salao') return;
    ficha = id;
    pintarFicha();
  }
  function fecharFicha() {
    ficha = '';
    el?.querySelector('.flip-ficha')?.remove();
    salao.cancelar();
    if (salao.espera()) salao.situacao({ espera: '' });
  }
  function pintarFicha() {
    if (!el || vista !== 'salao' || !ficha) return;
    const j = jogoDe(ficha);
    let caixa = el.querySelector('.flip-ficha');
    if (!caixa) { caixa = document.createElement('div'); caixa.className = 'flip-ficha'; corpoEl().append(caixa); }
    const esperando = salao.espera() === j.id;
    const desafio = salao.desafio();
    const gente = salao.gente().sort((a, b) => (b.espera === j.id) - (a.espera === j.id));
    const linha = (p) => {
      const chamado = desafio?.sid === p.sid;
      const jogando = p.jogo && jogoDe(p.jogo).nome;
      return `<li class="${p.espera === j.id ? 'quer' : ''}">${avatarDe(p)}<span><b>${esc(salao.nomeDe(p))}</b>${jogando ? `<small>${icone('play')} ${esc(jogando)}</small>` : p.espera === j.id ? `<small class="quer">${icone('relogio')} Quer jogar</small>` : ''}</span>
        ${chamado ? `<button type="button" class="btn btn-sm" data-flip="cancelar">${icone('relogio')} Chamando…</button>` : `<button type="button" class="btn btn-sm btn-primary" data-flip-desafiar="${esc(p.sid)}" ${p.jogo ? 'disabled' : ''}>${icone('raio')} Desafiar</button>`}</li>`;
    };
    caixa.innerHTML = `<div class="flip-ficha-caixa ${esperando ? 'larga' : ''}" style="--jc:${j.cor}">
      <button type="button" class="btn key--red key--icon btn-sm flip-ficha-x" data-flip="fechar-ficha" aria-label="Fechar" title="Fechar (Esc)">${icone('x')}</button>
      <div class="flip-thumb"><svg viewBox="0 0 120 80" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${ARTES[j.id]}</svg></div>
      <h3>${esc(j.nome)}</h3>
      <div class="flip-ficha-info"><div class="flip-teclas">${j.teclas.map((t) => `<kbd>${t}</kbd>`).join('')}</div>
        <div class="flip-rec">${icone('trofeu')} <b>${num(placar.rec[j.id])}</b><small>${j.unidade}</small></div></div>
      ${esperando ? `<div class="flip-rivais"><h4>${icone('equipe')} No ambiente agora</h4>${gente.length ? `<ul>${gente.map(linha).join('')}</ul>` : `<p>${icone('relogio')} Esperando alguém entrar…</p>`}</div>` : ''}
      <div class="flip-ficha-acoes">
        ${esperando ? `<button type="button" class="btn" data-flip="parar-espera">← Voltar</button>` : `
        <button type="button" class="btn btn-primary" data-flip="solo">${icone(j.cpu ? 'robo' : 'play')} ${esc(j.solo)}</button>
        ${j.duelo ? `<button type="button" class="btn btn-primary" data-flip="esperar">${icone('equipe')} Contra jogador</button>` : ''}`}
        <button type="button" class="btn key--icon" data-flip="ranking" aria-label="Ranking do jogo" title="Ranking">${icone('trofeu')}</button>
      </div></div>`;
  }

  // ---------- ranking ----------
  function abrirRanking(id) {
    abaRanking = id || abaRanking;
    pararPartida();
    if (vista === 'salao') { fecharFicha(); fecharComputador(); salao.desmontar(); }
    mostrarVista('ranking');
    salao.situacao({ jogo: '', espera: '' });
    pintarRanking();
    carregarRanking();
  }
  function pintarRanking() {
    if (!el) return;
    const j = jogoDe(abaRanking);
    const linhas = linhasRanking(j.id);
    const minha = linhas.find((p) => p.eu);
    const topo = Math.max(1, linhas[0]?.pts || 1);
    const podio = [1, 0, 2].filter((i) => linhas[i]).map((i) => {
      const p = linhas[i];
      return `<div class="flip-pod p${i + 1} ${p.eu ? 'eu' : ''}">
        ${i === 0 ? `<span class="flip-coroa">${icone('coroa')}</span>` : ''}${avatarDe(p, 'grande')}
        <b>${nomeHelpy(p)}</b><small>${num(p.pts)} ${j.unidade}</small>
        <div class="flip-degrau">${i + 1}º</div></div>`;
    }).join('');
    const lista = linhas.slice(0, 10);
    if (minha && minha.pos > 10) lista.push(minha);
    const nota = !rankingCarregado ? 'Carregando o placar do setor…'
      : !minha || !minha.pts ? 'Você ainda não jogou esse mês.'
        : minha.pos === 1 ? 'Você está em <b>1º lugar</b>!'
          : `Você está em <b>${minha.pos}º lugar</b>. Faltam <b>${num(linhas[minha.pos - 2].pts - minha.pts + 1)}</b> para passar ${nomeHelpy(linhas[minha.pos - 2])}.`;
    corpoEl().innerHTML = `
      <nav class="flip-abas" role="tablist">${JOGOS.map((x) => `
        <button type="button" class="btn btn-sm flip-aba ${x.id === j.id ? 'ativo btn-primary' : ''}" role="tab" aria-selected="${x.id === j.id}" data-flip-aba="${x.id}" style="--jc:${x.cor}">${x.nome}</button>`).join('')}
      </nav>
      <div class="flip-rank-corpo">
        <div class="flip-podio-card"><div class="flip-podio">${podio}</div><p class="flip-nota">${nota}</p>
          <p class="flip-sempre">${icone('estrela')} Seu recorde de sempre: <b>${num(placar.sempre[j.id])}</b> ${j.unidade}</p></div>
        <ol class="flip-rank">${lista.map((p) => `
          <li class="flip-linha ${p.eu ? 'eu' : ''} ${p.pos <= 3 ? `top${p.pos}` : ''}">
            <span class="flip-pos">${p.pos === 1 ? icone('coroa') : p.pos}</span>${avatarDe(p)}
            <span class="flip-rnome-box"><span class="flip-rnome">${nomeHelpy(p)}${p.eu ? '<em>VOCÊ</em>' : ''}</span><span class="flip-rbarra"><i style="width:${((p.pts / topo) * 100).toFixed(1)}%"></i></span></span>
            <span class="flip-rpts">${num(p.pts)}<small>${j.unidade}</small></span>
          </li>`).join('')}</ol>
      </div>`;
  }

  /* =========================================================
     A PARTIDA
     ========================================================= */
  /** Um Helpy dentro do jogo: o desenho dele fica por cima do canvas e acompanha a escala. */
  function criarAtor(tela, quem, extra = '') {
    const caixa = document.createElement('div');
    caixa.className = 'flip-heroi';
    caixa.innerHTML = `<div class="flip-heroi-in">${desenhoDe(quem, 'feliz', true)}${extra}</div>`;
    tela.querySelector('.flip-aviso').before(caixa);
    const av = caixa.querySelector('.helpy-avatar');
    const o = { x: W / 2, y: H - 10, tam: 120, inclina: 0, pula: 0, achata: 1, tremer: 0, humor: 'feliz', volta: 0, vista: 'frente', anda: false, agacha: false };
    return {
      mudar(n) {
        if (n.humor && n.humor !== o.humor) { av.classList.remove(...Helpy.HUMORES); av.classList.add(n.humor); o.humor = n.humor; o.volta = n.humor === 'feliz' ? 0 : 0.9; }
        if (n.vista && n.vista !== o.vista) { o.vista = n.vista; av.dataset.vista = n.vista; }
        if (n.anda !== undefined && n.anda !== o.anda) { o.anda = n.anda; av.classList.toggle('anda', n.anda); }
        if (n.agacha !== undefined && n.agacha !== o.agacha) { o.agacha = n.agacha; av.classList.toggle('agacha', n.agacha); }
        if (n.gira) { const d = caixa.firstElementChild; d.classList.remove('gira'); void d.offsetWidth; d.classList.add('gira'); }
        if (n.toca) { const g = caixa.querySelector('.flip-guitarra'); if (g) { g.classList.remove('toca'); void g.getBoundingClientRect(); g.classList.add('toca'); } }
        if (n.tremer) o.tremer = 0.4;
        ['x', 'y', 'tam', 'inclina', 'pula', 'achata'].forEach((k) => { if (n[k] !== undefined) o[k] = n[k]; });
      },
      passo(dt) { if (o.tremer > 0) o.tremer -= dt; if (o.volta > 0) { o.volta -= dt; if (o.volta <= 0) this.mudar({ humor: 'feliz' }); } },
      posicionar(r, t) {
        const e = r.width / W;
        const tam = o.tam * e;
        const treme = o.tremer > 0 ? Math.sin(performance.now() / 22) * 4 * e : 0;
        caixa.style.width = `${tam}px`;
        caixa.style.height = `${tam}px`;
        caixa.style.transform = `translate(${r.left - t.left + o.x * e - tam / 2 + treme}px, ${r.top - t.top + (o.y - o.pula) * e - tam}px) rotate(${o.inclina}deg) scale(${(2 - o.achata) ** 0.5}, ${o.achata})`;
      },
    };
  }
  /** O Helpy da CPU: um visual sorteado, diferente do meu. */
  function helpyDaCpu() {
    const minha = Helpy.skinAtual();
    return { nome: 'CPU', helpy: { nome: 'CPU', skin: escolhe(Helpy.SKINS.filter((s) => s.id !== minha)).id, genero: 'm', visual: {} } };
  }

  /** Monta a tela do jogo. duelo: null (sozinho) ou o duelo aberto. */
  function montarPartida(id, duelo = null) {
    pararPartida(true);
    if (vista === 'salao') salao.desmontar();
    ficha = ''; computador = null;
    mostrarVista('jogo');
    salao.situacao({ jogo: id, espera: '' });
    const j = jogoDe(id);
    const corpo = corpoEl();
    const rival = duelo ? duelo.rival : j.cpu ? helpyDaCpu() : null;
    corpo.innerHTML = `
      <div class="flip-jogo" style="--jc:${j.cor}">
        <div class="flip-hud">
          <span class="flip-hud-nome">${j.nome}</span>
          ${duelo ? `<span class="flip-hud-vs"><b>Você</b> ${icone('raio')} <b>${esc(salao.nomeDe(rival))}</b></span>` : ''}
          <span class="flip-hud-extra" hidden>${icone('pacote')} <b>0</b></span>
          ${duelo ? '' : `<span class="flip-hud-rec">${icone('trofeu')} <b>${num(placar.rec[id])}</b></span>`}
          <span class="flip-hud-pts"><b>0</b><small>${j.unidade}</small></span>
        </div>
        <div class="flip-tela"><canvas class="flip-canvas" width="${W}" height="${H}"></canvas><div class="flip-aviso"></div></div>
      </div>`;
    const tela = corpo.querySelector('.flip-tela');
    const canvas = tela.querySelector('canvas');
    const aviso = tela.querySelector('.flip-aviso');
    const elPts = corpo.querySelector('.flip-hud-pts b');
    const elExtra = corpo.querySelector('.flip-hud-extra');
    if (id === 'subida') elExtra.innerHTML = '<i class="flip-mc">MC</i> <b>0</b>';
    const mic = id === 'ritmo' ? SVG_MICROFONE : id === 'guitarra' ? SVG_GUITARRA : '';
    const heroi = criarAtor(tela, identidade(), mic);
    const outro = rival ? criarAtor(tela, rival, mic) : null;
    let pts = -1;
    const minha = { id, duelo, estado: 'pronto', canvas, tela, aviso, atores: [heroi, outro].filter(Boolean), ultimo: 0, c: canvas.getContext('2d') };
    const daVez = (fn) => (...a) => { if (partida === minha) fn(...a); };
    minha.api = {
      pontos(n) { if (n !== pts) { pts = n; elPts.textContent = num(n); } },
      extra(n) { elExtra.hidden = false; elExtra.querySelector('b').textContent = num(n); },
      heroi: (o) => heroi.mudar(o),
      rival: (o) => outro?.mudar(o),
      fim: daVez((pontos) => terminar(pontos)),
      caiu: daVez((t) => euCai(t)),
      duelo: duelo ? { semente: duelo.semente, enviar: daVez((d) => mandar({ t: 'j', d })) } : null,
    };
    partida = minha;
    minha.jogo = FABRICAS[id](minha.api);
    minha.jogo.iniciar();
    desenharQuadro();
    canvas.addEventListener('pointerdown', (e) => {
      if (partida?.estado !== 'jogando') return;
      const r = canvas.getBoundingClientRect();
      partida.jogo.clique?.(((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H);
    });
    minha.tamanho = new ResizeObserver(() => posicionar());
    minha.tamanho.observe(tela);
  }
  function abrirSolo(id) {
    if (jogoDe(id).palavras) { abrirPalavras(id); return; }
    montarPartida(id);
    mostrarAviso('pronto');
  }

  /** Termo e Conexo: a tela é do js/fliperama-palavras.js (sem canvas); aqui ficam o placar e as teclas. */
  function abrirPalavras(id) {
    pararPartida();
    if (vista === 'salao') salao.desmontar();
    ficha = ''; computador = null;
    mostrarVista('jogo');
    salao.situacao({ jogo: id, espera: '' });
    const j = jogoDe(id);
    const corpo = corpoEl();
    corpo.innerHTML = `
      <div class="flip-jogo pal" style="--jc:${j.cor}">
        <div class="flip-hud">
          <span class="flip-hud-nome">${j.nome}</span>
          <span class="flip-hud-extra" hidden></span>
          <span class="flip-hud-rec" title="Vitórias do mês">${icone('trofeu')} <b>${num(placar.rec[id])}</b><small>${j.unidade}</small></span>
        </div>
        <div class="flip-tela pal-tela"></div>
      </div>`;
    const extra = corpo.querySelector('.flip-hud-extra');
    const minha = { id, palavras: true, estado: 'jogando' };
    partida = minha;
    minha.jogo = window.FlipPalavras.criar(id, corpo.querySelector('.pal-tela'), {
      eu: identidade(), desenho: desenhoDe, icone, esc, som: SOM,
      nick: String(usuario()?.helpy?.nome || '').trim() || 'Helpy BOT',
      hud: (html) => { extra.innerHTML = html; extra.hidden = !html; },
      salvou: () => publicar(),
      venceu: (ganhou) => venceuPalavras(id, ganhou),
      reabrir: () => { if (partida === minha) abrirPalavras(id); },
    });
  }
  /** Acabou um Termo ou um Conexo: cada vitória conta 1 no ranking do mês. */
  function venceuPalavras(id, ganhou) {
    if (placar.mes !== mesAtual()) placar = lerPlacar();
    window.HelpyHumor?.mudar(ganhou ? 8 : 4, 'jogo');
    if (ganhou) { placar.rec[id] += 1; placar.sempre[id] += 1; guardar(); }
    publicar();
    const b = el?.querySelector('.pal .flip-hud-rec b');
    if (b) b.textContent = num(placar.rec[id]);
  }

  function posicionar() {
    if (!partida) return;
    const r = partida.canvas.getBoundingClientRect();
    const t = partida.tela.getBoundingClientRect();
    partida.atores.forEach((a) => a.posicionar(r, t));
  }
  function desenharQuadro() {
    if (!partida) return;
    partida.c.save();
    partida.jogo.desenhar(partida.c);
    partida.c.restore();
    posicionar();
  }

  function mostrarAviso(tipo, x = {}) {
    if (!partida) return;
    const j = jogoDe(partida.id);
    const a = partida.aviso;
    a.hidden = false;
    a.dataset.tipo = tipo;
    const versus = () => `<div class="flip-versus">${avatarDe(identidade(), 'grande')}<b>VS</b>${avatarDe(partida.duelo.rival, 'grande')}</div>`;
    const caixa = (miolo, cls = '') => { a.innerHTML = `<div class="flip-aviso-caixa ${cls}">${miolo}</div>`; };
    const botao = (acao, ico, txt, cls = '') => `<button type="button" class="btn ${cls}" data-flip="${acao}">${icone(ico)} ${txt}</button>`;
    if (tipo === 'pronto') caixa(`<h3>${j.nome}</h3><div class="flip-teclas grande">${j.teclas.map((t) => `<kbd>${t}</kbd>`).join('')}</div>${botao('comecar', 'play', 'Jogar', 'btn-primary')}`);
    else if (tipo === 'pausa') caixa(`<h3>${icone('pausa')} Pausado</h3>${botao('continuar', 'play', 'Continuar', 'btn-primary')}`);
    else if (tipo === 'conectando') caixa(`${versus()}<p class="flip-espera">Conectando com ${esc(salao.nomeDe(partida.duelo.rival))}…</p>`);
    else if (tipo === 'contagem') a.innerHTML = `<b class="flip-contagem">${x.n}</b>`;
    else if (tipo === 'desistir') caixa(`<h3>Sair do duelo?</h3><div class="flip-aviso-acoes">${botao('continuar-duelo', 'play', 'Continuar', 'btn-primary')}${botao('voltar', 'x', 'Sair', 'key--red')}</div>`);
    else if (tipo === 'fim') {
      caixa(`${x.recorde ? `<span class="flip-selo">${icone('trofeu')} Novo recorde!</span>` : '<h3>Fim de jogo</h3>'}
        <div class="flip-final"><b>${num(x.pontos)}</b><small>${j.unidade}</small></div>
        <div class="flip-final-rec">${icone('trofeu')} Recorde do mês: <b>${num(placar.rec[partida.id])}</b></div>
        <div class="flip-aviso-acoes">${botao('comecar', 'atualizar', 'Jogar de novo', 'btn-primary')}${botao('ranking', 'trofeu', 'Ranking')}${botao('voltar', 'entrada', 'Ambiente')}</div>`);
    } else if (tipo === 'fim-duelo') {
      const titulo = { ganhou: `<span class="flip-selo">${icone('trofeu')} Você venceu!</span>`, perdeu: '<h3>Não foi dessa vez</h3>', empate: '<h3>Empate!</h3>', saiu: `<span class="flip-selo">${icone('trofeu')} Você venceu!</span>`, falhou: '<h3>Não conectou</h3>' }[x.res];
      const nome = esc(salao.nomeDe(partida.duelo.rival));
      const nota = x.res === 'saiu' ? `${nome} saiu do duelo` : x.res === 'falhou' ? `${nome} não respondeu` : '';
      caixa(`${titulo}${versus()}${nota ? `<p class="flip-espera">${nota}</p>` : ''}
        <div class="flip-aviso-acoes">${nota ? '' : botao('revanche', 'atualizar', 'Revanche', 'btn-primary')}${botao('voltar', 'entrada', 'Ambiente')}</div>`);
    }
    a.querySelector('.btn-primary')?.focus({ preventScroll: true });
  }

  // ---------- o laço ----------
  function comecar() {
    if (!partida) return;
    if (partida.estado !== 'pronto') montarPartida(partida.id, partida.duelo);
    partida.aviso.hidden = true;
    partida.estado = 'jogando';
    partida.ultimo = performance.now();
    cancelAnimationFrame(quadro);
    quadro = requestAnimationFrame(laco);
    if (partida.duelo) {   // janela escondida não para o duelo (o navegador congela a animação)
      clearInterval(relogioEscondido);
      relogioEscondido = setInterval(() => { if (document.hidden) avancar(performance.now()); }, 500);
    }
  }
  function avancar(agora) {
    if (partida?.estado !== 'jogando') return;
    let falta = Math.max(0, (agora - partida.ultimo) / 1000);
    partida.ultimo = agora;
    // sozinho, um engasgo do computador não faz o jogo pular; no duelo, o tempo é o mesmo para os dois
    falta = Math.min(falta, partida.duelo ? 5 : 0.05);
    const p = partida;
    while (falta > 0.0001 && partida === p && p.estado === 'jogando') {
      const dt = Math.min(falta, 0.034);
      falta -= dt;
      p.jogo.passo(dt);
      p.atores.forEach((a) => a.passo(dt));
    }
  }
  function laco(agora) {
    if (partida?.estado !== 'jogando') return;
    avancar(agora);
    desenharQuadro();
    if (partida?.estado === 'jogando') quadro = requestAnimationFrame(laco);
  }
  function pausar() {
    if (partida?.estado !== 'jogando' || partida.duelo || partida.palavras) return;
    partida.estado = 'pausa';
    partida.jogo.soltarTudo?.();
    cancelAnimationFrame(quadro);
    mostrarAviso('pausa');
  }
  function continuar() {
    if (partida?.estado !== 'pausa') return;
    partida.aviso.hidden = true;
    partida.estado = 'jogando';
    partida.ultimo = performance.now();
    quadro = requestAnimationFrame(laco);
  }
  /** fica: continua no mesmo duelo (revanche). */
  function pararPartida(fica = false) {
    partida?.jogo?.parar?.();
    cancelAnimationFrame(quadro);
    clearInterval(relogioEscondido);
    partida?.tamanho?.disconnect();
    partida = null;
    if (!fica) fecharDuelo();
  }

  /** O fim de um jogo sozinho: recorde, ranking e o Helpy comentando. */
  function terminar(pontos) {
    if (partida.estado === 'fim') return;
    partida.estado = 'fim';
    cancelAnimationFrame(quadro);
    desenharQuadro();
    const { id } = partida;
    const j = jogoDe(id);
    const recorde = pontos > placar.rec[id] && pontos > 0;
    window.HelpyHumor?.mudar(recorde ? 8 : 4, 'jogo');   // jogar deixa o Helpy feliz
    if (recorde) placar.rec[id] = pontos;
    if (pontos > placar.sempre[id]) placar.sempre[id] = pontos;
    guardar();
    if (recorde) { publicar(); window.Helpy?.som?.('celebracao', { auto: true }); } else SOM.fim();
    partida.api.heroi({ humor: recorde ? 'comemorando' : 'triste' });
    mostrarAviso('fim', { pontos, recorde });
    const n = `<strong>${num(pontos)}</strong> ${j.unidade}`;
    if (recorde) {
      falar(escolhe([
        `Uhuul! 🎉 Novo recorde no <strong>${j.nome}</strong>: ${n}! 🏆`,
        `Olha isso!! 🤩 ${n} no <strong>${j.nome}</strong>, recorde do mês! 🏆`,
        `Tô orgulhoso demais 🥹 Recorde novo no <strong>${j.nome}</strong>: ${n}! 🎮`,
      ]), { humor: 'comemorando' });
    } else if (Math.random() < 0.3) {
      falar(escolhe(['Quase! 😅 Bora mais uma? 🎮', 'Eita, essa foi por pouco 🙈 Mais uma rodada?', `Tá pegando o jeito! 😎 Seu recorde é ${num(placar.rec[id])}, dá pra passar!`]), { humor: 'piscando' });
    }
  }

  /* =========================================================
     OS DUELOS (ao vivo)
     Os dois se cumprimentam ("pronto") até um ver o outro; aí contam 3, 2, 1 e jogam.
     Quem cai avisa, com o tempo da partida: se o outro ainda está de pé, ele ganhou.
     ========================================================= */
  let duelo = null;
  const semente = (txt) => { let h = 2166136261; for (let i = 0; i < txt.length; i++) h = Math.imul(h ^ txt.charCodeAt(i), 16777619); return h >>> 0; };
  const mandar = (d) => duelo?.sala?.enviar({ ...d, r: duelo.rodada, de: salao.sid });

  function abrirDuelo({ mid, jogo, rival }) {
    pararPartida();
    el.querySelector('.flip-convite')?.remove();
    duelo = { mid, jogo, rival: { ...rival }, rodada: 0, aberto: performance.now(), visto: performance.now() };
    const este = duelo;
    duelo.sala = window.Nuvem?.sala?.(`mutility-flip-${mid}`, {
      chave: salao.sid,
      aoReceber: (d) => { if (duelo === este) aoReceber(d); },
      aoPresenca() { /* aqui bastam os avisos */ },
      aoEstado() { /* o "pronto" já mostra se conectou */ },
    });
    duelo.tique = setInterval(tique, 600);
    novaRodada();
  }
  function novaRodada() {
    Object.assign(duelo, { semente: semente(`${duelo.mid}:${duelo.rodada}`), vi: false, meViu: false, meuFim: null, fimDele: null, querMais: false, elaQuer: false, aberto: performance.now() });
    montarPartida(duelo.jogo, duelo);
    partida.estado = 'conectando';
    mostrarAviso('conectando');
    mandar({ t: 'pronto', v: 0 });
  }
  function fecharDuelo() {
    if (!duelo) return;
    mandar({ t: 'tchau' });
    clearInterval(duelo.tique);
    const { sala } = duelo;
    duelo = null;
    setTimeout(() => sala?.sair(), 250);
  }
  function tique() {
    if (!duelo || !partida) return;
    const agora = performance.now();
    if (partida.estado === 'conectando') {
      mandar({ t: 'pronto', v: duelo.vi ? 1 : 0 });
      if (agora - duelo.aberto > 15000) acabarDuelo('falhou');
      return;
    }
    duelo.vez = (duelo.vez || 0) + 1;
    if (duelo.vez % 4 === 0) mandar({ t: 'vivo' });
    if (['jogando', 'contagem'].includes(partida.estado) && agora - duelo.visto > 9000) acabarDuelo('saiu');
  }
  function aoReceber(d) {
    if (d.de !== duelo.rival.sid || !partida) return;
    duelo.visto = performance.now();
    if (d.t === 'tchau') {
      if (partida.estado !== 'fim') acabarDuelo('saiu');
      else { duelo.foi = true; partida.aviso.querySelector('[data-flip="revanche"]')?.remove(); }
      return;
    }
    if (d.r !== duelo.rodada) return;
    if (d.t === 'mais') { duelo.elaQuer = true; revanche(false); return; }   // pode chegar antes de o resultado aparecer aqui
    if (d.t === 'venci') { if (partida.estado === 'jogando' && duelo.meuFim !== null) acabarDuelo('perdeu'); return; }
    if (d.t === 'pronto') {
      duelo.vi = true;
      if (d.v) duelo.meViu = true;
      if (!d.v || partida.estado === 'conectando') mandar({ t: 'pronto', v: 1 });
      if (partida.estado === 'conectando' && duelo.meViu) contagem();
    } else if (d.t === 'j' && d.d && typeof d.d === 'object') partida.jogo.receber?.(d.d);
    else if (d.t === 'caiu' && Number.isFinite(d.s)) {
      duelo.fimDele = d.s;
      if (['jogando', 'contagem'].includes(partida.estado)) decidir();
    }
  }
  function contagem() {
    const p = partida;
    p.estado = 'contagem';
    if (p.id === 'ritmo') { p.estado = 'pronto'; comecar(); return; }   // a música já tem a contagem dela
    let n = 3;
    const bate = () => {
      if (partida !== p || p.estado !== 'contagem') return;
      if (!n) { p.estado = 'pronto'; SOM.conta(true); comecar(); return; }
      mostrarAviso('contagem', { n }); SOM.conta(false); n -= 1;
      setTimeout(bate, 700);
    };
    bate();
  }
  function euCai(t) {
    if (!duelo || duelo.meuFim !== null) return;
    duelo.meuFim = t;
    const r = duelo.rodada;
    mandar({ t: 'caiu', s: Math.round(t * 1000) / 1000 });
    // espera um pouco: ele pode ter caído antes, com o aviso ainda no caminho
    setTimeout(() => { if (duelo?.rodada === r && partida?.estado === 'jogando') decidir(); }, 1000);
  }
  function decidir() {
    const { meuFim: a, fimDele: b } = duelo;
    if (a === null) { mandar({ t: 'venci' }); acabarDuelo('ganhou'); }
    else if (b === null) acabarDuelo('perdeu');
    else acabarDuelo(Math.abs(a - b) < 0.02 ? 'empate' : a > b ? 'ganhou' : 'perdeu');
  }
  function acabarDuelo(res) {
    if (!partida || partida.estado === 'fim') return;
    partida.estado = 'fim';
    cancelAnimationFrame(quadro);
    clearInterval(relogioEscondido);
    desenharQuadro();
    const ganhei = res === 'ganhou' || res === 'saiu';
    partida.api.heroi({ humor: ganhei ? 'comemorando' : 'triste' });
    partida.api.rival({ humor: ganhei ? 'triste' : 'comemorando' });
    if (ganhei) window.Helpy?.som?.('celebracao', { auto: true }); else SOM.fim();
    mostrarAviso('fim-duelo', { res });
    if (duelo.elaQuer) revanche(false);
    const nome = `<strong>${esc(salao.nomeDe(duelo.rival))}</strong>`;
    if (res === 'ganhou') falar(escolhe([`Ganhamos de ${nome}! 🏆🎉`, `Que duelo! 🔥 ${nome} vai querer revanche 😎`]), { humor: 'comemorando' });
    else if (res === 'perdeu') falar(escolhe([`${nome} levou essa 😅 Pede revanche!`, `Quase! 🙈 Na próxima a gente ganha de ${nome} 💪`]), { humor: 'piscando' });
  }
  function revanche(minhaVez = true) {
    if (!duelo || partida?.estado !== 'fim' || duelo.foi) return;
    if (minhaVez && !duelo.querMais) { duelo.querMais = true; mandar({ t: 'mais' }); }
    if (duelo.querMais && duelo.elaQuer) { duelo.rodada += 1; novaRodada(); return; }
    const b = partida.aviso.querySelector('[data-flip="revanche"]');
    if (b) { b.innerHTML = duelo.querMais ? `${icone('relogio')} Esperando…` : `${icone('atualizar')} Aceitar revanche`; b.disabled = duelo.querMais; }
  }

  // ---------- cliques e teclas ----------
  const ACOES = {
    fechar: () => sair(), comecar, continuar, revanche: () => revanche(),
    voltar: () => { if (!partida?.palavras || !partida.jogo.voltar()) irSalao(); },
    ranking: () => abrirRanking(partida?.id || ficha || abaRanking),
    'fechar-ficha': () => fecharFicha(),
    'fechar-pc': () => fecharComputador(),
    'trocar-pin': () => { if (computador && !computador.ocupado) { Object.assign(computador, { modo: computador.modo === 'entrar' ? 'novo' : 'entrar', novo: '', digitos: '' }); pintarComputador(); } },
    solo: () => abrirSolo(ficha),
    esperar: () => { salao.situacao({ espera: ficha }); pintarFicha(); },
    'parar-espera': () => { salao.cancelar(); salao.situacao({ espera: '' }); pintarFicha(); },
    cancelar: () => salao.cancelar(),
    'continuar-duelo': () => { if (partida?.aviso.dataset.tipo === 'desistir') partida.aviso.hidden = true; document.activeElement?.blur?.(); },
  };
  function aoClicar(e) {
    const b = e.target.closest('button');
    if (!b || !el || b.disabled) return;
    if (b.dataset.flip) ACOES[b.dataset.flip]?.();
    else if (b.dataset.flipDesafiar) salao.desafiar(b.dataset.flipDesafiar, ficha);
    else if (b.dataset.pin) { digitar(b.dataset.pin); b.blur(); }
    else if (b.dataset.flipAba) { abaRanking = b.dataset.flipAba; pintarRanking(); }
  }
  const TECLAS_DO_JOGO = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyA', 'KeyS', 'KeyD', 'KeyW', 'Enter']);
  const digitando = (e) => !!e.target.closest?.('input, textarea, select, [contenteditable]');
  function aoTeclar(e) {
    if (!el) return;
    if (digitando(e)) {
      if (e.key === 'Escape' && el.contains(e.target)) { e.preventDefault(); e.stopPropagation(); e.target.blur(); }
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const engolir = () => { e.preventDefault(); e.stopPropagation(); };
    if (e.key === 'Escape') {
      engolir();
      if (computador) fecharComputador();
      else if (ficha) fecharFicha();
      else if (partida?.palavras) { if (!partida.jogo.voltar()) irSalao(); }
      else if (partida?.duelo && partida.estado === 'jogando') { if (partida.aviso.hidden) mostrarAviso('desistir'); else ACOES['continuar-duelo'](); }
      else if (partida?.estado === 'jogando') pausar();
      else if (vista !== 'salao') irSalao();
      else if (!salao.fecharPainel()) sair();
      return;
    }
    if (vista === 'salao' && computador) {
      if (/^\d$/.test(e.key)) { engolir(); if (!e.repeat) digitar(e.key); } else if (e.key === 'Backspace') { engolir(); digitar('apagar'); }
      return;
    }
    if (vista === 'salao') { if (!ficha && salao.tecla(e, false)) engolir(); return; }
    if (!partida) return;
    if (partida.palavras) { if (partida.jogo.tecla(e)) engolir(); return; }
    if (partida.estado === 'jogando') {
      if (e.code === 'KeyP') { pausar(); return; }
      if (TECLAS_DO_JOGO.has(e.code)) { engolir(); if (!e.repeat) partida.jogo.tecla(e.code, false); }
      return;
    }
    if (e.repeat || (e.code !== 'Space' && e.code !== 'Enter')) return;
    if (!partida.duelo && (partida.estado === 'pronto' || (partida.estado === 'fim' && performance.now() - partida.ultimo > 700))) { engolir(); comecar(); }
    else if (partida.estado === 'pausa') { engolir(); continuar(); }
    else if (['conectando', 'contagem'].includes(partida.estado)) engolir();
  }
  function aoSoltar(e) {
    if (!el) return;
    if (vista === 'salao') { salao.tecla(e, true); return; }
    if (partida?.palavras) return;
    if (partida?.estado === 'jogando' && TECLAS_DO_JOGO.has(e.code)) { e.preventDefault(); partida.jogo.tecla(e.code, true); }
  }
  function aoSairDaJanela() {
    if (!document.hidden && document.hasFocus()) return;
    salao?.parar();
    partida?.jogo.soltarTudo?.();
    pausar();
  }

  return { abrir, fechar, sair, JOGOS, aberto: () => !!el, indo: () => indo };
})();

window.Fliperama = Fliperama;
