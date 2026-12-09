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
      `<button type="button" class="btn-config btn-mesinha btn-cabide" id="botaoCabide" aria-label="Roupas do Helpy (skins)" title="Roupas do Helpy">${SVG_CABIDE}</button>`,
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
              Helpy.som?.(ligar ? 'sim' : 'nao');
            } else if (grupo.dataset.hcfg === 'som') {
              Helpy.ligarSom(ligar);
              if (ligar) Helpy.som('sim');
            }
            return;
          }
          const gear = e.target.closest('[data-hcfg-abrir]');
          if (gear) extras[Number(gear.dataset.hcfgAbrir)]?.fn();
        });
      },
    });
  }

  /* ---------- Cabide: o visual do Helpy, separado em abas ----------
     Roupa (cabide) · Gênero · Cor · Nome. A escolha aparece na hora no Helpy
     (prévia) e só fica valendo no "Salvar alterações"; se o balão sumir sem
     salvar, ele volta a ser como estava. Gênero, cor e nome ficam no crachá
     de cada pessoa (banco online); a roupa fica neste computador. */
  const SVG_GENERO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="11.5" r="4.5"/><path d="M10 16v6M7.2 19.2h5.6"/><path d="M13.2 8.3 19.5 2M15.5 2h4v4"/></svg>';
  const SVG_COR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 2-2 0-1.4-1.2-1.6-1.2-3 0-1.1.9-2 2-2H17a4 4 0 0 0 4-4c0-3.9-4-7-9-7z"/><circle cx="7.5" cy="11" r="1.3" fill="currentColor"/><circle cx="10" cy="7" r="1.3" fill="currentColor"/><circle cx="15" cy="7.5" r="1.3" fill="currentColor"/></svg>';
  const ABAS_CABIDE = [
    { id: 'roupa', titulo: 'Roupa', ico: SVG_CABIDE },
    { id: 'genero', titulo: 'Gênero', ico: SVG_GENERO },
    { id: 'cor', titulo: 'Cor', ico: SVG_COR },
    { id: 'nome', titulo: 'Nome', ico: icone('caneta') },
  ];
  const escH = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  function oferecerSkins() {
    if (!window.Helpy?.SKINS) return;
    calar();
    const p = Helpy.perfil();
    const salvo = { skin: Helpy.skinAtual(), genero: p.genero, cor: p.cor, nome: p.nome === 'Helpy BOT' ? '' : p.nome };
    const escolha = { ...salvo };
    let aba = 'roupa';
    let salvou = false;
    let msg = null;

    const mini = (o = {}) => `<span class="skin-mini" data-genero-fixo>${Helpy.avatar('', { genero: escolha.genero, cor: escolha.cor, skin: escolha.skin, ...o })}</span>`;
    const cartao = (campo, valor, html, nome) => {
      const ativo = escolha[campo] === valor;
      return `<button type="button" class="helpy-acao hcab-cartao ${ativo ? 'helpy-acao-destaque' : ''}" data-hcab-${campo}="${valor}" aria-pressed="${ativo}">${html}<span class="skin-nome">${nome}${ativo ? ' ✓' : ''}</span></button>`;
    };
    const painel = () => {
      if (aba === 'roupa') return `<div class="helpy-acoes helpy-acoes-skins">${Helpy.SKINS.map((s) => cartao('skin', s.id, mini({ skin: s.id }), s.nome)).join('')}</div>`;
      if (aba === 'genero') return `<div class="helpy-acoes helpy-acoes-skins hcab-2">${cartao('genero', 'm', mini({ genero: 'm' }), 'Menino')}${cartao('genero', 'f', mini({ genero: 'f' }), 'Menina')}</div>`;
      if (aba === 'cor') return `<div class="helpy-acoes helpy-acoes-skins hcab-5">${Helpy.CORES.map((c) => cartao('cor', c.id, mini({ cor: c.id }), c.nome)).join('')}</div>`;
      return `<label class="helpy-nome-campo"><input type="text" maxlength="24" autocomplete="off" spellcheck="false" placeholder="Helpy BOT" aria-label="Nome do Helpy" value="${escH(escolha.nome)}" /></label>
        <p class="hcab-dica"><small>Deixe em branco para voltar a ser Helpy BOT.</small></p>`;
    };
    const mudou = () => Object.keys(salvo).some((k) => salvo[k] !== escolha[k]);
    const previa = (v) => {
      Helpy.usarSkin(v.skin, { salvar: false });
      Helpy.aplicarPerfil({ genero: v.genero, cor: v.cor });
    };
    const desenhar = () => {
      if (!msg) return;
      msg.querySelectorAll('[data-hcab-aba]').forEach((b) => {
        const ativa = b.dataset.hcabAba === aba;
        b.classList.toggle('ativo', ativa);
        b.setAttribute('aria-selected', String(ativa));
      });
      const elPainel = msg.querySelector('.hcab-painel');
      // mesmo tamanho de balão em todas as abas: mede a aba mais alta uma vez e fixa essa altura
      if (!elPainel.dataset.altura) {
        const atual = aba;
        let maior = 0;
        elPainel.style.height = 'auto';
        ABAS_CABIDE.forEach((a) => { aba = a.id; elPainel.innerHTML = painel(); maior = Math.max(maior, elPainel.scrollHeight); });
        aba = atual;
        elPainel.dataset.altura = String(maior);
        elPainel.style.height = `${maior}px`;
      }
      elPainel.innerHTML = painel();
      const salvar = msg.querySelector('.hcab-salvar');
      if (salvar) salvar.disabled = !mudou();
      const campo = msg.querySelector('.helpy-nome-campo input');
      if (campo) {
        campo.addEventListener('input', () => { escolha.nome = campo.value; if (salvar) salvar.disabled = !mudou(); });
        campo.addEventListener('keydown', (e) => {
          e.stopPropagation();   // as teclas não vão para os atalhos da página
          if (e.key === 'Enter') { e.preventDefault(); salvar?.click(); }
        });
        setTimeout(() => { campo.focus(); campo.select(); }, 30);
      }
    };
    const girar = () => {
      const av = mesa?.querySelector('#helpyAvatar .helpy-avatar') || mesa?.querySelector('.helpy-avatar:not(.skin-mini .helpy-avatar)');
      av?.classList.remove('trocando'); void av?.offsetWidth; av?.classList.add('trocando');
      setTimeout(() => av?.classList.remove('trocando'), 750);
    };

    falar(`<p class="hcab-intro">Bora trocar de visual? 👕<span class="hcab-intro-resto"> Escolhe nas abas e depois é só salvar:</span></p>
      <div class="hcab">
        <div class="hcab-abas" role="tablist" aria-label="Visual do Helpy">${ABAS_CABIDE.map((a) => `
          <button type="button" class="btn btn-sm key--icon hcab-aba" role="tab" data-hcab-aba="${a.id}" title="${a.titulo}" aria-label="${a.titulo}">${a.ico}</button>`).join('')}
        </div>
        <div class="hcab-painel" role="tabpanel"></div>
        <div class="hcab-rodape"><button type="button" class="btn btn-primary hcab-salvar" disabled>${icone('check')} Salvar alterações</button></div>
      </div>`, {
      humor: 'piscando', atraso: 150, layout: 'cabide',
      aoMostrar: (m) => {
        msg = m;
        desenhar();
        m.addEventListener('click', async (e) => {
          const alvo = (s) => e.target.closest(s);
          if (alvo('[data-hcab-aba]')) { aba = alvo('[data-hcab-aba]').dataset.hcabAba; desenhar(); return; }
          const escolhido = alvo('[data-hcab-skin], [data-hcab-genero], [data-hcab-cor]');
          if (escolhido) {
            const [campo, valor] = Object.entries(escolhido.dataset).find(([k]) => /^hcab(Skin|Genero|Cor)$/.test(k));
            const chave = campo.replace('hcab', '').toLowerCase();
            if (escolha[chave] === valor) return;
            escolha[chave] = valor;
            if (chave === 'skin' && valor === 'natal') Helpy.som?.('natal');
            girar();
            setTimeout(() => previa(escolha), 230);   // troca no meio do giro
            desenhar();
            return;
          }
          if (alvo('.hcab-salvar')) await salvarCabide();
        });
        // o balão sumiu (outra fala, troca de tela) sem salvar: o Helpy volta a ser como estava
        const vigia = new MutationObserver(() => {
          if (m.isConnected) return;
          vigia.disconnect();
          if (!salvou) previa(salvo);
        });
        if (m.parentNode) vigia.observe(m.parentNode, { childList: true });
      },
    });

    async function salvarCabide() {
      const botao = msg?.querySelector('.hcab-salvar');
      if (!mudou() || botao?.disabled) return;
      if (botao) botao.disabled = true;
      const nome = String(escolha.nome || '').trim().slice(0, 24);
      const mudouPerfil = nome !== salvo.nome || escolha.genero !== salvo.genero || escolha.cor !== salvo.cor;
      if (mudouPerfil) {
        const r = await API.salvarHelpy(nome, escolha.genero, escolha.cor);
        if (!r.ok) {
          if (botao) botao.disabled = false;
          window.Efeitos?.toast(`Não consegui salvar 😕 ${escH(r.dados?.erro || '')}`, { icone: icone('alerta'), tipo: 'alerta' });
          return;
        }
        Sessao.atualizarUsuario({ helpy: r.dados });
      }
      salvou = true;
      const trocouSkin = escolha.skin !== salvo.skin;
      Helpy.usarSkin(escolha.skin);
      Helpy.aplicarPerfil();
      const av = mesa?.querySelector('.helpy-avatar:not(.skin-mini .helpy-avatar)');
      if (escolha.skin !== 'padrao' && trocouSkin) setTimeout(() => window.Efeitos?.confete(av || mesa, 30), 200);
      // a reação: o que mudou de mais visível
      const a = escolha.genero === 'f' ? 'a' : 'o';
      const partes = [];
      if (trocouSkin) partes.push(Helpy.SKINS.find((s) => s.id === escolha.skin)?.reacao || 'Roupa nova! 😎');
      if (escolha.genero !== salvo.genero) partes.push(escolha.genero === 'f' ? 'Agora eu sou menina! 💖' : 'De volta ao menino! 😎');
      if (escolha.cor !== salvo.cor) partes.push(`Cor nova: <strong>${escH(Helpy.cor(escolha.cor).nome)}</strong> 🎨 Combinou comigo, né?`);
      if (nome !== salvo.nome) partes.push(nome ? `A partir de agora eu sou ${a} <strong>${escH(nome)}</strong> 🥰` : 'Voltei a ser o Helpy BOT 😄');
      const natal = trocouSkin && escolha.skin === 'natal';
      if (natal) Helpy.som?.('natal');
      falar(`<p>Salvei! ✅</p>${partes.map((t) => `<p>${t}</p>`).join('')}`, { humor: 'comemorando', atraso: 250, ...(natal ? { som: '' } : {}) });
    }
  }

  elBotaoConfig?.addEventListener('click', (e) => { e.stopPropagation(); oferecerConfig(); });
  mesa?.querySelector('#botaoReorganizar')?.addEventListener('click', (e) => { e.stopPropagation(); reorganizar(); });
  mesa?.querySelector('#botaoFiltro')?.addEventListener('click', (e) => { e.stopPropagation(); filtrar(); });
  mesa?.querySelector('#botaoCabide')?.addEventListener('click', (e) => { e.stopPropagation(); oferecerSkins(); });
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
    mesa.classList.add(`sala-${window.Helpy?.skinAtual ? Helpy.skinAtual() : 'padrao'}`);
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
    await window.Efeitos?.voar(mini, lixeira, { duracao: 480, escalaFinal: .35 });
    mini.remove();
    lixeira.classList.remove('recebeu'); void lixeira.offsetWidth; lixeira.classList.add('recebeu');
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
