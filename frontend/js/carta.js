/* =========================================================
   carta.js — Enviar e-mail é escrever uma CARTA
   (página Enviar E-mail e Minha Mesa usam esta mesma tela)
   Esquerda: a caixa de entrada, com as duas cartas de cobrança e a de cada cliente
   (papel de carta, com a logo dele no selo).
   Puxa a carta com o mouse e solta na mesa: ela abre.
   Quem faz os passos é o Helpy, no balão dele: escrever · copiar · marcar como enviado.
   No alto da folha: planilha e imagem, que entram na carta como anexo.
   No fim a folha vai para o envelope, é lacrada e ganha o selo do cliente.
   A cópia sai sempre no clique: a animação nunca segura o trabalho.
   ========================================================= */

class CartaEmail {
  /** As duas cartas fixas, sempre em cima (as outras são as dos clientes). */
  static COBRANCAS = [
    { id: 'cobrando', titulo: 'Cobrando', dica: 'Cobrando', ic: 'relogio' },
    { id: 'volumes', titulo: 'Cobrando + volumes', dica: 'Cobrando + volumes', ic: 'mais' },
  ];

  /**
   * op: { caixa(), painel() → elementos · marcados (Set) · paraMarcar(lista)
   *       grupos(tipo) → [{ chave, nome, v (um ticket do cliente: cores e logo), cnpj, lista, info }]
   *       vazio() → HTML sem nenhuma carta · enviado(lista, grupo) → grava "E-mail enviado"
   *       abriu(tipo, grupo)? }
   */
  constructor(op) { this.op = op; this.vez = 0; this.zerar(); }

  /** Mesa limpa: nenhuma carta aberta. */
  zerar() { this.preparar(null, null); }
  preparar(tipo, chave) {
    this.vez += 1;            // cancela a animação que estiver rodando
    this.helpyEscreve(false);
    this.tipo = tipo;         // null | normal | cobrando | volumes
    this.chave = chave;       // o cliente da carta (null na cobrança = ainda vai escolher)
    this.passo = tipo === 'normal' ? 1 : 2;   // 1 escrever · 2 copiar · 3 lacrada
    this.escrita = false;     // a folha já tem o texto?
    this.mensagem = null;     // cobrança: o texto sorteado
    this.ocupado = false;
    this.fala = '';           // o que o Helpy acabou de contar (vazio = a fala do passo)
    this.anexos = new Map();  // planilha | imagem → nome do arquivo
    this.op.marcados.clear();
    this.lista().forEach((v) => this.op.marcados.add(v.numero));
  }

  grupo() { return this.tipo && this.chave != null ? this.op.grupos(this.tipo).find((g) => g.chave === this.chave) || null : null; }
  lista() { return this.tipo === 'cobrando' ? [] : this.grupo()?.lista || []; }
  marcadosDaLista() { return this.lista().filter((v) => this.op.marcados.has(v.numero)); }
  lugar() { return this.op.painel()?.querySelector('.carta-lugar') || null; }
  folha() { return this.lugar()?.querySelector('.carta') || null; }

  static get parado() { return matchMedia('(prefers-reduced-motion: reduce)').matches; }
  static espera(ms) { return new Promise((ok) => setTimeout(ok, ms)); }
  /** Anima e espera acabar (com limite: numa aba escondida a animação para, e isto não pode travar). */
  static animar(alvo, quadros, ms, extra = {}) {
    const a = alvo.animate(quadros, { duration: ms, easing: 'cubic-bezier(.3, .7, .3, 1)', fill: 'both', ...extra });
    return Promise.race([a.finished, CartaEmail.espera(ms + 150).then(() => a.finish())]).catch(() => {});
  }

  // ---------- Cores e logo do cliente ----------
  /** A faixa da folha: --pri e --pri-2 (do cadastro do cliente, ou as da cobrança, no CSS). */
  cor(tipo, g) {
    return tipo === 'normal' ? { classe: 'carta-cor-cliente', estilo: Catalogo.estiloCliente(g?.v || '') } : { classe: `carta-cor-${tipo}`, estilo: '' };
  }
  static logo(v, nome) {
    const logo = Catalogo.logoOk(Catalogo.visualDe(v || '').logo);
    return logo ? `<img src="${logo}" alt="" draggable="false" />` : `<b>${TicketUI.esc(String(nome || '?').trim().charAt(0).toUpperCase() || '?')}</b>`;
  }

  // ---------- A caixa de entrada ----------
  desenhar() { this.desenharCaixa(); this.desenharPainel(); }

  desenharCaixa() {
    const el = this.op.caixa();
    if (!el || Arrastar.ativo) return;   // arrastando: redesenha quando soltar
    const esc = TicketUI.esc;
    const item = ({ tipo, chave = '', nome, selo, qtd = '', info = '', dica, cor, giro, aberta }) => `
      <button type="button" class="cx-item ${aberta ? 'na-mesa' : ''}" data-cx-tipo="${tipo}" data-cx-chave="${encodeURIComponent(chave)}" title="${esc(dica)}" aria-label="${esc(dica)}">
        <span class="cx-carta ${cor.classe}" style="${cor.estilo}--giro:${giro}deg">
          <span class="cx-selo">${selo}</span><span class="cx-ondas"></span>
          ${qtd ? `<span class="cx-qtd">${ic('ticket')}${qtd}</span>` : ''}
          <span class="cx-nome"><strong>${esc(nome)}</strong>${info ? `<small>${esc(info)}</small>` : ''}</span>
        </span>
      </button>`;
    const giros = [-3, 2.5, -2, 3, -2.5, 2];
    const rola = el.querySelector('.cx-cartas')?.scrollTop || 0;
    el.innerHTML = `
      <div class="cx-cartas">${CartaEmail.COBRANCAS.map((c, i) => item({
        tipo: c.id, nome: c.titulo, selo: ic(c.ic), dica: c.dica, cor: this.cor(c.id), giro: giros[i], aberta: this.tipo === c.id,
      })).join('')}${this.op.grupos('normal').map((g, i) => item({
        tipo: 'normal', chave: g.chave, nome: g.nome, selo: CartaEmail.logo(g.v, g.nome), qtd: g.lista.length, info: g.info,
        dica: `${g.nome}: ${g.lista.length} ticket${g.lista.length > 1 ? 's' : ''}`, cor: this.cor('normal', g), giro: giros[(i + 2) % giros.length],
        aberta: this.tipo === 'normal' && this.chave === g.chave,
      })).join('')}</div>`;
    el.querySelector('.cx-cartas').scrollTop = rola;
  }

  /** Liga o arrastar (o mesmo dos tickets da mesa): puxa a carta da caixa e solta na mesa. */
  ligarArrastar(raiz) {
    const sobre = (alvo) => !!alvo && !!this.op.painel()?.contains(alvo);
    let solta = null;
    Arrastar.ligar(raiz, {
      item: '.cx-item', ignorar: 'input',
      podeArrastar: () => !this.gravando,
      aoMover: ({ alvo }) => this.op.painel()?.classList.toggle('carta-alvo', sobre(alvo)),
      aoSoltar: ({ el, alvo }) => {
        if (!sobre(alvo)) { document.querySelector('.arrasto-fantasma')?.classList.add('volta'); return null; }
        solta = { tipo: el.dataset.cxTipo, chave: decodeURIComponent(el.dataset.cxChave) };
        const p = (this.lugar() || this.op.painel()).getBoundingClientRect();
        const c = el.getBoundingClientRect();
        const y = Math.max(p.top, 0); const base = Math.min(p.bottom, innerHeight);
        return { left: p.left + (p.width - c.width) / 2, top: y + (base - y - c.height) / 2 };
      },
      aoTerminar: () => {
        this.op.painel()?.classList.remove('carta-alvo');
        const s = solta; solta = null;
        if (s) this.abrir(s.tipo, s.chave || null); else this.desenharCaixa();
      },
    });
  }

  /** Abre uma carta na mesa. Na cobrança, sem cliente definido, a folha pergunta de quem é. */
  async abrir(tipo, chave = null, { animar = true } = {}) {
    if (tipo !== 'normal' && chave == null) {
      const gs = this.op.grupos(tipo);
      const atual = this.chave;   // a carta que estava aberta já diz o cliente
      if (gs.some((g) => g.chave === atual)) chave = atual; else if (gs.length === 1) chave = gs[0].chave;
    }
    this.preparar(tipo, chave);
    if (tipo === 'normal' && !this.grupo()) this.zerar();
    this.op.abriu?.(this.tipo, this.grupo());
    this.desenhar();
    if (animar && this.tipo) await this.desdobrar();
  }
  static VOLTAR = '<button type="button" class="btn btn-sm key--icon carta-voltar" data-carta-voltar title="Voltar" aria-label="Voltar"><span aria-hidden="true">←</span></button>';
  guardar() { this.zerar(); this.op.abriu?.(null, null); this.desenhar(); }

  // ---------- A mesa: a folha; os passos são do Helpy ----------
  desenharPainel() {
    const el = this.op.painel();
    if (!el) return;
    const vazia = !this.tipo;
    el.classList.toggle('mesa-limpa', vazia);
    if (vazia) {
      this.calarHelpy();
      el.innerHTML = `<div class="carta-lugar">${this.op.grupos('normal').length ? '' : this.op.vazio()}</div>`;
      return;
    }
    el.innerHTML = '<div class="carta-lugar"></div>';
    this.desenharFolha();
    this.desenharHelpy();
  }

  /** O balão do Helpy com os passos: fica à parte das outras falas (nenhuma apaga os botões). */
  desenharHelpy() {
    const feed = document.getElementById('helpyFeed');
    if (!feed || !this.tipo || !this.op.painel()) { this.calarHelpy(); return; }
    if (!this.balao) {
      this.balao = document.createElement('div');
      this.balao.className = 'helpy-balao helpy-marcados helpy-carta';
      this.balao.setAttribute('role', 'status');
      this.balao.addEventListener('click', (e) => this.aoClicar(e));
      feed.after(this.balao);
    }
    const estava = feed.parentElement.classList.contains('com-carta');
    feed.parentElement.classList.add('com-carta');
    this.balao.hidden = false;

    const lista = this.marcadosDaLista();
    const n = lista.length;
    const r = Email.rascunho(lista);
    const g = this.grupo();
    const cobrando = this.tipo === 'cobrando';
    const semCriar = this.tipo === 'normal' && n > 0 && !r.ok;   // outros tipos, vários clientes: só a tabela
    if (semCriar && this.passo < 2) this.passo = 2;
    const p = this.passo;
    const off = this.ocupado || !g || (!cobrando && !n);
    const m = cobrando ? 0 : this.op.paraMarcar(lista).length;
    const nome = `<strong>${TicketUI.esc(g?.nome || '')}</strong>`;
    const fala = this.gravando ? 'Peguei! Deixa comigo 💌'
      : !g ? 'De quem é a cobrança? 🤔'
      : this.ocupado ? 'Tô escrevendo… ✍️'
        : this.fala ? this.fala
          : !cobrando && !n ? 'Marca pelo menos um ticket 😉'
            : p === 1 ? `Deixa que eu escrevo pra ${nome}! 💌`
              : p === 2 ? (this.tipo === 'normal' ? 'Agora eu copio a tabela pra você colar 📋' : `Bora cobrar a ${nome}? 👀`)
                : cobrando ? 'Carta fechada! 💌' : m ? (this.anexos.size ? 'Não esquece de arrastar os anexos pro Outlook 📎 Enviou? Eu marco!' : 'Já enviou? Me dá a carta que eu marco 📬') : 'Essa já foi enviada ✅';
    const botao = (attr, icone, rotulo, { atual = false, feito = false, desligado = off } = {}) => `
      <button type="button" class="helpy-acao ${atual ? 'helpy-acao-destaque' : ''} ${feito ? 'feita' : ''}" ${attr} ${atual ? 'aria-current="step"' : ''} ${desligado ? 'disabled' : ''}>${ic(feito ? 'check' : icone)} ${rotulo}</button>`;
    this.balao.innerHTML = `<div class="helpy-msg helpy-msg-centro ${estava ? 'sem-pulo' : ''}">${Helpy.comNome(`<p>${fala}</p>`)}${!g || this.gravando ? '' : `<div class="helpy-acoes helpy-acoes-coluna">
      ${this.tipo === 'normal' && !semCriar ? botao('data-email-criar', 'caneta', p > 1 ? 'Escrever de novo' : 'Escrever o e-mail', { atual: p === 1 }) : ''}
      ${botao('data-email-copiar', 'copiar', cobrando && p === 3 ? 'Copiar outra' : this.tipo === 'normal' ? 'Copiar a tabela' : 'Copiar o conteúdo', { atual: p === 2 || (cobrando && p === 3), feito: p === 3 && !cobrando })}
      ${cobrando ? '' : botao('data-email-enviado', 'enviar', 'Marcar como enviado', { atual: p === 3 && m > 0, feito: p === 3 && !m, desligado: off || p !== 3 || !m })}
    </div>`}</div>`;
  }
  /** Sem carta na mesa: o balão dos passos some e as outras falas voltam. */
  calarHelpy() {
    if (this.balao) { this.balao.hidden = true; this.balao.innerHTML = ''; }
    document.getElementById('helpyFeed')?.parentElement.classList.remove('com-carta');
    this.helpyEscreve(false);
  }
  static avatar() { return document.querySelector('.escritorio .helpy-avatar'); }
  /** O Helpy escrevendo num papel em cima da mesinha, virado para ELE (para nós sai de ponta-cabeça). */
  helpyEscreve(sim) {
    const av = CartaEmail.avatar();
    if (!av) return;
    av.classList.toggle('escrevendo', sim);
    av.parentElement.querySelector('.helpy-papel')?.remove();
    if (!sim) return;
    av.insertAdjacentHTML('afterend', `
      <svg class="helpy-papel" viewBox="0 0 120 120" aria-hidden="true">
        <path class="hp-folha" d="M37 98h47l8 23H29z"/>
        <path class="hp-linha" pathLength="100" d="M84 117H40"/><path class="hp-linha" pathLength="100" d="M82 112H36"/><path class="hp-linha" pathLength="100" d="M80 107H44"/><path class="hp-linha" pathLength="100" d="M78 102.4H50"/>
        <path class="hp-braco" d="M88 96q13 3 2 14"/>
        <g class="hp-lapis"><path class="hp-ponta" d="M0 0l-4.6-5.6 4.4-1.8z"/><path class="hp-corpo" d="M-4.6-5.6l-7.6-18.4 4.4-1.8 7.6 18.4z"/><path class="hp-borracha" d="M-12.2-24l-1.5-3.7 4.4-1.8 1.5 3.7z"/></g>
        <path class="hp-braco hp-braco-move" d="M32 96Q40 106 60 103"/>
      </svg>`);
  }
  /** A carta na mão do Helpy (até alguém tirar). */
  naMaoDoHelpy() {
    const av = CartaEmail.avatar();
    av?.querySelector('.helpy-cartinha')?.remove();
    if (!av) return () => {};
    const el = document.createElement('span');
    el.className = `helpy-cartinha ${this.cor(this.tipo).classe}`;
    av.appendChild(el);
    return () => { el.classList.add('saindo'); setTimeout(() => el.remove(), 350); };
  }

  /** O texto da folha: o do e-mail de Sem integração, ou a cobrança sorteada. */
  texto() { return this.tipo === 'normal' ? Email.rascunho(this.marcadosDaLista()).mensagem || null : this.mensagem; }
  /** Outros tipos ou vários clientes: não há texto pronto, a folha leva só a tabela. */
  soTabela() { const l = this.marcadosDaLista(); return this.tipo === 'normal' && l.length > 0 && !Email.rascunho(l).ok; }

  /** A assinatura dos e-mails (só na folha: no Outlook ela já entra sozinha, por isso não vai no Ctrl+V). */
  static ASSINATURA = `
    <footer class="carta-assina">
      <b>Murilo do Nascimento B.</b><span>Assistente de Operações</span>
      <a href="https://www.totalexpress.com.br" target="_blank" rel="noopener noreferrer">www.totalexpress.com.br</a>
    </footer>`;

  /** O alto da folha, como num e-mail: Para, Cc e título. Só tabela (vários clientes, outros tipos): o nome. */
  cabeca() {
    const esc = TicketUI.esc;
    const g = this.grupo();
    const logo = `<span class="carta-logo" style="${Catalogo.estiloCliente(g.v || '')}" aria-hidden="true">${CartaEmail.logo(g.v, g.nome)}</span>`;
    const cnpj = g.cnpj ? `<span class="tk-mono">${esc(Catalogo.formatarCnpj(g.cnpj))}</span>` : '';
    const trocar = this.tipo !== 'normal' && this.op.grupos(this.tipo).length > 1
      ? `<button type="button" class="btn btn-sm key--icon" data-carta-trocar title="Trocar de cliente" aria-label="Trocar de cliente">${ic('atualizar')}</button>` : '';
    const n = this.marcadosDaLista().length;
    const anexo = (id, icone, nome) => {
      const tem = this.anexos.has(id);
      return `<button type="button" class="btn btn-sm key--icon ${tem ? 'btn-primary' : ''}" data-email-anexar="${id}" aria-pressed="${tem}" title="${tem ? 'Tirar' : 'Anexar'} ${nome}" aria-label="${tem ? 'Tirar' : 'Anexar'} ${nome}" ${n ? '' : 'disabled'}>${ic(icone)}</button>`;
    };
    const conta = this.tipo === 'cobrando' ? '' : `${anexo('planilha', 'planilha', 'planilha')}${anexo('imagem', 'imagem', 'imagem')}<span class="contador">${n}/${this.lista().length}</span>`;
    const anexos = !this.anexos.size ? '' : `
        <div class="carta-campo carta-anexos"><span class="campo-rotulo">Anexos:</span>${[...this.anexos].map(([id, nome]) => `
          <span class="carta-anexo anexo-${id}" title="${esc(nome)}">${ic(id)}<b>${esc(nome)}</b><button type="button" data-email-anexar="${id}" title="Tirar" aria-label="Tirar ${esc(nome)}">${ic('x')}</button></span>`).join('')}</div>`;
    if (this.soTabela()) return `<header class="carta-topo">${CartaEmail.VOLTAR}${logo}<div class="carta-quem"><h3 title="${esc(g.nome)}">${esc(g.nome)}</h3>${cnpj}</div><span class="campo-fim">${trocar}${conta}</span></header>${anexos ? `<div class="carta-campos">${anexos}</div>` : ''}`;
    const { para, cc } = Email.destinos(g.lista);
    const quem = (nome, ends, antes = '') => `<span class="carta-arroba ${ends.length ? '' : 'sem-email'}" title="${esc(ends.length ? ends.join('\n') : 'Sem e-mail cadastrado')}">${antes}<b>@${esc(nome)}</b>${ends.length ? '' : ic('alerta')}</span>`;
    const titulo = this.tipo === 'normal' ? Email.titulo(g.nome) : `RE: ${Email.titulo(g.nome, null)}`;
    return `
      <header class="carta-campos">
        <div class="carta-campo">${CartaEmail.VOLTAR}<span class="campo-rotulo">Para:</span>${quem(g.nome, para, logo)}${cnpj}<span class="campo-fim">${trocar}${conta}</span></div>
        <div class="carta-campo"><span class="campo-rotulo">Cc:</span>${quem('Filial Extrema', cc)}</div>${anexos}
        <h3 class="carta-campo carta-titulo" title="${esc(titulo)}">${esc(titulo)}</h3>
      </header>`;
  }
  /** Os endereços chegaram ou mudou a seleção: só o alto da folha muda. */
  atualizarCabeca() { const el = this.folha()?.querySelector('.carta-cabeca'); if (el && this.grupo()) el.innerHTML = this.cabeca(); }

  desenharFolha() {
    const el = this.lugar();
    if (!el) return;
    const esc = TicketUI.esc;
    const g = this.grupo();
    const cor = this.cor(this.tipo, g);
    const abre = (classes) => `<article class="carta ${cor.classe} ${classes}" style="${cor.estilo}">`;
    if (!g) {
      // cobrança: de qual cliente?
      const gs = this.op.grupos(this.tipo);
      el.innerHTML = `${abre('carta-escolha')}
        <header class="carta-topo">${CartaEmail.VOLTAR}<h3>De qual cliente?</h3></header>
        <div class="carta-rola"><div class="carta-selos">${gs.map((x) => `
          <button type="button" class="carta-cliente" data-carta-cliente="${encodeURIComponent(x.chave)}" style="${Catalogo.estiloCliente(x.v || '')}">
            <span class="cx-selo">${CartaEmail.logo(x.v, x.nome)}</span><strong title="${esc(x.nome)}">${esc(x.nome)}</strong>
            <small>${x.lista.length} volume${x.lista.length > 1 ? 's' : ''}</small></button>`).join('') || `<p class="carta-ninguem">${ic('check-circulo')} Nenhum cliente por aqui</p>`}</div></div></article>`;
      return;
    }
    if (this.passo === 3) { el.innerHTML = `<div class="carta-cena">${CartaEmail.VOLTAR}${this.envelope(true)}</div>`; return; }
    const comTabela = this.tipo !== 'cobrando';
    const lista = this.lista();
    const texto = this.escrita ? this.texto() : null;
    const linhas = (parte, vazias) => (texto ? CartaEmail.partes(texto)[parte] : Array(vazias).fill('')).map((t) => `<p>${esc(t)}</p>`).join('');
    el.innerHTML = `${abre(`${this.soTabela() ? 'so-tabela' : ''} ${texto ? '' : 'em-branco'}`)}
        <div class="carta-cabeca">${this.cabeca()}</div>
        <div class="carta-rola">
          <div class="carta-texto carta-antes">${linhas('antes', 2)}</div>
          ${comTabela ? `<div class="carta-tabela">${Email.tabela(lista, { colunas: Planilha.COLUNAS_EMAIL, marcados: this.op.marcados })}</div>` : ''}
          <div class="carta-texto carta-depois">${linhas('depois', this.tipo === 'volumes' ? 1 : 0)}</div>
          <div class="carta-fim"><div class="carta-texto carta-tchau">${linhas('tchau', 1)}</div>${CartaEmail.ASSINATURA}</div>
        </div>
      </article>`;
  }

  /** Mudou uma caixinha: conta de novo e acerta o texto (volume / volumes) sem redesenhar a tabela. */
  atualizarFolha() {
    this.fala = '';
    if (this.anexos.size) { this.anexos.clear(); this.fala = 'Mudou os tickets, então tirei os anexos 📎'; }
    this.desenharHelpy();
    const folha = this.folha();
    this.atualizarCabeca();
    if (!folha || this.tipo !== 'normal') return;
    folha.classList.toggle('so-tabela', this.soTabela());
    const m = this.texto();
    if (this.escrita && m) this.preencher(folha, m);
  }
  /** O texto nas três partes da folha: antes da tabela, depois dela e o "Atenciosamente" (em cima da assinatura). */
  static partes(m) { return { antes: m.antes, depois: m.depois.slice(0, -1), tchau: m.depois.slice(-1) }; }
  preencher(folha, m) {
    const partes = CartaEmail.partes(m);
    ['antes', 'depois', 'tchau'].forEach((parte) => {
      folha.querySelector(`.carta-${parte}`).innerHTML = partes[parte].map((t) => `<p>${TicketUI.esc(t)}</p>`).join('');
    });
    folha.classList.remove('em-branco');
  }

  /** O envelope: costas (aba e lacre com a logo do M-Utility) e frente (destinatário e selo com a logo do cliente). */
  envelope(virado) {
    const g = this.grupo();
    const n = this.marcadosDaLista().length;
    const cor = this.cor(this.tipo, g);
    const sub = n ? `${n} volume${n > 1 ? 's' : ''}` : 'Cobrança';
    return `
      <div class="env ${cor.classe} ${virado ? 'virado' : ''}" style="${cor.estilo}" role="img" aria-label="Carta para ${TicketUI.esc(g?.nome || '')}, ${sub}">
        <div class="env-costas"><i class="env-fundo"></i><i class="env-aba"></i><i class="env-bolso"></i><b class="env-lacre"><img src="assets/logo.png" alt="" /></b></div>
        <div class="env-frente">
          <span class="env-de"><b>M-Utility</b>Filial Extrema</span>
          <span class="env-selo">${CartaEmail.logo(g?.v, g?.nome)}</span>
          <span class="env-carimbo"><i></i></span>
          <span class="env-para"><strong>${TicketUI.esc(g?.nome || '')}</strong><em>${sub}</em></span>
        </div>
      </div>`;
  }

  // ---------- Animações ----------
  /**
   * Monta o envelope aberto no lugar da folha e devolve as peças:
   * a cópia da folha e as posições dela (na mesa, em cima do envelope e dentro dele).
   */
  cena(folha) {
    const caixa = folha.getBoundingClientRect();
    const alto = Math.min(caixa.height, innerHeight * .8);
    const copia = folha.cloneNode(true);
    const el = this.lugar();
    el.innerHTML = `<div class="carta-cena" inert>${this.envelope(false)}</div>`;
    const env = el.querySelector('.env');
    const E = env.getBoundingClientRect();
    const k = Math.min((E.width - 34) / caixa.width, (E.height - 26) / alto);
    copia.classList.add('env-folha');
    copia.style.width = `${caixa.width}px`;
    copia.style.height = `${alto}px`;
    const [fundo, aba, bolso] = ['fundo', 'aba', 'bolso'].map((p) => env.querySelector(`.env-${p}`));
    fundo.after(copia);
    const x = (E.width - caixa.width * k) / 2;
    const em = (px, py, s) => ({ transform: `translate(${px}px, ${py}px) scale(${s})` });
    return { env, copia, aba, pecas: [fundo, bolso, aba], naMesa: em(caixa.left - E.left, caixa.top - E.top, 1), acima: em(x, -alto * k * .72, k), dentro: em(x, 13, k) };
  }

  /** Soltou na mesa: a aba levanta, a folha sai do envelope e cresce. */
  async desdobrar() {
    const folha = this.folha();
    if (!folha?.animate || CartaEmail.parado) return;
    const vez = this.vez;
    const anima = CartaEmail.animar;
    const c = this.cena(folha);
    const viva = () => vez === this.vez && c.env.isConnected;
    c.env.classList.add('fechando');
    c.copia.style.transform = c.dentro.transform;
    anima(c.env, [{ transform: 'scale(.6)' }, { transform: 'none' }], 200);   // do tamanho da carta na mão ao do envelope aberto
    await anima(c.aba, [{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(180deg)' }], 200);
    if (!viva()) return;
    c.env.classList.remove('fechando');
    await anima(c.copia, [c.dentro, c.acima], 260, { easing: 'cubic-bezier(.3, .6, .5, 1)' });
    if (!viva()) return;
    c.pecas.forEach((p) => anima(p, [{ translate: '0 0', opacity: 1 }, { translate: '0 90px', opacity: 0 }], 260));
    await anima(c.copia, [c.acima, c.naMesa], 320);
    if (viva()) this.desenharFolha();
  }

  /** O Helpy escreve a folha letra por letra (no máximo 2,6 s: o navegador só abre o Outlook pouco depois do clique). */
  async escrever(m) {
    const vez = this.vez;
    const folha = this.folha();
    this.escrita = true;
    if (!folha) return;
    this.preencher(folha, m);
    if (CartaEmail.parado) return;
    folha.querySelector('.carta-rola').scrollTop = 0;
    const ps = [...folha.querySelectorAll('.carta-texto p')].map((p) => ({ p, t: p.textContent }));
    const total = ps.reduce((s, x) => s + x.t.length, 0);
    const pena = document.createElement('span');
    pena.className = 'carta-pena';
    pena.innerHTML = ic('caneta');
    const mostrar = (n) => {
      let resta = n;
      let comPena = false;
      ps.forEach(({ p, t }) => {
        const k = Math.max(0, Math.min(t.length, resta));
        const porVir = document.createElement('span');
        porVir.className = 'por-vir';            // guarda o lugar: a linha não pula enquanto escreve
        porVir.textContent = t.slice(k);
        const aqui = !comPena && resta <= t.length;
        comPena = comPena || aqui;
        p.replaceChildren(t.slice(0, k), ...(aqui ? [pena] : []), porVir);
        resta -= t.length;
      });
    };
    this.helpyEscreve(true);
    const dura = Math.min(2600, total * 24);
    const ini = performance.now();
    while (vez === this.vez && folha.isConnected) {
      const f = Math.min(1, (performance.now() - ini) / dura);
      mostrar(Math.floor(f * total));
      if (f >= 1) break;
      await CartaEmail.espera(16);
    }
    ps.forEach(({ p, t }) => { p.textContent = t; });
    if (vez === this.vez) this.helpyEscreve(false);
  }

  /** A tabela entra na folha, a folha vai para o envelope, lacra, vira e recebe o selo. */
  async fechar() {
    const vez = this.vez;
    const folha = this.folha();
    if (!folha?.animate || CartaEmail.parado) { if (vez === this.vez) this.desenharFolha(); return; }
    const anima = CartaEmail.animar;

    // 1) a tabela assenta no lugar dela, entre o texto e o "Atenciosamente"
    const tabela = folha.querySelector('.carta-tabela');
    if (tabela) {
      await anima(tabela, [{ transform: 'none' }, { transform: 'translateY(-12px) rotate(-.6deg)' }, { transform: 'none' }], 420);
      if (vez !== this.vez || !folha.isConnected) return;
    }

    // 2) a folha encolhe por cima do envelope aberto e escorrega para dentro
    const { env, copia, aba, pecas, naMesa, acima, dentro } = this.cena(folha);
    const viva = () => vez === this.vez && env.isConnected;
    pecas.forEach((p) => anima(p, [{ translate: '0 90px', opacity: 0 }, { translate: '0 0', opacity: 1 }], 420));
    await anima(copia, [naMesa, acima], 520);
    if (!viva()) return;
    await anima(copia, [acima, dentro], 380, { easing: 'cubic-bezier(.5, 0, .4, 1)' });
    if (!viva()) return;

    // 3) a aba desce e o lacre carimba
    env.classList.add('fechando');
    await anima(aba, [{ transform: 'rotateX(180deg)' }, { transform: 'rotateX(0deg)' }], 300);
    if (!viva()) return;
    copia.remove();
    env.classList.add('lacrado');
    anima(env.querySelector('.env-lacre'), [{ transform: 'scale(2.6)', opacity: 0 }, { transform: 'scale(.9)', opacity: 1, offset: .7 }, { transform: 'scale(1)', opacity: 1 }], 260);
    await CartaEmail.espera(620);
    if (!viva()) return;

    // 4) vira para a frente e recebe o selo e o carimbo
    await anima(env, [{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], 170, { easing: 'ease-in' });
    if (!viva()) return;
    env.classList.add('virado');
    const selo = env.querySelector('.env-selo');
    const carimbo = env.querySelector('.env-carimbo');
    selo.style.opacity = 0; carimbo.style.opacity = 0;
    await anima(env, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 190, { easing: 'ease-out' });
    if (!viva()) return;
    await anima(selo, [{ transform: 'rotate(14deg) scale(2)', opacity: 0 }, { transform: 'rotate(3deg) scale(1)', opacity: 1 }], 230);
    await anima(carimbo, [{ transform: 'rotate(-20deg) scale(2.1)', opacity: 0 }, { transform: 'rotate(-8deg) scale(.94)', opacity: 1, offset: .7 }, { transform: 'rotate(-8deg) scale(1)', opacity: 1 }], 280);
    if (viva()) this.desenharFolha();
  }

  /** Marcou como enviado: a carta voa para a mão do Helpy. Devolve a função que tira ela de lá. */
  async despachar() {
    const env = this.lugar()?.querySelector('.env');
    const av = CartaEmail.avatar();
    if (env?.animate && av && !CartaEmail.parado) {
      const de = env.getBoundingClientRect();
      const a = av.getBoundingClientRect();
      const copia = env.cloneNode(true);
      copia.style.cssText += `position:fixed; left:${de.left}px; top:${de.top}px; width:${de.width}px; height:${de.height}px; margin:0; z-index:950; pointer-events:none;`;
      document.body.appendChild(copia);
      env.parentElement.style.visibility = 'hidden';
      const dx = a.left + a.width * .93 - (de.left + de.width / 2);
      const dy = a.top + a.height * .62 - (de.top + de.height / 2);
      const k = a.width * .46 / de.width;
      await CartaEmail.animar(copia, [
        { transform: 'none' },
        { transform: 'translate(-18px, 6px) rotate(-4deg)', offset: .2 },
        { transform: `translate(${dx * .6}px, ${dy * .5 - 90}px) rotate(8deg) scale(${(1 + k) / 2.4})`, offset: .65 },
        { transform: `translate(${dx}px, ${dy}px) rotate(8deg) scale(${k})` },
      ], 820, { easing: 'ease-in-out' });
      copia.remove();
    }
    return this.naMaoDoHelpy();
  }

  // ---------- Os passos ----------
  async criar() {
    const vez = this.vez;
    const lista = this.marcadosDaLista();
    const r = Email.rascunho(lista);
    if (!r.ok) return;
    if (!this.escrita) {
      this.ocupado = true;
      this.desenharHelpy();
      await this.escrever(r.mensagem);
      if (vez !== this.vez) return;
      this.ocupado = false;
    }
    const aberto = Email.criar(lista);
    if (aberto) {
      const lacrada = this.passo === 3;   // escrever de novo: a carta reabre para copiar a tabela outra vez
      this.passo = 2;
      this.fala = Email.falaCriou(aberto);
      if (lacrada) this.desenharFolha();
    }
    this.desenharHelpy();   // bloqueou a aba: a folha já está escrita e o próximo clique abre na hora
  }

  async copiar() {
    const vez = this.vez;
    const g = this.grupo();
    const lista = this.marcadosDaLista();
    const r = Email.rascunho(lista);
    if (this.tipo === 'volumes' && !r.ok) { Efeitos.toast(`Só dá para cobrar com tickets de Sem integração de um cliente (${r.motivo}).`, { icone: ic('alerta'), tipo: 'alerta' }); return; }
    let texto = null;   // o que ainda falta escrever na folha
    if (this.tipo === 'normal') {
      if (!(await Email.copiar(lista, Planilha.COLUNAS_EMAIL, g.nome)) || vez !== this.vez) return;
      if (this.passo === 3) return;      // já está lacrada: só copiou de novo
    } else {
      texto = Email.textoCobranca(lista.length, g.nome);
      if (!(await Email.cobrar(lista, texto, Planilha.COLUNAS_EMAIL, g.nome)) || vez !== this.vez) return;
      this.fala = '';
      const relida = this.passo === 3 || this.escrita;
      Object.assign(this, { mensagem: texto, passo: 2, escrita: false });
      if (relida) this.desenharFolha();
    }
    if (texto) {
      this.ocupado = true;
      this.desenharHelpy();
      await this.escrever(texto);
      if (!CartaEmail.parado) await CartaEmail.espera(350);
      if (vez !== this.vez) return;
      this.ocupado = false;
    }
    await this.concluir();
  }
  async concluir() { this.passo = 3; this.fala = ''; this.desenharHelpy(); await this.fechar(); }

  /** Planilha ou imagem: baixa o arquivo e põe na carta como anexo. De novo: tira. */
  async anexar(formato) {
    if (this.anexos.delete(formato)) { this.fala = ''; this.atualizarCabeca(); this.desenharHelpy(); return; }
    const vez = this.vez;
    const nome = await Email.baixar(this.marcadosDaLista(), Planilha.COLUNAS_EMAIL, this.grupo()?.nome, formato);
    if (!nome || vez !== this.vez) return;
    this.anexos.set(formato, nome);
    this.fala = `${formato === 'imagem' ? 'Imagem anexada' : 'Planilha anexada'}! 📎 Ela tá nos Downloads, é só arrastar pro Outlook`;
    this.atualizarCabeca();
    this.desenharHelpy();
  }

  /** ← : envelope lacrado abre de novo; folha aberta volta para a caixa. */
  voltar() {
    this.fala = '';
    if (this.passo === 3) { this.vez += 1; this.passo = 2; this.desenharPainel(); return; }
    if (this.passo === 2 && this.tipo === 'normal' && !this.soTabela()) { this.vez += 1; this.passo = 1; this.desenharPainel(); return; }
    this.guardar();
  }

  aoMudar(e) { if (this.tipo && Email.aoMarcar(e, this.op.marcados, this.lista())) this.atualizarFolha(); }

  /** Clique na caixa, na folha ou nos ícones. */
  async aoClicar(e) {
    const alvo = (s) => e.target.closest(s);
    if (this.gravando) return;   // um clique só: nada muda enquanto marca como enviado
    const item = alvo('.cx-item');
    if (item) {
      if (!item.classList.contains('na-mesa')) await this.abrir(item.dataset.cxTipo, decodeURIComponent(item.dataset.cxChave) || null);
      return;
    }
    if (this.ocupado || !this.tipo) return;
    const cliente = alvo('[data-carta-cliente]');
    if (cliente) { await this.abrir(this.tipo, decodeURIComponent(cliente.dataset.cartaCliente), { animar: false }); return; }
    if (alvo('[data-carta-trocar]')) { this.preparar(this.tipo, null); this.desenharPainel(); return; }
    if (alvo('[data-carta-voltar]')) { this.voltar(); return; }
    if (alvo('[data-email-criar]')) { await this.criar(); return; }
    if (alvo('[data-email-copiar]')) { await this.copiar(); return; }
    const formato = alvo('[data-email-anexar]')?.dataset.emailAnexar;
    if (formato) { await this.anexar(formato); return; }
    if (alvo('[data-email-enviado]')) {
      const lista = this.op.paraMarcar(this.marcadosDaLista());
      const grupo = this.grupo();
      if (!lista.length) return;
      this.vez += 1;
      this.gravando = true;
      this.desenharHelpy();
      let soltar = null;
      try { soltar = await this.despachar(); await this.op.enviado(lista, grupo); } finally { this.gravando = false; setTimeout(() => soltar?.(), 4500); if (this.tipo) this.desenhar(); }
    }
  }
}

window.CartaEmail = CartaEmail;
