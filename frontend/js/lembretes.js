/* =========================================================
   lembretes.js — os lembretes do Helpy BOT
   - Um clique no Helpy: "Quer que eu te lembre de alguma coisa?"
     Sim → o balão vira uma NOTA para escrever; depois o dia e o
     horário (hora e minuto). Salvo no banco (coleção "lembretes")
     e na página Meus lembretes.
   - Na hora marcada o Helpy avisa (com o som do lembrete), em
     qualquer página do M-Utility: Feito! ou Me lembra em 10 min.
     Página sem o Helpy (Histórico, Crachás…): um bilhete no canto.
   - Atrasou (o computador estava desligado na hora)? Ele avisa
     assim que a pessoa abrir o M-Utility.
   Ligado pelo Helpy.viver; nas páginas sem o Helpy, sozinho.
   ========================================================= */

const Lembretes = {
  helpy: null,
  nome: '',
  _timer: null,
  _avisando: false,
  CORES: ['#5E7A2E', '#2E6FB3', '#C98B3A', '#9C7FD6', '#C4452C'],
  DIAS: ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'],

  esc(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); },
  dois(n) { return String(n).padStart(2, '0'); },
  /** 0 = hoje, 1 = amanhã, -1 = ontem… */
  diasDeHoje(d) {
    const a = new Date(); a.setHours(0, 0, 0, 0);
    const b = new Date(d); b.setHours(0, 0, 0, 0);
    return Math.round((b - a) / 86400000);
  },
  /** "hoje", "amanhã", "ontem" ou "sexta, 12/12". */
  diaTxt(d) {
    d = new Date(d);
    const n = this.diasDeHoje(d);
    if (n === 0) return 'hoje';
    if (n === 1) return 'amanhã';
    if (n === -1) return 'ontem';
    return `${this.DIAS[d.getDay()]}, ${this.dois(d.getDate())}/${this.dois(d.getMonth() + 1)}`;
  },
  horaTxt(d) { d = new Date(d); return `${this.dois(d.getHours())}:${this.dois(d.getMinutes())}`; },
  /** "hoje às 14:30", "amanhã às 08:00", "sexta, 12/12 às 09:15". */
  quandoTxt(d) { return `${this.diaTxt(d)} às ${this.horaTxt(d)}`; },
  /** "daqui a 25 min", "daqui a 2 h", "em 3 dias", "atrasado". */
  faltaTxt(d) {
    const ms = new Date(d).getTime() - Date.now();
    if (ms < -60000) return 'passou do horário';
    if (ms < 60000) return 'agora';
    const min = Math.round(ms / 60000);
    if (min < 60) return `daqui a ${min} min`;
    const h = Math.round(min / 60);
    if (h < 24) return `daqui a ${h} h`;
    const dias = this.diasDeHoje(d);
    return dias === 1 ? 'amanhã' : `em ${dias} dias`;
  },
  avisar(evento = 'mudou') { window.dispatchEvent(new CustomEvent('mutility:lembretes', { detail: { evento } })); },

  /* ---------- liga no Helpy da página ---------- */
  ligar(helpy, { nome = '' } = {}) {
    this.helpy = helpy;
    this.nome = nome;
    // um clique no Helpy: ele oferece um lembrete (no lugar do "me chamou?")
    helpy.aoClicar = () => this.oferecer();
    this.vigiar();
  },
  /** Páginas sem o Helpy na lateral: só o aviso (num bilhete no canto). */
  sozinho() {
    if (this.helpy || this._timer || !window.Sessao?.usuario?.() || !window.API?.lembretes) return;
    this.vigiar();
  },
  vigiar() {
    clearInterval(this._timer);
    this._timer = setInterval(() => this.conferir(), 15000);
    setTimeout(() => this.conferir(), 4000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.conferir(); });
  },

  /* ---------- 1) "Quer que eu te lembre de alguma coisa?" ---------- */
  async oferecer() {
    const h = this.helpy;
    if (!h) return;
    h.calar();
    const r = await API.lembretes();
    const proximos = r.ok ? r.dados.filter((l) => !l.feito && new Date(l.quando) > new Date()) : [];
    const n = proximos.length;
    h.dizer(`<p>Oi! 😄 Quer que eu te lembre de alguma coisa?</p>
      ${n ? `<p><small>📌 Você tem <a href="lembretes.html"><strong>${n} lembrete${n > 1 ? 's' : ''}</strong></a> marcado${n > 1 ? 's' : ''}. O próximo é ${this.quandoTxt(proximos[0].quando)}.</small></p>` : ''}`, {
      humor: 'acenando', atraso: 150, layout: 'lado', som: 'interrogacao',
      acoes: [
        { rotulo: 'Não', fn: () => h.dizer(Helpy.sortear(['Beleza! Se precisar, é só me clicar 😉', 'Tranquilo! Tô aqui se precisar 😄']), { humor: 'feliz', atraso: 200, som: '' }) },
        { rotulo: `${window.ic ? ic('check') : '✓'} Sim`, destaque: true, fn: () => this.escrever() },
      ],
    });
  },

  /* ---------- 2) a nota: do que ele te lembra ---------- */
  escrever(rascunho = {}, { aviso = '' } = {}) {
    const h = this.helpy;
    if (!h) { location.href = 'lembretes.html'; return; }
    const r = { id: rascunho.id || null, texto: rascunho.texto || '', quando: rascunho.quando || null };
    let campo = null;
    h.calar();
    h.dizer(`<p class="helpy-nota-titulo">${r.id ? 'Mudando o lembrete ✏️' : 'Anota aqui pra mim ✏️'}</p>
      <div class="helpy-nota">
        <span class="helpy-nota-fita" aria-hidden="true"></span>
        <label class="helpy-nota-rotulo" for="helpyNotaTexto">Do que eu te lembro?</label>
        <textarea id="helpyNotaTexto" maxlength="300" rows="4" placeholder="Ex.: conferir as AWBs da tarde, ligar pro cliente…">${this.esc(r.texto)}</textarea>
        <small class="helpy-nota-conta"><span>${r.texto.length}</span>/300</small>
      </div>
      ${aviso ? `<p class="helpy-nota-aviso">${aviso}</p>` : ''}`, {
      humor: 'piscando', atraso: 150, layout: 'nota', som: aviso ? 'nao' : '',
      aoMostrar: (m) => {
        campo = m.querySelector('textarea');
        const conta = m.querySelector('.helpy-nota-conta span');
        campo?.addEventListener('input', () => { if (conta) conta.textContent = campo.value.length; });
        campo?.addEventListener('keydown', (e) => {
          e.stopPropagation();   // as teclas vão para a nota, não para o leitor/atalhos da página
          if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); m.querySelector('.helpy-acao-destaque:not(:disabled)')?.click(); }
          if (e.key === 'Escape') { e.preventDefault(); m.querySelector('.helpy-acao:not(.helpy-acao-destaque):not(:disabled)')?.click(); }
        });
        setTimeout(() => { campo?.focus(); campo?.setSelectionRange(campo.value.length, campo.value.length); }, 60);
      },
      acoes: [
        { rotulo: 'Cancelar', fn: () => h.dizer('Beleza, deixei pra lá 👍 Quando quiser, é só me clicar.', { humor: 'feliz', atraso: 200, som: '' }) },
        { rotulo: 'Próximo →', destaque: true, som: '', fn: () => {
          const texto = (campo?.value || '').trim();
          if (!texto) { this.escrever(r, { aviso: 'Escreve alguma coisa na nota primeiro 😅' }); return; }
          Helpy.som('ok');
          this.horario({ ...r, texto });
        } },
      ],
    });
  },

  /** Horário sugerido: daqui a 1 hora (minutos de 5 em 5); de noite, amanhã às 08:00. */
  sugestao() {
    const d = new Date(Date.now() + 60 * 60000);
    d.setSeconds(0, 0);
    d.setMinutes(Math.ceil(d.getMinutes() / 5) * 5);
    if (d.getHours() >= 22 || d.getHours() < 6 || this.diasDeHoje(d) > 0) {
      const amanha = new Date(); amanha.setDate(amanha.getDate() + (new Date().getHours() < 6 ? 0 : 1)); amanha.setHours(8, 0, 0, 0);
      return amanha;
    }
    return d;
  },

  /* ---------- 3) o dia e o horário ---------- */
  horario(r, { aviso = '' } = {}) {
    const h = this.helpy;
    const d = r.quando ? new Date(r.quando) : this.sugestao();
    if (Number.isNaN(d.getTime())) d.setTime(this.sugestao().getTime());
    let msg = null;
    // o mês que o calendário mostra (começa no mês do lembrete)
    const vista = new Date(d.getFullYear(), d.getMonth(), 1);
    const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

    const calendario = () => {
      const ano = vista.getFullYear(); const mes = vista.getMonth();
      const vazios = new Date(ano, mes, 1).getDay();   // domingo = 0
      const total = new Date(ano, mes + 1, 0).getDate();
      const antesDeHoje = (dia) => new Date(ano, mes, dia) < hoje;
      const escolhido = (dia) => d.getFullYear() === ano && d.getMonth() === mes && d.getDate() === dia;
      const ehHoje = (dia) => hoje.getFullYear() === ano && hoje.getMonth() === mes && hoje.getDate() === dia;
      const podeVoltar = new Date(ano, mes, 1) > new Date(hoje.getFullYear(), hoje.getMonth(), 1);
      return `
        <div class="hq-cal-topo">
          <button type="button" class="hq-cal-mes" data-hq-mes="-1" aria-label="Mês anterior" ${podeVoltar ? '' : 'disabled'}>‹</button>
          <strong>${MESES[mes]} ${ano}</strong>
          <button type="button" class="hq-cal-mes" data-hq-mes="1" aria-label="Próximo mês">›</button>
        </div>
        <div class="hq-cal-grade" role="grid">
          ${['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((x) => `<span class="hq-cal-sem">${x}</span>`).join('')}
          ${'<span></span>'.repeat(vazios)}
          ${Array.from({ length: total }, (_, i) => i + 1).map((dia) => `<button type="button" class="hq-dia ${escolhido(dia) ? 'ativo' : ''} ${ehHoje(dia) ? 'hoje' : ''}" data-hq-dia="${dia}" ${antesDeHoje(dia) ? 'disabled' : ''} aria-label="${dia} de ${MESES[mes]}" aria-pressed="${escolhido(dia)}">${this.dois(dia)}</button>`).join('')}
        </div>`;
    };
    const pintar = () => {
      if (!msg) return;
      const cal = msg.querySelector('.hq-cal');
      if (cal) cal.innerHTML = calendario();
      const hora = msg.querySelector('[data-hq-campo="h"]');
      const min = msg.querySelector('[data-hq-campo="m"]');
      if (hora && document.activeElement !== hora) hora.value = this.dois(d.getHours());
      if (min && document.activeElement !== min) min.value = this.dois(d.getMinutes());
    };
    const mexer = (campo, passo) => {
      const dia = d.getDate();
      if (campo === 'h') d.setHours((d.getHours() + passo + 24) % 24);
      else {
        const m = d.getMinutes();
        const base = passo > 0 ? Math.floor(m / 5) * 5 : Math.ceil(m / 5) * 5;
        d.setMinutes((base + passo * 5 + 60) % 60);
      }
      d.setDate(dia);   // as setas mexem só no relógio, o dia escolhido fica
      pintar();
    };
    const giro = (campo, rotulo) => `
      <div class="hq-giro">
        <button type="button" class="hq-seta" data-hq-mexer="${campo}" data-passo="1" aria-label="Mais ${rotulo}">▲</button>
        <input class="hq-campo" data-hq-campo="${campo}" inputmode="numeric" maxlength="2" aria-label="${rotulo}" />
        <button type="button" class="hq-seta" data-hq-mexer="${campo}" data-passo="-1" aria-label="Menos ${rotulo}">▼</button>
      </div>`;

    h.calar();
    h.dizer(`<p>Pra quando? ⏰</p>
      <div class="helpy-quando">
        <div class="hq-cal" aria-label="Calendário"></div>
        <div class="hq-relogio" aria-label="Relógio">
          <div class="hq-hora" role="group" aria-label="Horário">${giro('h', 'hora')}<b aria-hidden="true">:</b>${giro('m', 'minuto')}</div>
        </div>
      </div>
      ${aviso ? `<p class="helpy-nota-aviso">${aviso}</p>` : ''}`, {
      humor: 'pensando', atraso: 150, layout: 'quando', som: aviso ? 'nao' : 'pensando',
      aoMostrar: (m) => {
        msg = m;
        pintar();
        m.addEventListener('click', (e) => {
          const alvo = (s) => e.target.closest(s);
          if (alvo('[data-hq-dia]')) {
            d.setFullYear(vista.getFullYear(), vista.getMonth(), Number(alvo('[data-hq-dia]').dataset.hqDia));
            pintar();
          } else if (alvo('[data-hq-mes]')) {
            vista.setMonth(vista.getMonth() + Number(alvo('[data-hq-mes]').dataset.hqMes));
            pintar();
          } else if (alvo('[data-hq-mexer]')) {
            const b = alvo('[data-hq-mexer]');
            mexer(b.dataset.hqMexer, Number(b.dataset.passo));
          }
        });
        m.querySelectorAll('[data-hq-campo]').forEach((campo) => {
          const mostrar = () => { campo.value = this.dois(campo.dataset.hqCampo === 'h' ? d.getHours() : d.getMinutes()); };
          campo.addEventListener('keydown', (e) => {
            e.stopPropagation();
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); mexer(campo.dataset.hqCampo, e.key === 'ArrowUp' ? 1 : -1); mostrar(); }
            if (e.key === 'Enter') { e.preventDefault(); campo.blur(); m.querySelector('.helpy-acao-destaque:not(:disabled)')?.click(); }
          });
          campo.addEventListener('input', () => {
            campo.value = campo.value.replace(/\D/g, '').slice(0, 2);
            if (campo.value === '') return;
            const v = Number(campo.value);
            if (campo.dataset.hqCampo === 'h' && v <= 23) d.setHours(v);
            if (campo.dataset.hqCampo === 'm' && v <= 59) d.setMinutes(v);
          });
          campo.addEventListener('blur', mostrar);
          campo.addEventListener('focus', () => campo.select());
          campo.addEventListener('wheel', (e) => { e.preventDefault(); mexer(campo.dataset.hqCampo, e.deltaY < 0 ? 1 : -1); mostrar(); }, { passive: false });
        });
      },
      acoes: [
        { rotulo: '← Voltar', som: '', fn: () => this.escrever({ ...r, quando: d.toISOString() }) },
        { rotulo: `${window.ic ? ic('check') : '✓'} Salvar`, destaque: true, som: '', fn: () => this.salvar({ ...r, quando: d.toISOString() }) },
      ],
    });
  },

  /* ---------- 4) salva (no banco) ---------- */
  async salvar(r) {
    const h = this.helpy;
    if (new Date(r.quando).getTime() <= Date.now() + 20000) {
      this.horario(r, { aviso: 'Esse horário já passou 😅 Escolhe um que ainda vai chegar.' });
      return;
    }
    const res = await API.salvarLembrete({ id: r.id, texto: r.texto, quando: r.quando });
    if (!res.ok) {
      h.dizer(`Ih, não consegui guardar o lembrete 😕 ${this.esc(res.dados?.erro || '')}`, { tipo: 'alerta', humor: 'triste', atraso: 200 });
      return;
    }
    this.avisar(r.id ? 'editou' : 'criou');
    h.dizer(`<p>${r.id ? 'Mudei! ✅' : 'Combinado! 📌'} <strong>${this.quandoTxt(res.dados.quando)}</strong> eu te lembro de:</p>
      <p class="hq-nota">📝 ${this.esc(res.dados.texto)}</p>
      <p><small>Fica guardado em <a href="lembretes.html">Meus lembretes</a> 😉</small></p>`, { humor: 'comemorando', atraso: 200 });
  },

  /* ---------- 5) na hora marcada ---------- */
  async conferir() {
    if (this._avisando || !window.API?.lembretes || !window.Sessao?.usuario?.()) return;
    // escrevendo uma nota ou escolhendo o horário: espera terminar
    if (document.querySelector('.helpy-msg-nota textarea:not(:disabled), .helpy-msg-quando .hq-campo:not(:disabled)')) return;
    const r = await API.lembretes();
    if (!r.ok) return;
    const agora = Date.now();
    const venceu = r.dados.filter((l) => !l.feito && !l.avisado_em && new Date(l.quando).getTime() <= agora);
    if (!venceu.length) return;
    const l = venceu[0];
    this._avisando = true;
    // marca primeiro: outra aba (ou outro computador) não repete o aviso
    const marcado = await API.avisarLembrete(l.id);
    if (!marcado.ok) { this._avisando = false; return; }
    this.avisar('avisou');
    this.mostrar(l);
  },

  mostrar(l) {
    const atraso = Date.now() - new Date(l.quando).getTime();
    const titulo = atraso > 3 * 60000 ? `⏰ Era pra eu te lembrar ${this.quandoTxt(l.quando)}:` : '⏰ Ó o lembrete!';
    this.piscarTitulo();
    // o alarme toca sem parar até a pessoa responder (+10 min ou Feito!)
    const fim = () => { this._avisando = false; setTimeout(() => this.conferir(), 1500); };
    const acoes = (falar) => [
      { rotulo: '⏰ +10 min', som: '', fn: async () => {
        Helpy.pararSom();
        Helpy.som('ok');
        await API.avisarLembrete(l.id, new Date(Date.now() + 10 * 60000).toISOString());
        this.avisar('adiou');
        falar('Beleza! Daqui a 10 minutinhos eu te lembro de novo 😉');
        fim();
      } },
      { rotulo: `${window.ic ? ic('check') : '✓'} Feito!`, destaque: true, som: '', fn: async () => {
        Helpy.pararSom();
        Helpy.som('feliz');
        await API.concluirLembrete(l.id, true);
        this.avisar('concluiu');
        falar(Helpy.sortear(['Boa! ✅ Riscado da lista.', 'Mandou bem! ✅ Um a menos 😎', 'Feito! ✅ Tô de olho nos próximos 👀']));
        fim();
      } },
    ];
    Helpy.som('alarme', { loop: true });
    if (this.helpy) {
      const h = this.helpy;
      h.calar();
      h.dizer(`<p>${titulo}</p><div class="helpy-nota helpy-nota-aviso-lembrete"><span class="helpy-nota-fita" aria-hidden="true"></span><p>${this.esc(l.texto)}</p></div>`, {
        humor: 'alerta', atraso: 150, layout: 'nota', som: '', segurar: true,
        aoMostrar: (m) => m.classList.add('helpy-msg-lembrete'),
        acoes: acoes((t) => h.dizer(t, { humor: 'comemorando', atraso: 200, som: '' })),
      });
      return;
    }
    // página sem o Helpy: um bilhete no canto da tela
    document.querySelector('.lembrete-bilhete')?.remove();
    const b = document.createElement('div');
    b.className = 'lembrete-bilhete';
    b.setAttribute('role', 'alert');
    b.innerHTML = `<span class="helpy-nota-fita" aria-hidden="true"></span><strong>${titulo}</strong><p>${this.esc(l.texto)}</p><div class="lembrete-bilhete-acoes"></div>`;
    const caixa = b.querySelector('.lembrete-bilhete-acoes');
    acoes((t) => { window.Efeitos?.toast(t, { tipo: 'sucesso' }); b.remove(); }).forEach((a) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `btn btn-sm ${a.destaque ? 'btn-primary' : ''}`;
      btn.innerHTML = a.rotulo;
      btn.addEventListener('click', () => { b.querySelectorAll('button').forEach((x) => { x.disabled = true; }); a.fn(); });
      caixa.appendChild(btn);
    });
    document.body.appendChild(b);
  },

  /** Aba escondida: o título pisca "⏰ Lembrete!" até a pessoa voltar. */
  piscarTitulo() {
    if (!document.hidden || this._pisca) return;
    const original = document.title;
    let liga = false;
    this._pisca = setInterval(() => { liga = !liga; document.title = liga ? '⏰ Lembrete!' : original; }, 1000);
    const parar = () => {
      if (document.hidden) return;
      clearInterval(this._pisca); this._pisca = null; document.title = original;
      document.removeEventListener('visibilitychange', parar);
    };
    document.addEventListener('visibilitychange', parar);
  },
};

window.Lembretes = Lembretes;
// páginas sem o Helpy na lateral: liga sozinho (o aviso vira um bilhete no canto)
window.addEventListener('load', () => setTimeout(() => Lembretes.sozinho(), 2500));
