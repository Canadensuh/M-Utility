/* =========================================================
   validacao-volume.js — Validação de volume (Minha Mesa)
   Parecida com o Registro em sequência, mas as DANFEs JÁ SÃO tickets:
     1) Apenas DANFE ou DANFE e pedido (tela seqregra)
     2) o cliente (tela seqcliente, sem "Qualquer cliente")
     3) o tipo de validação: Tratado (Crossdocking) ou Devolução (seqvalidar)
     4) bipagem de DANFE + AWB (valbipagem): cada DANFE acha o ticket dela
        (de qualquer pacote ou solto). DANFE de outro cliente: som de inválido + aviso.
     5) revisão (valrevisao): a tabela com o status anterior → o novo, o X para
        tirar e as DANFEs sem ticket (dá para registrar ali mesmo).
     6) Concluir: troca o status de todos de uma vez.
   Usa o estado e as funções do sequencia-emails.js (seq, seqItens, leituraSeq…).
   ========================================================= */

const VALIDACOES = [
  { status: 'tratado', local: 'crossdocking', titulo: 'Tratado', sub: 'Vai para o Crossdocking' },
  { status: 'devolucao', local: 'setor-devolucao', titulo: 'Devolução', sub: 'Vai para o setor de Devolução' },
];
const validacaoAtual = () => VALIDACOES.find((x) => x.status === seq.status) || null;
const tituloValidacao = () => `${ic('check-circulo')} Validação de volume`;
let valExplicou = false;
let valTipoNovo = '';           // tipo de NC das DANFEs sem ticket que forem registradas

/** Os tickets da DANFE (ou do pedido): os que ainda estão no setor primeiro, depois os que já saíram (mais novo primeiro). */
function ticketsDaDanfe(d) {
  const chave = String(d.chave || '').toUpperCase();
  const achados = volumes.filter((v) => (d.pedido ? String(v.pedido || '').toUpperCase() : String(v.chave || '')) === chave);
  return [...achados.filter((v) => !Catalogo.saiu(v)), ...achados.filter((v) => Catalogo.saiu(v))];
}
const ticketDaDanfe = (d) => ticketsDaDanfe(d)[0] || null;
const volumePorNumero = (n) => volumes.find((v) => v.numero === n) || null;
const nomeCli = (t) => String(t || '').trim().toUpperCase();

function iniciarValidacao() {
  if (window.SUPORTE) return;
  valExplicou = false;
  valTipoNovo = '';
  return iniciarSequencia({ validacao: true });
}

/* ---------- Tela: Tratado ou Devolução ---------- */
function telaSeqValidar() {
  return `
    <div class="etapa-cabeca">
      <span class="seq-chip">${chipClienteSeq()}</span>
      <h1>Qual o tipo de <span class="acento">validação</span>?</h1>
      <p>Todos os tickets bipados vão para esse status.</p>
    </div>
    <div class="nc-locais seq-destinos">
      ${VALIDACOES.map((x, i) => `
        <button type="button" class="nc-local ${seq.status === x.status ? 'selecionada' : ''}" data-validacao-tipo="${x.status}" style="--i:${i}">
          <span class="nc-local-cena">${DESENHO_LOCAL[x.local] || ''}</span>
          <strong>${esc(x.titulo)}</strong>
          <small>${esc(x.sub)}</small>
        </button>`).join('')}
    </div>`;
}
BARRAS_EXTRAS.seqvalidar = ({ esq, dir, cancelar, tecla }) => {
  esq.push(tecla('btn-voltar', 'data-seq-ir="seqcliente"', '← Trocar o cliente'));
  dir.push(cancelar);
};
TITULOS_EXTRAS.seqvalidar = tituloValidacao;
LIGAR_EXTRAS.seqvalidar = () => {
  elPalco.querySelectorAll('[data-validacao-tipo]').forEach((b) => b.addEventListener('click', () => {
    seq.status = b.dataset.validacaoTipo;
    irPara('valbipagem');
  }));
  helpy.dizer('Esses tickets vão virar o quê? 🤔', { acoes: Helpy.acoesDaTela('[data-validacao-tipo]', { raiz: elPalco }) });
};

/* ---------- Tela: bipagem (DANFE + AWB) ---------- */
function telaValBipagem() {
  const x = validacaoAtual();
  const telinha = (id, rotulo, max) => `
    <label class="nc-leitor seq-visor seq-visor-${id === 'seqAwb' ? 'awb' : 'danfe'}">
      <span class="nc-leitor-luz" aria-hidden="true"></span>
      <span class="visor-rotulo">${rotulo}</span>
      <input id="${id}" class="nc-leitor-input" type="text" maxlength="${max}" autocomplete="off" spellcheck="false" placeholder="${id === 'seqAwb' ? 'Bipe aqui' : 'Bipe ou digite aqui'}" aria-describedby="seqLeitura" />
    </label>`;
  return `
    <div class="seq-galpao val-galpao">
      <div class="seq-galpao-esq">
        <section class="seq-bipadas" aria-labelledby="seqTituloLista">
          <header class="seq-bipadas-cab">
            <h3 id="seqTituloLista">${ic('codigo-barras')} DANFEs bipadas</h3>
            <span class="seq-contagem" id="seqContagem"></span>
          </header>
          <ol class="seq-itens" id="seqLista"></ol>
        </section>
      </div>
      <div class="seq-galpao-dir nc-bipagem seq-bipagem">
        <span class="seq-chip">${chipClienteSeq()} · ${ic('check-circulo')} <b>Validação</b> · vai para <span class="tag ${Catalogo.statusDe(x.status).tag}">${esc(x.titulo)}</span></span>
        <div class="seq-visores duplo" id="seqVisor">
          ${telinha('seqDanfe', 'DANFE', 60)}
          ${telinha('seqAwb', 'AWB', 20)}
          <span class="nc-leitura seq-leitura" id="seqLeitura" aria-live="polite"></span>
        </div>
        <div class="val-placar" id="valPlacar" aria-live="polite"></div>
      </div>
    </div>`;
}
BARRAS_EXTRAS.valbipagem = ({ esq, dir, cancelar, tecla }) => {
  esq.push(tecla('btn-voltar', 'data-seq-ir="seqvalidar"', '← Trocar a validação'));
  dir.push(cancelar, tecla('btn-primary', 'id="valRevisar" data-val-revisar disabled', `${ic('documento')} Revisar`));
};
TITULOS_EXTRAS.valbipagem = tituloValidacao;

/** Visor: a mensagem embaixo e as cores (o som fica por conta de quem chama). */
function leituraVal(estado, html = '', som = '') {
  const visor = elSeq('seqVisor');
  if (!visor) return;
  visor.classList.toggle('ok', estado === 'ok');
  visor.classList.toggle('erro', estado === 'erro');
  visor.querySelectorAll('.nc-leitor').forEach((t) => { t.classList.toggle('ok', estado === 'ok'); t.classList.toggle('erro', estado === 'erro'); });
  elSeq('seqLeitura').innerHTML = html;
  if (som && window.Sons) Sons.tocar(som);
}

/** Confere a DANFE: a mesma conferência do Registro em sequência (inválida, AWB, outro cliente…). */
function conferirDanfeVal() {
  const d = conferirDanfeSeq();   // já mostra o erro e toca o som de inválido
  if (!d) {
    const msg = elSeq('seqLeitura')?.textContent || '';
    if (/ é do /.test(msg)) helpy.dizer(`Opa! ✋ ${esc(msg.trim())} Ela não entra nesta validação.`, { tipo: 'alerta', humor: 'alerta' });
    return null;
  }
  // o ticket achado é de outro cliente (vale também para o nº do pedido, que não tem CNPJ)
  const t = ticketDaDanfe(d);
  const cli = clienteSeq();
  if (t && t.cliente_nome && cli && nomeCli(t.cliente_nome) !== cli.nome) {
    leituraVal('erro', `${ic('alerta')} Essa ${d.pedido ? 'peça' : 'DANFE'} é do <b>${esc(t.cliente_nome)}</b> (${esc(t.codigo)}), não do <b>${esc(cli.nome)}</b>.`, 'invalido');
    helpy.dizer(`Opa! ✋ Essa é do <strong>${esc(t.cliente_nome)}</strong>, não do <strong>${esc(cli.nome)}</strong>. Ela não entra nesta validação.`, { tipo: 'alerta', humor: 'alerta' });
    return null;
  }
  return d;
}

function adicionarVal(d, awb) {
  elSeq('seqDanfe').value = '';
  elSeq('seqAwb').value = '';
  elSeq('seqDanfe').focus();
  const ref = d.pedido ? `Pedido <b>${esc(d.chave)}</b>` : `NF <b>${esc(String(Number(d.nf)))}</b>`;
  // a mesma DANFE pode ter mais de um ticket (duplicidade): cada bipada pega o próximo que ainda não está na lista
  const usados = new Set(seqItens.map((x) => x.numero).filter((n) => n != null));
  const todos = ticketsDaDanfe(d);
  const t = todos.find((v) => !usados.has(v.numero)) || null;
  if (todos.length ? !t : seqItens.some((x) => x.danfe === d.chave)) {
    leituraVal('ok', `${ic('check')} ${ref} já estava na lista <span class="seq-repete">já bipada</span>`, 'ja-bipado');
    return;
  }
  seqItens.push({ danfe: d.chave, awb, nf: d.pedido ? '' : String(Number(d.nf)), cnpj: d.cnpj, pedido: !!d.pedido, estado: 'ok', numero: t?.numero ?? null, registrar: false });
  leituraVal('ok', t
    ? `${ic('check')} ${ref} · <b>${esc(t.codigo)}</b> · ${esc(t.status_titulo)} → <b>${esc(validacaoAtual().titulo)}</b>`
    : `${ic('alerta')} ${ref} · <b>sem ticket</b> no M-Utility (no fim dá para registrar)`, t ? 'encontrado' : 'ja-bipado');
  renderizarVal(true);
}

function lerDanfeVal() {
  const inDanfe = elSeq('seqDanfe');
  const inAwb = elSeq('seqAwb');
  const texto = inDanfe.value.trim();
  if (!texto) return;
  if (Catalogo.AWB.test(texto)) {   // bipou a AWB no lado da DANFE: passa para o lado certo
    inAwb.value = Catalogo.formatarAwb(texto);
    inDanfe.value = '';
    leituraVal('', `${ic('relogio')} AWB guardada. Agora bipe a <b>DANFE</b>.`);
    inDanfe.focus();
    return;
  }
  const d = conferirDanfeVal();
  if (!d) { inDanfe.select(); return; }
  if (Catalogo.AWB.test(inAwb.value.trim())) { adicionarVal(d, Catalogo.formatarAwb(inAwb.value.trim())); return; }
  const t = ticketDaDanfe(d);
  leituraVal('ok', `${ic('check')} ${d.pedido ? `Pedido <b>${esc(d.chave)}</b>` : `NF <b>${esc(String(Number(d.nf)))}</b>`}${t ? ` · <b>${esc(t.codigo)}</b>` : ' · sem ticket'} · agora a <b>AWB</b>`);
  inAwb.focus();
}

function lerAwbVal() {
  const inDanfe = elSeq('seqDanfe');
  const inAwb = elSeq('seqAwb');
  const awb = inAwb.value.trim();
  if (!awb) return;
  if (!Catalogo.AWB.test(awb)) { leituraVal('erro', `${ic('alerta')} AWB: TXA + letra + 9 números + tx.`, 'invalido'); inAwb.select(); return; }
  inAwb.value = Catalogo.formatarAwb(awb);
  if (!inDanfe.value.trim()) { leituraVal('', `${ic('relogio')} AWB guardada. Agora bipe a <b>DANFE</b>.`); inDanfe.focus(); return; }
  const d = conferirDanfeVal();
  if (!d) { inDanfe.focus(); inDanfe.select(); return; }
  adicionarVal(d, inAwb.value);
}

/** A lista da esquerda (a mais nova em cima) e o placar. */
function renderizarVal(novo = false) {
  const lista = elSeq('seqLista');
  if (!lista) return;
  const alvo = validacaoAtual();
  lista.innerHTML = seqItens.length ? seqItens.map((x, i) => {
    const t = volumePorNumero(x.numero);
    const info = t
      ? `<b>${esc(t.codigo)}</b> · <span class="tag ${Catalogo.statusDe(t.status)?.tag || ''}">${esc(t.status_titulo)}</span> → <span class="tag ${Catalogo.statusDe(alvo.status).tag}">${esc(alvo.titulo)}</span>`
      : `<span class="val-sem">${ic('alerta')} Sem ticket no M-Utility</span>`;
    return `
      <li class="seq-item ${t ? 'ok' : 'falha'} ${novo && i === seqItens.length - 1 ? 'chegou' : ''}" style="order:${seqItens.length - i}">
        <span class="seq-n">${String(i + 1).padStart(2, '0')}</span>
        <span class="seq-item-danfe"><b class="tk-mono">${esc(x.pedido ? x.danfe : `NF ${x.nf}`)}</b><small>${info} · AWB <b>${esc(x.awb)}</b></small></span>
        <button type="button" class="btn key--red key--icon seq-tirar" data-tirar-val="${i}" title="Tirar da lista" aria-label="Tirar a DANFE ${i + 1} da lista">${ic('x')}</button>
      </li>`;
  }).join('') : `<li class="seq-vazia">${ic('codigo-barras')} As DANFEs bipadas aparecem aqui.</li>`;
  const achados = seqItens.filter((x) => x.numero != null).length;
  const sem = seqItens.length - achados;
  const cont = elSeq('seqContagem');
  if (cont) cont.innerHTML = `<b>${achados}</b> ticket${achados === 1 ? '' : 's'}${sem ? ` · <span class="seq-erro">${sem} sem ticket</span>` : ''}`;
  const placar = elSeq('valPlacar');
  if (placar) {
    placar.innerHTML = `
      <span class="val-num"><b>${achados}</b><small>ticket${achados === 1 ? '' : 's'} encontrado${achados === 1 ? '' : 's'}</small></span>
      <span class="val-num ${sem ? 'val-num-sem' : ''}"><b>${sem}</b><small>sem ticket</small></span>`;
  }
  const botao = elSeq('valRevisar');
  if (botao) {
    botao.disabled = !seqItens.length;
    botao.innerHTML = `${ic('documento')} Revisar ${seqItens.length || ''}`;
  }
}

LIGAR_EXTRAS.valbipagem = () => {
  seqItens = seqItens.filter((x) => x.estado !== 'feito');
  const inDanfe = elSeq('seqDanfe');
  const inAwb = elSeq('seqAwb');
  renderizarVal();
  inDanfe.focus();
  [inDanfe, inAwb].forEach((inp) => inp.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (inp === inDanfe) lerDanfeVal(); else lerAwbVal();
  }));
  inDanfe.addEventListener('input', () => {
    const n = digitos(inDanfe.value);
    if (!inDanfe.value.trim()) { leituraVal('', ''); return; }
    if (n.length === 44 && Catalogo.danfe(n)?.valida) setTimeout(lerDanfeVal, 40);
    else if (Catalogo.AWB.test(inDanfe.value.trim())) setTimeout(lerDanfeVal, 40);
    else leituraVal('', `${ic('relogio')} ${n.length >= 30 ? `${n.length} de 44 dígitos` : clienteSeq()?.pedido ? 'DANFE (44 dígitos) ou nº do pedido + Enter' : 'DANFE (44 dígitos)'}`);
  });
  inAwb.addEventListener('input', () => { if (Catalogo.AWB.test(inAwb.value.trim())) setTimeout(lerAwbVal, 40); });
  elSeq('seqLista').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tirar-val]');
    if (!b) return;
    seqItens.splice(Number(b.dataset.tirarVal), 1);
    renderizarVal();
    inDanfe.focus();
  });
  if (valExplicou) return;
  valExplicou = true;
  helpy.dizer(`Pode bipar a <strong>DANFE</strong> e a <strong>AWB</strong> de cada peça do <strong>${esc(clienteSeq()?.nome || '')}</strong> 🔫 Eu acho o ticket de cada uma, de qualquer pacote. No fim, clica em <strong>Revisar</strong>!`).then(() => sumirFalaSeq(12000));
};

/* ---------- Tela: revisão (a tabela antes de concluir) ---------- */
function tiposParaRegistrar() {
  return Catalogo.tipos.filter((t) => !t.semDanfe && Catalogo.statusDaEntrada(t.id).some((s) => s.id === seq.status));
}
/** O tipo mais comum entre os tickets achados (é o palpite para as DANFEs sem ticket). */
function tipoPalpite() {
  const conta = {};
  seqItens.forEach((x) => { const t = volumePorNumero(x.numero); if (t) conta[t.tipo] = (conta[t.tipo] || 0) + 1; });
  const melhor = Object.entries(conta).sort((a, b) => b[1] - a[1])[0]?.[0];
  return tiposParaRegistrar().some((t) => t.id === melhor) ? melhor : 'sem-integracao';
}

function telaValRevisao() {
  const alvo = validacaoAtual();
  const st = Catalogo.statusDe(alvo.status);
  const achados = seqItens.map((x, i) => ({ x, i, t: volumePorNumero(x.numero) })).filter((o) => o.t);
  const sem = seqItens.map((x, i) => ({ x, i })).filter((o) => o.x.numero == null);
  if (!valTipoNovo) valTipoNovo = tipoPalpite();
  const tag = (s) => `<span class="tag ${Catalogo.statusDe(s)?.tag || ''}">${esc(Catalogo.statusDe(s)?.titulo || s)}</span>`;
  const x = (i, rotulo) => `<button type="button" class="btn key--red key--icon seq-tirar" data-tirar-rev="${i}" title="Tirar" aria-label="Tirar ${esc(rotulo)}">${ic('x')}</button>`;
  return `
    <div class="etapa-cabeca">
      <span class="seq-chip">${chipClienteSeq()} · vai para ${tag(alvo.status)}</span>
      <h1>Confere a <span class="acento">validação</span></h1>
      <p>${achados.length} ticket${achados.length === 1 ? '' : 's'} ${achados.length === 1 ? 'vai' : 'vão'} para <b>${esc(st.titulo)}</b>. Clique no X para tirar algum.</p>
    </div>
    ${achados.length ? `
    <div class="mesa-tabela val-tabela">
      <div class="tabela-rolagem">
        <table class="tabela-papel tabela-mesa">
          <thead><tr><th scope="col">Ticket</th><th scope="col">NF / Pedido</th><th scope="col">AWB</th><th scope="col">Pacote</th><th scope="col">Status anterior</th><th scope="col"></th><th scope="col">Status novo</th><th scope="col"></th></tr></thead>
          <tbody>${achados.map(({ x: it, i, t }) => `
            <tr class="${t.status === alvo.status ? 'val-igual' : ''}">
              <td><b>${esc(t.codigo)}</b></td>
              <td>${esc(it.pedido ? it.danfe : it.nf)}</td>
              <td class="tk-mono">${esc(it.awb)}</td>
              <td>${t.pacote ? esc(TicketUI.codigoPacote(t.pacote)) : '<span class="val-solto">solto</span>'}</td>
              <td class="quebra">${tag(t.status)}</td>
              <td class="val-seta" aria-hidden="true">→</td>
              <td class="quebra">${t.status === alvo.status ? `<small>já está como ${esc(st.titulo)}</small>` : tag(alvo.status)}</td>
              <td>${x(i, t.codigo)}</td>
            </tr>`).join('')}</tbody>
        </table>
      </div>
    </div>` : ''}
    ${sem.length ? `
    <section class="val-sem-ticket">
      <h3>${ic('alerta')} ${sem.length} DANFE${sem.length === 1 ? '' : 's'} sem ticket no M-Utility</h3>
      <p><span>Marque as que quer <b>registrar agora</b>: elas já entram como <b>${esc(st.titulo)}</b>.</span>
        <label class="val-tipo">Tipo de NC
          <select class="input" id="valTipoNovo">${tiposParaRegistrar().map((t) => `<option value="${t.id}" ${t.id === valTipoNovo ? 'selected' : ''}>${esc(t.titulo)}</option>`).join('')}</select>
        </label></p>
      <div class="mesa-tabela val-tabela">
        <div class="tabela-rolagem">
          <table class="tabela-papel tabela-mesa">
            <thead><tr><th scope="col">Registrar</th><th scope="col">NF / Pedido</th><th scope="col">DANFE</th><th scope="col">AWB</th><th scope="col"></th></tr></thead>
            <tbody>${sem.map(({ x: it, i }) => `
              <tr>
                <td><label class="email-caixa caixa-tabela" title="Registrar como ${esc(st.titulo)}"><input type="checkbox" data-registrar-val="${i}" ${it.registrar ? 'checked' : ''} aria-label="Registrar a NF ${esc(it.nf || it.danfe)}" /></label></td>
                <td>${esc(it.pedido ? it.danfe : it.nf)}</td>
                <td class="mono">${esc(it.pedido ? '' : it.danfe)}</td>
                <td class="tk-mono">${esc(it.awb)}</td>
                <td>${x(i, `a NF ${it.nf || it.danfe}`)}</td>
              </tr>`).join('')}</tbody>
          </table>
        </div>
      </div>
    </section>` : ''}
    ${!seqItens.length ? `<div class="sucesso"><h1>Lista vazia</h1><p>Não sobrou nenhuma DANFE. Volte e bipe de novo 😉</p></div>` : ''}`;
}
const contaConcluir = () => {
  const alvo = validacaoAtual();
  const trocar = seqItens.filter((x) => { const t = volumePorNumero(x.numero); return t && t.status !== alvo.status; }).length;
  const registrar = seqItens.filter((x) => x.numero == null && x.registrar).length;
  return { trocar, registrar, total: trocar + registrar };
};
BARRAS_EXTRAS.valrevisao = ({ esq, dir, cancelar, tecla }) => {
  esq.push(tecla('btn-voltar', 'data-seq-ir="valbipagem"', '← Voltar para a bipagem'));
  const n = contaConcluir().total;
  dir.push(cancelar, tecla('btn-primary', `id="valConcluir" data-val-concluir ${n ? '' : 'disabled'}`, `${ic('check')} Concluir${n ? ` (${n})` : ''}`));
};
TITULOS_EXTRAS.valrevisao = tituloValidacao;
function atualizarBotaoConcluir() {
  const b = elSeq('valConcluir');
  if (!b) return;
  const n = contaConcluir().total;
  b.disabled = !n;
  b.innerHTML = `${ic('check')} Concluir${n ? ` (${n})` : ''}`;
}
LIGAR_EXTRAS.valrevisao = () => {
  elPalco.querySelectorAll('[data-tirar-rev]').forEach((b) => b.addEventListener('click', () => {
    seqItens.splice(Number(b.dataset.tirarRev), 1);
    irPara('valrevisao', 'dir', { falar: false });
  }));
  elPalco.querySelectorAll('[data-registrar-val]').forEach((c) => c.addEventListener('change', () => {
    seqItens[Number(c.dataset.registrarVal)].registrar = c.checked;
    atualizarBotaoConcluir();
  }));
  elPalco.querySelector('#valTipoNovo')?.addEventListener('change', (e) => { valTipoNovo = e.target.value; });
  atualizarBotaoConcluir();
  const sem = seqItens.filter((x) => x.numero == null);
  if (!sem.length || sem.some((x) => x.registrar)) return;
  const st = validacaoAtual().titulo;
  helpy.dizer(`${sem.length > 1 ? `<strong>${sem.length}</strong> DANFEs não estão registradas` : 'Uma DANFE não está registrada'} no M-Utility 🤔 Quer registrar como <strong>${esc(st)}</strong> agora?`, {
    acoes: [
      { rotulo: '📝 Registrar', destaque: true, fn: () => { sem.forEach((x) => { x.registrar = true; }); irPara('valrevisao', 'dir', { falar: false }); helpy.dizer('Marquei! 📝 Confere o <strong>tipo de NC</strong> e clica em <strong>Concluir</strong>.', { humor: 'feliz' }); } },
      { rotulo: '👋 Não precisa', fn: () => helpy.dizer('Beleza, elas ficam de fora 👍', { humor: 'feliz' }) },
    ],
  });
};

/* ---------- Concluir: troca os status e registra as sem ticket ---------- */
let concluindoVal = false;
async function concluirValidacao() {
  if (concluindoVal) return;
  const alvo = validacaoAtual();
  const st = Catalogo.statusDe(alvo.status);
  const trocar = seqItens.filter((x) => { const t = volumePorNumero(x.numero); return t && t.status !== alvo.status; });
  const novos = seqItens.filter((x) => x.numero == null && x.registrar);
  const total = trocar.length + novos.length;
  if (!total) return;
  concluindoVal = true;
  const feitos = []; const registrados = []; const falhas = [];
  const tela = Efeitos.carregando(`Validando ${total} ticket${total > 1 ? 's' : ''}`, 'Preparando…');
  try {
    await API.emLote(async () => {
      let passo = 0;
      for (const x of trocar) {
        const t = volumePorNumero(x.numero);
        tela.passo(passo++, total, `${t.codigo} → ${st.titulo}`);
        const r = await API.atualizarVolume(t.numero, { status: alvo.status, local: alvo.local, awb: x.awb });
        if (r.ok) { feitos.push({ ...r.dados, antes: t.status_titulo }); x.estado = 'feito'; } else { falhas.push(`${t.codigo}: ${r.dados.erro}`); x.estado = "falha"; }
      }
      if (novos.length) {
        const tipo = valTipoNovo || tipoPalpite();
        const local = Catalogo.locaisPermitidos(tipo, alvo.status).some((l) => l.id === alvo.local) ? alvo.local : Catalogo.locaisPermitidos(tipo, alvo.status)[0]?.id;
        let pacote = null;
        if (novos.length > 1) { const np = await API.novoPacote(); pacote = np.ok ? np.dados.id : null; }
        for (const x of novos) {
          tela.passo(passo++, total, `Registrando a NF ${x.nf || x.danfe}`);
          const cli = clienteSeq();
          const r = await API.inserirVolume({
            tipo, status: alvo.status, local, codigo_caixa: x.danfe, awb: x.awb,
            cliente_nome: dadosClienteSeq(cli.nome)?.nome || cli.nome, ...(pacote ? { pacote } : {}),
          });
          if (r.ok) { registrados.push(r.dados); x.estado = 'feito'; } else { falhas.push(`NF ${x.nf || x.danfe}: ${r.dados.erro}`); x.estado = "falha"; }
        }
      }
      tela.passo(total, total, 'Salvando no banco online…');
    });
    await atualizar(true);
  } finally { tela.fechar(); concluindoVal = false; }

  // o que já estava no status certo (ou ficou de fora) não fica pendente: só sobra o que deu erro
  seqItens = falhas.length ? seqItens.filter((x) => x.estado !== "feito") : [];
  if (!feitos.length && !registrados.length) {
    helpy.dizer(`Não consegui validar 😟 ${esc(falhas[0] || 'erro')}`, { tipo: 'alerta', humor: 'alerta' });
    irPara('valrevisao', 'dir', { falar: false });
    return;
  }
  Efeitos.toast(`${feitos.length + registrados.length} ticket${feitos.length + registrados.length > 1 ? 's' : ''} como <b>${esc(st.titulo)}</b>`, { icone: ic('check'), tipo: 'sucesso', duracao: 6000 });
  const sobrou = seqItens.length;
  irPara(falhas.length ? 'valrevisao' : 'mesa', falhas.length ? 'dir' : 'esq', { falar: false });
  helpy.dizer(`<p>Validado! 🎉 ${feitos.length ? `<strong>${feitos.length}</strong> ticket${feitos.length > 1 ? 's foram' : ' foi'} para <strong>${esc(st.titulo)}</strong>:` : ''}</p>
    ${feitos.length ? Helpy.listaTickets(feitos.map((v) => ({ codigo: v.codigo, extra: `${v.antes} → ${st.titulo}` }))) : ''}
    ${registrados.length ? `<p>E registrei <strong>${registrados.length}</strong> DANFE${registrados.length > 1 ? 's' : ''} nova${registrados.length > 1 ? 's' : ''} como ${esc(st.titulo)}:</p>${Helpy.listaTickets(registrados.map((v) => ({ codigo: v.codigo, extra: v.nf ? 'NF ' + v.nf : '' })))}` : ''}
    <p>Já ${feitos.length + registrados.length > 1 ? 'estão' : 'está'} no <a href="historico.html">Histórico de Tickets</a>.</p>
    ${falhas.length ? `<p>${falhas.length} ficou com erro: ${esc(falhas[0])}</p>` : ''}`, {
    humor: 'comemorando', tipo: 'sucesso',
    acoes: falhas.length || sobrou ? [] : [{ rotulo: `${ic('codigo-barras')} Validar mais`, destaque: true, fn: () => irPara('valbipagem', 'dir', { falar: false }) }, { rotulo: '👍 Valeu!', fn: () => {} }],
  });
}

document.addEventListener('click', (e) => {
  const alvo = (s) => e.target.closest(s);
  if (alvo('[data-val-revisar]') && !alvo('[data-val-revisar]').disabled) irPara('valrevisao', 'dir', { falar: false });
  else if (alvo('[data-val-concluir]') && !alvo('[data-val-concluir]').disabled) concluirValidacao();
});

RENDER.seqvalidar = telaSeqValidar;
RENDER.valbipagem = telaValBipagem;
RENDER.valrevisao = telaValRevisao;
window.iniciarValidacao = iniciarValidacao;
