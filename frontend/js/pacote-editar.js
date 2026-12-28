/* =========================================================
   Editar o PACOTE inteiro (Minha Mesa e Histórico de Tickets)
   - Mesmo jeito do "Editar ticket": status, tipo, local e nota.
   - Vale para TODOS os tickets de dentro. O que fica em "Manter…" (ou em
     branco) continua o de cada ticket.
   - Salvou com status novo: pergunta se imprime a etiqueta do pacote
     (com o status atualizado), igual ao ticket comum.
   ========================================================= */
const PacoteEditar = {
  esc: (t) => escaparHtml(String(t ?? '')),

  /** O valor que todos os tickets têm em comum (ou '' se forem diferentes). */
  comum(membros, campo) {
    const valores = [...new Set(membros.map((m) => m[campo] ?? ''))];
    return valores.length === 1 ? valores[0] : '';
  },

  cartoesStatus(tipo, atual) {
    return Catalogo.statusDaEdicao(tipo).map((s) => `
      <button type="button" class="opcao nc-st st-${s.id} ${s.id === atual ? 'selecionada' : ''}" role="radio" aria-checked="${s.id === atual}" data-pac-status="${s.id}">
        <span class="opcao-emoji">${ic(s.ic)}</span><span><strong>${s.titulo.replace(/-/g, '‑')}</strong></span>
      </button>`).join('');
  },

  opcoesLocal(tipo, status, atual, manter) {
    const locais = tipo && status ? Catalogo.locaisDaEdicao(tipo, status) : Catalogo.locais || [];
    return `${manter ? `<option value="" ${atual ? '' : 'selected'}>Manter o local de cada ticket</option>` : ''}
      ${locais.map((l) => `<option value="${l.id}" ${l.id === atual ? 'selected' : ''}>${l.titulo}</option>`).join('')}`;
  },

  /** A seção "Editar pacote" (vai logo abaixo do cabeçalho do pacote). */
  html(membros) {
    const esc = this.esc;
    const tipo = this.comum(membros, 'tipo');
    const status = this.comum(membros, 'status');
    const local = this.comum(membros, 'local');
    const nota = this.comum(membros, 'nota');
    const tipoBase = tipo || membros[0].tipo;
    const n = membros.length;
    return `
      <section class="bloco nc-editar pac-editar" aria-labelledby="tituloEditarPacote">
        <div class="bloco-titulo"><h2 id="tituloEditarPacote">${ic('caneta')} Editar pacote</h2><span>${n} tickets · vale para todos</span>
          <button type="button" class="btn btn-sm key--icon nc-editar-fechar" data-pac-editar-fechar aria-label="Fechar a edição">${ic('x')}</button></div>
        <h3 class="nc-editar-sub">Status${status ? '' : ' <small class="campo-ajuda">os tickets estão com status diferentes: escolha um para todos ou deixe sem marcar para manter</small>'}</h3>
        <div class="opcoes nc-status-cartoes" id="pacEditStatus" role="radiogroup" aria-label="Status do pacote">${this.cartoesStatus(tipoBase, status)}</div>
        <h3 class="nc-editar-sub">Dados do pacote</h3>
        <div class="nc-editar-grade">
          <label class="campo">Tipo de NC
            <select class="input" id="pacEditTipo">
              ${tipo ? '' : '<option value="" selected>Manter o tipo de cada ticket</option>'}
              ${Catalogo.tipos.filter((t) => !t.transportadora || t.id === tipo).map((t) => `<option value="${t.id}" ${t.id === tipo ? 'selected' : ''}>${esc(t.titulo)}</option>`).join('')}
            </select></label>
          <label class="campo">Local
            <select class="input" id="pacEditLocal">${this.opcoesLocal(tipoBase, status || membros[0].status, local, !local)}</select></label>
          <div class="campo inteiro">
            <label for="pacEditNota">Nota <span class="campo-ajuda">${nota || !membros.some((m) => m.nota) ? 'a mesma para todos' : 'em branco = mantém a nota de cada ticket'}</span></label>
            <textarea class="input" id="pacEditNota" rows="2" maxlength="1000" placeholder="Opcional">${esc(nota)}</textarea>
          </div>
        </div>
        <p class="aviso aviso-erro" id="pacErroEditar" hidden></p>
        <div class="nc-editar-rodape">
          <button type="button" class="btn" data-pac-editar-fechar>${ic('x')} Cancelar</button>
          <button type="button" class="btn btn-primary" id="pacSalvar">${ic('check')} Salvar alterações</button>
        </div>
      </section>`;
  },

  /**
   * Liga a seção. aoFechar() = cancelou; aoSalvar(atualizados, { trocouStatus, saiu, voltou }) = salvou.
   * helpy (opcional): o Helpy da tela, para avisar da AWB que falta.
   */
  ligar(raiz, membros, { aoFechar, aoSalvar, helpy = null } = {}) {
    const esc = this.esc;
    const el = (id) => raiz.querySelector(`#${id}`);
    const elStatus = el('pacEditStatus');
    const elTipo = el('pacEditTipo');
    const elLocal = el('pacEditLocal');
    const elNota = el('pacEditNota');
    const erro = el('pacErroEditar');
    if (!elStatus) return;
    const notaOriginal = elNota.value;
    let statusEscolhido = this.comum(membros, 'status') || '';
    const tipoDe = (m) => elTipo.value || m.tipo;
    const statusDe = (m) => statusEscolhido || m.status;
    const semAwb = () => membros.filter((m) => Catalogo.exigeAwb(statusDe(m), tipoDe(m)) && !m.awb);

    const atualizarDependentes = ({ avisar = false } = {}) => {
      const tipoBase = elTipo.value || membros[0].tipo;
      const st = statusEscolhido || membros[0].status;
      const original = this.comum(membros, 'local');
      const umLocal = !!original;
      // o local escolhido continua; se não vale mais, volta o que o pacote já tinha (se valer)
      const local = Catalogo.locaisDaEdicao(tipoBase, st).some((l) => l.id === elLocal.value) ? elLocal.value : original;
      // "Manter o local de cada ticket" só some quando o status novo é de saída (o destino é outro)
      const saida = !!Catalogo.statusDe(st)?.saida;
      const mudou = !!(elTipo.value && elTipo.value !== this.comum(membros, 'tipo')) || !!(statusEscolhido && statusEscolhido !== this.comum(membros, 'status'));
      elLocal.innerHTML = this.opcoesLocal(tipoBase, st, local, !umLocal && !(mudou && saida));
      if (local && [...elLocal.options].some((o) => o.value === local)) elLocal.value = local;
      const faltam = semAwb();
      if (avisar && faltam.length) {
        helpy?.dizer(`Pra <strong>${esc(Catalogo.statusDe(statusEscolhido).titulo)}</strong> cada ticket precisa da <strong>AWB</strong> 📦 Abre esses tickets e coloca a AWB antes:${Helpy.listaTickets(faltam.map((m) => ({ codigo: m.codigo })))}`, { humor: 'pensando' });
      }
    };

    elStatus.addEventListener('click', (e) => {
      const b = e.target.closest('[data-pac-status]');
      if (!b) return;
      statusEscolhido = b.dataset.pacStatus;
      elStatus.querySelectorAll('[data-pac-status]').forEach((o) => {
        o.classList.toggle('selecionada', o === b);
        o.setAttribute('aria-checked', String(o === b));
      });
      atualizarDependentes({ avisar: true });
    });
    elTipo.addEventListener('change', () => {
      const tipoBase = elTipo.value || membros[0].tipo;
      const validos = Catalogo.statusDaEdicao(tipoBase).map((s) => s.id);
      if (statusEscolhido && !validos.includes(statusEscolhido)) statusEscolhido = validos[0];
      elStatus.innerHTML = this.cartoesStatus(tipoBase, statusEscolhido);
      atualizarDependentes();
    });
    raiz.querySelectorAll('[data-pac-editar-fechar]').forEach((b) => b.addEventListener('click', () => aoFechar?.()));

    el('pacSalvar').addEventListener('click', async (e) => {
      const botao = e.currentTarget;
      const faltam = semAwb();
      if (faltam.length) {
        erro.innerHTML = `Para ${esc(Catalogo.statusDe(statusEscolhido || membros[0].status).titulo)}, cada ticket precisa ter a AWB. Falta em ${faltam.map((m) => esc(m.codigo)).join(', ')}: abra o ticket e informe a AWB.`;
        erro.hidden = false;
        return;
      }
      // só vai o que você mudou; "Manter…" e campos em branco ficam como estão em cada ticket
      const campos = {};
      if (elTipo.value) campos.tipo = elTipo.value;
      if (statusEscolhido) campos.status = statusEscolhido;
      if (elLocal.value) campos.local = elLocal.value;
      if (elNota.value !== notaOriginal) campos.nota = elNota.value;
      if (!Object.keys(campos).length) { aoFechar?.(); return; }

      botao.disabled = true;
      erro.hidden = true;
      const atualizados = [];
      const falhas = [];
      for (const m of membros) {
        const c = { ...campos };
        // o local escolhido não vale para este ticket (tipo diferente): o sistema escolhe o certo
        if (c.local && !Catalogo.locaisDaEdicao(c.tipo || m.tipo, c.status || m.status).some((l) => l.id === c.local)) delete c.local;
        const { ok, dados } = await API.atualizarVolume(m.numero, c);
        if (ok) atualizados.push(dados); else falhas.push(`${m.codigo}: ${dados.erro}`);
      }
      botao.disabled = false;
      if (falhas.length) {
        erro.innerHTML = `${atualizados.length ? `${atualizados.length} ticket${atualizados.length > 1 ? 's salvos' : ' salvo'}, mas ` : ''}não consegui salvar:<br>${falhas.map(esc).join('<br>')}`;
        erro.hidden = false;
        if (!atualizados.length) return;
      }
      API.registrarAcao('Editou o pacote inteiro', TicketUI.codigoPacote(membros[0].pacote), `${atualizados.length} ticket(s) · ${Object.keys(campos).join(', ')}`);
      const trocouStatus = atualizados.some((d, i) => d.status !== membros.find((m) => m.numero === d.numero)?.status);
      const saiu = atualizados.length > 0 && atualizados.every((d) => Catalogo.saiu(d)) && membros.some((m) => !Catalogo.saiu(m));
      const voltou = membros.every((m) => Catalogo.saiu(m)) && atualizados.some((d) => !Catalogo.saiu(d));
      aoSalvar?.(atualizados.sort(TicketUI.ordemNoPacote), { trocouStatus, saiu, voltou, falhas });
    });
  },

  /** "Deseja imprimir a etiqueta do pacote?" com o pacote (já com o status novo e o carimbo). Enter = Sim, Esc = Não. */
  perguntarImpressao(membros, { titulo = 'Deseja imprimir a etiqueta do pacote?' } = {}) {
    const esc = this.esc;
    return new Promise((resolver) => {
      const d = document.createElement('dialog');
      d.className = 'modal modal-pergunta modal-pacote-salvo';
      const status = [...new Set(membros.map((m) => m.status_titulo))].join(' / ');
      d.innerHTML = `
        <div class="modal-conteudo">
          <ul class="lista-tickets pacote-salvo-previa">${TicketUI.pacote(membros).replace(/<button type="button" class="tkp-abrir"[^>]*><\/button>/, '')}</ul>
          <h2>${esc(titulo)}</h2>
          <p>Pacote <b>${esc(TicketUI.codigoPacote(membros[0].pacote))}</b> · ${membros.length} tickets · <b>${esc(status)}</b></p>
          <div class="modal-acoes">
            <button type="button" class="btn" data-resposta="nao">Não, só salvar</button>
            <button type="button" class="btn btn-primary btn-lg" data-resposta="sim">${ic('impressora')} Sim, imprimir</button>
          </div>
        </div>`;
      let respondeu = false;
      const responder = (sim) => { if (respondeu) return; respondeu = true; d.close(); d.remove(); resolver(sim); };
      d.addEventListener('click', (e) => { const b = e.target.closest('[data-resposta]'); if (b) responder(b.dataset.resposta === 'sim'); });
      d.addEventListener('cancel', (e) => { e.preventDefault(); responder(false); });
      document.body.appendChild(d);
      d.showModal();
      TicketUI.alinharPicotes(d);
      if (membros.every((m) => Catalogo.saiu(m))) setTimeout(() => window.Efeitos?.confete(d.querySelector('.carimbo-resolvido'), 40), 350);
      d.querySelector('[data-resposta="sim"]').focus();
    });
  },

  /** Depois de salvar: pergunta e imprime a etiqueta do pacote com o status novo. */
  async oferecerEtiqueta(membros) {
    const codigo = TicketUI.codigoPacote(membros[0].pacote);
    const sim = await this.perguntarImpressao(membros);
    if (!sim) { API.registrarAcao(`Trocou o status do pacote para ${membros[0].status_titulo} sem imprimir a etiqueta`, codigo); return; }
    const r = await Impressao.imprimirPacote(membros).catch((e) => ({ ok: false, erro: e.message }));
    if (r?.ok && r.via !== 'nenhum') Efeitos.toast(`Etiqueta do pacote <b>${this.esc(codigo)}</b> enviada para a impressora`, { icone: ic('impressora'), tipo: 'sucesso' });
    else if (!r?.ok) Efeitos.toast(`Não imprimiu o pacote: ${this.esc(r?.erro || 'impressora indisponível')}`, { icone: ic('alerta'), tipo: 'alerta', duracao: 8000 });
  },

  /* ---------- Busca dentro do pacote (por #ID, AWB, DANFE, NF, cliente…) ---------- */
  criarBusca(aoMudar) {
    const rotulo = document.createElement('label');
    rotulo.className = 'busca-campo busca-mesa busca-pacote';
    rotulo.innerHTML = `${ic('olho')}<input class="input" type="search" autocomplete="off"
      placeholder="Buscar no pacote: #ID, AWB, DANFE, NF…" aria-label="Buscar ticket dentro do pacote" />
      <span class="busca-resultado" hidden></span>`;
    const input = rotulo.querySelector('input');
    input.addEventListener('input', () => aoMudar?.());
    input.addEventListener('keydown', (e) => { if (e.key === 'Escape') { input.value = ''; aoMudar?.(); } });
    return rotulo;
  },
  /** Apaga (esmaece) os tickets/linhas do pacote que não combinam com a busca. */
  filtrar(busca, raiz, membros) {
    const termo = busca.querySelector('input').value;
    let achados = 0;
    raiz.querySelectorAll('.pacote-grade .tkp-item[data-numero], .pacote-tabela tr[data-numero], .pacote-tabela tr[data-ver]').forEach((li) => {
      const n = Number(li.dataset.numero || li.dataset.ver);
      const v = membros.find((m) => m.numero === n);
      const combina = !termo.trim() || (v && Busca.volume(v, termo));
      li.classList.toggle('apagado', !combina);
      li.classList.toggle('achado', !!termo.trim() && !!combina);
      if (combina) achados += 1;
    });
    const resultado = busca.querySelector('.busca-resultado');
    resultado.hidden = !termo.trim();
    resultado.textContent = achados ? `${achados} encontrado${achados > 1 ? 's' : ''}` : 'nada encontrado';
    resultado.classList.toggle('nada', !achados);
  },
};
window.PacoteEditar = PacoteEditar;
