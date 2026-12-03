/* =========================================================
   guarda-saida.js — módulo de segurança das bipagens
   Se já tem peça bipada (DANFE / AWB) e ainda não registrada,
   sair sem querer pergunta antes:
   - link do menu, do crachá ou da logo → pergunta do M-Utility
   - fechar a aba / recarregar / voltar do navegador → aviso do navegador
     (o navegador não deixa trocar o texto desse aviso)
   O botão Cancelar e o Registrar de cada tela continuam como estão.

   Uso (cada página diz o que está pendente):
     GuardaSaida.vigiar(() => n ? { titulo, texto } : null);
     if (await GuardaSaida.perguntar(p)) { ... sai ... }
   ========================================================= */

const GuardaSaida = (() => {
  let verificar = null;
  let liberado = false;

  /** O que está pendente agora ({ titulo, texto }) ou null. */
  function pendente() {
    if (liberado || !verificar) return null;
    try { return verificar() || null; } catch { return null; }
  }

  /** Pergunta com as teclas do M-Utility. Resolve true = sair mesmo assim. */
  function perguntar({ titulo, texto }) {
    return new Promise((resolver) => {
      const d = document.createElement('dialog');
      d.className = 'modal modal-pergunta modal-guarda-saida';
      d.innerHTML = `
        <div class="modal-conteudo">
          <span class="pergunta-ico">${ic('alerta')}</span>
          <h2>${titulo}</h2>
          <p>${texto}</p>
          <div class="modal-acoes">
            <button type="button" class="btn btn-primary" data-resposta="nao">${ic('codigo-barras')} Continuar bipando</button>
            <button type="button" class="btn key--red" data-resposta="sim">Sair mesmo assim</button>
          </div>
        </div>`;
      let feito = false;
      const responder = (v) => { if (feito) return; feito = true; d.close(); d.remove(); resolver(v); };
      d.addEventListener('click', (e) => { const b = e.target.closest('[data-resposta]'); if (b) responder(b.dataset.resposta === 'sim'); });
      d.addEventListener('cancel', (e) => { e.preventDefault(); responder(false); });
      document.body.appendChild(d);
      d.showModal();
      d.querySelector('[data-resposta="nao"]').focus();
    });
  }

  // Links para outra página (menu lateral, crachá, logo…): pergunta antes de sair
  document.addEventListener('click', async (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || a.target === '_blank' || a.hasAttribute('download')) return;
    const href = a.getAttribute('href') || '';
    if (!href || href.startsWith('#') || href.startsWith('javascript:')) return;
    const p = pendente();
    if (!p) return;
    e.preventDefault();
    e.stopPropagation();
    if (await perguntar(p)) { liberado = true; location.href = a.href; }
  }, true);

  // Fechar a aba, recarregar, voltar do navegador, sair da conta: o aviso do próprio navegador
  window.addEventListener('beforeunload', (e) => {
    if (!pendente()) return;
    e.preventDefault();
    e.returnValue = '';
  });

  return {
    vigiar(fn) { verificar = fn; },
    pendente,
    perguntar,
    /** Sai sem perguntar (ex.: a própria página já confirmou). */
    liberar() { liberado = true; },
  };
})();

window.GuardaSaida = GuardaSaida;
