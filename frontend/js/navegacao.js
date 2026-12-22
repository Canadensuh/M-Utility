/* =========================================================
   navegacao.js — trilho lateral com as abas do M-Utility
   Fica no canto esquerdo (de cima a baixo) e muda conforme
   o perfil. Passando o mouse, ele abre e mostra os nomes.
   Montado por Sessao.montarMenu() em todas as telas logadas.
   ========================================================= */

const Navegacao = {
  // a casinha: a primeira tela depois do login, com todos os módulos
  INICIO: { href: 'pagina-inicial.html', ic: 'casa', rotulo: 'Página inicial', desc: 'Todos os módulos' },
  // o segundo item, para todos os crachás: a sala dos Helpys (js/fliperama.js) numa página só dela
  AMBIENTE: { href: 'ambiente-virtual.html', ic: 'controle', rotulo: 'Ambiente Virtual', desc: 'Jogos, chat e escritório' },
  COMUNS: [
    { href: 'controle-nc.html', ic: 'pacote', rotulo: 'Controle NC', desc: 'Volumes no setor NC' },
    { href: 'historico.html', ic: 'arquivo', rotulo: 'Histórico de Tickets', desc: 'Entradas e saídas' },
    { href: 'emails.html', ic: 'envelope', rotulo: 'Enviar E-mail', desc: 'Tickets por cliente' },
  ],
  // Outros utilitários do M-Utility (fora do setor NC), para todos os perfis
  UTILITARIOS: [
    { href: 'localizador-awb.html', ic: 'localizador', rotulo: 'Localizador de AWB', desc: 'Separação por lista' },
    { href: 'controle-nf.html', ic: 'documento', rotulo: 'Controle de NF', desc: 'Notas fiscais da pasta' },
    { href: 'localizador-cep.html', ic: 'pino', rotulo: 'Localizador de CEP', desc: 'Corrige o CEP do cliente' },
  ],
  // Crossdocking: as etiquetas de rota (o CROSS ETR só tem esta; o administrador tem tudo)
  CROSS: { href: 'crossdocking.html', ic: 'etiqueta', rotulo: 'Crossdocking', desc: 'Etiquetas de rota' },
  // de cada pessoa (todos os crachás): os lembretes marcados com o Helpy
  PESSOAL: { href: 'lembretes.html', ic: 'sino', rotulo: 'Meus lembretes', desc: 'O Helpy te avisa na hora' },
  ADMIN: [
    { href: 'estatisticas.html', ic: 'grafico', rotulo: 'Estatísticas', desc: 'Números do setor' },
    { href: 'clientes.html', ic: 'predio', rotulo: 'Clientes', desc: 'Nome, CNPJ e cor' },
    { href: 'criar-conta.html', ic: 'cracha', rotulo: 'Crachás', desc: 'Contas e perfis' },
    { href: 'localizar.html', ic: 'pastas', rotulo: 'Localizar', desc: 'Meses e arquivos' },
    { href: 'console.html', ic: 'terminal', rotulo: 'Console', desc: 'Comandos de texto' },
    { href: 'auditoria.html', ic: 'olho', rotulo: 'Registro de Auditoria', desc: 'Quem fez o quê' },
  ],

  itens(usuario) {
    if (usuario.perfil === 'admin') return [...this.COMUNS, ...this.ADMIN];
    const pode = (i) => Sessao.podeAbrir(usuario, i.href);
    if (usuario.perfil === 'suporte') {
      // o suporte confere os pendentes: a mesa da base, o histórico e as estatísticas (dos clientes do crachá)
      const base = Sessao.base();
      return [
        { ...this.COMUNS[0], rotulo: base ? `Mesa ${base.sigla}` : 'Mesa', desc: base ? base.titulo : 'Volumes no setor NC' },
        this.COMUNS[1],
        this.ADMIN[0],
      ].filter(pode);
    }
    const comuns = this.COMUNS.filter(pode);
    // sem nenhuma página do setor NC (ex.: CROSS ETR, só o Controle de NF): os utilitários sobem para o lugar delas
    return comuns.length ? comuns : this._utilitarios(usuario);
  },
  /** Os utilitários de fora do setor NC, só os que o crachá vê (Crachás › Páginas que vê). */
  _utilitarios(usuario) {
    const todos = [...this.UTILITARIOS, this.CROSS];
    return usuario.perfil === 'admin' ? todos : todos.filter((i) => Sessao.podeAbrir(usuario, i.href));
  },
  utilitarios(usuario) {
    if (usuario.perfil !== 'admin' && !this.COMUNS.some((i) => Sessao.podeAbrir(usuario, i.href))) return [];   // já estão em itens()
    return usuario.perfil === 'suporte' ? [] : this._utilitarios(usuario);
  },

  /** Um item do trilho. */
  _item(i, atual) {
    const ativo = i.href === atual;
    return `<li><a href="${i.href}" class="trilho-item ${ativo ? 'ativo' : ''}" ${ativo ? 'aria-current="page"' : ''} title="${i.rotulo}">
      <span class="trilho-ico"><i class="ic ic-${i.ic}" aria-hidden="true"></i></span>
      <span class="trilho-rotulo"><strong>${i.rotulo}</strong><small>${i.desc}</small></span>
    </a></li>`;
  },

  /**
   * Os módulos que este crachá vê, em grupos (o trilho e a Página inicial usam a mesma lista).
   * → [{ id, titulo, itens: [{ href, ic, rotulo, desc }] }]
   */
  modulos(usuario) {
    const itens = this.itens(usuario);
    const doSetor = itens.some((i) => this.COMUNS.some((c) => c.href === i.href));
    const grupos = [
      { id: 'setor', titulo: doSetor ? 'Setor NC' : 'Módulos', itens },
      { id: 'utilitarios', titulo: 'Utilitários', itens: this.utilitarios(usuario) },
      { id: 'pessoal', titulo: 'Pessoal', itens: [this.PESSOAL] },
    ];
    return grupos.filter((g) => g.itens.length);
  },

  montar(usuario) {
    if (document.querySelector('.trilho')) return;
    const atual = location.pathname.split('/').pop() || 'index.html';
    const nav = document.createElement('nav');
    nav.className = 'trilho';
    nav.setAttribute('aria-label', 'Navegação do M-Utility');
    nav.innerHTML = `
      <a href="${Sessao.destino(usuario)}" class="trilho-marca" title="M-Utility — página inicial"><img src="assets/logo.png" alt="" /><span class="trilho-rotulo">M-<b>Utility</b></span></a>
      <ul>
        ${this._item(this.INICIO, atual)}
        ${Sessao.semAmbiente(usuario) ? '' : this._item(this.AMBIENTE, atual)}
        ${this.modulos(usuario).map((g) => `<li class="trilho-sep" role="separator"><span class="trilho-rotulo">${g.titulo}</span></li>
        ${g.itens.map((i) => this._item(i, atual)).join('')}`).join('')}
      </ul>
      <button type="button" class="trilho-item trilho-sair" data-trilho-sair title="Sair da conta">
        <span class="trilho-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg></span>
        <span class="trilho-rotulo"><strong>Sair</strong><small>Deslogar desta conta</small></span>
      </button>`;
    nav.querySelector('[data-trilho-sair]').addEventListener('click', () => Sessao.sair());
    document.body.prepend(nav);
    // muitas abas numa tela baixa: a lista rola e um degradê mostra que tem mais em cima/embaixo
    const lista = nav.querySelector('ul');
    const sombras = () => {
      lista.classList.toggle('tem-acima', lista.scrollTop > 2);
      lista.classList.toggle('tem-abaixo', lista.scrollTop + lista.clientHeight < lista.scrollHeight - 2);
      lista.classList.toggle('tem-direita', lista.scrollLeft + lista.clientWidth < lista.scrollWidth - 2);
    };
    lista.addEventListener('scroll', sombras, { passive: true });
    window.addEventListener('resize', sombras);
    requestAnimationFrame(sombras);
    lista.querySelector('.ativo')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    document.body.classList.add('com-trilho');
  },
};

window.Navegacao = Navegacao;

/* Fade no topo da rolagem: quando a área desce, o conteúdo some aos
   poucos embaixo dos títulos (em vez de um corte seco). */
(() => {
  const AREAS = '.tampo .palco, .tampo .grade-rolagem, .email-tabela-caixa, .email-lista, .console-saida, .placar-corpo, .seq-lista';
  const marcar = (el) => el.classList.toggle('rolado', el.scrollTop > 2);
  document.addEventListener('scroll', (e) => {
    const el = e.target;
    if (el instanceof Element && el.matches(AREAS)) marcar(el);
  }, true);
})();
