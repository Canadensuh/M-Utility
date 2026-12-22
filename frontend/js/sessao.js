/* =========================================================
   sessao.js — sessão do usuário logado e proteção das telas
   A sessão fica no sessionStorage (uma por aba: dá para abrir
   o usuário e o administrador lado a lado no mesmo navegador).
   Com "Manter conectado", fica também no localStorage.
   ========================================================= */

const Sessao = {
  CHAVE: 'mutility-sessao',

  ler() {
    for (const area of [sessionStorage, localStorage]) {
      try {
        const bruto = area.getItem(this.CHAVE);
        if (bruto) return JSON.parse(bruto);
      } catch { /* armazenamento indisponível ou valor corrompido */ }
    }
    return null;
  },

  salvar(sessao, lembrar = false) {
    const texto = JSON.stringify(sessao);
    try { sessionStorage.setItem(this.CHAVE, texto); } catch {}
    try {
      if (lembrar) localStorage.setItem(this.CHAVE, texto);
      else localStorage.removeItem(this.CHAVE);
    } catch {}
  },

  /** Atualiza dados do usuário guardados na sessão (ex.: o nome e o gênero do Helpy). */
  atualizarUsuario(campos) {
    for (const area of [sessionStorage, localStorage]) {
      try {
        const s = JSON.parse(area.getItem(this.CHAVE) || 'null');
        if (s?.usuario) { Object.assign(s.usuario, campos); area.setItem(this.CHAVE, JSON.stringify(s)); }
      } catch { /* armazenamento indisponível */ }
    }
  },

  limpar() {
    try { sessionStorage.removeItem(this.CHAVE); } catch {}
    try { localStorage.removeItem(this.CHAVE); } catch {}
  },

  /** Os cargos: Colaborador (usuario), Suporte e Administrador. */
  ROTULOS: { usuario: 'Colaborador', suporte: 'Suporte', admin: 'Administrador' },

  /** As bases da empresa (escolhidas logo depois do login). Por enquanto, uma só. */
  BASES: [
    // prefixo, nomeEtiqueta e cidade: a etiqueta de rota do Crossdocking (etr9502482 · ETR EXTREMA MG · EXTREMA)
    { id: 'etr', sigla: 'ETR', nome: 'Extrema MG', uf: 'MG', titulo: 'ETR - Extrema MG', prefixo: 'etr', nomeEtiqueta: 'ETR EXTREMA MG', cidade: 'EXTREMA' },
  ],
  base() {
    const id = this.ler()?.base;
    return this.BASES.find((b) => b.id === id) || null;
  },
  /** Guarda a base na sessão (nas duas áreas em que ela estiver). */
  escolherBase(id) {
    if (!this.BASES.some((b) => b.id === id)) return false;
    for (const area of [sessionStorage, localStorage]) {
      try {
        const s = JSON.parse(area.getItem(this.CHAVE) || 'null');
        if (s) { s.base = id; area.setItem(this.CHAVE, JSON.stringify(s)); }
      } catch { /* armazenamento indisponível */ }
    }
    return true;
  },

  token() { return this.ler()?.token || null; },
  usuario() { return this.ler()?.usuario || null; },

  /**
   * Funções do crachá: sem a lista, o Colaborador usa o Controle NC (como sempre).
   * Com a lista (ex.: CROSS ETR = ['crossdocking']), usa SÓ o que está nela. O administrador usa tudo.
   */
  usa(usuario, funcao) {
    if (!usuario) return false;
    if (usuario.perfil === 'admin') return true;
    if (usuario.perfil === 'suporte') return funcao === 'nc';
    const f = Array.isArray(usuario.funcoes) && usuario.funcoes.length ? usuario.funcoes : null;
    return f ? f.includes(funcao) : funcao === 'nc';
  },
  /** Crachá que só usa o Crossdocking (CROSS ETR). */
  soCross(usuario) { return !!usuario && usuario.perfil !== 'admin' && this.usa(usuario, 'crossdocking') && !['nc', 'nf', 'awb', 'cep'].some((f) => this.usa(usuario, f)); },

  /* ---------- Recursos do crachá (Crachás › painel do crachá › Recursos) ----------
     ambiente: o Ambiente Virtual · conversa: o bate-papo do Helpy (desligada, ele só fala para ajudar no módulo da tela).
     Sem escolha do administrador vale o padrão: o CROSS ETR começa com os dois desligados; o resto, ligados.
     O administrador sempre tem tudo. (O Desafio da Água fica no aguaAdmin.) */
  RECURSOS: [
    { id: 'ambiente', rotulo: 'Ambiente Virtual' },
    { id: 'conversa', rotulo: 'Conversa do Helpy' },
  ],
  recursoPadrao(conta) { return !/^crossetr@/i.test(String(conta?.email || '')); },
  recurso(conta, id) {
    if (!conta) return false;
    if (conta.perfil === 'admin') return true;
    const v = conta.recursos?.[id];
    return typeof v === 'boolean' ? v : this.recursoPadrao(conta);
  },
  /** Sem o Ambiente Virtual: sem o item do menu, o cartão da Página inicial, o controle da mesinha e a página. */
  semAmbiente(usuario) { return !!usuario && !this.recurso(usuario, 'ambiente'); },

  /* ---------- Páginas que cada crachá vê ----------
     O administrador escolhe em Crachás › engrenagem › Páginas que vê (campo "paginas" da conta).
     Sem a escolha, vale o padrão do cargo. O administrador sempre vê tudo.
     funcao: o que a página usa no banco (as funções do crachá saem das páginas marcadas). */
  PAGINAS: [
    { href: 'controle-nc.html', rotulo: 'Controle NC', funcao: 'nc', perfis: ['usuario', 'suporte'] },
    { href: 'historico.html', rotulo: 'Histórico de Tickets', funcao: 'nc', perfis: ['usuario', 'suporte'] },
    { href: 'emails.html', rotulo: 'Enviar E-mail', funcao: 'nc', perfis: ['usuario'] },
    { href: 'estatisticas.html', rotulo: 'Estatísticas', funcao: 'nc', perfis: ['suporte'] },
    { href: 'localizador-awb.html', rotulo: 'Localizador de AWB', funcao: 'awb', perfis: ['usuario'] },
    { href: 'controle-nf.html', rotulo: 'Controle de NF', funcao: 'nf', perfis: ['usuario'] },
    { href: 'localizador-cep.html', rotulo: 'Localizador de CEP', funcao: 'cep', perfis: ['usuario'] },
    { href: 'crossdocking.html', rotulo: 'Crossdocking', funcao: 'crossdocking', perfis: ['usuario'] },
  ],
  /** As páginas que dá para liberar para um cargo. */
  paginasDoCargo(perfil) { return this.PAGINAS.filter((p) => p.perfis.includes(perfil)).map((p) => p.href); },
  /** As páginas que este crachá vê (null = administrador, vê tudo). */
  paginas(usuario) {
    if (!usuario) return [];
    if (usuario.perfil === 'admin') return null;
    const doCargo = this.paginasDoCargo(usuario.perfil);
    if (Array.isArray(usuario.paginas)) return doCargo.filter((h) => usuario.paginas.includes(h));
    if (usuario.perfil === 'suporte') return doCargo;
    if (this.soCross(usuario)) return ['crossdocking.html'];
    return doCargo.filter((h) => h !== 'crossdocking.html' || this.usa(usuario, 'crossdocking'));
  },
  podeAbrir(usuario, href) {
    const lista = this.paginas(usuario);
    return lista === null || lista.includes(href);
  },

  /** Tela inicial de cada perfil depois do login: a primeira página que o crachá vê. */
  destino(usuario) {
    if (!this.ler()?.base) return 'login.html?base=1';   // ainda não escolheu a base em que trabalha
    if (!['usuario', 'suporte', 'admin'].includes(usuario?.perfil)) return 'login.html';
    const lista = this.paginas(usuario);
    // a primeira tela é a Página inicial (a casinha), com todos os módulos que o crachá vê
    return lista === null || lista.length ? this.INICIO : 'login.html?motivo=sem-paginas';
  },
  INICIO: 'pagina-inicial.html',

  /**
   * Protege a página: sem sessão ou com perfil errado, manda para o login
   * (ou para a tela do perfil certo). Retorna o usuário quando pode ficar.
   */
  exigir(perfisPermitidos, { funcao = 'nc' } = {}) {
    const usuario = this.usuario();
    if (!usuario) {
      const volta = encodeURIComponent(location.pathname.split('/').pop() || 'index.html');
      location.replace(`login.html?volta=${volta}`);
      return null;
    }
    if (!this.base()) { location.replace('login.html?base=1'); return null; }   // escolhe a base antes de entrar
    // página da lista (Controle NC, Controle de NF…): vale o que o crachá vê; as outras, a função
    const pagina = location.pathname.split('/').pop() || 'index.html';
    const conhecida = this.PAGINAS.some((p) => p.href === pagina);
    // Meus lembretes: de cada pessoa, todo crachá abre (funcao: null)
    if (!perfisPermitidos.includes(usuario.perfil) || !(conhecida ? this.podeAbrir(usuario, pagina) : funcao === null || this.usa(usuario, funcao))) {
      location.replace(this.destino(usuario));
      return null;
    }
    document.documentElement.classList.add(`perfil-${usuario.perfil}`);
    this.validarNoServidor();
    return usuario;
  },

  /** Se a conta foi suspensa ou apagada, volta para o login. */
  async validarNoServidor() {
    try {
      const { status, ok, dados } = await API.eu();
      if (status === 401) { this.sair('expirou'); return; }
      // o Helpy desta pessoa mudou (em outro computador, por exemplo): aplica aqui também
      // o administrador mudou os clientes do crachá de suporte: a tela recarrega com os novos
      if (ok && dados.perfil !== 'admin' && JSON.stringify(dados.clientes ?? null) !== JSON.stringify(this.usuario()?.clientes ?? null)) {
        this.atualizarUsuario({ clientes: dados.clientes ?? null });
        window.dispatchEvent(new CustomEvent('mutility:nuvem'));
        if (typeof window.atualizar === 'function') window.atualizar(); else if (typeof window.carregar === 'function') window.carregar();
      }
      // o administrador mexeu no Desafio da Água deste crachá (ligou/desligou, deu ou tirou XP e MC)
      if (ok && JSON.stringify(dados.aguaAdmin || null) !== JSON.stringify(this.usuario()?.aguaAdmin || null)) {
        this.atualizarUsuario({ aguaAdmin: dados.aguaAdmin || null });
        window.dispatchEvent(new CustomEvent('mutility:agua-admin'));
      }
      // o administrador mudou as funções do crachá: volta para a tela inicial dele
      if (ok && (JSON.stringify(dados.funcoes || null) !== JSON.stringify(this.usuario()?.funcoes || null)
        || JSON.stringify(dados.paginas || null) !== JSON.stringify(this.usuario()?.paginas || null))) {
        this.atualizarUsuario({ funcoes: dados.funcoes || null, paginas: dados.paginas || null });
        location.replace(this.destino(this.usuario()));
        return;
      }
      // o administrador ligou ou desligou um recurso (Ambiente Virtual, conversa do Helpy): a tela recarrega com o novo
      if (ok && JSON.stringify(dados.recursos || null) !== JSON.stringify(this.usuario()?.recursos || null)) {
        this.atualizarUsuario({ recursos: dados.recursos || null });
        location.reload();
        return;
      }
      if (ok && JSON.stringify(dados.helpy || null) !== JSON.stringify(this.usuario()?.helpy || null)) {
        this.atualizarUsuario({ helpy: dados.helpy || null });
        window.Helpy?.aplicarPerfil?.();
      }
    } catch { /* offline: a própria tela mostra o aviso */ }
  },

  sair(motivo = '') {
    const ir = () => { this.limpar(); location.href = motivo ? `login.html?motivo=${motivo}` : 'login.html'; };
    // saiu pelo botão: o Helpy acena e diz "tchau tchau" antes de sair da conta (sai quando o áudio acaba)
    if (motivo || !window.Helpy?.despedir) { ir(); return; }
    if (this._saindo) return;
    this._saindo = true;
    document.body.classList.add('saindo-conta');
    window.Helpy.despedir().then(ir, ir);
  },

  /** Preenche o menu do usuário no cabeçalho e mostra itens do perfil. */
  montarMenu(usuario) {
    const rotulos = this.ROTULOS;
    document.querySelectorAll('[data-usuario-nome]').forEach((el) => { el.textContent = usuario.nome; });
    document.querySelectorAll('[data-usuario-iniciais]').forEach((el) => {
      el.classList.add('avatar', `perfil-${usuario.perfil}`);
      el.innerHTML = Avatar.conteudo(usuario);
    });
    document.querySelectorAll('[data-usuario-perfil]').forEach((el) => {
      const empresa = ` · ${this.base()?.sigla || 'Setor NC'}`;
      el.textContent = `${rotulos[usuario.perfil] || usuario.perfil}${empresa}`;
    });
    document.querySelectorAll('[data-somente]').forEach((el) => {
      el.hidden = !el.dataset.somente.split(' ').includes(usuario.perfil);
    });
    document.querySelectorAll('[data-acao="sair"]').forEach((botao) => {
      botao.addEventListener('click', () => this.sair());
    });
    window.Conta?.montar(usuario);            // cartão do usuário vira menu (configurações, simulação, sair)
    document.querySelectorAll('[data-inicio]').forEach((link) => { link.href = this.destino(usuario); });
    window.Navegacao?.montar(usuario);          // trilho lateral com as abas (js/navegacao.js)
  },
};

window.Sessao = Sessao;

/* ---------- Avatar das pessoas ----------
   Com foto (campo "foto" da conta): mostra a foto.
   Sem foto (ou se a foto não carregar): ícone colorido do cargo —
   usuário = bonequinho · administrador = coroa.
   A cor de fundo vem da classe perfil-<cargo> do contêiner (base.css). */
const Avatar = {
  ICONES: { usuario: 'usuario', suporte: 'fone', admin: 'coroa' },

  conteudo(pessoa) {
    const icone = `<i class="ic ic-${this.ICONES[pessoa?.perfil] || 'usuario'} av-ico" aria-hidden="true"></i>`;
    const foto = String(pessoa?.foto || '');
    // foto da internet (https) ou uma imagem do próprio M-Utility (pasta assets)
    if (!/^https:\/\//.test(foto) && !/^assets\/[\w.-]+\.(png|jpe?g|webp|gif|svg)$/i.test(foto)) return icone;
    const src = foto.replace(/[&"<>]/g, (c) => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;' }[c]));
    return `${icone}<img class="av-foto" src="${src}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()" />`;
  },

  /** Avatar completo: <span class="avatar perfil-x classe">…</span> */
  html(pessoa, classe = '') {
    return `<span class="avatar perfil-${pessoa?.perfil || 'usuario'} ${classe}" aria-hidden="true">${this.conteudo(pessoa)}</span>`;
  },
};

window.Avatar = Avatar;
