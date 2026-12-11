/* =========================================================
   agua.js — Desafio da Água (o mini jogo do Helpy BOT)
   Um joguinho de verdade dentro do M-Utility:
   - A GARRAFA tem 8 goles (cada gota = 1/8). Clicando numa gota cheia,
     você bebe até ela; clicou sem querer? Clica de novo e ela volta.
   - XP da semana: gole +10 · garrafa inteira +40 · meta do dia (8 goles) +50.
     Toda segunda a semana zera (é uma TEMPORADA).
   - MEDALHAS da semana (o rank): Copinho → Caneca → Garrafinha → Jarra →
     Galão → Cachoeira → Oceano. Cada medalha nova dá PONTOS ⭐.
   - PONTOS ⭐ nunca zeram: juntando, você libera as GARRAFAS EXCLUSIVAS
     do Vestiário (Helpy.GARRAFAS com preço).
   - RANKING: o XP da semana vai no crachá (banco online) e a tela mostra
     quem está pontuando melhor no setor.
   - LIMITADOR: gole demais em pouco tempo (ou clicando sem parar) e o
     Helpy desconfia que é roubo 🤨: pede calma e para de contar por 10 min.
     Depois de 24 goles no dia, gole não dá mais XP (a água continua contando).
   - De manhã o Helpy pede para encher a garrafa e, ao longo do turno,
     aparece com ela na mão: "Bora?" (BORA = um gole).
   Uso (feito pelo Helpy.viver): const agua = DesafioAgua.ligar(helpy, { nome, chave });
   ========================================================= */

const DesafioAgua = {
  GOLES: 8,                     // goles numa garrafa (e a meta do dia)
  META: 8,
  XP: { gole: 10, garrafa: 40, meta: 50 },
  XP_GOLES_DIA: 24,             // goles do dia que ainda dão XP (3 garrafas)
  XP_GARRAFAS_DIA: 3,           // garrafas do dia que dão o bônus
  LIMITE: { goles: 12, janela: 30, cliques: 5, janelaCliques: 2, castigo: 10 },   // goles em 30 min · cliques em 2 min · minutos de castigo
  /** Medalhas da semana (o rank). xp: onde começa · estrelas: os pontos ⭐ que ela dá na primeira vez da semana. */
  MEDALHAS: [
    { de: 0, id: 'nenhuma', nome: 'Sem medalha', estrelas: 0 },
    { de: 60, id: 'copinho', nome: 'Copinho', estrelas: 10 },
    { de: 170, id: 'caneca', nome: 'Caneca', estrelas: 15 },
    { de: 320, id: 'garrafinha', nome: 'Garrafinha', estrelas: 20 },
    { de: 500, id: 'jarra', nome: 'Jarra', estrelas: 25 },
    { de: 720, id: 'galao', nome: 'Galão', estrelas: 35 },
    { de: 950, id: 'cachoeira', nome: 'Cachoeira', estrelas: 45 },
    { de: 1190, id: 'oceano', nome: 'Oceano', estrelas: 60 },
  ],
  /** Número da medalha (0 a 7) com esse XP. */
  nivel(xp) {
    let i = 0;
    this.MEDALHAS.forEach((m, k) => { if (xp >= m.de) i = k; });
    return i;
  },
  medalha(id) { return this.MEDALHAS.find((m) => m.id === id) || this.MEDALHAS[0]; },

  /** O desenho de cada medalha: o símbolo do meio é o "recipiente" do nível. */
  EMBLEMAS: {
    nenhuma: '<path class="md-emb-linha" d="M24 27s-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11z"/>',
    copinho: '<path d="M17.5 29.5h13l-1.6 12.5a1.8 1.8 0 0 1-1.8 1.5h-6.2a1.8 1.8 0 0 1-1.8-1.5z"/><path class="md-emb-agua" d="M18.6 33.5h10.8l-.9 7H19.5z"/>',
    caneca: '<path d="M16.5 29.5h12v11.5a2.5 2.5 0 0 1-2.5 2.5h-7a2.5 2.5 0 0 1-2.5-2.5z"/><path class="md-emb-linha" d="M28.5 32.2h1.8a3 3 0 0 1 0 6h-1.8"/><path class="md-emb-agua" d="M18 33h9v7.5a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1z"/>',
    garrafinha: '<path d="M22 25.5h4v3c2 1 3 2.8 3 4.8V42a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2v-8.7c0-2 1-3.8 3-4.8z"/><path class="md-emb-agua" d="M20.5 35h7v6.5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1z"/>',
    jarra: '<path d="M18.5 28.5h11l-1.2 2.6c1.8 1.6 2.4 3.4 2.4 5.6v5a2.3 2.3 0 0 1-2.3 2.3h-8.8a2.3 2.3 0 0 1-2.3-2.3v-5c0-2.2.6-4 2.4-5.6z"/><path class="md-emb-linha" d="M18.6 28.6l-2.4-1.8M30.5 33h1.3a2.6 2.6 0 0 1 0 5.2h-1.3"/><path class="md-emb-agua" d="M18.6 36.5h10.8v4.8a1 1 0 0 1-1 1h-8.8a1 1 0 0 1-1-1z"/>',
    galao: '<path d="M21 26.5h6v3h-6z"/><path d="M17 30.5h14v11.8a2.2 2.2 0 0 1-2.2 2.2H19.2a2.2 2.2 0 0 1-2.2-2.2z"/><path class="md-emb-agua" d="M18.5 34.5h11v7.3a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1z"/><path class="md-emb-linha" d="M23 37.5h2"/>',
    cachoeira: '<path class="md-emb-linha" d="M16.5 28.5h15M18.5 31.5v8.5M22 31.5v11M26 31.5v11M29.5 31.5v8.5"/><path class="md-emb-agua" d="M15.5 42.5q2.1-1.8 4.2 0t4.3 0t4.3 0t4.2 0v1.8h-17z"/>',
    oceano: '<path class="md-emb-linha" d="M15 33q2.25-2.2 4.5 0t4.5 0t4.5 0t4.5 0M15 38q2.25-2.2 4.5 0t4.5 0t4.5 0t4.5 0M15 43q2.25-2.2 4.5 0t4.5 0t4.5 0t4.5 0"/><path d="M24 23.5l1.4 2.9 3.1.4-2.3 2.2.6 3.1-2.8-1.5-2.8 1.5.6-3.1-2.3-2.2 3.1-.4z"/>',
  },
  medalhaSvg(id, classe = '') {
    const n = (DesafioAgua._n = (DesafioAgua._n || 0) + 1);
    const g = `mdg${n}`;
    return `<svg class="ag-md-svg md-${id} ${classe}" viewBox="0 0 48 58" aria-hidden="true">
      <defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop class="md-s1" offset="0"/><stop class="md-s2" offset=".55"/><stop class="md-s3" offset="1"/></linearGradient></defs>
      <path class="md-fita md-fita-a" d="M12 1h10l6 18H18z"/><path class="md-fita md-fita-b" d="M36 1H26l-6 18h10z"/>
      <path class="md-fita-dobra" d="M18 19h12l-2 3h-8z"/>
      <circle class="md-borda" cx="24" cy="37" r="19"/>
      <circle class="md-disco" cx="24" cy="37" r="17" fill="url(#${g})"/>
      <circle class="md-aro" cx="24" cy="37" r="13.2"/>
      <g class="md-emblema">${this.EMBLEMAS[id] || this.EMBLEMAS.nenhuma}</g>
      <path class="md-luz" d="M12.5 31a12.5 12.5 0 0 1 8-8"/>
      ${id === 'oceano' || id === 'cachoeira' ? '<g class="md-brilho"><path d="M40 22l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9z"/><path d="M8 46l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/></g>' : ''}
    </svg>`;
  },

  ligar(helpy, { nome = '', chave = 'anon' } = {}) {
    const MIN = 60000;
    const CHAVE = `mutility-agua-${chave}`;
    const eu = this;
    const L = eu.LIMITE;
    const txt = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const hojeTxt = () => txt(new Date());
    /** A semana (temporada) começa na segunda-feira. */
    const segundaTxt = (d = new Date()) => { const s = new Date(d); s.setDate(s.getDate() - ((s.getDay() + 6) % 7)); return txt(s); };
    const ico = (n) => (window.ic ? ic(n) : '');
    const escN = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

    // ---------- estado (neste navegador; o placar da semana também vai no crachá) ----------
    const novo = () => ({
      pontos: 0, semana: segundaTxt(), pontosSemana: 0, dia: hojeTxt(),   // pontos = XP total · pontosSemana = XP da semana
      estrelas: 0, nivelPago: 0, semanas: [], melhorSemana: 0,
      goles: 0, bebidas: 0, encheu: false, metaHoje: false, metaAntes: null,
      garrafasDia: 0, garrafasTotal: 0, metasBatidas: 0, sequencia: 0, ultimaMeta: '',
      historico: {}, proximo: 0, pediuEncher: false, ultimoGole: 0,
      recentes: [], cliques: [], bloqueadoAte: 0, flagras: 0,
    });
    const ler = () => {
      let s = null;
      try { s = JSON.parse(localStorage.getItem(CHAVE) || 'null'); } catch { s = null; }
      const antigo = s && s.nivelPago === undefined;   // jogo de antes do remodelado
      s = { ...novo(), ...(s || {}) };
      if (typeof s.bebidas !== 'number') s.bebidas = 0;
      if (!Array.isArray(s.recentes)) s.recentes = [];
      if (!Array.isArray(s.cliques)) s.cliques = [];
      if (!Array.isArray(s.semanas)) s.semanas = [];
      if (s.dia !== hojeTxt()) {
        // virou o dia: guarda o de ontem no histórico e zera a meta (a garrafa continua como estava)
        if (s.goles) s.historico[s.dia] = s.goles;
        const dias = Object.keys(s.historico).sort();
        while (dias.length > 60) delete s.historico[dias.shift()];
        Object.assign(s, { dia: hojeTxt(), goles: 0, garrafasDia: 0, metaHoje: false, metaAntes: null, proximo: 0, pediuEncher: false });
      }
      if (s.semana !== segundaTxt()) {
        // segunda-feira: fecha a temporada (fica no histórico) e começa outra
        if (s.pontosSemana) {
          s.semanas = [{ semana: s.semana, xp: s.pontosSemana, medalha: eu.MEDALHAS[eu.nivel(s.pontosSemana)].id }, ...s.semanas].slice(0, 12);
          s.melhorSemana = Math.max(s.melhorSemana || 0, s.pontosSemana);
        }
        Object.assign(s, { semana: segundaTxt(), pontosSemana: 0, nivelPago: 0 });
      }
      if (antigo) s.nivelPago = 0;   // quem já jogava ganha os pontos ⭐ das medalhas desta semana
      return s;
    };
    let e = ler();
    const gravar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(e)); } catch { /* sem storage: o jogo vale só nesta página */ } };
    const salvar = () => {
      gravar(); pintarGarrafa(); pintarTela();
      publicar();
      window.dispatchEvent(new CustomEvent('mutility:agua'));
    };

    /** Medalha atual da semana, a próxima e quanto falta. */
    const medalha = (p = e.pontosSemana) => {
      const i = eu.nivel(p);
      const atual = eu.MEDALHAS[i];
      const prox = eu.MEDALHAS[i + 1] || null;
      const pct = prox ? Math.round(((p - atual.de) / (prox.de - atual.de)) * 100) : 100;
      return { ...atual, numero: i, prox, pct, falta: prox ? prox.de - p : 0 };
    };

    // ---------- o placar vai para o crachá (ranking) ----------
    let timerPublicar = null;
    function publicar() {
      if (!window.API?.salvarAgua || !window.Sessao?.usuario?.()) return;
      clearTimeout(timerPublicar);
      timerPublicar = setTimeout(async () => {
        const placar = { semana: e.semana, xp: e.pontosSemana, medalha: medalha().id, estrelas: e.estrelas, goles: e.goles, sequencia: e.sequencia };
        try {
          const r = await API.salvarAgua(placar);
          if (r?.ok) Sessao.atualizarUsuario?.({ agua: r.dados });
        } catch { /* sem internet: vai na próxima */ }
      }, 2500);
    }
    // outro computador já jogou mais (mesmo crachá): fica o maior (os pontos ⭐ não se perdem)
    (() => {
      const nuvem = window.Sessao?.usuario?.()?.agua;
      if (!nuvem) return;
      let mudou = false;
      if ((Number(nuvem.estrelas) || 0) > e.estrelas) { e.estrelas = Number(nuvem.estrelas) || 0; mudou = true; }
      if (nuvem.semana === e.semana) {
        if ((Number(nuvem.xp) || 0) > e.pontosSemana) { e.pontosSemana = Number(nuvem.xp) || 0; mudou = true; }
        // as medalhas que o crachá já tem nesta semana já deram os pontos ⭐ (não paga de novo)
        const pago = eu.nivel(Number(nuvem.xp) || 0);
        if (pago > e.nivelPago) { e.nivelPago = pago; mudou = true; }
      }
      if (mudou) gravar();
    })();

    // ---------- XP, medalhas e pontos ⭐ ----------
    function ganhar(xp, motivo) {
      if (!xp) return;
      e.pontos = Math.max(0, e.pontos + xp);
      e.pontosSemana = Math.max(0, e.pontosSemana + xp);
      if (xp > 0 && motivo) window.Efeitos?.toast(`+${xp} XP · ${motivo}`, { icone: ico('gota'), tipo: 'sucesso', duracao: 2200 });
      conferirMedalha();
    }
    /** Medalha nova na semana (só a primeira vez de cada uma dá os pontos ⭐). */
    function conferirMedalha({ falar = true } = {}) {
      const m = medalha();
      if (m.numero <= e.nivelPago) return;
      const antes = e.estrelas;
      let ganhou = 0;
      for (let k = e.nivelPago + 1; k <= m.numero; k++) ganhou += eu.MEDALHAS[k].estrelas;
      e.nivelPago = m.numero;
      e.estrelas += ganhou;
      const liberou = (window.Helpy?.GARRAFAS || []).filter((g) => g.preco && antes < g.preco && e.estrelas >= g.preco);
      if (!falar) return;
      setTimeout(() => {
        helpy.dizer(`<p>SUBIU DE RANK! 🏅 Medalha <strong>${m.nome}</strong> da semana!</p><p>Ganhou <strong>⭐ ${ganhou} pontos</strong>${liberou.length ? ` e liberou ${liberou.length > 1 ? 'as garrafas' : 'a garrafa'} <strong>${liberou.map((g) => escN(g.nome)).join(', ')}</strong> no Vestiário 👕🎉` : ''}.</p><p>${m.prox ? `Faltam <strong>${m.falta} XP</strong> pra ${m.prox.nome} 💪` : `É o topo, ${nome}! Você é ${m.nome} 🌊👑`}</p>`, { humor: 'comemorando', tipo: 'sucesso' });
        window.Efeitos?.confete(document.querySelector('.ag-rank-heroi .ag-md-svg') || document.querySelector('.garrafa-agua') || document.body, 70);
      }, 450);
    }

    // ---------- o LIMITADOR (o Helpy desconfia de roubo) ----------
    const bloqueado = () => e.bloqueadoAte > Date.now();
    const faltaBloqueio = () => Math.max(1, Math.ceil((e.bloqueadoAte - Date.now()) / MIN));
    /** Pode beber mais "delta" goles agora? Se for gole demais / clique demais, o Helpy desconfia. */
    function podeBeber(delta) {
      const agora = Date.now();
      if (bloqueado()) { desconfiar(true); return false; }
      e.recentes = e.recentes.filter((t) => agora - t < L.janela * MIN);
      e.cliques = e.cliques.filter((t) => agora - t < L.janelaCliques * MIN);
      if (e.recentes.length + delta > L.goles || e.cliques.length + 1 >= L.cliques) {
        e.bloqueadoAte = agora + L.castigo * MIN;
        e.flagras += 1;
        e.cliques = [];
        gravar(); pintarTela();
        desconfiar(false);
        return false;
      }
      e.cliques.push(agora);
      for (let k = 0; k < delta; k++) e.recentes.push(agora);
      return true;
    }
    function desconfiar(denovo) {
      const av = helpy.raiz?.querySelector('.helpy-avatar:not(.skin-mini .helpy-avatar)');
      av?.classList.remove('desconfia'); void av?.offsetWidth; av?.classList.add('desconfia');
      if (denovo) {
        helpy.dizer(Helpy.sortear([
          `Ainda tô de olho, hein 👀 Daqui a <strong>${faltaBloqueio()} min</strong> eu volto a contar os goles.`,
          `Nananinanão 🙅 Calma! Faltam <strong>${faltaBloqueio()} min</strong> pra eu confiar de novo 😤💧`,
        ]), { humor: 'desconfiado' });
        return;
      }
      helpy.dizer(`<p>Ei, ei, ei... calma lá! 🤨 Tanto gole assim em tão pouco tempo?</p><p>Tá parecendo que você tá <strong>roubando pontos</strong>, hein! 👀 Por <strong>${L.castigo} minutinhos</strong> eu não conto gole nenhum.</p>`, {
        humor: 'desconfiado', tipo: 'alerta',
        acoes: [
          { rotulo: '😅 Vou com calma', fn: () => helpy.dizer('Isso! Um gole de cada vez 💧😌', { humor: 'feliz', atraso: 150 }) },
          { rotulo: '🙈 Foi sem querer', fn: () => helpy.dizer('Hmm... vou fingir que acredito 🤨😂 Daqui a pouco eu volto a contar!', { humor: 'piscando', atraso: 150 }) },
        ],
      });
    }

    /** XP dos goles do dia (depois de XP_GOLES_DIA goles, gole não dá mais XP). */
    const xpGoles = (n) => Math.min(n, eu.XP_GOLES_DIA) * eu.XP.gole;

    /**
     * Muda quantas gotas da garrafa já foram bebidas (0 a 8). Vale para mais
     * de um gole de uma vez e também para desfazer (as gotas voltam).
     */
    function mudarBebidas(novas) {
      e = ler();
      novas = Math.max(0, Math.min(eu.GOLES, novas));
      const delta = novas - e.bebidas;
      if (!delta) return 0;
      if (delta > 0 && !podeBeber(delta)) return 0;
      e.encheu = true;
      const fechouAntes = e.bebidas === eu.GOLES;
      const golesAntes = e.goles;
      e.bebidas = novas;
      e.goles = Math.max(0, e.goles + delta);
      if (delta > 0) e.ultimoGole = Date.now();
      const xp = xpGoles(e.goles) - xpGoles(golesAntes);
      ganhar(xp, delta > 1 ? `${delta} goles de água` : 'um gole de água');
      if (delta > 0 && !xp) window.Efeitos?.toast('Já são muitos goles hoje: a água conta, mas o XP de goles do dia já está no máximo 💧', { icone: ico('gota'), duracao: 3200 });
      // garrafa inteira (as 8 gotas): as primeiras do dia dão bônus
      if (!fechouAntes && novas === eu.GOLES) {
        e.garrafasDia += 1; e.garrafasTotal += 1;
        if (e.garrafasDia <= eu.XP_GARRAFAS_DIA) ganhar(eu.XP.garrafa, 'garrafa inteira');
      }
      if (fechouAntes && novas < eu.GOLES) {
        if (e.garrafasDia <= eu.XP_GARRAFAS_DIA) ganhar(-eu.XP.garrafa);
        e.garrafasDia = Math.max(0, e.garrafasDia - 1); e.garrafasTotal = Math.max(0, e.garrafasTotal - 1);
      }
      // meta do dia (8 goles)
      if (!e.metaHoje && e.goles >= eu.META) {
        e.metaAntes = { sequencia: e.sequencia, ultimaMeta: e.ultimaMeta };
        e.metaHoje = true;
        e.metasBatidas += 1;
        const ontem = new Date(); ontem.setDate(ontem.getDate() - 1);
        e.sequencia = e.ultimaMeta === txt(ontem) ? e.sequencia + 1 : 1;
        e.ultimaMeta = e.dia;
        ganhar(eu.XP.meta, 'meta do dia');
      } else if (e.metaHoje && e.goles < eu.META) {
        e.metaHoje = false;
        e.metasBatidas = Math.max(0, e.metasBatidas - 1);
        if (e.metaAntes) Object.assign(e, e.metaAntes);
        ganhar(-eu.XP.meta);
      }
      if (delta > 0) e.proximo = Date.now() + (45 + Math.random() * 25) * MIN;
      salvar();
      animarGarrafa();
      return delta;
    }

    /** Um gole (o BORA do Helpy): bebe a próxima gota. Garrafa vazia: enche antes. */
    function gole({ falar = true } = {}) {
      e = ler();
      if (e.bebidas >= eu.GOLES) encher({ falar: false });
      const metaAntes = e.metaHoje;
      const bebeu = mudarBebidas(e.bebidas + 1);
      if (falar && bebeu) comentar(metaAntes);
    }

    /** O que o Helpy fala depois de beber. */
    function comentar(metaAntes) {
      e = ler();
      if (!metaAntes && e.metaHoje) {
        helpy.dizer(`<p>META DO DIA BATIDA! 🏆💧 <strong>${eu.META}</strong> goles! <strong>+${eu.XP.meta} XP</strong></p><p>${e.sequencia > 1 ? `São <strong>${e.sequencia} dias seguidos</strong> 🔥 ` : ''}Seu corpo agradece, ${nome}! 🥳</p>`, { humor: 'comemorando', tipo: 'sucesso' });
        setTimeout(() => window.Efeitos?.confete(document.querySelector('.helpy-avatar:not(.skin-mini .helpy-avatar)'), 60), 400);
      } else if (e.bebidas === eu.GOLES) {
        helpy.dizer(`<p>Glub glub! A garrafa acabou! 🥤${e.garrafasDia <= eu.XP_GARRAFAS_DIA ? ` <strong>+${eu.XP.garrafa} XP</strong>` : ''}</p><p>Enche de novo pra continuar o desafio? 💧</p>`, {
          humor: 'comemorando', tipo: 'sucesso',
          acoes: [{ rotulo: `${ico('gota')} Enchi a garrafa!`, destaque: true, fn: () => encher() }, { rotulo: 'Daqui a pouco', som: 'aflito', fn: () => helpy.dizer(Helpy.sortear(['Beleza! Enche quando der que eu te lembro 😉💧', 'Tranquilo, daqui a pouco eu volto com a garrafa 😄']), { humor: 'triste', atraso: 200, som: '' }) }],
        });
      } else if (e.metaHoje) {
        // a meta de hoje já foi: nada de "faltam 0 goles", agora é só bônus
        const extra = e.goles - eu.META;
        helpy.dizer(Helpy.sortear([
          `Glub glub 🥤 A meta de hoje já tá batida e você continua! ${extra > 0 ? `São <strong>${extra}</strong> gole${extra > 1 ? 's' : ''} a mais 💪` : '💪'}`,
          'Isso aí! 💧 Meta batida e ainda bebendo água, é exemplo pro setor 😎',
          `Hidratação nível máximo 😎 Já são <strong>${e.goles}</strong> goles hoje!`,
        ]), { humor: 'comemorando' });
      } else {
        const falta = eu.META - e.goles;
        const quase = falta === 1 ? 'Só mais <strong>1 gole</strong> e a meta de hoje tá batida! 🏁' : `Faltam <strong>${falta}</strong> goles pra meta de hoje!`;
        helpy.dizer(Helpy.sortear([
          `Isso aí! 💧 ${quase}`,
          `Glub glub 🥤 Mandou bem! <strong>${e.goles}</strong> de ${eu.META} goles na meta de hoje.`,
          `Hidratado é outro nível 😎 ${e.goles}/${eu.META}, ${falta <= 2 ? 'tá quase lá!' : 'bora que tá chegando!'}`,
        ]), { humor: 'comemorando' });
      }
    }

    /** Garrafa cheia de novo: as 8 gotas voltam. */
    function encher({ falar = true } = {}) {
      e = ler();
      const primeiraVez = !e.encheu && !e.garrafasDia && !e.goles;
      e.encheu = true;
      e.bebidas = 0;
      if (!e.proximo || e.proximo < Date.now()) e.proximo = Date.now() + (25 + Math.random() * 15) * MIN;
      salvar();
      animarGarrafa();
      if (falar) helpy.dizer(primeiraVez ? 'Garrafa cheia! 💧 Agora é comigo: vou te chamar pro desafio ao longo do dia 😉' : 'Cheinha de novo! 💧 Bora pra próxima rodada 💪', { humor: 'feliz', atraso: 200 });
    }

    // ---------- convite (Helpy com a garrafa na mão) ----------
    const comGarrafa = (sim) => helpy.raiz?.querySelector('.helpy-avatar:not(.skin-mini .helpy-avatar)')?.classList.toggle('com-garrafa', sim);

    function convidar() {
      e = ler();
      comGarrafa(true);
      helpy.dizer(`<p>${Helpy.sortear(['Desafio da Água! 💧', 'Hora do desafio! 🥤', 'Psiu, desafio da água! 💧'])}</p><p>Bora dar uns goles, ${nome}? <small>(${e.metaHoje ? 'meta de hoje já batida ✅' : `${e.goles}/${eu.META} hoje`} · ${medalha().nome})</small></p>`, {
        humor: 'piscando', som: 'agua',
        acoes: [
          { rotulo: `${ico('gota')} BORA!`, destaque: true, fn: () => { comGarrafa(false); gole(); } },
          { rotulo: 'Agora não', som: 'aflito', fn: () => {
            comGarrafa(false);
            e = ler(); e.proximo = Date.now() + (15 + Math.random() * 10) * MIN; gravar();
            helpy.dizer(Helpy.sortear(['Tá bom 😔 Mas eu volto, hein!', 'Beleza, daqui a pouco eu te chamo de novo 😉', 'Ok... mas não esquece de mim 🥺💧']), { humor: 'triste', atraso: 200, som: '' });
          } },
        ],
        segurar: true,
      }).then(() => comGarrafa(false));
    }

    function pedirEncher() {
      e = ler();
      e.pediuEncher = true;
      gravar();
      comGarrafa(true);
      helpy.dizer(`<p>${Helpy.saudacao()}! Começou o <strong>Desafio da Água</strong> de hoje 💧</p><p>Enche sua garrafa que eu vou te chamando ao longo do dia. A meta é <strong>${eu.META} goles</strong>!</p>`, {
        humor: 'acenando', som: 'agua',
        acoes: [
          { rotulo: `${ico('gota')} Enchi a garrafa!`, destaque: true, fn: () => { comGarrafa(false); encher(); } },
          { rotulo: 'Daqui a pouco', som: 'aflito', fn: () => {
            comGarrafa(false); e = ler(); e.proximo = Date.now() + 20 * MIN; gravar();
            helpy.dizer(Helpy.sortear(['Tá bom! Daqui uns 20 minutinhos eu te lembro de encher a garrafa 😉💧', 'Sem pressa! Mas não esquece da água, hein 🥺💧']), { humor: 'triste', atraso: 200, som: '' });
          } },
        ],
        segurar: true,
      }).then(() => comGarrafa(false));
    }

    /** Chamado pelo Helpy a cada 20 s no turno. */
    function vigiar() {
      e = ler();
      if (tela) { pintarRelogios(); return; }               // com o jogo aberto, ele não interrompe
      if (!e.pediuEncher) { pedirEncher(); return; }
      if (!e.proximo) { e.proximo = Date.now() + 20 * MIN; gravar(); return; }
      if (Date.now() < e.proximo) return;
      if (!e.encheu && e.goles === 0 && !e.garrafasDia) { pedirEncher(); return; }
      e.proximo = Date.now() + 20 * MIN;   // se ele não responder, volta em 20 min
      gravar();
      convidar();
    }

    // ---------- a garrafa (na mesinha e na tela do jogo) ----------
    const garrafaSvg = (cls = '') => Helpy.garrafaSvg(cls);   // a garrafa escolhida no Vestiário
    /** Quanto tem na garrafa (0 a 1): cada gota bebida tira 1/8. */
    const nivelGarrafa = () => (eu.GOLES - e.bebidas) / eu.GOLES;
    let botao = null;
    function montarGarrafa() {
      const mesa = document.querySelector('.escritorio');
      if (!mesa || mesa.querySelector('.garrafa-agua')) return;
      mesa.querySelector('.caneca')?.remove();
      mesa.insertAdjacentHTML('beforeend', `
        <button type="button" class="garrafa-agua" title="Desafio da Água" aria-label="Abrir o Desafio da Água">
          ${garrafaSvg('m')}
        </button>`);
      botao = mesa.querySelector('.garrafa-agua');
      botao.addEventListener('click', (ev) => { ev.stopPropagation(); abrirTela(); });
      pintarGarrafa();
    }
    function pintarGarrafa() {
      if (!botao) return;
      const n = nivelGarrafa();
      botao.style.setProperty('--nivel', n.toFixed(3));
      botao.classList.toggle('vazia', !n);
      botao.title = `Desafio da Água · ${Math.min(e.goles, eu.META)}/${eu.META} goles hoje · garrafa ${Math.round(n * 100)}% · ${medalha().nome}`;
    }
    function animarGarrafa() {
      botao?.classList.remove('glub'); void botao?.offsetWidth; botao?.classList.add('glub');
      const g = tela?.querySelector('.ag-garrafa-palco');
      g?.classList.remove('glub'); void g?.offsetWidth; g?.classList.add('glub');
    }

    // ---------- o RANKING (o placar de todo mundo, do crachá de cada um) ----------
    let ranking = [];
    let rankingCarregado = false;
    async function carregarRanking() {
      try {
        const r = await API.rankingAgua();
        if (r?.ok) { ranking = r.dados; rankingCarregado = true; pintarRanking(); }
      } catch { /* sem banco: só você no ranking */ }
    }
    function linhasRanking() {
      const meuId = window.Sessao?.usuario?.()?.id;
      const semana = e.semana;
      const lista = ranking
        .filter((p) => p.id !== meuId && p.agua?.semana === semana && (Number(p.agua.xp) || 0) > 0)
        .map((p) => ({ ...p, xp: Number(p.agua.xp) || 0, goles: Number(p.agua.goles) || 0, sequencia: Number(p.agua.sequencia) || 0, eu: false }));
      const euMesmo = window.Sessao?.usuario?.() || { id: meuId, nome: nome || 'Você', perfil: 'usuario' };
      lista.push({ ...euMesmo, xp: e.pontosSemana, goles: e.goles, sequencia: e.sequencia, eu: true });
      lista.sort((a, b) => b.xp - a.xp || (a.eu ? -1 : 1));
      return lista.map((p, i) => ({ ...p, pos: i + 1, medalha: eu.MEDALHAS[eu.nivel(p.xp)] }));
    }
    function htmlRanking() {
      const linhas = linhasRanking();
      const minha = linhas.find((p) => p.eu);
      const top = linhas.slice(0, 10);
      const linha = (p) => `
        <li class="ag-rk ${p.pos <= 3 ? `top top-${p.pos}` : ''} ${p.eu ? 'eu' : ''}" style="--i:${p.pos}">
          <span class="ag-rk-pos">${p.pos <= 3 ? ['🥇', '🥈', '🥉'][p.pos - 1] : p.pos}</span>
          ${window.Avatar ? Avatar.html(p, 'ag-rk-av') : ''}
          <span class="ag-rk-nome"><b>${escN(p.eu ? `${p.nome?.split(' ')[0] || 'Você'} (você)` : p.nome)}</b><small>${p.medalha.id === 'nenhuma' ? 'Sem medalha ainda' : p.medalha.nome}${p.sequencia > 1 ? ` · 🔥 ${p.sequencia}` : ''}</small></span>
          <span class="ag-rk-md">${eu.medalhaSvg(p.medalha.id, 'mini')}</span>
          <b class="ag-rk-xp">${p.xp}<small>XP</small></b>
        </li>`;
      return `
        <header class="ag-card-cab"><h3>${ico('trofeu')} Ranking da semana</h3><span class="ag-selo">${linhas.length} na disputa</span></header>
        <ol class="ag-rk-lista">${top.map(linha).join('')}</ol>
        ${minha && minha.pos > 10 ? `<div class="ag-rk-sep" aria-hidden="true">⋯</div><ol class="ag-rk-lista" start="${minha.pos}">${linha(minha)}</ol>` : ''}
        <p class="ag-rk-nota">${!rankingCarregado ? 'Carregando o placar do setor…' : linhas.length < 2 ? 'Ninguém mais bebeu água essa semana… ainda! Bora sair na frente 💪' : `${minha.pos === 1 ? 'Você tá na liderança! 👑 Segura essa posição.' : `Faltam <b>${linhas[minha.pos - 2].xp - minha.xp + 1} XP</b> pra passar ${escN(linhas[minha.pos - 2].nome.split(' ')[0])}.`}`}</p>`;
    }
    function pintarRanking() {
      const caixa = tela?.querySelector('.ag-ranking');
      if (caixa) caixa.innerHTML = htmlRanking();
    }

    // ---------- a tela do jogo (no lugar da mesa) ----------
    let tela = null;
    let titulo = null;
    let tituloAntes = '';
    let vigiaTitulo = null;
    let relogio = null;
    const TITULO = () => `${ico('gota')} Desafio da Água`;
    const aoMudarNuvem = () => { if (tela) carregarRanking(); };

    function abrirTela() {
      e = ler();
      if (tela) { tela.querySelector('[data-agua-voltar]')?.focus(); return; }
      const tampo = document.querySelector('.tampo');
      tela = document.createElement('section');
      tela.className = 'agua-tela';
      tela.setAttribute('aria-label', 'Desafio da Água');
      if (tampo) { tampo.classList.add('com-agua'); tampo.appendChild(tela); }
      else { tela.classList.add('agua-tela-solta'); document.body.appendChild(tela); }
      // o título "Minha Mesa" (ou o da página) vira "Desafio da Água" enquanto o jogo está aberto
      titulo = document.querySelector('.centro-topo h2, .area-topo h2');
      if (titulo) {
        tituloAntes = titulo.innerHTML;
        titulo.innerHTML = TITULO();
        // a página às vezes redesenha o título: mantém o do jogo
        vigiaTitulo = new MutationObserver(() => { if (tela && !titulo.innerHTML.includes('Desafio da Água')) { tituloAntes = titulo.innerHTML; titulo.innerHTML = TITULO(); } });
        vigiaTitulo.observe(titulo, { childList: true, characterData: true, subtree: true });
      }
      tela.addEventListener('click', aoClicar);
      document.addEventListener('keydown', aoTeclar);
      window.addEventListener('mutility:nuvem', aoMudarNuvem);
      pintarTela();
      carregarRanking();
      relogio = setInterval(() => { pintarRelogios(); carregarRanking(); }, 30000);
      tela.querySelector('[data-agua-voltar]')?.focus({ preventScroll: true });
    }
    function fecharTela() {
      if (!tela) return;
      vigiaTitulo?.disconnect();
      clearInterval(relogio);
      if (titulo) titulo.innerHTML = tituloAntes;
      document.querySelector('.tampo')?.classList.remove('com-agua');
      document.removeEventListener('keydown', aoTeclar);
      window.removeEventListener('mutility:nuvem', aoMudarNuvem);
      tela.remove();
      tela = null;
      Helpy.som?.('saiu');
    }
    const aoTeclar = (ev) => { if (ev.key === 'Escape' && !document.querySelector('dialog[open]')) fecharTela(); };

    function aoClicar(ev) {
      const alvo = (s) => ev.target.closest(s);
      if (alvo('[data-agua-voltar]')) { fecharTela(); return; }
      if (alvo('[data-agua-encher]')) { encher(); return; }
      if (alvo('[data-agua-resetar]')) { resetar(); return; }
      if (alvo('[data-agua-vestiario]')) { fecharTela(); document.getElementById('botaoCabide')?.click(); return; }
      const slot = alvo('[data-agua-slot]');
      if (slot) {
        e = ler();
        const i = Number(slot.dataset.aguaSlot);
        const metaAntes = e.metaHoje;
        // gota cheia: bebe até ela (pode ser mais de um gole) · gota já bebida: ela (e as depois dela) voltam
        const delta = mudarBebidas(i < e.bebidas ? i : i + 1);
        const alvoSlot = tela?.querySelector(`[data-agua-slot="${i}"]`);
        if (delta) alvoSlot?.classList.add(delta > 0 ? 'bebeu' : 'voltou');
        if (delta > 0 && (e.bebidas === eu.GOLES || (!metaAntes && e.metaHoje))) comentar(metaAntes);
      }
    }

    /** A gota (ícone em SVG). */
    const gotaSvg = () => '<svg class="ag-gota-svg" viewBox="0 0 24 30" aria-hidden="true"><path class="ag-gota-forma" d="M12 2C12 2 3 13 3 19a9 9 0 0 0 18 0C21 13 12 2 12 2z"/><path class="ag-gota-brilho" d="M8 18a4 4 0 0 0 3 4"/></svg>';

    /** Quanto falta para a temporada (semana) acabar: "3d 4h". */
    function fimDaSemana() {
      const fim = new Date(`${e.semana}T00:00:00`); fim.setDate(fim.getDate() + 7);
      const ms = Math.max(0, fim - Date.now());
      const d = Math.floor(ms / 86400000); const h = Math.floor((ms % 86400000) / 3600000); const m = Math.floor((ms % 3600000) / 60000);
      return d ? `${d}d ${h}h` : h ? `${h}h ${m}min` : `${m}min`;
    }
    function pintarRelogios() {
      if (!tela) return;
      const fim = tela.querySelector('[data-agua-fim]');
      if (fim) fim.textContent = fimDaSemana();
      const trava = tela.querySelector('.ag-trava');
      if (trava && !bloqueado()) pintarTela();
      else if (trava) trava.querySelector('b').textContent = `${faltaBloqueio()} min`;
    }

    function pintarTela() {
      if (!tela) return;
      e = ler();
      const m = medalha();
      const n = nivelGarrafa();
      const goles = Math.min(e.goles, eu.META);
      const acabou = e.bebidas >= eu.GOLES;
      const travado = bloqueado();
      // segunda a domingo desta semana
      const segunda = new Date(`${e.semana}T00:00:00`);
      const semana = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((rotulo, k) => {
        const d = new Date(segunda); d.setDate(d.getDate() + k);
        const t = txt(d);
        const g = t === e.dia ? e.goles : (e.historico[t] || 0);
        return { rotulo, g, hoje: t === e.dia, futuro: t > e.dia };
      });
      const maxDia = Math.max(eu.META, ...semana.map((d) => d.g));
      const pts = e.estrelas;
      const exclusivas = (window.Helpy?.GARRAFAS || []).filter((g) => g.preco);
      const proxGarrafa = exclusivas.find((g) => g.preco > pts);
      const anterior = [...exclusivas].reverse().find((g) => g.preco <= pts);
      const pctGarrafa = proxGarrafa ? Math.round(((pts - (anterior?.preco || 0)) / (proxGarrafa.preco - (anterior?.preco || 0))) * 100) : 100;
      const garrafaAtual = Helpy.visualAtual?.().garrafa;
      const rolagem = tela.scrollTop;
      tela.innerHTML = `
        <header class="ag-hud">
          <button type="button" class="btn btn-voltar" data-agua-voltar>← Voltar</button>
          <div class="ag-logo">
            <span class="ag-logo-gota">${gotaSvg()}</span>
            <span><b>Desafio da Água</b><small>Temporada da semana · acaba em <span data-agua-fim>${fimDaSemana()}</span></small></span>
          </div>
          <div class="ag-moedas">
            <span class="ag-chip ag-chip-fogo ${e.sequencia > 1 ? 'aceso' : ''}" title="Dias seguidos batendo a meta">🔥 <b>${e.sequencia}</b></span>
            <span class="ag-chip ag-chip-xp" title="XP desta semana">XP <b>${e.pontosSemana}</b></span>
            <span class="ag-chip ag-chip-estrela" title="Pontos para liberar as garrafas exclusivas">⭐ <b>${pts}</b></span>
          </div>
        </header>

        <div class="ag-layout">
          <div class="ag-principal">
            <section class="ag-card ag-jogo ${e.metaHoje ? 'completa' : ''}" aria-label="Sua garrafa e os goles de hoje">
              <div class="ag-garrafa-col">
                <div class="ag-garrafa-palco" style="--nivel:${n.toFixed(3)}">${garrafaSvg('g')}</div>
                <b class="ag-garrafa-pct">${Math.round(n * 100)}%</b>
                <button type="button" class="btn key--agua ag-encher ${acabou ? 'pede' : ''}" data-agua-encher ${acabou ? '' : 'disabled'}>${ico('atualizar')} Encher</button>
              </div>
              <div class="ag-goles-col">
                <header class="ag-card-cab"><h3>${ico('gota')} Goles de hoje</h3><span class="ag-selo ${e.metaHoje ? 'ouro' : ''}">${e.metaHoje ? `${ico('trofeu')} Meta batida` : `${goles}/${eu.META}`}</span></header>
                ${travado ? `<div class="ag-trava" role="status"><span>🤨</span><p>O Helpy desconfiou de roubo! Os goles voltam a contar em <b>${faltaBloqueio()} min</b>.</p></div>` : ''}
                <div class="ag-slots ${travado ? 'travadas' : ''}">
                  ${Array.from({ length: eu.GOLES }, (_, i) => {
                    const bebida = i < e.bebidas;
                    return `<button type="button" class="ag-slot ${bebida ? 'vazio' : 'cheio'}" data-agua-slot="${i}" style="--i:${i}"
                      aria-label="${bebida ? `Gole ${i + 1} já bebido: clique para desfazer` : `Beber até o gole ${i + 1}`}" aria-pressed="${bebida}">${gotaSvg()}<small>${i + 1}</small></button>`;
                  }).join('')}
                </div>
                <div class="ag-meta" aria-label="Meta do dia: ${goles} de ${eu.META}"><span style="width:${Math.round((goles / eu.META) * 100)}%"></span></div>
                <p class="ag-dica">Gole <b>+${eu.XP.gole} XP</b> · garrafa <b>+${eu.XP.garrafa}</b> · meta do dia <b>+${eu.XP.meta}</b></p>
              </div>
            </section>

            <section class="ag-card ag-rank" aria-label="Medalha da semana">
              <header class="ag-card-cab"><h3>${ico('medalha')} Medalha da semana</h3><span class="ag-selo">${ico('relogio')} zera segunda</span></header>
              <div class="ag-rank-heroi">
                ${eu.medalhaSvg(m.id, 'grande')}
                <div class="ag-rank-txt">
                  <small>Rank ${m.numero} de ${eu.MEDALHAS.length - 1}</small>
                  <b>${m.id === 'nenhuma' ? 'Sem medalha' : m.nome}</b>
                  <div class="ag-barra-xp"><span style="width:${m.pct}%"></span><em>${e.pontosSemana} / ${m.prox ? m.prox.de : m.de} XP</em></div>
                  <p>${m.prox ? `Faltam <b>${m.falta} XP</b> pra <b>${m.prox.nome}</b> (+⭐ ${m.prox.estrelas})` : '<b>Topo da temporada!</b> 🌊👑'}</p>
                </div>
              </div>
              <ol class="ag-trilha" aria-label="As medalhas da semana">
                ${eu.MEDALHAS.slice(1).map((md, k) => `<li class="ag-md ${m.numero >= k + 1 ? 'ganhou' : ''} ${m.numero === k + 1 ? 'atual' : ''}" title="${md.nome}: ${md.de} XP · ⭐ ${md.estrelas}">${eu.medalhaSvg(md.id, 'mini')}<b>${md.nome}</b><small>${md.de} XP</small></li>`).join('')}
              </ol>
            </section>

            <section class="ag-card ag-painel" aria-label="Como você está indo">
              <header class="ag-card-cab"><h3>${ico('grafico')} Seu painel</h3><span class="ag-selo">${e.semanas.length ? `melhor semana: ${Math.max(e.melhorSemana, e.pontosSemana)} XP` : 'primeira temporada'}</span></header>
              <div class="ag-tiles">
                <div class="ag-tile"><b>${e.goles}</b><small>goles hoje</small></div>
                <div class="ag-tile"><b>${e.garrafasDia}</b><small>garrafa${e.garrafasDia === 1 ? '' : 's'} hoje</small></div>
                <div class="ag-tile"><b>${e.garrafasTotal}</b><small>garrafas no total</small></div>
                <div class="ag-tile"><b>${e.metasBatidas}</b><small>metas batidas</small></div>
                <div class="ag-tile ${e.sequencia > 1 ? 'fogo' : ''}"><b>${e.sequencia}</b><small>dia${e.sequencia === 1 ? '' : 's'} seguidos</small></div>
                <div class="ag-tile"><b>${e.pontos}</b><small>XP de sempre</small></div>
              </div>
              <div class="ag-semana" aria-label="Goles de segunda a domingo">
                ${semana.map((d) => `<div class="ag-dia ${d.g >= eu.META ? 'bateu' : ''} ${d.hoje ? 'hoje' : ''} ${d.futuro ? 'futuro' : ''}" title="${d.rotulo}: ${d.g} goles"><span class="ag-dia-n">${d.futuro ? '' : d.g}</span><span class="ag-dia-barra" style="--h:${(d.g / maxDia).toFixed(2)}"></span><small>${d.rotulo}</small></div>`).join('')}
              </div>
            </section>

            <section class="ag-card ag-colecao" aria-label="Garrafas exclusivas">
              <header class="ag-card-cab"><h3>⭐ Garrafas exclusivas</h3><button type="button" class="btn btn-sm" data-agua-vestiario>${ico('cabide')} Trocar no Vestiário</button></header>
              <div class="ag-prox-garrafa">
                ${proxGarrafa ? `<p>Próxima: <b>${escN(proxGarrafa.nome)}</b> · faltam <b>⭐ ${proxGarrafa.preco - pts}</b></p>` : '<p><b>Coleção completa!</b> Todas as garrafas liberadas 🎉</p>'}
                <div class="ag-barra-xp ouro"><span style="width:${pctGarrafa}%"></span></div>
              </div>
              <ul class="ag-garrafas">
                ${exclusivas.map((g) => {
                  const livre = pts >= g.preco;
                  return `<li class="ag-gf ${livre ? 'livre' : 'trancada'} ${garrafaAtual === g.id ? 'usando' : ''}" title="${escN(g.nome)}${livre ? ' · liberada' : ` · ⭐ ${g.preco}`}">
                    <span class="ag-gf-thumb" style="--nivel:.72">${Helpy.garrafaSvg('c', g.id)}</span>
                    <small>${livre ? escN(g.nome) : `🔒 ⭐ ${g.preco}`}</small></li>`;
                }).join('')}
              </ul>
            </section>
          </div>

          <aside class="ag-card ag-ranking" aria-label="Ranking da semana">${htmlRanking()}</aside>
        </div>

        <footer class="ag-rodape">
          <button type="button" class="btn btn-sm key--red" data-agua-resetar>${ico('x')} Resetar meu jogo</button>
        </footer>`;
      tela.scrollTop = rolagem;
    }

    /** Zera o jogo (XP, medalhas, pontos, garrafas, metas e histórico), depois de confirmar. */
    function resetar() {
      const d = document.createElement('dialog');
      d.className = 'modal modal-pergunta';
      d.innerHTML = `
        <div class="modal-conteudo">
          <span class="pergunta-ico">${ico('gota')}</span>
          <h2>Resetar o Desafio da Água?</h2>
          <p>O XP, as medalhas, os <b>⭐ ${e.estrelas} pontos</b> (as garrafas exclusivas voltam a ficar trancadas), as garrafas, as metas e o histórico voltam a zero. Não dá para desfazer.</p>
          <div class="modal-acoes">
            <button type="button" class="btn" data-resposta="nao">Cancelar</button>
            <button type="button" class="btn key--red" data-resposta="sim">Resetar meu jogo</button>
          </div>
        </div>`;
      const fim = () => { d.close(); d.remove(); };
      d.addEventListener('cancel', (ev) => { ev.preventDefault(); fim(); });
      d.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-resposta]');
        if (!b) return;
        fim();
        if (b.dataset.resposta !== 'sim') return;
        e = { ...novo(), pediuEncher: true };
        // o crachá também zera (senão os pontos voltariam do banco online)
        Sessao.atualizarUsuario?.({ agua: { semana: e.semana, xp: 0, medalha: 'nenhuma', estrelas: 0, goles: 0, sequencia: 0 } });
        salvar();
        Helpy.usarGarrafa?.(Helpy.visualAtual?.().garrafa);
        window.Efeitos?.toast('Desafio da Água zerado. Bora começar de novo!', { icone: ico('gota') });
        helpy.dizer('Zerei tudo! 🧹💧 Bora começar a temporada do zero? 😄', {
          humor: 'piscando', atraso: 200,
          acoes: [
            { rotulo: '💪 Bora!', fn: () => helpy.dizer('Essa é a atitude! Primeiro gole valendo 💧🏁', { humor: 'comemorando', atraso: 150 }) },
            { rotulo: '⏳ Mais tarde', fn: () => helpy.dizer('Beleza! Quando quiser é só voltar aqui 😉', { humor: 'feliz', atraso: 150 }) },
          ],
        });
      });
      document.body.appendChild(d);
      d.showModal();
    }

    // quem já jogava antes do remodelado ganha na hora os pontos ⭐ das medalhas desta semana
    if (e.nivelPago < medalha().numero) { conferirMedalha({ falar: false }); gravar(); }
    montarGarrafa();
    publicar();
    return {
      vigiar, abrirPainel: abrirTela, abrirTela, fecharTela, gole, encher, mudarBebidas, estado: () => ler(),
      /** Para a Página inicial: como está o dia. */
      resumo: () => { e = ler(); const m = medalha(); return { goles: e.goles, meta: eu.META, metaHoje: e.metaHoje, medalha: m.id === 'nenhuma' ? 'Sem medalha' : m.nome, xp: e.pontosSemana, pontos: e.estrelas }; },
    };
  },
};

window.DesafioAgua = DesafioAgua;
