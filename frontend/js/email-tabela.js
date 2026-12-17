/* =========================================================
   email-tabela.js — a tabela que vai no corpo do e-mail
   Usada na Minha Mesa (tickets selecionados, todas as colunas)
   e na página Enviar E-mail (por cliente, de #ID até STATUS).
   ========================================================= */

const Email = {
  /** Tabela com caixinhas (todas marcadas no começo). colunas = Planilha.COLUNAS ou Planilha.COLUNAS_EMAIL */
  tabela(lista, { colunas, marcados }) {
    const esc = TicketUI.esc;
    const todos = lista.length && lista.every((v) => marcados.has(v.numero));
    return `
      <div class="tabela-rolagem">
        <table class="tabela-papel tabela-mesa tabela-email">
          <thead><tr>
            <th scope="col" class="col-caixa"><label class="email-caixa" title="Selecionar todos"><input type="checkbox" data-email-todos ${todos ? 'checked' : ''} aria-label="Selecionar todos" /></label></th>
            ${colunas.map((c) => `<th scope="col">${c.titulo}</th>`).join('')}
          </tr></thead>
          <tbody>${lista.map((v) => `
            <tr class="${marcados.has(v.numero) ? '' : 'desmarcada'}">
              <td class="col-caixa"><label class="email-caixa"><input type="checkbox" data-email-marcar="${v.numero}" ${marcados.has(v.numero) ? 'checked' : ''} aria-label="Selecionar ${esc(v.codigo)}" /></label></td>
              ${colunas.map((c) => {
                const valor = esc(c.valor(v));
                if (c.titulo === 'STATUS') return `<td class="quebra"><span class="tag ${classeStatus(v.status)}">${valor}</span></td>`;
                if (c.titulo === '#ID') return `<td><b>${valor}</b>${TicketUI.marcaMes(v)}</td>`;
                if (c.titulo === 'CNPJ') return `<td>${valor.replace('/', '/<wbr>') || '—'}</td>`;
                return `<td class="${c.titulo.startsWith('DANFE') ? 'mono' : ['CLIENTE', 'TIPO DE NC'].includes(c.titulo) ? 'quebra' : ''}">${valor || '—'}</td>`;
              }).join('')}
            </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  },

  /** Caixinha mudou: atualiza o conjunto e a tela. Devolve true se era uma caixinha da tabela. */
  aoMarcar(e, marcados, lista) {
    const um = e.target.closest('[data-email-marcar]');
    const todos = e.target.closest('[data-email-todos]');
    if (!um && !todos) return false;
    if (um) { if (um.checked) marcados.add(Number(um.dataset.emailMarcar)); else marcados.delete(Number(um.dataset.emailMarcar)); }
    if (todos) {
      lista.forEach((v) => (todos.checked ? marcados.add(v.numero) : marcados.delete(v.numero)));
      document.querySelectorAll('[data-email-marcar]').forEach((c) => { c.checked = todos.checked; });
    }
    document.querySelectorAll('[data-email-marcar]').forEach((c) => c.closest('tr').classList.toggle('desmarcada', !c.checked));
    const caixaTodos = document.querySelector('[data-email-todos]');
    if (caixaTodos) caixaTodos.checked = lista.length > 0 && lista.every((v) => marcados.has(v.numero));
    return true;
  },

  /**
   * Os passos do e-mail, numa faixa só em cima (Minha Mesa e página Enviar E-mail):
   * Voltar · 1 Criar e-mail · 2 Copiar · 3 Enviado · os botões do passo da vez.
   * Cada botão concluído pula para o próximo; dá para clicar em qualquer passo. { lista (os marcados), passo, paraMarcar }
   */
  passos({ lista, passo, paraMarcar = lista.length }) {
    const r = this.rascunho(lista);
    const n = lista.length;
    const p = this.passoAtual(lista, passo);
    const botao = (attr, icone, texto, { cor = '', off = !n } = {}) => `<button type="button" class="btn ${cor}" ${attr} ${off ? 'disabled' : ''}>${ic(icone)} ${texto}</button>`;
    const acoes = {
      1: botao('data-email-criar', 'envelope', 'Criar e-mail', { cor: 'btn-primary' }),
      2: botao('data-email-copiar', 'copiar', r.ok ? 'Copiar tudo' : 'Copiar tabela', { cor: 'btn-primary' })
        + botao('data-email-baixar="planilha"', 'planilha', 'Planilha') + botao('data-email-baixar="imagem"', 'imagem', 'Imagem'),
      3: botao('data-email-enviado', 'check', `Marcar ${paraMarcar || ''} como enviado`, { cor: 'btn-primary', off: !paraMarcar }),
    }[p];
    const trilha = ['Criar', 'Copiar', 'Enviado'].map((titulo, i) => {
      const k = i + 1;
      const pulado = k === 1 && n && !r.ok;
      return `<li class="${k === p ? 'atual' : pulado ? 'pulado' : k < p ? 'feito' : ''}">
        <button type="button" data-email-passo="${k}" ${pulado ? 'disabled' : ''} ${k === p ? 'aria-current="step"' : ''}>
          <span class="email-n" aria-hidden="true">${k < p && !pulado ? ic('check') : k}</span><span class="email-t">${pulado ? r.motivo : titulo}</span></button></li>`;
    }).join('');
    return `
      <div class="email-passos">
        <button type="button" class="btn email-voltar" data-email-passo="${p - 1}" ${p <= (n && !r.ok ? 2 : 1) ? 'disabled' : ''}>← Voltar</button>
        <ol class="email-trilha" aria-label="Passos do e-mail">${trilha}</ol>
        <div class="email-acoes">${acoes}</div>
      </div>`;
  },
  /** Sem como criar o e-mail (outros tipos, vários clientes), começa direto no Copiar. */
  passoAtual(lista, passo) { return lista.length && passo < 2 && !this.rascunho(lista).ok ? 2 : passo; },

  // ---------- Criar o e-mail no Outlook da web (só Sem integração) ----------
  cadastro: { filial: [], clientes: {} },
  /** Lê os e-mails da filial e dos clientes (cadastrados na página Clientes). */
  async carregarCadastro() {
    const r = await API.emailsCadastro();
    if (r.ok) this.cadastro = r.dados;
  },

  /** O e-mail dos tickets marcados: { ok, para, cc, nome, titulo, mensagem }, ou { ok: false, motivo }. */
  rascunho(lista, agora = new Date()) {
    const nao = (motivo) => ({ ok: false, motivo });
    if (!lista.length) return nao('');
    if (lista.some((v) => v.tipo !== 'sem-integracao')) return nao('Outros tipos');
    const nome = String(lista[0].cliente_nome || '').trim();
    if (!nome) return nao('Sem cliente');
    if (lista.some((v) => String(v.cliente_nome || '').trim() !== nome)) return nao('Vários clientes');
    const para = [...new Set(lista.flatMap((v) => this.cadastro.clientes[v.cliente_id] || []))];
    const cc = this.cadastro.filial;
    const oi = this.saudacao(agora);
    const volumes = lista.length > 1 ? `Segue os volumes da ${nome} que estão` : `Segue o volume da ${nome} que está`;
    return {
      ok: true, para, cc, nome,
      titulo: `SEM ARQUIVOS - ${nome.toUpperCase()} - ${agora.toLocaleDateString('pt-BR')}`,
      // o texto vai no Ctrl+V junto com a tabela (pelo link o Outlook muda a cor e os espaços)
      mensagem: { antes: [`Olá, ${oi}!`, `${volumes} aguardando a integração de arquivo na base ETR:`], depois: ['Atenciosamente,'] },
    };
  },

  /** O link que abre o e-mail novo já preenchido (o formato "mailtouri" é o que aceita o Cc). */
  linkOutlook({ para, cc, titulo }) {
    const e = encodeURIComponent;
    const ends = (l) => l.map((x) => e(x).replace('%40', '@')).join(',');
    const campos = [cc.length && `cc=${ends(cc)}`, `subject=${e(titulo)}`].filter(Boolean).join('&');
    return `https://outlook.office.com/mail/deeplink/compose?mailtouri=${e(`mailto:${ends(para)}?${campos}`)}`;
  },

  /** Abre o Outlook. Tem que rodar direto no clique (senão o navegador bloqueia a aba). */
  criar(lista) {
    const r = this.rascunho(lista);
    if (!r.ok) return null;
    const aba = window.open(this.linkOutlook(r), '_blank');
    if (!aba) {
      Efeitos.toast('O navegador bloqueou a aba do Outlook. Permita pop-ups do M-Utility e clique de novo.', { icone: ic('alerta'), tipo: 'alerta', duracao: 8000 });
      return null;
    }
    try { aba.opener = null; } catch { /* a aba já é do Outlook */ }
    API.registrarAcao('Criou o e-mail no Outlook', r.nome, `${lista.length} ticket(s)`);
    return r;
  },
  /** O que o Helpy fala depois de abrir o Outlook. */
  falaCriou(r) {
    const falta = [!r.para.length && 'o <strong>Para</strong>', !r.cc.length && 'o <strong>Cc</strong>'].filter(Boolean).join(' e ');
    return falta ? `E-mail da <strong>${TicketUI.esc(r.nome)}</strong> aberto! 📬 Só ${falta} foi vazio, ainda não tem cadastro 😉` : `E-mail da <strong>${TicketUI.esc(r.nome)}</strong> aberto! 📬`;
  },

  // ---------- Cobrança: texto para colar na resposta de um e-mail já enviado ----------
  // Cada parte é sorteada sem repetir a última, e qualquer combinação diz a mesma coisa. [vários volumes, um volume]
  COBRANCA: {
    oi: [(o) => `Olá, ${o}!`, (o) => `Olá, ${o}! Tudo bem?`, (o) => `${o[0].toUpperCase()}${o.slice(1)}!`, (o) => `${o[0].toUpperCase()}${o.slice(1)}, tudo bem?`],
    cobra: [
      'Algum retorno referente aos volumes encaminhados anteriormente?',
      'Conseguiram verificar os volumes encaminhados anteriormente?',
      'Teriam algum retorno sobre os volumes enviados anteriormente?',
      'Temos alguma posição sobre os volumes que encaminhamos anteriormente?',
      'Poderiam nos dar um retorno sobre os volumes encaminhados anteriormente?',
      'Houve alguma atualização sobre os volumes enviados anteriormente?',
    ],
    novos: [
      ['Além disso, temos alguns volumes pendentes de integração na data de hoje:', 'Além disso, temos um volume pendente de integração na data de hoje:'],
      ['Aproveitando, temos mais alguns volumes aguardando integração na data de hoje:', 'Aproveitando, temos mais um volume aguardando integração na data de hoje:'],
      ['Também estamos com novos volumes pendentes de integração hoje:', 'Também estamos com um novo volume pendente de integração hoje:'],
      ['Seguem também os volumes de hoje que estão pendentes de integração:', 'Segue também o volume de hoje que está pendente de integração:'],
      ['Hoje também ficaram pendentes de integração os volumes abaixo:', 'Hoje também ficou pendente de integração o volume abaixo:'],
    ],
    pede: [
      'Consegue nos auxiliar, por gentileza?',
      'Conseguem nos ajudar, por gentileza?',
      'Poderiam nos auxiliar, por favor?',
      'Conseguem verificar para nós, por gentileza?',
      'Podem nos ajudar com esses casos, por favor?',
    ],
  },
  /** Sorteia uma das formas de falar, nunca a mesma da última vez (lembrada neste computador). */
  variar(parte) {
    const chave = 'mutility-email-cobranca';
    let ultimas = {};
    try { ultimas = JSON.parse(localStorage.getItem(chave)) || {}; } catch { /* começa do zero */ }
    const opcoes = this.COBRANCA[parte];
    const livres = opcoes.map((_, i) => i).filter((i) => i !== ultimas[parte]);
    const i = livres[Math.floor(Math.random() * livres.length)];
    try { localStorage.setItem(chave, JSON.stringify({ ...ultimas, [parte]: i })); } catch { /* só não lembra a última */ }
    return opcoes[i];
  },
  saudacao(agora = new Date()) { const h = agora.getHours(); return h < 12 ? 'bom dia' : h < 18 ? 'boa tarde' : 'boa noite'; },
  /** O texto da cobrança. n = quantos volumes novos vão na tabela (0 = só cobrar). */
  textoCobranca(n = 0) {
    const oi = this.variar('oi')(this.saudacao());
    const cobra = this.variar('cobra');
    if (!n) return { antes: [oi, cobra], depois: ['Atenciosamente,'] };
    return { antes: [oi, `${cobra} ${this.variar('novos')[n > 1 ? 0 : 1]}`], depois: [this.variar('pede'), 'Atenciosamente,'] };
  },
  /** Os dois botões de cobrança. "+ volumes" leva os tickets marcados (só Sem integração de um cliente). */
  botoesCobranca(lista) {
    return `<span class="email-cobrar">
      <button type="button" class="btn btn-sm" data-email-cobrar>${ic('copiar')} Cobrando</button>
      <button type="button" class="btn btn-sm" data-email-cobrar="volumes" ${this.rascunho(lista).ok ? '' : 'disabled'}>${ic('copiar')} Cobrando + volumes</button></span>`;
  },
  atualizarCobranca(lista) {
    const b = document.querySelector('[data-email-cobrar="volumes"]');
    if (b) b.disabled = !this.rascunho(lista).ok;
  },
  /** Copia a cobrança (com a tabela, se for "+ volumes"). Devolve true se copiou. */
  async cobrar(lista, comVolumes, colunas, rotulo) {
    if (comVolumes && !this.rascunho(lista).ok) return false;
    try {
      const mensagem = this.textoCobranca(comVolumes ? lista.length : 0);
      await Planilha.copiar(comVolumes ? lista : [], { cabecalho: comVolumes, email: true, colunas, mensagem });
      API.registrarAcao(comVolumes ? 'Copiou o e-mail cobrando + volumes' : 'Copiou o e-mail cobrando', rotulo, comVolumes ? `${lista.length} ticket(s)` : '');
      Efeitos.toast(comVolumes ? `Cobrança e tabela copiadas (${lista.length} ticket${lista.length > 1 ? 's' : ''}).` : 'Cobrança copiada.', { icone: ic('copiar'), tipo: 'sucesso', duracao: 6000 });
      return true;
    } catch {
      Efeitos.toast('O navegador não deixou copiar. Tente de novo.', { icone: ic('alerta'), tipo: 'alerta' });
      return false;
    }
  },

  /** Baixa a tabela do e-mail como planilha (.xlsx) ou imagem (.png). */
  async baixar(lista, colunas, rotulo, tipo) {
    if (!lista.length) return false;
    const prefixo = `mutility-email-${Busca.normalizar(rotulo || 'tickets').replace(/\s+/g, '-').slice(0, 40) || 'tickets'}`;
    const nome = await Planilha.exportar(tipo, { volumes: lista, colunas, prefixo, titulo: `M-Utility · ${rotulo || 'Enviar e-mail'}`, aba: String(rotulo || 'E-mail').slice(0, 31) });
    API.registrarAcao(tipo === 'imagem' ? 'Baixou a tabela do e-mail (imagem)' : 'Baixou a tabela do e-mail (planilha)', rotulo, `${lista.length} ticket(s)`);
    Efeitos.toast(`${tipo === 'imagem' ? 'Imagem' : 'Planilha'} baixada: <b>${TicketUI.esc(nome)}</b>`, { icone: ic('download'), tipo: 'sucesso', duracao: 6000 });
    return true;
  },

  /** Copia com cabeçalho e bordas, para colar no corpo do e-mail. No Sem integração, o texto do e-mail vai junto. */
  async copiar(lista, colunas, rotulo) {
    const esc = TicketUI.esc;
    if (!lista.length) return false;
    try {
      const mensagem = this.rascunho(lista).mensagem || null;
      await Planilha.copiar(lista, { cabecalho: true, email: true, colunas, mensagem });
      API.registrarAcao('Copiou a tabela do e-mail', rotulo, `${lista.length} ticket(s)`);
      Efeitos.toast(`${mensagem ? 'Texto e tabela copiados' : 'Tabela copiada'} (${lista.length} ticket${lista.length > 1 ? 's' : ''}).`, { icone: ic('copiar'), tipo: 'sucesso', duracao: 6000 });
      return true;
    } catch {
      Efeitos.toast('O navegador não deixou copiar. Tente de novo.', { icone: ic('alerta'), tipo: 'alerta' });
      return false;
    }
  },
};

window.Email = Email;
