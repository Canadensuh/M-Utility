/* =========================================================
   carta.js — Enviar e-mail é escrever uma CARTA
   (página Enviar E-mail e Minha Mesa usam esta mesma tela)
   Em cima: a bandeja com as 3 cartas (Enviar · Cobrando · + Volumes) e os passos.
   Embaixo: a folha. O texto é escrito letra por letra; ao copiar, a tabela entra
   na folha, a folha vai para o envelope, que é lacrado e ganha o selo.
   A cópia sai sempre no clique: a animação nunca segura o trabalho.
   ========================================================= */

class CartaEmail {
  static TIPOS = [
    { id: 'normal', titulo: 'Enviar', passos: [[1, 'Criar'], [2, 'Copiar'], [3, 'Enviado']] },
    { id: 'cobrando', titulo: 'Cobrando', passos: [[2, 'Copiar'], [3, 'Pronta']] },
    { id: 'volumes', titulo: '+ Volumes', passos: [[2, 'Copiar'], [3, 'Enviado']] },
  ];

  /**
   * op: { topo(), painel() → elementos · lista() → tickets da tabela · marcados (Set) · paraMarcar(lista)
   *       cabeca(tipo) → HTML do título da folha · rotulo() · vazio() → HTML sem tickets
   *       enviado(lista) → grava "E-mail enviado" · dizer(html) → fala do Helpy · mudou(tipo)? }
   */
  constructor(op) { this.op = op; this.vez = 0; this.zerar(); }

  zerar(tipo = 'normal') {
    this.vez += 1;            // cancela a animação que estiver rodando
    this.tipo = tipo;
    this.passo = tipo === 'normal' ? 1 : 2;
    this.escrita = false;     // a folha já tem o texto?
    this.mensagem = null;     // cobrança: o texto sorteado
    this.ocupado = false;
  }
  get info() { return CartaEmail.TIPOS.find((t) => t.id === this.tipo); }
  marcadosDaLista() { return this.op.lista().filter((v) => this.op.marcados.has(v.numero)); }
  static get parado() { return matchMedia('(prefers-reduced-motion: reduce)').matches; }
  static espera(ms) { return new Promise((ok) => setTimeout(ok, ms)); }
  /** Anima e espera acabar (com limite: numa aba escondida a animação para, e isto não pode travar). */
  static animar(alvo, quadros, ms, extra = {}) {
    const a = alvo.animate(quadros, { duration: ms, easing: 'cubic-bezier(.3, .7, .3, 1)', fill: 'both', ...extra });
    return Promise.race([a.finished, CartaEmail.espera(ms + 150).then(() => a.finish())]).catch(() => {});
  }

  // ---------- Desenho ----------
  desenhar() { this.op.mudou?.(this.tipo); this.desenharTopo(); this.desenharPainel(); }

  desenharTopo() {
    const el = this.op.topo();
    if (!el) return;
    const lista = this.tipo === 'cobrando' ? [] : this.marcadosDaLista();
    const r = Email.rascunho(lista);
    const n = lista.length;
    const semCriar = this.tipo === 'normal' && n > 0 && !r.ok;   // outros tipos, vários clientes: só a tabela
    if (semCriar && this.passo < 2) this.passo = 2;
    const p = this.passo;
    const primeiro = this.tipo === 'normal' && !semCriar ? 1 : 2;
    const parado = this.ocupado || (this.tipo !== 'cobrando' && !n);
    const botao = (attr, icone, texto, { cor = '', off = parado } = {}) => `<button type="button" class="btn ${cor}" ${attr} ${off ? 'disabled' : ''}>${ic(icone)} ${texto}</button>`;
    const forte = 'btn-primary';
    let acoes;
    if (p === 1) acoes = botao('data-email-criar', 'envelope', this.ocupado ? 'Escrevendo…' : 'Criar e-mail', { cor: forte });
    else if (this.tipo === 'cobrando') acoes = botao('data-email-copiar', 'copiar', this.ocupado ? 'Escrevendo…' : p === 3 ? 'Copiar outra' : 'Copiar', { cor: forte });
    else if (p === 2 && this.tipo === 'volumes') acoes = botao('data-email-copiar', 'copiar', this.ocupado ? 'Escrevendo…' : n && !r.ok ? r.motivo : 'Copiar', { cor: forte, off: parado || !r.ok });
    else if (p === 2) {
      acoes = botao('data-email-copiar', 'copiar', r.ok || !n ? 'Copiar' : 'Copiar tabela', { cor: forte })
        + botao('data-email-baixar="planilha"', 'planilha', 'Planilha') + botao('data-email-baixar="imagem"', 'imagem', 'Imagem');
    } else {
      const m = this.op.paraMarcar(lista).length;
      acoes = botao('data-email-enviado', 'check', m ? `Marcar ${m} como enviado` : 'Já enviado', { cor: forte, off: this.ocupado || !m });
    }
    const trilha = this.info.passos.map(([k, titulo], i) => {
      const pulado = k === 1 && semCriar;
      const fechado = pulado || this.ocupado || (k === 3 && (this.tipo === 'normal' ? !n : !this.escrita));
      return `<li class="${k === p ? 'atual' : pulado ? 'pulado' : k < p ? 'feito' : ''}">
        <button type="button" data-email-passo="${k}" ${fechado ? 'disabled' : ''} ${k === p ? 'aria-current="step"' : ''}>
          ${pulado ? '' : `<span class="email-n" aria-hidden="true">${k < p ? ic('check') : i + 1}</span>`}<span class="email-t">${pulado ? r.motivo : titulo}</span></button></li>`;
    }).join('');
    el.innerHTML = `
      <div class="carta-bandeja" role="group" aria-label="Tipo de e-mail">
        ${CartaEmail.TIPOS.map((t) => `
          <button type="button" class="bandeja-carta carta-cor-${t.id}" data-carta-tipo="${t.id}" aria-pressed="${t.id === this.tipo}">
            <span class="bandeja-env" aria-hidden="true"><i></i><b></b></span><span class="bandeja-nome">${t.titulo}</span></button>`).join('')}
      </div>
      <div class="email-passos">
        <button type="button" class="btn email-voltar" data-email-passo="${p - 1}" ${p <= primeiro || this.ocupado ? 'disabled' : ''}>← Voltar</button>
        <ol class="email-trilha" aria-label="Passos do e-mail">${trilha}</ol>
        <div class="email-acoes">${acoes}</div>
      </div>`;
  }

  /** O texto da folha: o do e-mail de Sem integração, ou a cobrança sorteada. */
  texto() { return this.tipo === 'normal' ? Email.rascunho(this.marcadosDaLista()).mensagem || null : this.mensagem; }
  /** Outros tipos ou vários clientes: não há texto pronto, a folha leva só a tabela. */
  soTabela() { const l = this.marcadosDaLista(); return this.tipo === 'normal' && l.length > 0 && !Email.rascunho(l).ok; }

  desenharPainel() {
    const el = this.op.painel();
    if (!el) return;
    const comTabela = this.tipo !== 'cobrando';
    const lista = comTabela ? this.op.lista() : [];
    el.style.minHeight = '';
    if (comTabela && !lista.length) { el.innerHTML = this.op.vazio(); return; }
    if (this.passo === 3) { el.innerHTML = `<div class="carta-cena">${this.envelope(true)}</div>`; return; }
    const texto = this.escrita ? this.texto() : null;
    const linhas = (parte, vazias) => (texto ? texto[parte] : Array(vazias).fill('')).map((t) => `<p>${TicketUI.esc(t)}</p>`).join('');
    el.innerHTML = `
      <article class="carta carta-cor-${this.tipo} ${this.soTabela() ? 'so-tabela' : ''} ${texto ? '' : 'em-branco'}">
        <header class="email-titulo">${this.op.cabeca(this.tipo)}${comTabela ? `<span class="contador" data-email-conta>${this.marcadosDaLista().length}/${lista.length}</span>` : ''}</header>
        <div class="carta-rola">
          <div class="carta-texto carta-antes">${linhas('antes', 2)}</div>
          ${comTabela ? `<div class="carta-tabela">${Email.tabela(lista, { colunas: Planilha.COLUNAS_EMAIL, marcados: this.op.marcados })}</div>` : ''}
          <div class="carta-texto carta-depois">${linhas('depois', this.tipo === 'volumes' ? 2 : 1)}</div>
        </div>
      </article>`;
  }

  /** Mudou uma caixinha: conta de novo e acerta o texto (volume / volumes) sem redesenhar a tabela. */
  atualizarFolha() {
    this.desenharTopo();
    const el = this.op.painel();
    const conta = el?.querySelector('[data-email-conta]');
    if (conta) conta.textContent = `${this.marcadosDaLista().length}/${this.op.lista().length}`;
    const folha = el?.querySelector('.carta');
    if (!folha || this.tipo !== 'normal') return;
    folha.classList.toggle('so-tabela', this.soTabela());
    const m = this.texto();
    if (this.escrita && m) this.preencher(folha, m);
  }
  preencher(folha, m) {
    ['antes', 'depois'].forEach((parte) => {
      folha.querySelector(`.carta-${parte}`).innerHTML = m[parte].map((t) => `<p>${TicketUI.esc(t)}</p>`).join('');
    });
    folha.classList.remove('em-branco');
  }

  /** O envelope: costas (aba e lacre) e frente (destinatário, selo e carimbo). virado = já mostrando a frente. */
  envelope(virado) {
    const lista = this.tipo === 'cobrando' ? [] : this.marcadosDaLista();
    const nomes = [...new Set(lista.map((v) => String(v.cliente_nome || '').trim() || 'Sem cliente'))];
    const para = !lista.length ? 'Cobrança' : nomes.length > 1 ? `${nomes.length} clientes` : nomes[0];
    const sub = lista.length ? `${lista.length} volume${lista.length > 1 ? 's' : ''}` : 'Pronta para colar';
    const hoje = new Date();
    const dia = hoje.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
    return `
      <div class="env carta-cor-${this.tipo} ${virado ? 'virado' : ''}" role="img" aria-label="Carta lacrada: ${TicketUI.esc(para)}, ${sub}">
        <div class="env-costas"><i class="env-fundo"></i><i class="env-aba"></i><i class="env-bolso"></i><b class="env-lacre">M</b></div>
        <div class="env-frente">
          <span class="env-de">M-Utility<br>Filial Extrema</span>
          <span class="env-selo"><img src="assets/logo.png" alt="" /><small>ETR</small></span>
          <span class="env-carimbo"><b>${dia}</b><small>${hoje.getFullYear()}</small></span>
          <span class="env-para"><small>${lista.length ? 'Para' : 'Carta'}</small><strong>${TicketUI.esc(para)}</strong><em>${sub}</em></span>
        </div>
      </div>`;
  }

  // ---------- Animações ----------
  /** Escreve a folha letra por letra (no máximo 1,9 s: o navegador só abre o Outlook pouco depois do clique). */
  async escrever(m) {
    const vez = this.vez;
    const folha = this.op.painel()?.querySelector('.carta');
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
    const dura = Math.min(1900, total * 20);
    const ini = performance.now();
    while (vez === this.vez && folha.isConnected) {
      const f = Math.min(1, (performance.now() - ini) / dura);
      mostrar(Math.floor(f * total));
      if (f >= 1) break;
      await CartaEmail.espera(16);
    }
    ps.forEach(({ p, t }) => { p.textContent = t; });
  }

  /** A tabela entra na folha, a folha vai para o envelope, lacra, vira e recebe o selo. */
  async fechar() {
    const vez = this.vez;
    const el = this.op.painel();
    const folha = el?.querySelector('.carta');
    if (!folha?.animate || CartaEmail.parado) { if (vez === this.vez) this.desenharPainel(); return; }
    const anima = CartaEmail.animar;

    // 1) a tabela sobe para o lugar dela, entre o texto e o "Atenciosamente"
    const tabela = folha.querySelector('.carta-tabela');
    if (tabela && !folha.classList.contains('so-tabela')) {
      const pecas = [tabela, folha.querySelector('.carta-depois')];
      const antes = pecas.map((x) => x.getBoundingClientRect().top);
      folha.classList.add('montada');
      const [a, b] = pecas.map((x, i) => antes[i] - x.getBoundingClientRect().top);
      await Promise.all([
        anima(pecas[0], [{ transform: `translateY(${a}px)` }, { transform: `translateY(${a / 2 - 12}px) rotate(-.6deg)` }, { transform: 'none' }], 480),
        anima(pecas[1], [{ transform: `translateY(${b}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 480),
      ]);
      if (vez !== this.vez || !folha.isConnected) return;
    }

    // 2) a folha encolhe por cima do envelope aberto e escorrega para dentro
    const caixa = folha.getBoundingClientRect();
    const alto = Math.min(caixa.height, innerHeight * .8);
    const copia = folha.cloneNode(true);
    el.innerHTML = `<div class="carta-cena" inert>${this.envelope(false)}</div>`;
    const env = el.querySelector('.env');
    const viva = () => vez === this.vez && env.isConnected;
    const E = env.getBoundingClientRect();
    const k = Math.min((E.width - 34) / caixa.width, (E.height - 26) / alto);
    copia.classList.add('env-folha');
    Object.assign(copia.style, { width: `${caixa.width}px`, height: `${alto}px` });
    const fundo = env.querySelector('.env-fundo');
    const aba = env.querySelector('.env-aba');
    fundo.after(copia);
    const x = (E.width - caixa.width * k) / 2;
    const em = (px, py, s) => ({ transform: `translate(${px}px, ${py}px) scale(${s})` });
    const acima = em(x, -alto * k * .72, k);
    [fundo, env.querySelector('.env-bolso'), aba].forEach((p) => anima(p, [{ translate: '0 90px', opacity: 0 }, { translate: '0 0', opacity: 1 }], 420));
    await anima(copia, [em(caixa.left - E.left, caixa.top - E.top, 1), acima], 520);
    if (!viva()) return;
    await anima(copia, [acima, em(x, 13, k)], 380, { easing: 'cubic-bezier(.5, 0, .4, 1)' });
    if (!viva()) return;

    // 3) a aba desce e o lacre carimba
    env.classList.add('fechando');
    await anima(aba, [{ transform: 'rotateX(180deg)' }, { transform: 'rotateX(0deg)' }], 300);
    if (!viva()) return;
    copia.remove();
    env.classList.add('lacrado');
    anima(env.querySelector('.env-lacre'), [{ transform: 'scale(2.6)', opacity: 0 }, { transform: 'scale(.9)', opacity: 1, offset: .7 }, { transform: 'scale(1)', opacity: 1 }], 260);
    await CartaEmail.espera(480);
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
    await anima(carimbo, [{ transform: 'rotate(-14deg) scale(1.9)', opacity: 0 }, { transform: 'rotate(-14deg) scale(1)', opacity: .8 }], 200);
    if (viva()) this.desenharPainel();
  }

  /** Marcou como enviado: a carta sai voando. */
  async despachar() {
    const env = this.op.painel()?.querySelector('.env');
    if (!env?.animate || CartaEmail.parado) return;
    await CartaEmail.animar(env, [{ transform: 'none' }, { transform: 'translate(-26px, 8px) rotate(-4deg)', offset: .3 }, { transform: 'translate(90vw, -220px) rotate(14deg) scale(.6)' }],
      620, { easing: 'cubic-bezier(.5, 0, .7, .4)' });
  }

  // ---------- Cliques ----------
  trocar(tipo) {
    this.zerar(tipo);
    this.desenhar();
    const folha = this.op.painel()?.querySelector('.carta');
    if (folha?.animate && !CartaEmail.parado) folha.animate([{ transform: 'translateY(-26px) scale(.97)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2, .8, .3, 1)' });
  }
  irAo(passo) {
    this.vez += 1;
    this.passo = passo;
    if (passo > 1 && this.tipo === 'normal') this.escrita = true;
    this.desenhar();
  }

  async criar() {
    const vez = this.vez;
    const lista = this.marcadosDaLista();
    const r = Email.rascunho(lista);
    if (!r.ok) return;
    if (!this.escrita) {
      this.ocupado = true;
      this.desenharTopo();
      await this.escrever(r.mensagem);
      if (vez !== this.vez) return;
      this.ocupado = false;
    }
    const aberto = Email.criar(lista);
    if (aberto) { this.passo = 2; this.op.dizer(Email.falaCriou(aberto)); }
    this.desenharTopo();   // bloqueou a aba: a folha já está escrita e o próximo clique abre na hora
  }

  async copiar() {
    const vez = this.vez;
    const lista = this.tipo === 'cobrando' ? [] : this.marcadosDaLista();
    if (this.tipo === 'normal') {
      if (!(await Email.copiar(lista, Planilha.COLUNAS_EMAIL, this.op.rotulo())) || vez !== this.vez) return;
      this.op.dizer('Copiado! 📋');
    } else {
      const texto = Email.textoCobranca(lista.length);
      if (!(await Email.cobrar(lista, texto, Planilha.COLUNAS_EMAIL, lista.length ? this.op.rotulo() : '')) || vez !== this.vez) return;
      this.op.dizer('Cobrança copiada! 📋');
      Object.assign(this, { mensagem: texto, passo: 2, escrita: false, ocupado: true });
      this.desenhar();
      await this.escrever(texto);
      if (!CartaEmail.parado) await CartaEmail.espera(350);
      if (vez !== this.vez) return;
      this.ocupado = false;
    }
    await this.concluir();
  }
  async concluir() { this.passo = 3; this.desenharTopo(); await this.fechar(); }

  aoMudar(e) { if (Email.aoMarcar(e, this.op.marcados, this.op.lista())) this.atualizarFolha(); }

  /** Clique na bandeja, nos passos ou nos botões da carta. */
  async aoClicar(e) {
    const alvo = (s) => e.target.closest(s);
    if (this.gravando) return;   // um clique só: nada muda enquanto marca como enviado
    const tipo = alvo('[data-carta-tipo]')?.dataset.cartaTipo;
    if (tipo) { if (tipo !== this.tipo || this.passo === 3) this.trocar(tipo); return; }
    if (this.ocupado) return;
    const ir = alvo('[data-email-passo]');
    if (ir) { const p = Number(ir.dataset.emailPasso); if (p !== this.passo) this.irAo(p); return; }
    if (alvo('[data-email-criar]')) { await this.criar(); return; }
    if (alvo('[data-email-copiar]')) { await this.copiar(); return; }
    const formato = alvo('[data-email-baixar]')?.dataset.emailBaixar;
    if (formato) {
      const vez = this.vez;
      if (!(await Email.baixar(this.marcadosDaLista(), Planilha.COLUNAS_EMAIL, this.op.rotulo(), formato)) || vez !== this.vez) return;
      this.op.dizer(`${formato === 'imagem' ? 'Imagem baixada' : 'Planilha baixada'}! 📎`);
      await this.concluir();
      return;
    }
    if (alvo('[data-email-enviado]')) {
      const lista = this.op.paraMarcar(this.marcadosDaLista());
      if (!lista.length) return;
      this.vez += 1;
      this.gravando = true;
      try { await this.despachar(); await this.op.enviado(lista); } finally { this.gravando = false; }
    }
  }
}

window.CartaEmail = CartaEmail;
