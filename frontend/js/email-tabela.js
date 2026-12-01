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
   * O guia do e-mail em 3 passos (Minha Mesa e página Enviar E-mail):
   * 1) Confira os tickets · 2) Leve a tabela (copiar, ou baixar planilha/imagem) · 3) Marque como enviado.
   * { n, total, levou, paraMarcar } — os botões usam data-email-copiar / data-email-baixar / data-email-enviado.
   */
  guia({ n, total, levou = false, paraMarcar = n }) {
    const s = (q, um, varios) => (q === 1 ? um : varios);
    const passo = (num, estado, titulo, dica, acoes = '') => `
      <li class="email-passo ${estado}">
        <span class="email-passo-n" aria-hidden="true">${estado === 'feito' ? ic('check') : num}</span>
        <div class="email-passo-txt"><strong>${titulo}</strong><small>${dica}</small>${acoes ? `<div class="email-passo-acoes">${acoes}</div>` : ''}</div>
      </li>`;
    return `
      <ol class="email-guia" aria-label="Como enviar o e-mail">
        ${passo(1, n ? 'feito' : 'atual', 'Confira os tickets', n ? `<b>${n} de ${total}</b> ${s(total, 'marcado', 'marcados')} · desmarque na tabela o que não vai` : 'Marque na tabela os tickets que vão no e-mail')}
        ${passo(2, !n ? '' : levou ? 'feito' : 'atual', 'Leve a tabela para o e-mail', 'Copie e cole no corpo (Ctrl+V), ou baixe o arquivo para anexar',
          `<button type="button" class="btn ${levou ? '' : 'btn-primary'}" data-email-copiar ${n ? '' : 'disabled'} title="Copia a tabela (com cabeçalho) para colar no corpo do e-mail">${ic('copiar')} Copiar tabela</button>
           <button type="button" class="btn" data-email-baixar="planilha" ${n ? '' : 'disabled'} title="Baixa a planilha do Excel (.xlsx) para anexar">${ic('planilha')} Planilha</button>
           <button type="button" class="btn" data-email-baixar="imagem" ${n ? '' : 'disabled'} title="Baixa a tabela como imagem (.png) para colar ou anexar">${ic('imagem')} Imagem</button>`)}
        ${passo(3, levou && paraMarcar ? 'atual' : '', 'Enviou? Marque aqui', paraMarcar ? `O status ${s(paraMarcar, 'dele', 'deles')} muda para <b>E-mail enviado</b>` : 'Os marcados já estão em E-mail enviado',
          `<button type="button" class="btn ${levou ? 'btn-primary' : ''}" data-email-enviado ${paraMarcar ? '' : 'disabled'}>${ic('enviar')} Marcar ${paraMarcar || ''} como E-mail enviado</button>`)}
      </ol>`;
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

  /** Copia com cabeçalho e bordas, para colar no corpo do e-mail. */
  async copiar(lista, colunas, rotulo) {
    const esc = TicketUI.esc;
    if (!lista.length) return false;
    try {
      await Planilha.copiar(lista, { cabecalho: true, email: true, colunas });
      API.registrarAcao('Copiou a tabela do e-mail', rotulo, `${lista.length} ticket(s)`);
      Efeitos.toast(`Tabela copiada (${lista.length} ticket${lista.length > 1 ? 's' : ''}). Cole no corpo do e-mail com Ctrl+V.`, { icone: ic('copiar'), tipo: 'sucesso', duracao: 6000 });
      return true;
    } catch {
      Efeitos.toast('O navegador não deixou copiar. Tente de novo.', { icone: ic('alerta'), tipo: 'alerta' });
      return false;
    }
  },
};

window.Email = Email;
