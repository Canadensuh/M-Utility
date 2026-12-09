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
    };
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

  /** Expressões do rosto (classe no .helpy-avatar). */
  static HUMORES = ['feliz', 'pensando', 'comemorando', 'acenando', 'alerta', 'surpreso', 'piscando', 'desconfiado', 'faminto', 'triste', 'sonolento', 'dormindo', 'apaixonado'];

  /**
   * SKINS (estilos) do Helpy, escolhidas nas configurações da mesinha.
   * Cada uma liga um grupo de acessórios do SVG (classe skin-<id> no avatar).
   * reacao: o que ele fala ao trocar.
   */
  static SKINS = [
    { id: 'padrao', nome: 'Clássico', reacao: 'De volta ao clássico 😎 Nada como o bom e velho Helpy!' },
    { id: 'natal', nome: 'Natal', reacao: 'Ho ho ho! 🎅 Gorro no lugar, já tô no clima de Natal!' },
    { id: 'terno', nome: 'Terno', reacao: 'Chique, né? 🤵 De terno e gravatinha pra reunião importante 😎' },
    { id: 'verao', nome: 'Verão', reacao: 'Óculos escuros no visor e bora pra praia! 🏖️☀️' },
    { id: 'junino', nome: 'São João', reacao: 'Arraiá! 🌽🤠 Bora dançar quadrilha no setor?' },
    { id: 'copa', nome: 'Copa', reacao: 'É hexa! ⚽💚💛 Vestido pra torcer!' },
    { id: 'total', nome: 'Total Express', reacao: 'Uniforme da Total Express no corpo! 🚚📦 Bora entregar tudo no prazo!' },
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
   * Crachás "sérios" (SUPORTE, CROSS ETR, MANU S.S e qualquer um na tela do Crossdocking):
   * sem mini jogo; no lugar do Desafio da Água, o Helpy só lembra de beber água de vez em quando.
   */
  static serio() {
    const u = window.Sessao?.usuario?.();
    return !!u && (u.perfil === 'suporte' || !!window.Sessao?.soCross?.(u) || /^manoelass@/i.test(String(u.email || ''))
      || document.body?.classList.contains('tela-cross'));
  }
  static skinAtual() {
    const valida = (id) => (Helpy.SKINS.some((s) => s.id === id) ? id : '');
    let id = '';
    try {
      id = valida(localStorage.getItem(Helpy.chaveSkin()));
      // a escolha de antes (uma só para o computador inteiro) continua valendo para quem não começa de uniforme
      if (!id && Helpy.skinPadrao() === 'padrao') id = valida(localStorage.getItem(Helpy.CHAVE_SKIN));
    } catch { /* sem storage */ }
    return id || Helpy.skinPadrao();
  }
  /** Troca a skin de todos os Helpys da página (e guarda a escolha). */
  static usarSkin(id, { salvar = true } = {}) {
    // salvar: false = só mostra (o cabide usa como prévia enquanto a pessoa escolhe)
    if (salvar) { try { localStorage.setItem(Helpy.chaveSkin(), id); } catch { /* */ } }
    // a salinha do Helpy também se enfeita (sala-natal, sala-verao…)
    document.querySelectorAll('.escritorio').forEach((sala) => {
      sala.classList.remove(...Helpy.SKINS.map((s) => `sala-${s.id}`));
      sala.classList.add(`sala-${id}`);
    });
    // as miniaturas do painel de configurações ficam cada uma com a sua
    [...document.querySelectorAll('.helpy-avatar')].filter((av) => !av.closest('.config-skin, .skin-mini')).forEach((av) => {
      av.classList.remove(...Helpy.SKINS.map((s) => `skin-${s.id}`));
      av.classList.add(`skin-${id}`);
    });
  }

  /** SVG do robô. Humores via classe no wrapper: veja Helpy.HUMORES. */
  static avatar(classe = '', { genero = Helpy.perfil().genero, cor = Helpy.perfil().cor, skin = Helpy.skinAtual() } = {}) {
    // a classe skin-x fica por último (as miniaturas trocam ela)
    // cada Helpy tem o seu degradê (id único): assim cada um pode ter uma cor
    Helpy._nAvatar = (Helpy._nAvatar || 0) + 1;
    const grad = `helpyCabeca${Helpy._nAvatar}`;
    return `
      <div class="helpy-avatar ${classe} genero-${genero === 'f' ? 'f' : 'm'} skin-${skin}" style="${Helpy.estiloCor(cor)}" data-cor="${Helpy.cor(cor).id}" aria-hidden="true">
        <svg viewBox="0 0 120 120" class="helpy-svg">
          <defs>
            <linearGradient id="${grad}" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" class="hp-grad-1"/><stop offset="1" class="hp-grad-2"/>
            </linearGradient>
          </defs>
          <ellipse class="helpy-sombra" cx="60" cy="116" rx="26" ry="4"/>
          <g class="helpy-corpo">
            <line class="helpy-antena" x1="60" y1="24" x2="60" y2="12"/>
            <circle class="helpy-luz" cx="60" cy="9" r="5"/>
            <rect class="helpy-orelha" x="13" y="45" width="9" height="18" rx="4"/>
            <rect class="helpy-orelha" x="98" y="45" width="9" height="18" rx="4"/>
            <rect class="helpy-cabeca" x="20" y="22" width="80" height="62" rx="24" fill="url(#${grad})"/>
            <rect class="helpy-visor" x="31" y="35" width="58" height="35" rx="15"/>
            <g class="helpy-olhos">
              <ellipse class="helpy-olho" cx="48" cy="51" rx="5.5" ry="6.5"/>
              <ellipse class="helpy-olho" cx="72" cy="51" rx="5.5" ry="6.5"/>
            </g>
            <path class="helpy-boca" d="M51 61q9 6.5 18 0"/>
            <ellipse class="helpy-lingua" cx="60" cy="66" rx="3.6" ry="2.6"/>
            <path class="helpy-gota" d="M95 30q-4 6 0 8.5q4-2.5 0-8.5z"/>
            <circle class="helpy-bochecha" cx="38" cy="63" r="3"/>
            <circle class="helpy-bochecha" cx="82" cy="63" r="3"/>
            <path class="helpy-tronco" d="M40 88h40a10 10 0 0 1 10 10v10H30v-10a10 10 0 0 1 10-10z"/>
            <circle class="helpy-botao" cx="60" cy="99" r="3.5"/>
            <path class="helpy-braco helpy-braco-esq" d="M32 96q-12 2-14 12"/>
            <path class="helpy-braco helpy-braco-dir" d="M88 96q12-2 16-14"/>
            <!-- feminina: cílios (o laço vem depois das roupas: fica sempre por cima dos chapéus) -->
            <g class="hg-fem">
              <path class="hg-cilios" d="M43.6 45.6l-3.2-2.4M46.2 44.5l-1.6-3.1M49.4 44.3l.1-3.3M76.4 45.6l3.2-2.4M73.8 44.5l1.6-3.1M70.6 44.3l-.1-3.3"/>
            </g>
            <!-- skins: acessórios (só aparece o da skin escolhida) -->
            <g class="sk sk-terno"><path class="sk-paleto" d="M40 88h40a10 10 0 0 1 10 10v10H30v-10a10 10 0 0 1 10-10z"/><path class="sk-camisa" d="M51 88h18l-9 15z"/><path class="sk-lapela" d="M51 88l7 13-9-4zM69 88l-7 13 9-4z"/><path class="sk-gravata" d="M54 89.5l6 3.2 6-3.2v6.4l-6-3.2-6 3.2z"/><circle class="sk-botao-terno" cx="60" cy="104" r="1.6"/></g>
            <g class="sk sk-copa"><path class="sk-camisa-copa" d="M40 88h40a10 10 0 0 1 10 10v10H30v-10a10 10 0 0 1 10-10z"/><path class="sk-gola" d="M50 88q10 9 20 0"/><text class="sk-numero" x="60" y="106" text-anchor="middle">10</text></g>
            <!-- Total Express: camiseta azul-escura, mangas e boné vermelhos, logo no peito direito do Helpy -->
            <g class="sk sk-total">
              <path class="sk-total-camisa" d="M40 88h40a10 10 0 0 1 10 10v10H30v-10a10 10 0 0 1 10-10z"/>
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
            <g class="sk sk-verao"><rect class="sk-lente" x="36.5" y="43" width="21" height="15" rx="6.5"/><rect class="sk-lente" x="62.5" y="43" width="21" height="15" rx="6.5"/><path class="sk-armacao" d="M57.5 49h5M36.5 47l-6-2M83.5 47l6-2"/><path class="sk-reflexo" d="M41 47l6 0M67 47l6 0"/></g>
            <g class="sk sk-natal"><path class="sk-gorro" d="M24 33q2-24 34-26q26-1 40 14q5 6 7 15l-9-4q-34-12-72 1z"/><rect class="sk-gorro-aba" x="19" y="26" width="82" height="11" rx="5.5"/><circle class="sk-pompom" cx="106" cy="38" r="6.5"/></g>
            <g class="sk sk-junino"><path class="sk-palha" d="M37 29q0-23 23-23t23 23z"/><rect class="sk-fita" x="37.5" y="21" width="45" height="5"/><ellipse class="sk-palha-aba" cx="60" cy="30" rx="47" ry="7.5"/><path class="sk-remendo" d="M45 11h7v7h-7z"/><path class="sk-palha-fio" d="M28 33l-6 6M92 33l6 6"/></g>
            <!-- laço da menina: por cima de qualquer roupa (gorro, boné, chapéu), na cor do Helpy -->
            <g class="hg-fem hg-laco"><path d="M88 27l-10-7.5v14zM88 27l10-7.5v14z"/><circle cx="88" cy="27" r="3.4"/></g>
            <g class="helpy-garrafa-mao"><rect class="hg-vidro" x="98" y="61" width="12" height="21" rx="3.5"/><rect class="hg-agua" x="99.5" y="68" width="9" height="12.5" rx="2.5"/><rect class="hg-tampa" x="100.5" y="56" width="7" height="6" rx="1.6"/></g>
          </g>
          <g class="helpy-zzz"><text x="92" y="30">z</text><text x="100" y="20">z</text><text x="108" y="8">Z</text></g>
        </svg>
        <span class="helpy-afk">AFK</span>
      </div>`;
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
    this.aoClicar = () => this.dizer(Helpy.sortear(['Oi! 😄 Tô aqui se precisar!', 'Hehe, me chamou? 👀', 'Psiu: segura o clique e passa o mouse em mim que eu ganho carinho 🥰']), { humor: 'acenando', atraso: 150 });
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
        const msg = document.createElement('div');
        msg.className = `helpy-msg ${tipo ? `helpy-msg-${tipo}` : ''} ${layout ? `helpy-msg-centro helpy-msg-${layout}` : ''}`;
        msg.innerHTML = Helpy.comNome(html);
        if (acoes.length) {
          const linha = document.createElement('div');
          linha.className = `helpy-acoes ${layout ? `helpy-acoes-${layout}` : ''}`;
          if (layout === 'lado') linha.style.setProperty('--colunas', acoes.length);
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
     Ligar/desligar: engrenagem da mesinha › Sons do Helpy (fica neste computador). */
  static SONS = {
    feliz: 'feliz.ogg',         // comemorando, deu certo
    pensando: 'pensando.ogg',   // ele pergunta ou pensa em algo
    sim: 'sim.ogg',             // você escolheu o "sim" (o botão em destaque)
    nao: 'nao.ogg',             // "agora não", PIN errado, deu erro
    carinho: 'carinho.ogg',     // carinho no Helpy
    agua: 'agua.ogg',           // chamada do Desafio da Água
    lembrete: 'lembrete.ogg',   // chegou a hora de um lembrete
    liberado: 'liberado.ogg',   // PIN certo
    natal: 'natal.ogg',         // vestiu a roupa de Natal
    tchau: 'tchau.ogg',         // saiu da conta / foi embora
  };
  static CHAVE_SOM = 'mutility-helpy-som';
  static somLigado() { try { return localStorage.getItem(Helpy.CHAVE_SOM) !== 'nao'; } catch { return true; } }
  static ligarSom(sim) { try { localStorage.setItem(Helpy.CHAVE_SOM, sim ? 'sim' : 'nao'); } catch { /* sem storage */ } }
  /**
   * Toca um som do Helpy. auto: som escolhido sozinho por uma fala (não toca se outro
   * som acabou de tocar, para não embolar). Devolve true se tentou tocar.
   */
  static som(nome, { auto = false, volume = .6 } = {}) {
    const arquivo = Helpy.SONS[nome];
    if (!arquivo || !Helpy.somLigado()) return false;
    const agora = Date.now();
    if (auto && agora - (Helpy._somEm || 0) < 1500) return false;
    Helpy._somEm = agora;
    try {
      Helpy._audios = Helpy._audios || {};
      const base = Helpy._audios[nome] || (Helpy._audios[nome] = Object.assign(new Audio(`assets/sons/helpy/${arquivo}`), { preload: 'auto' }));
      Helpy._tocando?.pause();   // um som de cada vez: o novo corta o anterior
      const a = base.cloneNode();
      a.volume = volume;
      Helpy._tocando = a;
      a.play().catch(() => { /* o navegador só deixa tocar depois do primeiro clique na página */ });
      return true;
    } catch { return false; }
  }
  /** O som que combina com uma fala (quando a página não escolheu um). */
  static somDaFala({ tipo, humor, acoes }) {
    if (tipo === 'sucesso' || humor === 'comemorando') return 'feliz';
    if (tipo === 'alerta' || humor === 'alerta') return 'nao';
    if (humor === 'pensando' || humor === 'desconfiado' || acoes?.some((a) => !a.separador)) return 'pensando';
    return '';
  }
  /** O som de um botão do balão: o destaque é o "sim"; "agora não", "daqui a pouco"… é o "não". */
  static somDoBotao(acao) {
    if (acao.som !== undefined) return acao.som || '';
    const texto = String(acao.rotulo || '').replace(/<[^>]*>/g, '').toLowerCase();
    if (/\b(n[ãa]o(?! sei)|agora n|daqui a pouco|deixa pra l|cancel|voltar|tranquilo)/.test(texto)) return 'nao';
    return acao.destaque ? 'sim' : '';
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
      if (dormia && !temDialogo()) {
        this.dizer(Helpy.sortear([
          'Opa! 😳 Cochilei aqui... Voltei, voltei! Bora 💪',
          'Ahn?! 😳 Eu tava só descansando os olhos, juro 😅',
          `Eita, peguei no sono 😴 Já tô de pé, ${nome}!`,
        ]), { humor: 'surpreso', atraso: 300 });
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
        this.dizer(`Ué, ${nome}, não foi almoçar? 👀 Vai lá comer alguma coisa, eu seguro as pontas aqui! 🍽️`, { humor: 'desconfiado' }) },
      { chave: 'volta-almoco', de: ALMOCO + 60, ate: ALMOCO + 120, falar: () =>
        this.dizer(Helpy.sortear([`E aí, ${nome}, o almoço tava bom? 😋`, 'Voltou! 😄 Bateu aquela preguicinha pós-almoço? 😴☕']), { humor: 'feliz' }) },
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

    // Desafio da Água (js/agua.js): a garrafa na mesinha e os convites ao longo do dia
    // Crachá sério (suporte, CROSS ETR): sem o jogo, só um lembrete de se hidratar de vez em quando
    const agua = Helpy.serio() ? this._lembretesAgua(nome) : window.DesafioAgua ? DesafioAgua.ligar(this, { nome, chave: usuarioId }) : null;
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
    // a garrafa continua na mesinha (no lugar do café), só de enfeite: sem o mini jogo
    const mesa = this.raiz?.querySelector('.escritorio') || document.querySelector('.escritorio');
    if (mesa && !mesa.querySelector('.garrafa-agua')) {
      mesa.querySelector('.caneca')?.remove();
      mesa.insertAdjacentHTML('beforeend', `
        <span class="garrafa-agua garrafa-enfeite" style="--nivel:.75" aria-hidden="true">
          <svg class="garrafa-svg" viewBox="0 0 40 70">
            <defs><clipPath id="garrafaEnfeite"><path d="M13 14h14v4c4 3 6 7 6 12v30a6 6 0 0 1-6 6H13a6 6 0 0 1-6-6V30c0-5 2-9 6-12z"/></clipPath></defs>
            <rect class="garrafa-tampa" x="13" y="3" width="14" height="9" rx="2.5"/>
            <path class="garrafa-vidro" d="M13 14h14v4c4 3 6 7 6 12v30a6 6 0 0 1-6 6H13a6 6 0 0 1-6-6V30c0-5 2-9 6-12z"/>
            <g clip-path="url(#garrafaEnfeite)"><rect class="garrafa-agua-nivel" x="0" y="0" width="40" height="70"/>
              <path class="garrafa-onda" d="M0 0q5-3 10 0t10 0t10 0t10 0v4H0z"/></g>
            <path class="garrafa-brilho" d="M11 32v22"/>
          </svg>
        </span>`);
    }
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
        if (andou < 30 && ev?.type === 'pointerup' && ev.target?.closest?.('.helpy-avatar')) {
          if (!this.aoDuploClique) { this.aoClicar?.(); return; }
          if (timerClique) { clearTimeout(timerClique); timerClique = null; this.aoDuploClique(); return; }
          timerClique = setTimeout(() => { timerClique = null; this.aoClicar?.(); }, 280);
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
      if (durou > 600 && Date.now() - falouEm > 20000 && !this._soltar) {
        falouEm = Date.now();
        this.dizer(Helpy.sortear([
          'Hehe 🥰 que carinho bom! Obrigado!',
          'Awn 😊 adoro quando você faz isso!',
          'Hihi, faz cócegas 🤭💕',
          'Ai que delícia 🥰 tava precisando!',
          'Eba, carinho! 💖 Agora eu trabalho até mais feliz 🤖',
        ]), { humor: 'apaixonado', atraso: 250, som: '' });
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
