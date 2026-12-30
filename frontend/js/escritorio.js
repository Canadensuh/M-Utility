/* =========================================================
   escritorio.js — o escritoriozinho do Helpy (comum às mesas)
   - Helpy em foco: ao dar uma dica, a tela escurece e desfoca,
     com um círculo nítido em volta do balão e do Helpy (3 s).
   - Botões na mesinha: configurações, reorganizar e filtro (se a página passar
     reorganizar / filtrar), cabide (skins) e o controle (Ambiente Virtual: js/fliperama.js,
     baixado só no primeiro clique);
     as opções aparecem no balão do Helpy. Dois cliques no Helpy: ICS com PIN.
   Precisa no HTML: #focoVeu, #helpyFeed, .escritorio,
   #botaoConfig, #painelConfig e #configFoco.
   Uso: const escritorio = Escritorio.montar({ filtrar, reorganizar });   // os dois são opcionais
        escritorio.focar(3000);
   ========================================================= */

const Escritorio = {
  montar({ filtrar = null, reorganizar = null, config = [] } = {}) {
  const CHAVE_FOCO = 'mutility-foco-dica';
  const elVeu = document.getElementById('focoVeu');
  const elConfigFoco = document.getElementById('configFoco');
  let timerFoco = null;

  const focoLigado = () => lerPreferencia(CHAVE_FOCO, 'sim') !== 'nao';
  elConfigFoco.checked = focoLigado();
  elConfigFoco.addEventListener('change', () => salvarPreferencia(CHAVE_FOCO, elConfigFoco.checked ? 'sim' : 'nao'));

  /**
   * Escurece e desfoca a tela, deixando um CÍRCULO nítido em volta do balão
   * e do Helpy. O círculo "fecha" ao entrar e "abre" ao sair (íris).
   */
  let quadroFoco = null;

  /** Centro e raio do círculo: envolve o balão da fala e o escritório do Helpy. */
  function posicionarCirculo() {
    const caixas = [document.getElementById('helpyFeed').lastElementChild, document.querySelector('.escritorio')]
      .filter(Boolean).map((el) => el.getBoundingClientRect());
    if (!caixas.length) return;
    const esq = Math.min(...caixas.map((r) => r.left));
    const dir = Math.max(...caixas.map((r) => r.right));
    const topo = Math.min(...caixas.map((r) => r.top));
    const base = Math.max(...caixas.map((r) => r.bottom));
    elVeu.style.setProperty('--fx', `${(esq + dir) / 2}px`);
    elVeu.style.setProperty('--fy', `${(topo + base) / 2}px`);
    elVeu.style.setProperty('--alvo-r', `${Math.hypot(dir - esq, base - topo) / 2 + 6}px`);
  }

  // Trabalhando (tela de carregamento): o foco fica no Helpy até a operação acabar
  let trabalhando = false;
  function focarTrabalho() {
    trabalhando = true;
    window.Helpy?.som?.('concentrado', { auto: true });
    clearTimeout(timerFoco);
    cancelAnimationFrame(quadroFoco);
    const acompanhar = () => { posicionarCirculo(); quadroFoco = requestAnimationFrame(acompanhar); };
    acompanhar();
    document.body.classList.add('foco-helpy');
    elVeu.classList.add('ativo');
  }
  function soltarTrabalho() { trabalhando = false; soltarFoco(); }
  Escritorio.trabalho = { focar: focarTrabalho, soltar: soltarTrabalho };

  function focarNoHelpy(duracao = 3000) {
    if (!focoLigado() || trabalhando) return;
    clearTimeout(timerFoco);
    cancelAnimationFrame(quadroFoco);
    // O balão ainda está entrando e a lateral pode se acomodar: o círculo acompanha a cada quadro
    const acompanhar = () => { posicionarCirculo(); quadroFoco = requestAnimationFrame(acompanhar); };
    acompanhar();
    document.body.classList.add('foco-helpy');
    elVeu.classList.add('ativo');
    timerFoco = setTimeout(soltarFoco, duracao);
  }
  function soltarFoco() {
    if (trabalhando) return;
    clearTimeout(timerFoco);
    document.body.classList.remove('foco-helpy');
    elVeu.classList.remove('ativo');
    // segue o Helpy até a íris abrir (sem parar um foco novo que já tenha começado)
    setTimeout(() => { if (!elVeu.classList.contains('ativo')) cancelAnimationFrame(quadroFoco); }, 900);
  }
  // Qualquer clique encerra o foco antes dos 3 s (o véu não bloqueia cliques)
  document.addEventListener('pointerdown', () => { if (elVeu.classList.contains('ativo')) soltarFoco(); });

  // ---------- Botões da mesinha: Configurações · Filtro · Cabide ----------
  // As opções aparecem no balão do Helpy (o painel antigo fica escondido, só guarda o "foco" e a impressora).
  const mesa = document.querySelector('.escritorio');
  const temHelpy = () => typeof helpy !== 'undefined';
  const falar = (html, opcoes) => { try { if (temHelpy()) return helpy.dizer(html, opcoes); } catch { /* página sem Helpy */ } return null; };
  const calar = () => { try { if (temHelpy()) helpy.calar(); } catch { /* página sem Helpy */ } };
  const icone = (nome) => (window.ic ? ic(nome) : '');
  const elBotaoConfig = document.getElementById('botaoConfig');
  const elPainelConfig = document.getElementById('painelConfig');
  if (elPainelConfig) elPainelConfig.hidden = true;
  if (elBotaoConfig) { elBotaoConfig.removeAttribute('aria-expanded'); elBotaoConfig.removeAttribute('aria-controls'); elBotaoConfig.classList.add('btn-mesinha'); }

  const SVG_FILTRO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h18l-7 8.5V19l-4 2v-8.5z"/></svg>';
  const SVG_REORGANIZAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4v16M3.5 7.5 7 4l3.5 3.5"/><path d="M17 20V4M13.5 16.5 17 20l3.5-3.5"/></svg>';
  const SVG_AMBIENTE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.5 7h9a5 5 0 0 1 4.9 4l.9 4.6a2.6 2.6 0 0 1-4.6 2.1L16 15.5H8l-1.7 2.2a2.6 2.6 0 0 1-4.6-2.1l.9-4.6a5 5 0 0 1 4.9-4z"/><path d="M7.5 10v3M6 11.5h3"/><circle cx="15.5" cy="10.5" r=".6" fill="currentColor"/><circle cx="17.5" cy="12.5" r=".6" fill="currentColor"/></svg>';
  const SVG_CABIDE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 6.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6"/><path d="M12 11 2.8 17.2A1 1 0 0 0 3.4 19h17.2a1 1 0 0 0 .6-1.8z"/></svg>';
  if (elBotaoConfig && mesa && !mesa.querySelector('#botaoCabide')) {
    // o filtro só aparece onde a página tem o que filtrar (a Minha Mesa do Controle NC)
    const botoes = [
      ...(reorganizar ? [`<button type="button" class="btn-config btn-mesinha btn-reorganizar" id="botaoReorganizar" aria-label="Reorganizar a mesa" title="Reorganizar a mesa">${SVG_REORGANIZAR}</button>`] : []),
      ...(filtrar ? [`<button type="button" class="btn-config btn-mesinha btn-filtro" id="botaoFiltro" aria-label="Filtrar por tipo de NC" title="Filtrar por tipo de NC">${SVG_FILTRO}</button>`] : []),
      `<button type="button" class="btn-config btn-mesinha btn-cabide" id="botaoCabide" aria-label="Vestiário do Helpy" title="Vestiário do Helpy">${SVG_CABIDE}</button>`,
      ...(window.Sessao?.semAmbiente?.(Sessao.usuario()) ? [] : [`<button type="button" class="btn-config btn-mesinha btn-fliperama" id="botaoFliperama" aria-label="Ambiente Virtual" title="Ambiente Virtual">${SVG_AMBIENTE}</button>`]),
    ];
    elBotaoConfig.insertAdjacentHTML('afterend', botoes.join(''));
    // o passo entre os botões encolhe na mesinha estreita (css/helpy.css: --mesinha-passo)
    mesa.querySelectorAll('.btn-mesinha').forEach((b, i) => { b.style.left = `calc(12px + ${i} * var(--mesinha-passo, 38px))`; });
  }

  /**
   * Engrenagem: as configurações num balão só, com interruptores.
   *   Foco [ON | OFF] · Efeitos Sonoros [ON | OFF] · Impressora Zebra [⚙]
   * (mais as opções da página, como o tamanho da etiqueta, também com a engrenagem)
   */
  function oferecerConfig() {
    calar();
    const temImpressora = !!document.getElementById('abrirImpressora');
    const temSom = !!window.Helpy?.ligarSom;
    const chave = (id, rotulo, ligado) => `
      <div class="hcfg-linha">
        <span class="hcfg-rotulo">${rotulo}</span>
        <span class="hcfg-chave" role="radiogroup" aria-label="${rotulo}" data-hcfg="${id}">
          <button type="button" class="hcfg-op ${ligado ? 'ativo' : ''}" role="radio" aria-checked="${ligado}" data-valor="on">ON</button>
          <button type="button" class="hcfg-op ${ligado ? '' : 'ativo'}" role="radio" aria-checked="${!ligado}" data-valor="off">OFF</button>
        </span>
      </div>`;
    const engrenagem = (i, rotulo) => `
      <div class="hcfg-linha">
        <span class="hcfg-rotulo">${rotulo}</span>
        <button type="button" class="btn key--icon hcfg-gear" data-hcfg-abrir="${i}" title="${String(rotulo).replace(/<[^>]*>/g, '').trim()}" aria-label="Abrir ${String(rotulo).replace(/<[^>]*>/g, '').trim()}">${icone('engrenagem')}</button>
      </div>`;
    // as opções da página (ex.: tamanho da etiqueta) e a Zebra: uma linha com a engrenagem cada
    const extras = [
      ...(temImpressora ? [{ rotulo: 'Impressora Zebra', fn: () => {
        document.getElementById('abrirImpressora').click();
        falar('Abri as configurações da Zebra 🖨️ Ajusta aí e testa uma etiqueta!', { humor: 'feliz', atraso: 200, som: '' });
      } }] : []),
      ...config.map((c) => ({ rotulo: String(c.rotulo).replace(/<i [^>]*><\/i>\s*/g, ''), fn: c.fn })),
    ];
    falar(`<p>Configurações ⚙️ O que você quer ajustar?</p>
      <div class="hcfg">
        ${chave('foco', 'Foco', focoLigado())}
        ${temSom ? chave('som', 'Efeitos Sonoros', Helpy.somLigado()) : ''}
        ${extras.map((x, i) => engrenagem(i, x.rotulo)).join('')}
      </div>`, {
      humor: 'piscando', atraso: 150, layout: 'config', som: '',
      aoMostrar: (m) => {
        m.addEventListener('click', (e) => {
          const op = e.target.closest('.hcfg-op');
          if (op) {
            const grupo = op.closest('[data-hcfg]');
            const ligar = op.dataset.valor === 'on';
            grupo.querySelectorAll('.hcfg-op').forEach((b) => { const sim = b === op; b.classList.toggle('ativo', sim); b.setAttribute('aria-checked', String(sim)); });
            if (grupo.dataset.hcfg === 'foco') {
              elConfigFoco.checked = ligar;
              salvarPreferencia(CHAVE_FOCO, ligar ? 'sim' : 'nao');
              Helpy.som?.('ok');
            } else if (grupo.dataset.hcfg === 'som') {
              Helpy.ligarSom(ligar);
              if (ligar) Helpy.som('ok');
            }
            return;
          }
          const gear = e.target.closest('[data-hcfg-abrir]');
          if (gear) extras[Number(gear.dataset.hcfgAbrir)]?.fn();
        });
      },
    });
  }

  /* ---------- VESTIÁRIO: a lojinha de visuais do Helpy ----------
     Abre COMPLETA por cima da mesa (como a loja de roupas de um jogo):
       Gênero (botãozinho no canto de cima, à esquerda)
       Modelo (cabeça, olhos, antena, boca, orelhas) · Skins · Cores · Garrafa · Apelido
     O Helpy grande no palco (e o da mesinha) mostram a prévia na hora; só fica valendo
     no "Salvar visual". Fechou sem salvar: volta tudo como estava.
     Nome, gênero, cor, skin, modelo e garrafa vão para o crachá (banco online) e ficam
     guardados também neste computador. */
  const SVG_COR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 2-2 0-1.4-1.2-1.6-1.2-3 0-1.1.9-2 2-2H17a4 4 0 0 0 4-4c0-3.9-4-7-9-7z"/><circle cx="7.5" cy="11" r="1.3" fill="currentColor"/><circle cx="10" cy="7" r="1.3" fill="currentColor"/><circle cx="15" cy="7.5" r="1.3" fill="currentColor"/></svg>';
  const SVG_MODELO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="7" width="16" height="12" rx="4"/><path d="M12 7V4"/><circle cx="12" cy="3" r="1"/><circle cx="9" cy="13" r="1.2" fill="currentColor"/><circle cx="15" cy="13" r="1.2" fill="currentColor"/><path d="M2 12v2M22 12v2"/></svg>';
  const SVG_GARRAFA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2h4v3l2 3v12a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V8l2-3z"/><path d="M8 13h8"/></svg>';
  const SVG_CENARIO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 15l5-5 4 4 3-3 6 6"/><circle cx="16" cy="8.5" r="1.6"/></svg>';
  const SVG_CHAPEU = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 15V8a5 4 0 0 1 10 0v7"/><path d="M2 16c3 2.5 17 2.5 20 0"/><path d="M7 12.5h10"/></svg>';
  const ABAS_LOJA = [
    { id: 'modelo', titulo: 'Modelo', ico: SVG_MODELO },
    { id: 'skins', titulo: 'Skins', ico: SVG_CABIDE },
    { id: 'chapeus', titulo: 'Chapéus', ico: SVG_CHAPEU },
    { id: 'cores', titulo: 'Cores', ico: SVG_COR },
    { id: 'garrafa', titulo: 'Garrafa', ico: SVG_GARRAFA },
    { id: 'cenario', titulo: 'Cenário', ico: SVG_CENARIO },
    { id: 'apelido', titulo: 'Apelido', ico: icone('caneta') },
  ];
  const APELIDOS = ['Bip', 'Faísca', 'Pixel', 'Chip', 'Bolota', 'Turbo', 'Luna', 'Nina', 'Zezinho', 'Biscoito', 'Pipoca', 'Robozinho', 'Cometa', 'Tico', 'Juju', 'Parafuso'];
  const escH = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  /** Abre o Vestiário (opções: a aba e uma garrafa já na prévia, como quando vem do Desafio da Água). */
  function abrirVestiario({ aba: abaInicial = 'modelo', garrafa = '' } = {}) {
    if (!window.Helpy?.SKINS || document.querySelector('.hloja')) return;
    window.Fliperama?.fechar?.();
    calar();
    const p = Helpy.perfil();
    const salvo = { skin: Helpy.skinAtual(), genero: p.genero, cor: p.cor, nome: p.nome === 'Helpy BOT' ? '' : p.nome, ...Helpy.visualAtual(), cenario: Helpy.cenarioEscolhido() };
    const escolha = { ...salvo };
    let aba = abaInicial;
    let salvou = false;

    // a loja cobre a mesa (o centro da tela); a lateral com o Helpy continua à vista
    const palco = document.querySelector('.mesa > .centro') || document.querySelector('.mesa > .tampo') || document.querySelector('main') || document.body;
    palco.classList.add('com-vestiario');
    const el = document.createElement('div');
    el.className = 'hloja';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Vestiário do Helpy');
    el.dataset.generoFixo = '';
    el.innerHTML = `
      <div class="hloja-moldura">
        <div class="hloja-genero" role="radiogroup" aria-label="Gênero do Helpy">
          <button type="button" class="btn key--icon hloja-genero-op hloja-genero-m" role="radio" data-loja-genero="m" title="Menino" aria-label="Menino">♂</button>
          <button type="button" class="btn key--icon hloja-genero-op hloja-genero-f" role="radio" data-loja-genero="f" title="Menina" aria-label="Menina">♀</button>
        </div>
        <header class="hloja-topo">
          <h2 class="hloja-titulo"><span class="hloja-placa">${SVG_CABIDE} Vestiário</span></h2>
          <span class="hloja-pontos" title="Suas MC · MUTI Coins (Desafio da Água)">${Helpy.iconePontos()}<strong class="hloja-pontos-n">0</strong><small>MC</small></span>
          <button type="button" class="btn key--red key--icon hloja-fechar" aria-label="Fechar o vestiário" title="Fechar (Esc)">${icone('x')}</button>
        </header>
        <div class="hloja-corpo">
          <section class="hloja-palco" aria-label="Prévia">
            <span class="hloja-holofote" aria-hidden="true"></span>
            <span class="hloja-brilhos" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
            <div class="hloja-boneco"></div>
            <div class="hloja-pedestal" aria-hidden="true"><div class="hloja-garrafa"></div></div>
            <div class="hloja-cracha"><small>apelido</small><strong class="hloja-cracha-nome"></strong></div>
          </section>
          <section class="hloja-vitrine">
            <nav class="hloja-abas" role="tablist" aria-label="Seções do vestiário">${ABAS_LOJA.map((a) => `
              <button type="button" class="btn btn-sm hloja-aba" role="tab" data-loja-aba="${a.id}">${a.ico}<span>${a.titulo}</span></button>`).join('')}
            </nav>
            <div class="hloja-itens" role="tabpanel"></div>
          </section>
        </div>
        <footer class="hloja-rodape">
          <button type="button" class="btn hloja-desfazer">${icone('atualizar')} Desfazer</button>
          <button type="button" class="btn btn-primary hloja-salvar">${icone('check')} Salvar visual</button>
        </footer>
      </div>`;
    palco.appendChild(el);

    const modeloDe = (o) => Object.fromEntries(Helpy.PARTES.map((k) => [k, o[k]]));
    const mudancas = () => Object.keys(salvo).filter((k) => String(salvo[k] ?? '') !== String(escolha[k] ?? '')).length;
    // um Helpy pequeno com a escolha de agora, trocando só o que o cartão mostra
    const mini = (o = {}, humor = 'feliz') => {
      const v = { ...escolha, ...o };
      return Helpy.avatar(humor, { genero: v.genero, cor: v.cor, skin: v.skin, modelo: modeloDe(v) });
    };
    const cartao = (campo, valor, thumb, nome, { novo = false, classe = '' } = {}) => {
      const ativo = String(escolha[campo]) === String(valor);
      return `<button type="button" class="btn hloja-card ${classe} ${ativo ? 'ativo btn-primary' : ''}" data-loja-campo="${campo}" data-loja-valor="${escH(valor)}" aria-pressed="${ativo}">
        <span class="hloja-thumb">${thumb}</span>
        <span class="hloja-card-nome">${escH(nome)}</span>
        ${ativo ? `<span class="hloja-equipado" title="Equipado" aria-label="Equipado">${icone('check')}</span>` :(novo ? '<span class="hloja-selo hloja-novo">Novo!</span>' : '')}
      </button>`;
    };
    const secao = (titulo, html, classe = '') => `<div class="hloja-secao"><h3 class="hloja-secao-titulo">${titulo}</h3><div class="hloja-grade ${classe}">${html}</div></div>`;

    const vitrine = () => {
      if (aba === 'modelo') {
        return Helpy.PARTES.filter((parte) => parte !== 'chapeu').map((parte) => secao(Helpy.MODELOS[parte].titulo,
          Helpy.MODELOS[parte].itens.map((i) => cartao(parte, i.id, mini({ [parte]: i.id, skin: 'padrao', chapeu: 'nenhum' }), i.nome, { novo: i.novo, classe: `hloja-rosto hloja-rosto-${parte}` })).join(''))).join('');
      }
      if (aba === 'chapeus') {
        // os chapéus combinam com qualquer skin (a Total Express já vem com o boné dela)
        const aviso = escolha.skin === 'total' ? '<p class="hloja-aviso">🚚 Com a skin <strong>Total Express</strong> o Helpy usa o boné da Total: o chapéu escolhido aparece nas outras skins.</p>' : '';
        const itens = Helpy.MODELOS.chapeu.itens;
        return aviso + secao(`Chapéus <small>${itens.length - 1} chapéus</small>`, itens.map((i) => cartao('chapeu', i.id, mini({ chapeu: i.id, skin: escolha.skin === 'total' ? 'padrao' : escolha.skin }), i.nome, { novo: i.novo, classe: 'hloja-rosto hloja-rosto-chapeu' })).join(''));
      }
      if (aba === 'skins') {
        return secao(`Skins <small>${Helpy.SKINS.length} visuais</small>`, Helpy.SKINS.map((s) => cartao('skin', s.id, mini({ skin: s.id }), s.nome, { novo: s.novo })).join(''));
      }
      if (aba === 'cores') {
        return secao('Cores', Helpy.CORES.map((c) => cartao('cor', c.id, `${mini({ cor: c.id })}<span class="hloja-amostra" style="background:linear-gradient(135deg, ${c.c1}, ${c.c2})"></span>`, c.nome)).join(''));
      }
      if (aba === 'garrafa') {
        // só as garrafas que a pessoa TEM (as exclusivas são compradas na Loja do Desafio da Água), no mesmo cartão da loja
        const card = (g) => {
          const escolhida = escolha.garrafa === g.id;
          const acao = escolhida ? '' : '<span class="btn btn-sm btn-primary">Equipar</span>';
          return Helpy.cartaoGarrafa(g, {
            usando: escolhida, acoes: acao, cls: 'v',
            attrs: `data-loja-campo="garrafa" data-loja-valor="${g.id}" role="button" tabindex="0" aria-pressed="${escolhida}" aria-label="${escH(g.nome)}"`,
          });
        };
        const minhas = Helpy.GARRAFAS.filter((g) => Helpy.garrafaLiberada(g.id));
        const faltam = Helpy.GARRAFAS.length - minhas.length;
        return secao(`Suas garrafas <small>${minhas.length}/${Helpy.GARRAFAS.length}${faltam ? ' · compre mais na Loja do Desafio da Água' : ''}</small>`, minhas.map(card).join(''), 'gloja-grade');
      }
      if (aba === 'cenario') {
        // o cenário da salinha do Helpy (separado da skin; só a Total Express traz o dela junto)
        const cena = (c) => `<span class="hloja-cena sala-${c.id}">${Escritorio.enfeitesSvg()}<span class="hloja-cena-helpy">${mini({ skin: escolha.skin })}</span></span>`;
        const aviso = escolha.skin === 'total' ? '<p class="hloja-aviso">🚚 Com a skin <strong>Total Express</strong> o cenário é o da Total.</p>' : '';
        return aviso + secao('Cenários', Helpy.CENARIOS.map((c) => cartao('cenario', c.id, cena(c), c.nome, { novo: c.novo, classe: 'hloja-card-cena' })).join(''), 'hloja-grade-cenas');
      }
      // apelido
      return `<div class="hloja-apelido">
          <label class="hloja-apelido-campo"><span>Como o seu Helpy se chama?</span>
            <span class="hloja-apelido-linha">
              <input type="text" maxlength="24" autocomplete="off" spellcheck="false" placeholder="Helpy BOT" aria-label="Apelido do Helpy" value="${escH(escolha.nome)}" />
              <button type="button" class="btn key--icon hloja-dado" title="Sortear um apelido" aria-label="Sortear um apelido">${icone('dado')}</button>
            </span>
          </label>
        </div>`;
    };

    const elItens = el.querySelector('.hloja-itens');
    const elBoneco = el.querySelector('.hloja-boneco');
    const desenharPalco = (girar = false) => {
      elBoneco.innerHTML = Helpy.avatar('feliz', { genero: escolha.genero, cor: escolha.cor, skin: escolha.skin, modelo: modeloDe(escolha) });
      el.querySelector('.hloja-garrafa').innerHTML = `<span class="hloja-garrafa-thumb" style="--nivel:.8">${Helpy.garrafaSvg('p', escolha.garrafa)}</span>`;
      el.querySelector('.hloja-cracha-nome').textContent = String(escolha.nome || '').trim() || 'Helpy BOT';
      el.querySelectorAll('[data-loja-genero]').forEach((b) => {
        const sim = b.dataset.lojaGenero === escolha.genero;
        b.classList.toggle('ativo', sim); b.setAttribute('aria-checked', String(sim));
      });
      const n = mudancas();
      el.querySelector('.hloja-pontos-n').textContent = Helpy.moedas().toLocaleString('pt-BR');
      el.querySelector('.hloja-salvar').disabled = !n;
      el.querySelector('.hloja-desfazer').disabled = !n;
      if (girar) {
        const av = elBoneco.querySelector('.helpy-avatar');
        av?.classList.add('trocando');
        setTimeout(() => av?.classList.remove('trocando'), 750);
      }
    };
    const desenharVitrine = () => {
      el.querySelectorAll('[data-loja-aba]').forEach((b) => {
        const ativa = b.dataset.lojaAba === aba;
        b.classList.toggle('ativo', ativa); b.classList.toggle('btn-primary', ativa); b.setAttribute('aria-selected', String(ativa));
      });
      const rolagem = elItens.scrollTop;
      elItens.innerHTML = vitrine();
      elItens.scrollTop = rolagem;
      const campo = elItens.querySelector('.hloja-apelido input');
      if (campo) {
        campo.addEventListener('input', () => { escolha.nome = campo.value; desenharPalco(); });
        campo.addEventListener('keydown', (e) => {
          e.stopPropagation();   // as teclas não vão para os atalhos da página
          if (e.key === 'Enter') { e.preventDefault(); salvarLoja(); }
          if (e.key === 'Escape') fechar();
        });
      }
    };
    // a prévia também no Helpy da mesinha (volta ao normal se fechar sem salvar)
    const previa = (v) => {
      Helpy.usarSkin(v.skin, { salvar: false, cenario: v.cenario });
      Helpy.aplicarPerfil({ genero: v.genero, cor: v.cor });
      Helpy.usarModelo(modeloDe(v));
      Helpy.usarGarrafa(v.garrafa);
    };
    const trocar = (campo, valor) => {
      if (String(escolha[campo]) === String(valor)) return;
      escolha[campo] = valor;
      // provando: "fiu fiu!" (as skins com som próprio tocam o delas: Jingle Bells, risada, sirene)
      Helpy.som?.((campo === 'skin' && Helpy.SOM_DA_SKIN[valor]) || 'fiufiu');
      previa(escolha);
      desenharPalco(true);
      desenharVitrine();
    };

    function fechar() {
      if (!el.isConnected) return;
      if (!salvou) previa(salvo);
      if (!salvou) Helpy.som?.('saiu');
      document.removeEventListener('keydown', aoTeclar, true);
      el.classList.add('saindo');
      setTimeout(() => { el.remove(); palco.classList.remove('com-vestiario'); }, 220);
      document.getElementById('botaoCabide')?.focus();
    }
    function aoTeclar(e) { if (e.key === 'Escape' && el.isConnected) { e.preventDefault(); fechar(); } }
    document.addEventListener('keydown', aoTeclar, true);

    el.addEventListener('click', (e) => {
      const alvo = (s) => e.target.closest(s);
      if (alvo('.hloja-fechar')) { fechar(); return; }
      if (alvo('[data-loja-aba]')) { aba = alvo('[data-loja-aba]').dataset.lojaAba; elItens.scrollTop = 0; desenharVitrine(); if (aba === 'apelido') setTimeout(() => elItens.querySelector('input')?.focus(), 30); return; }
      if (alvo('[data-loja-genero]')) { trocar('genero', alvo('[data-loja-genero]').dataset.lojaGenero); return; }
      const card = alvo('[data-loja-campo]');
      if (card && card.dataset.lojaCampo === 'garrafa' && !Helpy.garrafaLiberada(card.dataset.lojaValor)) {
        const g = Helpy.garrafa(card.dataset.lojaValor);
        const falta = g.preco - Helpy.moedas();
        // trancada: dá pra provar no palco, só não dá pra salvar
        trocar('garrafa', g.id);
        falar(`A <strong>${escH(g.nome)}</strong> é da Loja do Desafio da Água 🛍️ Custa <strong>${Helpy.iconePontos('mini')} ${g.preco}</strong> MC${falta > 0 ? '' : ' e você já pode comprar!'}`, { humor: 'piscando', som: '' });
        return;
      }
      if (card) { trocar(card.dataset.lojaCampo, card.dataset.lojaValor); return; }
      const sugestao = alvo('[data-loja-apelido]');
      if (sugestao) { escolha.nome = sugestao.dataset.lojaApelido; Helpy.som?.('ok'); desenharPalco(true); desenharVitrine(); return; }
      if (alvo('.hloja-dado')) {
        const outros = APELIDOS.filter((n) => n !== escolha.nome);
        escolha.nome = outros[Math.floor(Math.random() * outros.length)];
        desenharPalco(true); desenharVitrine();
        return;
      }
      if (alvo('.hloja-desfazer')) { Object.assign(escolha, salvo); previa(escolha); desenharPalco(true); desenharVitrine(); return; }
      if (alvo('.hloja-salvar')) salvarLoja();
    });

    // os cartões das garrafas não são <button> (têm um botão dentro): Enter/Espaço também escolhem
    el.addEventListener('keydown', (e) => {
      const c = e.target.closest?.('[data-loja-campo][role="button"]');
      if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); c.click(); }
    });
    if (garrafa && Helpy.garrafa(garrafa) && garrafa !== escolha.garrafa) { escolha.garrafa = garrafa; previa(escolha); }
    desenharPalco();
    desenharVitrine();
    requestAnimationFrame(() => el.classList.add('aberta'));
    const gVeio = garrafa && aba === 'garrafa' ? Helpy.garrafa(garrafa) : null;
    if (gVeio) {
      // veio do Desafio da Água: mostra o cartão da garrafa escolhida
      requestAnimationFrame(() => {
        const c = elItens.querySelector('.gloja-card.escolhida');
        if (c) elItens.scrollTop = Math.max(0, elItens.scrollTop + c.getBoundingClientRect().top - elItens.getBoundingClientRect().top - 40);
      });
      falar(`Bora trocar de garrafa! 💧 A <strong>${escH(gVeio.nome)}</strong> já está na minha mão: clica em <strong>Salvar visual</strong> pra ela ir pra mesinha 😄`, { humor: 'comemorando', atraso: 150, som: '' });
    } else {
      falar('Bem-vindo ao <strong>Vestiário</strong>! 👕✨ Escolhe à vontade: eu vou provando tudo aqui na hora 😄', { humor: 'comemorando', atraso: 150, som: '' });
    }

    async function salvarLoja() {
      const botao = el.querySelector('.hloja-salvar');
      if (!mudancas() || botao.disabled) return;
      botao.disabled = true;
      const nome = String(escolha.nome || '').trim().slice(0, 24);
      // garrafa trancada só dá pra provar: fica a de antes
      const trancada = !Helpy.garrafaLiberada(escolha.garrafa) ? Helpy.garrafa(escolha.garrafa) : null;
      if (trancada) escolha.garrafa = salvo.garrafa;
      const visual = { skin: escolha.skin, ...modeloDe(escolha), garrafa: escolha.garrafa, cenario: escolha.cenario };
      const mudouPerfil = nome !== salvo.nome || escolha.genero !== salvo.genero || escolha.cor !== salvo.cor;
      let r = null;
      try { r = await API.salvarHelpy(nome, escolha.genero, escolha.cor, visual); } catch { r = null; }
      if (!r?.ok && mudouPerfil) {
        botao.disabled = false;
        window.Efeitos?.toast(`Não consegui salvar 😕 ${escH(r?.dados?.erro || '')}`, { icone: icone('alerta'), tipo: 'alerta' });
        return;
      }
      if (r?.ok) Sessao.atualizarUsuario({ helpy: r.dados });
      Helpy.guardarVisualLocal(visual);
      salvou = true;
      Helpy.usarSkin(escolha.skin, { cenario: escolha.cenario });
      Helpy.aplicarPerfil();
      Helpy.usarModelo(visual);
      Helpy.usarGarrafa(visual.garrafa);
      // a reação: o que mudou de mais visível
      const a = escolha.genero === 'f' ? 'a' : 'o';
      const partes = [];
      const trocouSkin = escolha.skin !== salvo.skin;
      if (trocouSkin) partes.push(Helpy.SKINS.find((s) => s.id === escolha.skin)?.reacao || 'Roupa nova! 😎');
      if (Helpy.PARTES.some((k) => k !== 'chapeu' && escolha[k] !== salvo[k])) partes.push('Corpinho novo! 🤖✨ Tô me sentindo outro robô!');
      if (escolha.chapeu !== salvo.chapeu) partes.push(escolha.chapeu === 'nenhum' ? 'Tirei o chapéu 🙇 Cabeça ao vento!' : `Chapéu novo: <strong>${escH(Helpy.MODELOS.chapeu.itens.find((i) => i.id === escolha.chapeu)?.nome || '')}</strong> 🎩 Que tal? Combinou?`);
      if (escolha.cenario !== salvo.cenario && escolha.skin !== 'total') partes.push(`Cenário novo: <strong>${escH(Helpy.cenario(escolha.cenario)?.nome || '')}</strong> 🖼️ Ficou lindo aqui!`);
      if (trancada) partes.push(`A <strong>${escH(trancada.nome)}</strong> ainda tá trancada 🔒 Deixei a garrafa de antes.`);
      if (escolha.garrafa !== salvo.garrafa) partes.push(`Garrafa nova na mesinha: <strong>${escH(Helpy.GARRAFAS.find((g) => g.id === escolha.garrafa)?.nome || '')}</strong> 💧 Agora dá até mais vontade de beber água!`);
      if (escolha.genero !== salvo.genero) partes.push(escolha.genero === 'f' ? 'Agora eu sou menina! 💖' : 'De volta ao menino! 😎');
      if (escolha.cor !== salvo.cor) partes.push(`Cor nova: <strong>${escH(Helpy.cor(escolha.cor).nome)}</strong> 🎨 Combinou comigo, né?`);
      if (nome !== salvo.nome) partes.push(nome ? `A partir de agora eu sou ${a} <strong>${escH(nome)}</strong> 🥰` : 'Voltei a ser o Helpy BOT 😄');
      fechar();
      const av = mesa?.querySelector('.helpy-avatar');
      if (av) { av.classList.remove('trocando'); void av.offsetWidth; av.classList.add('trocando'); setTimeout(() => av.classList.remove('trocando'), 750); }
      setTimeout(() => window.Efeitos?.confete(av || mesa, 36), 200);
      Helpy.som?.('uau');   // "Uau... que incrível!"
      window.HelpyHumor?.mudar(8, 'visual');
      falar(`<p>Salvei! ✅</p>${partes.slice(0, 3).map((t) => `<p>${t}</p>`).join('')}`, { humor: 'comemorando', atraso: 300, som: '' });
    }
  }

  elBotaoConfig?.addEventListener('click', (e) => { e.stopPropagation(); oferecerConfig(); });
  mesa?.querySelector('#botaoReorganizar')?.addEventListener('click', (e) => { e.stopPropagation(); reorganizar(); });
  mesa?.querySelector('#botaoFiltro')?.addEventListener('click', (e) => { e.stopPropagation(); filtrar(); });
  mesa?.querySelector('#botaoCabide')?.addEventListener('click', (e) => { e.stopPropagation(); abrirVestiario(); });

  // ---------- O controle: o Ambiente Virtual (o js e o css só baixam no primeiro clique) ----------
  let baixandoFliperama = null;
  function baixarFliperama() {
    if (window.Fliperama) return Promise.resolve();
    if (baixandoFliperama) return baixandoFliperama;
    const carregar = (tag, attrs) => new Promise((ok, erro) => {
      const n = Object.assign(document.createElement(tag), attrs);
      n.onload = ok; n.onerror = erro;
      document.head.appendChild(n);
    });
    baixandoFliperama = Promise.all([
      carregar('link', { rel: 'stylesheet', href: 'css/fliperama.css' }),
      carregar('script', { src: 'js/fliperama-jogos.js', async: false }),
      carregar('script', { src: 'js/fliperama-palavras.js', async: false }),
      carregar('script', { src: 'js/ambiente-tempo.js', async: false }),
      carregar('script', { src: 'js/ambiente-gato.js', async: false }),
      carregar('script', { src: 'js/ambiente-escritorio.js', async: false }),
      carregar('script', { src: 'js/ambiente-andares.js', async: false }),
      carregar('script', { src: 'js/ambiente-quadra.js', async: false }),
      carregar('script', { src: 'js/ambiente-comodos.js', async: false }),
      carregar('script', { src: 'js/fliperama-salao.js', async: false }),
      carregar('script', { src: 'js/fliperama.js', async: false }),
    ]).catch((e) => { baixandoFliperama = null; throw e; });
    return baixandoFliperama;
  }
  mesa?.querySelector('#botaoFliperama')?.addEventListener('click', async (e) => {
    e.stopPropagation();
    if (window.Fliperama?.aberto?.()) { Fliperama.sair(); return; }
    document.querySelector('.hloja .hloja-fechar')?.click();
    try { await baixarFliperama(); } catch { falar('Ops, não consegui abrir o Ambiente Virtual agora 😕 Tenta de novo daqui a pouco!', { humor: 'triste' }); return; }
    setTimeout(() => Fliperama.abrir(), document.querySelector('.hloja') ? 260 : 0);
  });
  Escritorio.abrirVestiario = abrirVestiario;   // o Desafio da Água troca a garrafa por aqui
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') soltarFoco(); });

  // ---------- Opção secreta: dois cliques no Helpy = usuário e senha do ICS (com PIN) ----------
  let errosPin = 0;
  let bloqueadoAte = 0;
  const copiarTexto = async (texto) => {
    try { await navigator.clipboard.writeText(texto); return true; } catch { /* sem permissão: tenta o jeito antigo */ }
    const t = document.createElement('textarea');
    t.value = texto; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.appendChild(t); t.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch { ok = false; }
    t.remove();
    return ok;
  };
  const censurado = (texto) => '•'.repeat(Math.min(12, Math.max(6, String(texto).length)));

  function perguntarIcs() {
    if (!temHelpy() || !window.API?.verIcs) return;
    calar();
    if (Date.now() < bloqueadoAte) {
      falar(`Opa, foram 3 PINs errados 🙅 Espera ${Math.ceil((bloqueadoAte - Date.now()) / 1000)} segundinhos e tenta de novo.`, { humor: 'desconfiado', atraso: 150 });
      return;
    }
    let msg = null;
    falar(`<p>Psiu... 🤫 Quer ver sua senha do <strong>ICS</strong>?</p><p>Coloca o PIN aqui embaixo:</p>
      <label class="helpy-pin"><input type="password" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="PIN" />
        <span class="pin-pontos" aria-hidden="true"><i></i><i></i><i></i><i></i></span></label>`, {
      humor: 'desconfiado', atraso: 150, layout: 'lado',
      aoMostrar: (m) => {
        msg = m;
        const campo = m.querySelector('.helpy-pin input');
        if (!campo) return;
        // as bolinhas (sempre no centro do campo) acendem conforme os dígitos
        const pontos = [...m.querySelectorAll('.pin-pontos i')];
        campo.addEventListener('input', () => {
          campo.value = campo.value.replace(/\D/g, '').slice(0, 4);
          pontos.forEach((p, i) => p.classList.toggle('cheio', i < campo.value.length));
          // o 4º dígito já confere sozinho (sem precisar clicar em "Ver senha")
          if (campo.value.length === 4) setTimeout(() => m.querySelector('.helpy-acao-destaque:not(:disabled)')?.click(), 180);
        });
        campo.addEventListener('keydown', (e) => {
          e.stopPropagation();   // as teclas do PIN não vão para o leitor/atalhos da página
          if (e.key === 'Enter') { e.preventDefault(); m.querySelector('.helpy-acao-destaque:not(:disabled)')?.click(); }
        });
        setTimeout(() => campo.focus(), 50);
      },
      acoes: [
        { rotulo: 'Agora não', fn: () => {
          const campo = msg?.querySelector('.helpy-pin input');
          if (campo) { campo.value = ''; campo.disabled = true; }
          falar('Tranquilo! Fica guardadinha aqui comigo 🔒', { humor: 'feliz', atraso: 200 });
        } },
        { rotulo: `${icone('cadeado-aberto')} Ver senha`, destaque: true, fn: () => {
          const campo = msg?.querySelector('.helpy-pin input');
          if (campo) campo.disabled = true;
          conferirPin(campo?.value || '');
        } },
      ],
    });
  }

  async function conferirPin(pin) {
    const { ok, dados } = await API.verIcs(pin);
    if (!ok) {
      errosPin += 1;
      if (errosPin >= 3) {
        errosPin = 0;
        bloqueadoAte = Date.now() + 60000;
        falar('Hmm... 3 PINs errados 🤨 Por segurança vou esperar 1 minutinho antes de deixar tentar de novo.', { humor: 'desconfiado', atraso: 200, som: 'nao' });
        return;
      }
      falar('Ih, esse PIN não tá certo 🙅', { humor: 'surpreso', atraso: 200, layout: 'lado', som: 'nao', acoes: [
        { rotulo: 'Deixa pra lá', fn: () => falar('Beleza! Quando precisar, é só me clicar 2 vezes 😉', { humor: 'feliz', atraso: 200 }) },
        { rotulo: `${icone('atualizar')} Tentar de novo`, destaque: true, fn: perguntarIcs },
      ] });
      return;
    }
    errosPin = 0;
    Helpy.som?.('liberado');
    if (!dados.usuario && !dados.senha) {
      falar('PIN certinho ✅ Mas você ainda não tem usuário do ICS cadastrado 🤔 O administrador coloca em <strong>Crachás</strong>: engrenagem › <strong>Editar usuário e senha do ICS</strong>.', { humor: 'pensando', atraso: 200, som: '' });
      return;
    }
    const linha = (rotulo, chave, valor) => `<div class="helpy-ics-linha"><span class="helpy-ics-rot">${rotulo}</span><code class="helpy-ics-valor">${censurado(valor)}</code><button type="button" class="btn btn-sm helpy-ics-copiar" data-copiar-ics="${chave}">${icone('copiar')} Copiar</button></div>`;
    falar(`<p>Prontinho 🔓 Seus dados do ICS:</p><div class="helpy-ics">${linha('Usuário', 'usuario', dados.usuario)}${linha('Senha', 'senha', dados.senha)}</div><p class="helpy-ics-dica" hidden></p>`, {
      humor: 'piscando', atraso: 200, layout: 'coluna', som: '',
      aoMostrar: (m) => {
        m.addEventListener('click', async (e) => {
          const b = e.target.closest('[data-copiar-ics]');
          if (!b) return;
          const certo = await copiarTexto(dados[b.dataset.copiarIcs] || '');
          if (!certo) { window.Efeitos?.toast('Não consegui copiar 😕', { tipo: 'alerta' }); return; }
          b.innerHTML = `${icone('check')} Copiado`;
          b.classList.add('copiado');
          setTimeout(() => { if (b.isConnected) { b.innerHTML = `${icone('copiar')} Copiar`; b.classList.remove('copiado'); } }, 1600);
        });
        // depois de 1 minuto os botões somem (os dados não ficam dando bobeira na tela)
        setTimeout(() => {
          if (!m.isConnected) return;
          m.querySelectorAll('[data-copiar-ics]').forEach((b) => b.remove());
          const dica = m.querySelector('.helpy-ics-dica');
          if (dica) { dica.innerHTML = '<small>Escondi de novo 🔒 Me clica 2 vezes se precisar.</small>'; dica.hidden = false; }
        }, 60000);
      },
    });
  }
  if (temHelpy()) { try { helpy.aoDuploClique = perguntarIcs; } catch { /* página sem Helpy */ } }

  // ---------- Palavra do dia (no lugar do lembrete da parede) ----------
  const quadro = mesa?.querySelector('.quadro-aviso');
  // a barra do humor só existe quando dá para mexer nele: com o Desafio da Água ou com o Ambiente Virtual
  const quem = window.Sessao?.usuario?.();
  const comHumor = !(quem && window.Helpy?.semAgua?.() && window.Sessao?.semAmbiente?.(quem));
  if (quadro) {
    const inicio = new Date(new Date().getFullYear(), 0, 0);
    const diaDoAno = Math.floor((Date.now() - inicio) / 86400000);
    const [palavra, frase] = Escritorio.PALAVRAS[diaDoAno % Escritorio.PALAVRAS.length];
    quadro.classList.add('palavra-dia');
    quadro.innerHTML = `<small>Palavra do dia</small><strong>${palavra}</strong><span>${frase}</span>`;
    quadro.title = `Palavra do dia: ${palavra}. ${frase}`;
  }
  if (quadro && comHumor) {
    // ao lado: a barra do humor do Helpy (em cima = feliz, embaixo = triste)
    const cara = (boca) => `<svg class="humor-cara" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.6" fill="#F2C14E" stroke="#23291B" stroke-width="1.6"/><circle cx="5.8" cy="6.6" r="1" fill="#23291B"/><circle cx="10.2" cy="6.6" r="1" fill="#23291B"/><path d="${boca}" fill="none" stroke="#23291B" stroke-width="1.5" stroke-linecap="round"/></svg>`;
    const barra = document.createElement('div');
    barra.className = 'humor-barra';
    barra.title = 'Humor do Helpy';
    barra.innerHTML = `${cara('M5 9.4q3 3 6 0')}<span class="humor-tubo"><i></i></span>${cara('M5 11.2q3-2.6 6 0')}`;
    quadro.after(barra);
    let antes = null;
    const pintarHumor = () => {
      const v = window.HelpyHumor?.valor() ?? 70;
      barra.querySelector('.humor-tubo i').style.height = `${v.toFixed(1)}%`;
      barra.dataset.nivel = v >= 60 ? 'feliz' : v >= 30 ? 'meio' : 'triste';
      const av = mesa?.querySelector('.helpy-avatar');
      const calmo = av && ['feliz', 'acenando', 'piscando'].find((c) => av.classList.contains(c));
      if (calmo && v < 25) av.classList.replace(calmo, 'triste');
      else if (av && v >= 25 && antes !== null && antes < 25 && av.classList.contains('triste')) av.classList.replace('triste', 'feliz');
      if (antes !== null && Math.abs(v - antes) >= 0.5) { barra.classList.remove('sobe', 'desce'); void barra.offsetWidth; barra.classList.add(v > antes ? 'sobe' : 'desce'); }
      antes = v;
    };
    pintarHumor();
    addEventListener('helpy-humor', pintarHumor);
    addEventListener('storage', (e) => { if (e.key?.startsWith('mutility-humor-')) pintarHumor(); });
    setInterval(pintarHumor, 20000);
  }

  // ---------- Enfeites da sala (mudam junto com a skin do Helpy) ----------
  if (mesa && !mesa.querySelector('.sala-enfeites')) {
    mesa.insertAdjacentHTML('afterbegin', Escritorio.enfeitesSvg());
    mesa.classList.add(`sala-${window.Helpy?.salaAtual ? Helpy.salaAtual() : 'padrao'}`);
  }

  // ---------- Lixeira no chão, na frente da mesinha ----------
  if (mesa && !mesa.querySelector('.lixeira-helpy')) {
    mesa.insertAdjacentHTML('beforeend', '<div class="lixeira-helpy" aria-hidden="true"><span class="lix-tampa"></span><span class="lix-corpo"></span></div>');
  }
  /**
   * Ticket excluído: ele voa até o Helpy, que joga no lixo (a tampa abre e fecha).
   * elementos: os tickets na tela (até 3 voam; o resto só conta). rotulo: "#012" ou "3 tickets".
   */
  async function jogarNoLixo(elementos = [], rotulo = '') {
    const lixeira = mesa?.querySelector('.lixeira-helpy');
    const helpyEl = mesa?.querySelector('.helpy-avatar') || mesa;
    if (!lixeira || !helpyEl || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));
    // o som "jogar no lixo" toca do começo ao fim da cena: o ticket cai na lixeira quando ele acaba.
    // Segue o ponto REAL do áudio (não o relógio): se ele demorar pra carregar, a cena espera junto.
    const VOO = 480;
    const audio = window.Helpy?.som?.('lixo');
    if (audio && window.Helpy) Helpy._segurar = audio;   // as falas automáticas não cortam o som do lixo
    const faltando = (ms) => new Promise((ok) => {
      if (!audio) { ok(); return; }
      const limite = Date.now() + 7000;
      const olhar = () => {
        if (audio.ended || audio.paused || audio.error || Date.now() > limite) { ok(); return; }
        const d = audio.duration;
        if (Number.isFinite(d) && d > 0 && ((d - audio.currentTime) * 1000) / (audio.playbackRate || 1) <= ms) { ok(); return; }
        setTimeout(olhar, 25);   // relógio curto (o rAF para em aba escondida)
      };
      olhar();
    });
    const voando = [...elementos].filter(Boolean).slice(0, 3);
    await Promise.all(voando.map((el, i) => esperar(i * 140).then(() => window.Efeitos?.voar(el, helpyEl, { duracao: 650, escalaFinal: .18 }))));
    mesa.classList.remove('pegou'); void mesa.offsetWidth; mesa.classList.add('pegou');
    lixeira.classList.add('aberta');
    const mini = document.createElement('span');
    mini.className = 'lixo-ticket';
    mini.innerHTML = `${window.ic ? ic('ticket') : ''} ${rotulo || ''}`;
    const de = helpyEl.getBoundingClientRect();
    mini.style.left = `${de.left + de.width * .62}px`;
    mini.style.top = `${de.top + de.height * .4}px`;
    document.body.appendChild(mini);
    await esperar(120);
    // segura o ticket na mão do Helpy até faltar só o voo até a lixeira: cai junto com o fim do som
    await faltando(VOO);
    await window.Efeitos?.voar(mini, lixeira, { duracao: VOO, escalaFinal: .35 });
    mini.remove();
    lixeira.classList.remove('recebeu'); void lixeira.offsetWidth; lixeira.classList.add('recebeu');
    if (window.Helpy && Helpy._segurar === audio) Helpy._segurar = null;
    await esperar(260);
    lixeira.classList.remove('aberta');
  }

    return { focar: focarNoHelpy, soltar: soltarFoco, jogarNoLixo };
  },

  /** Palavras do dia (motivacionais), uma por dia, em rodízio. [palavra, frase do Helpy] */
  PALAVRAS: [
    ['Foco', 'Um ticket de cada vez!'],
    ['Calma', 'Respira fundo, tá tudo sob controle.'],
    ['Equipe', 'Junto a gente vai mais longe.'],
    ['Capricho', 'Feito com carinho fica melhor.'],
    ['Coragem', 'Problema grande, a gente resolve aos pouquinhos.'],
    ['Gratidão', 'Valeu por cada peça salva hoje!'],
    ['Constância', 'Todo dia um pouco já é muito.'],
    ['Sorria', 'Um sorriso deixa o turno mais leve.'],
    ['Persistência', 'Não desiste: a AWB aparece!'],
    ['Atenção', 'Confere duas vezes, erra zero vezes.'],
    ['Energia', 'Bebe água e bora!'],
    ['Paciência', 'Tudo tem seu tempo.'],
    ['Orgulho', 'Olha o tanto que você já resolveu!'],
    ['Leveza', 'Faz o melhor e solta o resto.'],
    ['Respeito', 'Gentileza abre todas as portas.'],
    ['Evolução', 'Hoje melhor que ontem.'],
    ['Confiança', 'Você sabe o que tá fazendo!'],
    ['Organização', 'Mesa arrumada, cabeça tranquila.'],
    ['Alegria', 'Trabalho bom é trabalho com risada.'],
    ['Superação', 'O prazo apertou? A gente dá conta!'],
    ['Cuidado', 'Cada volume é de alguém.'],
    ['Disciplina', 'O simples bem feito todo dia.'],
    ['Parceria', 'Precisou, chama que eu tô aqui!'],
    ['Esperança', 'Amanhã é outro dia, e vai ser bom.'],
  ],

  /** SVG dos enfeites de cada skin (Natal, Terno, Verão, São João, Copa). Coordenadas da sala 340 × 226. */
  enfeitesSvg() {
    // parede de tijolos (Torre do mago, Castelo): um retângulo e um caminho só com as juntas
    const tijolos = (cor, junta) => {
      let d = '';
      for (let y = 0, i = 0; y < 176; y += 12, i += 1) {
        d += `M0 ${y}H340`;
        for (let x = i % 2 ? 14 : 0; x < 340; x += 28) d += `M${x} ${y}v12`;
      }
      return `<rect width="340" height="176" fill="${cor}"/><path d="${d}" fill="none" stroke="${junta}" stroke-width="1.5"/>`;
    };
    const fio = (y, cores, tri = false) => {
      // pisca-pisca (bolinhas) ou bandeirinhas (triângulos) num fio que cai um pouco entre os pregos
      const partes = [];
      for (let x = 10, i = 0; x < 340; x += 20, i += 1) {
        const t = (x % 85) / 85;
        const yy = y + 28 * t * (1 - t);
        const cor = cores[i % cores.length];
        partes.push(tri
          ? `<path d="M${x - 8} ${yy}h16l-8 17z" fill="${cor}" stroke="#23291B" stroke-width="1.2"/>`
          : `<circle class="enf-luz" cx="${x}" cy="${yy + 4}" r="4" fill="${cor}" stroke="#23291B" stroke-width="1"/>`);
      }
      return `<path d="M0 ${y}Q42.5 ${y + 14} 85 ${y}T170 ${y}T255 ${y}T340 ${y}" fill="none" stroke="#1D1E1A" stroke-width="1.6"/>${partes.join('')}`;
    };
    return `
      <svg class="sala-enfeites" viewBox="0 0 340 226" preserveAspectRatio="xMinYMin slice" aria-hidden="true">
        <g class="enf enf-padrao">
          <!-- placa com a logo do M-Utility na parede -->
          <line x1="160" y1="6" x2="175" y2="18" stroke="#1D1E1A" stroke-width="1.4"/><line x1="190" y1="18" x2="205" y2="6" stroke="#1D1E1A" stroke-width="1.4"/>
          <circle cx="182.5" cy="5" r="2.4" fill="#C4452C" stroke="#23291B"/>
          <path d="M160 6l22.5-1 22.5 1" fill="none" stroke="#1D1E1A" stroke-width="1.4"/>
          <rect x="148" y="17" width="69" height="56" rx="6" fill="#3A4530" stroke="#23291B" stroke-width="2.4"/>
          <rect x="152" y="21" width="61" height="48" rx="4" fill="#1E2716"/>
          <image href="assets/logo.png" x="155" y="23" width="55" height="44" preserveAspectRatio="xMidYMid meet"/>
        </g>
        <g class="enf enf-pirata">
          <!-- no convés de um navio: céu, mar atrás e a amurada de madeira -->
          <rect width="340" height="226" fill="#8ED3F5"/>
          <rect y="60" width="340" height="50" fill="#B7E4F8"/>
          <g fill="#FFFFFF"><ellipse cx="60" cy="26" rx="20" ry="7"/><ellipse cx="76" cy="21" rx="13" ry="7"/><ellipse cx="262" cy="104" rx="16" ry="5"/></g>
          <path d="M0 100h340v40H0z" fill="#2E86C8"/>
          <path d="M0 100q10-5 20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0v6H0z" fill="#56A9E2"/>
          <path d="M14 116q6-3 12 0M70 124q6-3 12 0M134 112q6-3 12 0M240 120q6-3 12 0M300 112q6-3 12 0" fill="none" stroke="#B9E3FA" stroke-width="1.6" stroke-linecap="round"/>
          <!-- mastro com a vela -->
          <rect x="176" y="0" width="9" height="140" fill="#7A4E26" stroke="#23291B" stroke-width="1.6"/>
          <rect x="142" y="14" width="77" height="5" rx="2" fill="#7A4E26" stroke="#23291B" stroke-width="1.4"/>
          <path d="M146 19h69q6 34-2 66h-65q-8-32-2-66z" fill="#FBF1D8" stroke="#23291B" stroke-width="1.8"/>
          <path d="M163 44l17-9 17 9-17 20z" fill="#1D1E1A" opacity=".85"/><circle cx="180" cy="44" r="5" fill="#FBF1D8"/>
          <path d="M185 20L300 128M176 20L60 128" stroke="#5A3A1C" stroke-width="1.2"/>
          <!-- amurada (o corrimão do barco) -->
          <rect x="0" y="122" width="340" height="8" fill="#9A6634" stroke="#23291B" stroke-width="1.6"/>
          ${Array.from({ length: 17 }, (_, i) => `<rect x="${6 + i * 20}" y="130" width="7" height="44" rx="2" fill="#7A4E26" stroke="#23291B" stroke-width="1.2"/>`).join('')}
          <rect x="0" y="150" width="340" height="24" fill="#6B4320" opacity=".55"/>
        </g>
        <g class="enf enf-chef">
          <!-- janela com o campo e as árvores -->
          <rect x="144" y="16" width="72" height="70" rx="4" fill="#9A6A3A" stroke="#23291B" stroke-width="2.2"/>
          <rect x="150" y="22" width="60" height="58" fill="#A9DDF6"/>
          <circle cx="198" cy="33" r="6" fill="#FFD447"/>
          <path d="M150 62q15-12 30-4t30-6v28h-60z" fill="#7CC25A"/>
          <path d="M150 70q20-8 60-2v12h-60z" fill="#5FA83E"/>
          <g><rect x="160" y="50" width="3" height="12" fill="#7A4E26"/><circle cx="161.5" cy="47" r="7" fill="#3F8F34" stroke="#23291B" stroke-width="1"/></g>
          <g><rect x="186" y="54" width="3" height="10" fill="#7A4E26"/><circle cx="187.5" cy="51" r="5.5" fill="#4FA040" stroke="#23291B" stroke-width="1"/></g>
          <path d="M180 22v58M150 51h60" stroke="#9A6A3A" stroke-width="3"/>
          <rect x="140" y="84" width="80" height="6" rx="2" fill="#8A5A2B" stroke="#23291B" stroke-width="1.6"/>
          <!-- panela em cima da mesa, soltando vapor -->
          <g class="enf-vapor" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity=".85"><path d="M204 136q-4-5 0-10t0-10"/><path d="M214 134q-4-5 0-10t0-10"/><path d="M224 136q-4-5 0-10t0-10"/></g>
          <rect x="190" y="146" width="48" height="27" rx="5" fill="#8C96A3" stroke="#23291B" stroke-width="2"/>
          <rect x="186" y="141" width="56" height="7" rx="3" fill="#A9B3BF" stroke="#23291B" stroke-width="1.8"/>
          <path d="M190 154h-7M238 154h7" stroke="#23291B" stroke-width="3.4" stroke-linecap="round"/>
          <path d="M194 141q20-11 40 0" fill="#A9B3BF" stroke="#23291B" stroke-width="1.8"/><circle cx="214" cy="133" r="3" fill="#23291B"/>
          <path d="M196 158h36" stroke="#FFFFFF" stroke-width="2" opacity=".35"/>
        </g>
        <g class="enf enf-astro">
          <!-- o planeta Terra lá em cima (o Helpy está na lua) -->
          <circle cx="186" cy="34" r="27" fill="none" stroke="#8EC9FF" stroke-width="4" opacity=".22"/>
          <circle cx="186" cy="34" r="19" fill="#2F7FD0"/>
          <path d="M173 24q4-5 10-3t5 6q-2 4-7 3t-6 4q-3 2-4-2t2-8z" fill="#4FA34A"/>
          <path d="M191 31q5-2 8 1t1 8q-3 5-7 4t-4-5q-2-5 2-8z" fill="#4FA34A"/>
          <path d="M177 43q4-1 6 1t0 5q-3 1-5-1t-1-5z" fill="#5FB356"/>
          <path d="M175 19q8-4 17-1q-3 2-8 2t-9-1z" fill="#F4F7FF" opacity=".9"/>
          <path d="M182 49q6 2 12-1q-2 3-7 3t-5-2z" fill="#F4F7FF" opacity=".85"/>
          <path d="M203.9 27.5A19 19 0 0 1 176.5 50.5A24 24 0 0 0 203.9 27.5z" fill="#0B1A3A" opacity=".3"/>
          <circle cx="186" cy="34" r="19" fill="none" stroke="#1D4F8A" stroke-width="2"/>
          <circle cx="179" cy="26" r="5" fill="#fff" opacity=".18"/>
        </g>
        <g class="enf enf-mago">
          <!-- torre de tijolos de pedra, com a janela pro céu roxo e a lua -->
          ${tijolos('#5D5674', '#3A3450')}
          <path d="M146 102V46a34 34 0 0 1 68 0v56z" fill="#2E1A4F" stroke="#26203A" stroke-width="5"/>
          <path d="M148.5 100V46a31.5 31.5 0 0 1 63 0v54z" fill="#5B2E95"/>
          <path d="M148.5 100V70q30-10 63 0v30z" fill="#7B45C0"/>
          <g fill="#F6E7FF"><circle cx="158" cy="44" r="1.2"/><circle cx="170" cy="30" r="1"/><circle cx="200" cy="60" r="1.2"/><circle cx="163" cy="68" r=".9"/><circle cx="205" cy="38" r="1"/><circle cx="184" cy="78" r=".9"/></g>
          <circle cx="190" cy="44" r="11" fill="#F6E7A8"/><circle cx="195" cy="40" r="9.5" fill="#5B2E95"/>
          <rect x="140" y="100" width="80" height="8" rx="2" fill="#7A7290" stroke="#26203A" stroke-width="2"/>
        </g>
        <g class="enf enf-rei">
          <!-- castelo de tijolos com bandeiras vermelhas de dragão -->
          ${tijolos('#9A917F', '#6A6252')}
          ${[150, 196].map((x) => `
          <rect x="${x - 4}" y="4" width="36" height="4" rx="2" fill="#C9A94A" stroke="#23291B" stroke-width="1.2"/>
          <path d="M${x} 8h28v76l-14-10-14 10z" fill="#C42B2B" stroke="#23291B" stroke-width="1.8"/>
          <path d="M${x + 3} 8v68M${x + 25} 8v68" stroke="#F2C230" stroke-width="1.4"/>
          <g transform="translate(${x + 14} 40) scale(1.15)" fill="#F2C230" stroke="#7A5A10" stroke-width=".6">
            <path d="M-11 -2q2-10 9-7q1-4 3-1q6-6 10 6q-5-3-9 0q-2 1-4 0q-4-2-9 2z"/>
            <path d="M-2 -1q-5 6 0 10q5 3 1 8q-3 3-7 1q4 0 4-3q1-3-3-6q-3-4 1-9z"/>
            <path d="M3 -8q2-4 6-3l-1 2 3 1-3 2q-2 2-5 0z"/>
          </g>`).join('')}
        </g>
        <g class="enf enf-cientista">
          <!-- remédios em cima da mesa -->
          <rect x="190" y="146" width="20" height="27" rx="3" fill="#E89B3C" opacity=".9" stroke="#23291B" stroke-width="1.8"/>
          <rect x="188" y="139" width="24" height="8" rx="2" fill="#FFFFFF" stroke="#23291B" stroke-width="1.6"/>
          <rect x="193" y="153" width="14" height="11" rx="1.5" fill="#FFFFFF"/><path d="M200 155.5v6M197 158.5h6" stroke="#D93A3A" stroke-width="2"/>
          <path d="M224 140h8v10l9 19a3 3 0 0 1-3 4h-20a3 3 0 0 1-3-4l9-19z" fill="#DFF3EE" stroke="#23291B" stroke-width="1.8"/>
          <path d="M217.5 162h21l2.5 7a2 2 0 0 1-2 3h-22a2 2 0 0 1-2-3z" fill="#5FCB8A"/>
          <circle cx="226" cy="158" r="1.4" fill="#5FCB8A"/><circle cx="231" cy="153" r="1" fill="#5FCB8A"/>
          <rect x="246" y="158" width="22" height="15" rx="2" fill="#FFFFFF" stroke="#23291B" stroke-width="1.6"/>
          <path d="M257 161v9M252.5 165.5h9" stroke="#D93A3A" stroke-width="2.4"/>
          <g><ellipse cx="180" cy="171" rx="4.5" ry="2.4" fill="#F28CB1" stroke="#23291B" stroke-width="1"/><ellipse cx="274" cy="171" rx="4.5" ry="2.4" fill="#8FC7F0" stroke="#23291B" stroke-width="1"/></g>
        </g>
        <g class="enf enf-halloween">
          <!-- grade de ferro na parede -->
          <g fill="#26222C" stroke="#0E0C12" stroke-width="1">
            ${Array.from({ length: 13 }, (_, i) => `<rect x="${8 + i * 27}" y="0" width="5" height="174"/>`).join('')}
            <rect x="0" y="22" width="340" height="6"/><rect x="0" y="118" width="340" height="6"/>
          </g>
          <g fill="#4A4552">${Array.from({ length: 13 }, (_, i) => `<circle cx="${10.5 + i * 27}" cy="25" r="1.6"/><circle cx="${10.5 + i * 27}" cy="121" r="1.6"/>`).join('')}</g>
          <!-- abóbora em cima da mesa -->
          <ellipse cx="214" cy="160" rx="22" ry="14" fill="#F28C28" stroke="#23291B" stroke-width="2"/>
          <path d="M206 147q-4 13 0 26M222 147q4 13 0 26M214 146v28" fill="none" stroke="#C4651A" stroke-width="1.6"/>
          <path d="M213 147q0-6 4-9" fill="none" stroke="#4C7F3A" stroke-width="3" stroke-linecap="round"/>
          <path d="M203 156l4-5 4 5zM217 156l4-5 4 5zM204 163q10 6 20 0l-3 4-3-2-4 3-4-3-3 2z" fill="#2A1A08"/>
        </g>
        <g class="enf enf-policial">
          <!-- fitas amarelas da polícia na diagonal, nos dois cantos da parede -->
          ${[['translate(64 56) rotate(-30)'], ['translate(270 128) rotate(30)']].map(([t]) => `
          <g transform="${t}">
            <rect x="-60" y="-7" width="120" height="14" fill="#F7D21E" stroke="#1D1E1A" stroke-width="1.2"/>
            <path d="M-60 -4.5h120M-60 4.5h120" stroke="#1D1E1A" stroke-width=".8" opacity=".5"/>
            <text x="0" y="2.6" text-anchor="middle" font-family="Arial, sans-serif" font-size="6.4" font-weight="900" letter-spacing=".4" fill="#1D1E1A">POLÍCIA • NÃO ULTRAPASSE</text>
          </g>`).join('')}
        </g>
        <g class="enf enf-natal">
          ${fio(6, ['#E8453C', '#F2C230', '#5FBF4E', '#4FA8E0'])}
          <circle cx="172" cy="104" r="22" fill="none" stroke="#2E7D32" stroke-width="10" stroke-dasharray="5 2"/>
          <circle cx="172" cy="104" r="22" fill="none" stroke="#1B5E20" stroke-width="2" stroke-dasharray="1 6"/>
          ${[[156, 92], [186, 90], [190, 116], [160, 120], [172, 82]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#E8453C" stroke="#23291B" stroke-width=".8"/>`).join('')}
          <path d="M172 124l-10 8 2-10zM172 124l10 8-2-10z" fill="#D23A2C" stroke="#23291B" stroke-width="1"/><circle cx="172" cy="124" r="3.4" fill="#D23A2C" stroke="#23291B"/>
        </g>
        <g class="enf enf-terno">
          <line x1="172" y1="0" x2="172" y2="22" stroke="#1D1E1A" stroke-width="2"/>
          <path d="M160 34h24l-4-12h-16z" fill="#C9A94A" stroke="#23291B" stroke-width="1.5"/>
          <rect x="146" y="52" width="52" height="44" rx="2" fill="#E3C567" stroke="#23291B" stroke-width="2"/>
          <rect x="151" y="57" width="42" height="34" fill="#9FD3E8"/>
          <path d="M151 91l12-14 9 9 7-6 14 11z" fill="#4C7F3A"/><circle cx="184" cy="64" r="4" fill="#F2C230"/>
        </g>
        <g class="enf enf-verao">
          <g class="enf-sol-raios">${Array.from({ length: 10 }, (_, i) => `<rect x="171" y="22" width="3" height="10" rx="1.5" fill="#F2A33A" transform="rotate(${i * 36} 172.5 48)"/>`).join('')}</g>
          <circle cx="172.5" cy="48" r="14" fill="#FFD447" stroke="#E89B24" stroke-width="2"/>
          <path d="M126 30q4-4 8 0q4-4 8 0M146 18q3-3 6 0q3-3 6 0" fill="none" stroke="#2B3446" stroke-width="1.6" stroke-linecap="round"/>
          <path d="M0 160q15-8 30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0v12H0z" fill="#4FA8E0" opacity=".75"/>
        </g>
        <g class="enf enf-junino">
          ${fio(4, ['#E8453C', '#F2C230', '#3C93D6', '#5FBF4E', '#F28C28'], true)}
          <g class="enf-balao">
            <line x1="172" y1="22" x2="172" y2="40" stroke="#1D1E1A" stroke-width="1.5"/>
            <path d="M158 44h28l5 22-5 22h-28l-5-22z" fill="#F28C28" stroke="#23291B" stroke-width="1.5"/>
            <path d="M153 66h38M158 54h28M158 78h28" stroke="#F2C230" stroke-width="3"/>
            <rect x="166" y="88" width="12" height="6" fill="#8A5A2B" stroke="#23291B"/>
          </g>
        </g>
        <g class="enf enf-total">
          <!-- faixa vermelha no alto, placa com a logo e caixas da Total Express -->
          <rect x="0" y="0" width="340" height="9" fill="#e11e25"/>
          <rect x="0" y="9" width="340" height="3" fill="#0E1430"/>
          <!-- a placa fica em cima do Helpy (o lado direito da parede é do quadro da palavra do dia) -->
          <line x1="52" y1="12" x2="52" y2="20" stroke="#1D1E1A" stroke-width="1.5"/><line x1="112" y1="12" x2="112" y2="20" stroke="#1D1E1A" stroke-width="1.5"/>
          <rect x="34" y="18" width="96" height="40" rx="5" fill="#FFFFFF" stroke="#23291B" stroke-width="2"/>
          <rect x="34" y="51" width="96" height="7" fill="#e11e25"/>
          <rect x="34" y="18" width="96" height="40" rx="5" fill="none" stroke="#23291B" stroke-width="2"/>
          <image href="assets/total-express.png" x="41" y="21" width="82" height="28" preserveAspectRatio="xMidYMid meet"/>
          <g transform="translate(206 128)">
            <rect x="0" y="12" width="44" height="34" fill="#C99A5A" stroke="#23291B" stroke-width="1.6"/>
            <rect x="18" y="12" width="8" height="34" fill="#e11e25"/>
            <rect x="8" y="-14" width="34" height="26" fill="#D9AE70" stroke="#23291B" stroke-width="1.6"/>
            <rect x="21" y="-14" width="7" height="26" fill="#182140"/>
          </g>
        </g>
        <g class="enf enf-copa">
          ${fio(4, ['#2E8B3E', '#F2C230'], true)}
          <rect x="146" y="44" width="52" height="36" rx="2" fill="#2E8B3E" stroke="#23291B" stroke-width="1.5"/>
          <path d="M172 48l22 14-22 14-22-14z" fill="#F2C230"/><circle cx="172" cy="62" r="8" fill="#2F57B3"/>
          <path d="M165 61q7-3 14 2" stroke="#fff" stroke-width="1.2" fill="none"/>
          <circle cx="252" cy="148" r="25" fill="#FFFDF6" stroke="#23291B" stroke-width="1.6"/>
          <!-- desenho da bola (pentágono e riscos): acompanha o círculo acima.
               Para mover/aumentar a bola, mude o cx/cy/r do círculo E aqui: translate(cx cy) scale(r ÷ 13) -->
          <g transform="translate(252 148) scale(1.923) translate(-172 -112)">
            <path d="M172 105l5 3.5-2 6h-6l-2-6z" fill="#1D1E1A"/><path d="M160 108l4 1M184 108l-4 1M165 121l3-4M179 121l-3-4" stroke="#1D1E1A" stroke-width="2"/>
          </g>
        </g>
      </svg>`;
  },
};

window.Escritorio = Escritorio;
