/* =========================================================
   escritorio.js — o escritoriozinho do Helpy (comum às mesas)
   - Helpy em foco: ao dar uma dica, a tela escurece e desfoca,
     com um círculo nítido em volta do balão e do Helpy (3 s).
   - Botões na mesinha: configurações, reorganizar e filtro (se a página passar
     reorganizar / filtrar) e cabide (skins);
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
  const SVG_CABIDE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 6.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6"/><path d="M12 11 2.8 17.2A1 1 0 0 0 3.4 19h17.2a1 1 0 0 0 .6-1.8z"/></svg>';
  if (elBotaoConfig && mesa && !mesa.querySelector('#botaoCabide')) {
    // o filtro só aparece onde a página tem o que filtrar (a Minha Mesa do Controle NC)
    const botoes = [
      ...(reorganizar ? [`<button type="button" class="btn-config btn-mesinha btn-reorganizar" id="botaoReorganizar" aria-label="Reorganizar a mesa" title="Reorganizar a mesa">${SVG_REORGANIZAR}</button>`] : []),
      ...(filtrar ? [`<button type="button" class="btn-config btn-mesinha btn-filtro" id="botaoFiltro" aria-label="Filtrar por tipo de NC" title="Filtrar por tipo de NC">${SVG_FILTRO}</button>`] : []),
      `<button type="button" class="btn-config btn-mesinha btn-cabide" id="botaoCabide" aria-label="Vestiário do Helpy" title="Vestiário do Helpy">${SVG_CABIDE}</button>`,
    ];
    elBotaoConfig.insertAdjacentHTML('afterend', botoes.join(''));
    mesa.querySelectorAll('.btn-mesinha').forEach((b, i) => { b.style.left = `${12 + i * 38}px`; });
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
  const ABAS_LOJA = [
    { id: 'modelo', titulo: 'Modelo', ico: SVG_MODELO },
    { id: 'skins', titulo: 'Skins', ico: SVG_CABIDE },
    { id: 'cores', titulo: 'Cores', ico: SVG_COR },
    { id: 'garrafa', titulo: 'Garrafa', ico: SVG_GARRAFA },
    { id: 'cenario', titulo: 'Cenário', ico: SVG_CENARIO },
    { id: 'apelido', titulo: 'Apelido', ico: icone('caneta') },
  ];
  const APELIDOS = ['Bip', 'Faísca', 'Pixel', 'Chip', 'Bolota', 'Turbo', 'Luna', 'Nina', 'Zezinho', 'Biscoito', 'Pipoca', 'Robozinho', 'Cometa', 'Tico', 'Juju', 'Parafuso'];
  const escH = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  function abrirVestiario() {
    if (!window.Helpy?.SKINS || document.querySelector('.hloja')) return;
    calar();
    const p = Helpy.perfil();
    const salvo = { skin: Helpy.skinAtual(), genero: p.genero, cor: p.cor, nome: p.nome === 'Helpy BOT' ? '' : p.nome, ...Helpy.visualAtual(), cenario: Helpy.cenarioEscolhido() };
    const escolha = { ...salvo };
    let aba = 'modelo';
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
          <span class="hloja-pontos" title="Seus pontos do Desafio da Água"><b aria-hidden="true">⭐</b><strong class="hloja-pontos-n">0</strong><small>pontos</small></span>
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
        return Helpy.PARTES.map((parte) => secao(Helpy.MODELOS[parte].titulo,
          Helpy.MODELOS[parte].itens.map((i) => cartao(parte, i.id, mini({ [parte]: i.id, skin: 'padrao' }), i.nome, { novo: i.novo, classe: `hloja-rosto hloja-rosto-${parte}` })).join(''))).join('');
      }
      if (aba === 'skins') {
        return secao(`Skins <small>${Helpy.SKINS.length} visuais</small>`, Helpy.SKINS.map((s) => cartao('skin', s.id, mini({ skin: s.id }), s.nome, { novo: s.novo })).join(''));
      }
      if (aba === 'cores') {
        return secao('Cores', Helpy.CORES.map((c) => cartao('cor', c.id, `${mini({ cor: c.id })}<span class="hloja-amostra" style="background:linear-gradient(135deg, ${c.c1}, ${c.c2})"></span>`, c.nome)).join(''));
      }
      if (aba === 'garrafa') {
        // as exclusivas ficam com cadeado até juntar os pontos (⭐) do Desafio da Água
        const pts = Helpy.estrelas();
        const card = (g) => {
          const livre = Helpy.garrafaLiberada(g.id, pts);
          const html = cartao('garrafa', g.id, `<span class="hloja-garrafa-thumb" style="--nivel:.7">${Helpy.garrafaSvg('v', g.id)}</span>`, g.nome, { novo: g.novo && livre, classe: livre ? '' : 'hloja-trancada' });
          return livre ? html : html.replace('</button>', `<span class="hloja-cadeado" aria-hidden="true">${ic('cadeado')}</span><span class="hloja-preco">⭐ ${g.preco}</span></button>`).replace('aria-pressed=', `aria-label="${escH(g.nome)}: bloqueada, precisa de ${g.preco} pontos" aria-pressed=`);
        };
        const livres = Helpy.GARRAFAS.filter((g) => !g.preco);
        const exclusivas = Helpy.GARRAFAS.filter((g) => g.preco);
        const liberadas = exclusivas.filter((g) => pts >= g.preco).length;
        return secao('Garrafas da mesinha', livres.map(card).join(''), 'hloja-grade-garrafas')
          + secao(`Exclusivas <small>${liberadas}/${exclusivas.length} liberadas</small>`, exclusivas.map(card).join(''), 'hloja-grade-garrafas');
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
          <p class="hloja-dica">Aparece nas falas no lugar de <strong>Helpy BOT</strong>. Em branco, volta a ser Helpy BOT.</p>
          <div class="hloja-sugestoes" aria-label="Sugestões">${APELIDOS.map((n) => `<button type="button" class="btn btn-sm hloja-sugestao ${escolha.nome === n ? 'btn-primary' : ''}" data-loja-apelido="${escH(n)}">${escH(n)}</button>`).join('')}</div>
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
      el.querySelector('.hloja-pontos-n').textContent = Helpy.estrelas();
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
        const falta = g.preco - Helpy.estrelas();
        // trancada: dá pra provar no palco, só não dá pra salvar
        trocar('garrafa', g.id);
        falar(`A <strong>${escH(g.nome)}</strong> é exclusiva 🔒 Faltam <strong>⭐ ${falta}</strong> pontos pra ela ficar sua!`, { humor: 'piscando', som: '' });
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

    desenharPalco();
    desenharVitrine();
    requestAnimationFrame(() => el.classList.add('aberta'));
    falar('Bem-vindo ao <strong>Vestiário</strong>! 👕✨ Escolhe à vontade: eu vou provando tudo aqui na hora 😄', { humor: 'comemorando', atraso: 150, som: '' });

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
      if (Helpy.PARTES.some((k) => escolha[k] !== salvo[k])) partes.push('Corpinho novo! 🤖✨ Tô me sentindo outro robô!');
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
      falar(`<p>Salvei! ✅</p>${partes.slice(0, 3).map((t) => `<p>${t}</p>`).join('')}`, { humor: 'comemorando', atraso: 300, som: '' });
    }
  }

  elBotaoConfig?.addEventListener('click', (e) => { e.stopPropagation(); oferecerConfig(); });
  mesa?.querySelector('#botaoReorganizar')?.addEventListener('click', (e) => { e.stopPropagation(); reorganizar(); });
  mesa?.querySelector('#botaoFiltro')?.addEventListener('click', (e) => { e.stopPropagation(); filtrar(); });
  mesa?.querySelector('#botaoCabide')?.addEventListener('click', (e) => { e.stopPropagation(); abrirVestiario(); });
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
  if (quadro) {
    const inicio = new Date(new Date().getFullYear(), 0, 0);
    const diaDoAno = Math.floor((Date.now() - inicio) / 86400000);
    const [palavra, frase] = Escritorio.PALAVRAS[diaDoAno % Escritorio.PALAVRAS.length];
    quadro.classList.add('palavra-dia');
    quadro.innerHTML = `<small>Palavra do dia</small><strong>${palavra}</strong><span>${frase}</span>`;
    quadro.title = `Palavra do dia: ${palavra}. ${frase}`;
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
