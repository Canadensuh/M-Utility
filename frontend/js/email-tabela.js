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
   * O guia do e-mail em 4 passos (Minha Mesa e página Enviar E-mail):
   * 1) Confira os tickets · 2) Crie o e-mail no Outlook (só Sem integração) · 3) Copie a tabela (ou baixe planilha/imagem) · 4) Marque como enviado.
   * { lista (os marcados), total, criou, levou, paraMarcar } — os botões usam data-email-criar / data-email-copiar / data-email-baixar / data-email-enviado.
   */
  guia({ lista, total, criou = false, levou = false, paraMarcar = lista.length }) {
    const n = lista.length;
    const r = this.rascunho(lista);
    const pulou = !r.ok;   // e-mail feito à mão: o passo 2 não segura os outros
    const s = (q, um, varios) => (q === 1 ? um : varios);
    const passo = (num, estado, titulo, dica, acoes = '') => `
      <li class="email-passo ${estado}">
        <span class="email-passo-n" aria-hidden="true">${estado === 'feito' ? ic('check') : num}</span>
        <div class="email-passo-txt"><strong>${titulo}</strong><small>${dica}</small>${acoes ? `<div class="email-passo-acoes">${acoes}</div>` : ''}</div>
      </li>`;
    return `
      <ol class="email-guia" aria-label="Como enviar o e-mail">
        ${passo(1, n ? 'feito' : 'atual', 'Confira os tickets', n ? `<b>${n} de ${total}</b> ${s(total, 'marcado', 'marcados')} · desmarque na tabela o que não vai` : 'Marque na tabela os tickets que vão no e-mail')}
        ${passo(2, criou ? 'feito' : r.ok && !levou ? 'atual' : '', 'Crie o e-mail', r.dica,
          `<button type="button" class="btn ${r.ok && !criou && !levou ? 'btn-primary' : ''}" data-email-criar ${r.ok ? '' : 'disabled'} title="Abre o Outlook com Para, Cc e título prontos">${ic('envelope')} Criar e-mail</button>`)}
        ${passo(3, !n ? '' : levou ? 'feito' : criou || pulou ? 'atual' : '', criou ? 'Copie o texto e a tabela' : 'Copie a tabela', criou ? 'Clique na primeira linha do e-mail e aperte <b>Ctrl+V</b>' : 'Cole no corpo do e-mail (Ctrl+V), ou baixe o arquivo para anexar',
          `<button type="button" class="btn ${!levou && (criou || pulou) ? 'btn-primary' : ''}" data-email-copiar ${n ? '' : 'disabled'} title="Copia a tabela (com cabeçalho) para colar no corpo do e-mail">${ic('copiar')} ${criou && r.ok ? 'Copiar tudo' : 'Copiar tabela'}</button>
           <button type="button" class="btn" data-email-baixar="planilha" ${n ? '' : 'disabled'} title="Baixa a planilha do Excel (.xlsx) para anexar">${ic('planilha')} Planilha</button>
           <button type="button" class="btn" data-email-baixar="imagem" ${n ? '' : 'disabled'} title="Baixa a tabela como imagem (.png) para colar ou anexar">${ic('imagem')} Imagem</button>`)}
        ${passo(4, levou && paraMarcar ? 'atual' : '', 'Enviou? Marque aqui', paraMarcar ? `O status ${s(paraMarcar, 'dele', 'deles')} muda para <b>E-mail enviado</b>` : 'Os marcados já estão em E-mail enviado',
          `<button type="button" class="btn ${levou ? 'btn-primary' : ''}" data-email-enviado ${paraMarcar ? '' : 'disabled'}>${ic('enviar')} Marcar ${paraMarcar || ''} como E-mail enviado</button>`)}
      </ol>`;
  },

  // ---------- Criar o e-mail no Outlook da web (só Sem integração) ----------
  cadastro: { filial: [], clientes: {} },
  /** Lê os e-mails da filial e dos clientes (cadastrados na página Clientes). */
  async carregarCadastro() {
    const r = await API.emailsCadastro();
    if (r.ok) this.cadastro = r.dados;
  },

  /** O e-mail dos tickets marcados: { ok, dica, para, cc, nome, titulo, mensagem }. Sem ok, a dica diz o porquê. */
  rascunho(lista, agora = new Date()) {
    const nao = (dica) => ({ ok: false, dica });
    if (!lista.length) return nao('Abre o Outlook com tudo preenchido');
    if (lista.some((v) => v.tipo !== 'sem-integracao')) return nao('Só para <b>Sem integração</b>: desmarque os outros tipos, ou escreva o e-mail à mão');
    const nome = String(lista[0].cliente_nome || '').trim();
    if (!nome) return nao('Esses tickets estão <b>sem cliente</b>');
    if (lista.some((v) => String(v.cliente_nome || '').trim() !== nome)) return nao('Marque tickets de <b>um cliente só</b>: cada cliente recebe o seu e-mail');
    const para = [...new Set(lista.flatMap((v) => this.cadastro.clientes[v.cliente_id] || []))];
    const cc = this.cadastro.filial;
    const h = agora.getHours();
    const oi = h < 12 ? 'bom dia' : h < 18 ? 'boa tarde' : 'boa noite';
    const volumes = lista.length > 1 ? `Segue os volumes da ${nome} que estão` : `Segue o volume da ${nome} que está`;
    const falta = [!para.length && 'o <b>Para</b>', !cc.length && 'o <b>Cc</b>'].filter(Boolean).join(' e ');
    return {
      ok: true, para, cc, nome,
      titulo: `SEM ARQUIVOS - ${nome.toUpperCase()} - ${agora.toLocaleDateString('pt-BR')}`,
      // o texto vai no Ctrl+V junto com a tabela (pelo link o Outlook muda a cor e os espaços)
      mensagem: { antes: [`Olá, ${oi}!`, `${volumes} aguardando a integração de arquivo na base ETR:`], depois: ['Atenciosamente,'] },
      dica: falta ? `Vai abrir sem ${falta}: cadastre em Clientes, ou preencha no Outlook` : 'O Outlook abre com Para, Cc e título prontos',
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
    return `<p>Abri o e-mail no Outlook! 📬 Agora volta aqui e clica em <strong>Copiar tudo</strong> (texto e tabela), pra colar na primeira linha do e-mail.</p>${falta ? `<p>Só falta preencher ${falta}: ainda não tem e-mail cadastrado em Clientes 😉</p>` : ''}`;
  },

  /** Baixa a tabela do e-mail como planilha (.xlsx) ou imagem (.png). */
  async baixar(lista, colunas, rotulo, tipo) {
    if (!lista.length) return false;
    const prefixo = `mutility-email-${Busca.normalizar(rotulo || 'tickets').replace(/\s+/g, '-').slice(0, 40) || 'tickets'}`;
    const nome = await Planilha.exportar(tipo, { volumes: lista, colunas, prefixo, titulo: `M-Utility · ${rotulo || 'Enviar e-mail'}`, aba: String(rotulo || 'E-mail').slice(0, 31) });
    API.registrarAcao(tipo === 'imagem' ? 'Baixou a tabela do e-mail (imagem)' : 'Baixou a tabela do e-mail (planilha)', rotulo, `${lista.length} ticket(s)`);
    Efeitos.toast(`${tipo === 'imagem' ? 'Imagem' : 'Planilha'} baixada: <b>${TicketUI.esc(nome)}</b>. Anexe no e-mail 📎`, { icone: ic('download'), tipo: 'sucesso', duracao: 6000 });
    return true;
  },

  /** Copia com cabeçalho e bordas, para colar no corpo do e-mail. Com { texto: true }, o texto do e-mail vai junto. */
  async copiar(lista, colunas, rotulo, { texto = false } = {}) {
    const esc = TicketUI.esc;
    if (!lista.length) return false;
    try {
      const mensagem = (texto && this.rascunho(lista).mensagem) || null;
      await Planilha.copiar(lista, { cabecalho: true, email: true, colunas, mensagem });
      API.registrarAcao('Copiou a tabela do e-mail', rotulo, `${lista.length} ticket(s)`);
      Efeitos.toast(`${mensagem ? 'Texto e tabela copiados' : 'Tabela copiada'} (${lista.length} ticket${lista.length > 1 ? 's' : ''}). Cole no corpo do e-mail com Ctrl+V.`, { icone: ic('copiar'), tipo: 'sucesso', duracao: 6000 });
      return true;
    } catch {
      Efeitos.toast('O navegador não deixou copiar. Tente de novo.', { icone: ic('alerta'), tipo: 'alerta' });
      return false;
    }
  },
};

window.Email = Email;
