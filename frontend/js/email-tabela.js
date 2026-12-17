/* =========================================================
   email-tabela.js — a tabela que vai no corpo do e-mail
   Usada na Minha Mesa (tickets selecionados, todas as colunas)
   e na página Enviar E-mail (por cliente, de #ID até STATUS).
   A tela em volta (caixa de entrada, folha, envelope) é a de js/carta.js.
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

  /** Os tickets separados por cliente, cada lista na ordem do #ID. */
  porCliente(lista) {
    const g = new Map();
    [...lista].sort((a, b) => (a.ciclo || '').localeCompare(b.ciclo || '') || (a.id_ciclo ?? a.numero) - (b.id_ciclo ?? b.numero)).forEach((v) => {
      const nome = String(v.cliente_nome || '').trim() || 'Sem cliente';
      if (!g.has(nome)) g.set(nome, { chave: nome, nome, v, cnpj: '', lista: [] });
      const x = g.get(nome);
      x.cnpj = x.cnpj || v.cnpj || '';
      x.lista.push(v);
    });
    return [...g.values()];
  },
  /** Quem dá para cobrar: Sem integração ainda no setor, com o e-mail já enviado (se não houver nenhum, todos). */
  paraCobrar(volumes) {
    const l = volumes.filter((v) => v.tipo === 'sem-integracao' && !Catalogo.saiu(v) && v.cliente_nome);
    const enviados = l.filter((v) => v.status !== 'enviar-email');
    return enviados.length ? enviados : l;
  },

  // ---------- Criar o e-mail no Outlook da web (só Sem integração) ----------
  cadastro: { filial: [], clientes: {} },
  /** Lê os e-mails da filial e dos clientes (cadastrados na página Clientes). */
  async carregarCadastro() {
    const r = await API.emailsCadastro();
    if (r.ok) this.cadastro = r.dados;
  },

  /** Os endereços do cliente destes tickets e os da filial. */
  destinos(lista) { return { para: [...new Set(lista.flatMap((v) => this.cadastro.clientes[v.cliente_id] || []))], cc: this.cadastro.filial }; },
  /** O título do e-mail. Na cobrança a conversa já existe: é a resposta (sem data). */
  titulo(nome, agora = new Date()) { return `SEM ARQUIVO - ${nome.toUpperCase()}${agora ? ` - ${agora.toLocaleDateString('pt-BR')}` : ''}`; },

  /** O e-mail dos tickets marcados: { ok, para, cc, nome, titulo, mensagem }, ou { ok: false, motivo }. */
  rascunho(lista, agora = new Date()) {
    const nao = (motivo) => ({ ok: false, motivo });
    if (!lista.length) return nao('');
    if (lista.some((v) => v.tipo !== 'sem-integracao')) return nao('Outros tipos');
    const nome = String(lista[0].cliente_nome || '').trim();
    if (!nome) return nao('Sem cliente');
    if (lista.some((v) => String(v.cliente_nome || '').trim() !== nome)) return nao('Vários clientes');
    const { para, cc } = this.destinos(lista);
    const oi = this.saudacao(agora);
    const volumes = lista.length > 1 ? `Segue os volumes da ${nome} que estão` : `Segue o volume da ${nome} que está`;
    return {
      ok: true, para, cc, nome,
      titulo: this.titulo(nome, agora),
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
      (x) => `Algum retorno referente aos volumes da ${x} encaminhados anteriormente?`,
      (x) => `Conseguiram verificar os volumes da ${x} encaminhados anteriormente?`,
      (x) => `Teriam algum retorno sobre os volumes da ${x} enviados anteriormente?`,
      (x) => `Temos alguma posição sobre os volumes da ${x} que encaminhamos anteriormente?`,
      (x) => `Poderiam nos dar um retorno sobre os volumes da ${x} encaminhados anteriormente?`,
      (x) => `Houve alguma atualização sobre os volumes da ${x} enviados anteriormente?`,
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
  /** O texto da cobrança da empresa. n = quantos volumes novos vão na tabela (0 = só cobrar). */
  textoCobranca(n, empresa) {
    const oi = this.variar('oi')(this.saudacao());
    const cobra = this.variar('cobra')(empresa);
    if (!n) return { antes: [oi, cobra], depois: ['Atenciosamente,'] };
    return { antes: [oi, `${cobra} ${this.variar('novos')[n > 1 ? 0 : 1]}`], depois: [this.variar('pede'), 'Atenciosamente,'] };
  },
  /** Copia a cobrança; com tickets na lista, a tabela deles vai junto. Devolve true se copiou. */
  async cobrar(lista, mensagem, colunas, rotulo) {
    const n = lista.length;
    try {
      await Planilha.copiar(lista, { cabecalho: n > 0, email: true, colunas, mensagem });
      API.registrarAcao(n ? 'Copiou o e-mail cobrando + volumes' : 'Copiou o e-mail cobrando', rotulo, n ? `${n} ticket(s)` : '');
      Efeitos.toast(n ? `Cobrança e tabela copiadas (${n} ticket${n > 1 ? 's' : ''}).` : 'Cobrança copiada.', { icone: ic('copiar'), tipo: 'sucesso', duracao: 6000 });
      return true;
    } catch {
      Efeitos.toast('O navegador não deixou copiar. Tente de novo.', { icone: ic('alerta'), tipo: 'alerta' });
      return false;
    }
  },

  /** Baixa a tabela do e-mail como planilha (.xlsx) ou imagem (.png). Devolve o nome do arquivo. */
  async baixar(lista, colunas, rotulo, tipo) {
    if (!lista.length) return false;
    const prefixo = `mutility-email-${Busca.normalizar(rotulo || 'tickets').replace(/\s+/g, '-').slice(0, 40) || 'tickets'}`;
    const nome = await Planilha.exportar(tipo, { volumes: lista, colunas, prefixo, titulo: `M-Utility · ${rotulo || 'Enviar e-mail'}`, aba: String(rotulo || 'E-mail').slice(0, 31) });
    API.registrarAcao(tipo === 'imagem' ? 'Baixou a tabela do e-mail (imagem)' : 'Baixou a tabela do e-mail (planilha)', rotulo, `${lista.length} ticket(s)`);
    Efeitos.toast(`${tipo === 'imagem' ? 'Imagem' : 'Planilha'} baixada: <b>${TicketUI.esc(nome)}</b>`, { icone: ic('download'), tipo: 'sucesso', duracao: 6000 });
    return nome;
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
