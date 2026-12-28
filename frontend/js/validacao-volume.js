/* =========================================================
   validacao-volume.js — Validação de volume (Minha Mesa)
   Parecida com o Registro em sequência, mas as DANFEs JÁ SÃO tickets:
     1) Apenas DANFE, DANFE e pedido ou DANFE e NF (tela seqregra)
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

/** Os tickets da DANFE (ou do pedido, ou da NF): os que ainda estão no setor primeiro, depois os que já saíram (mais novo primeiro). */
function ticketsDaDanfe(d) {
  const chave = String(d.chave || '').toUpperCase();
  const nfDe = (v) => (v.nf ? String(Number(v.nf)) : '');
  const cnpjDe = (v) => Catalogo.somenteDigitos(v.cnpj);
  // nº da NF: a mesma NF do cliente escolhido (pelo nome ou pelo CNPJ: outro cliente pode ter a mesma NF)
  const cli = clienteSeq();
  const doCliente = (v) => !cli || cli.geral || nomeCli(v.cliente_nome) === cli.nome || (!!d.cnpj && cnpjDe(v) === d.cnpj);
  const achados = volumes.filter((v) => (d.soNf ? nfDe(v) === d.nf && doCliente(v)
    : d.pedido ? String(v.pedido || '').toUpperCase() === chave
      // DANFE: o ticket da chave, ou o registrado só com o nº da NF (mesma NF e mesmo CNPJ)
      : String(v.chave || '') === chave || (!v.chave && !v.pedido && nfDe(v) === String(Number(d.nf)) && cnpjDe(v) === d.cnpj)));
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
    <div class="opcoes val-opcoes">
      ${VALIDACOES.map((x, i) => {
        const s = Catalogo.statusDe(x.status);
        return `
        <button type="button" class="opcao nc-st st-${s.id} ${seq.status === s.id ? 'selecionada' : ''}" data-validacao-tipo="${s.id}" style="--i:${i}">
          <span class="opcao-emoji">${ic(s.ic)}</span>
          <span><strong>${esc(s.titulo)}</strong><small>${esc(s.descricao)}</small></span>
        </button>`;
      }).join('')}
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

/** O chip de cima, no padrão do Registro em sequência: cliente · Validação · status · para onde vai. */
function chipValidacao() {
  const x = validacaoAtual();
  const local = Catalogo.local(x.local);
  return `${chipClienteSeq()} · ${ic('check-circulo')} <b>Validação</b> · ${esc(Catalogo.statusDe(x.status).titulo)} · ${ic(TicketUI.iconeLocal(local.id))} ${esc(local.titulo)}`;
}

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
            <h3 id="seqTituloLista">${ic('codigo-barras')} Peças bipadas</h3>
            <span class="seq-contagem" id="seqContagem"></span>
          </header>
          <ol class="seq-itens" id="seqLista"></ol>
        </section>
      </div>
      <div class="seq-galpao-dir nc-bipagem seq-bipagem">
        <span class="seq-chip">${chipValidacao()}</span>
        <div class="seq-visores duplo" id="seqVisor">
          ${telinha('seqDanfe', rotuloVisorSeq(), 60)}
          ${telinha('seqAwb', 'AWB', 20)}
          <span class="nc-leitura seq-leitura" id="seqLeitura" aria-live="polite"></span>
        </div>
        <div class="seq-imprime envio-impressao" id="seqImprime">
          <div class="impressora"><span class="impressora-luz"></span></div>
          <div class="saida-papel" id="seqSaida"></div>
          <p class="envio-status" id="seqImprimeStatus" hidden></p>
        </div>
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
  // caixa de outra transportadora não vira Tratado nem Devolução: ela sai como Devolvido, no próprio ticket
  if (t && Catalogo.daTransportadora(t.tipo)) {
    leituraVal('erro', `${ic('alerta')} ${ref} é o <b>${esc(t.codigo)}</b>, de <b>outra transportadora</b>: troque para Devolvido no próprio ticket`, 'invalido');
    return;
  }
  if (todos.length ? !t : seqItens.some((x) => x.danfe === d.chave)) {
    leituraVal('ok', `${ic('check')} ${ref} já estava na lista <span class="seq-repete">já bipada</span>`, 'ja-bipado');
    return;
  }
  seqItens.push({ danfe: d.chave, awb, nf: d.pedido ? '' : String(Number(d.nf)), cnpj: d.cnpj, pedido: !!d.pedido, soNf: !!d.soNf, estado: 'ok', numero: t?.numero ?? null, registrar: false });
  const item = seqItens[seqItens.length - 1];
  leituraVal('ok', `${ic('check')} Peça ${seqItens.length}: ${item.pedido ? ref : `${ref} · ${quemSeq(item)}`}${t ? '' : ' <span class="seq-repete">sem ticket</span>'}`, t ? 'encontrado' : 'ja-bipado');
  imprimirTicketVal(item, seqItens.length - 1, t);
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
  // igual à lista do Registro em sequência: a DANFE, a NF, o cliente e a AWB
  lista.innerHTML = seqItens.length ? seqItens.map((x, i) => {
    const info = `${x.pedido ? 'Pedido' : x.soNf ? `NF · ${quemSeq(x)}` : `NF <b>${esc(x.nf)}</b> · ${quemSeq(x)}`}${x.awb ? ` · AWB <b>${esc(x.awb)}</b>` : ''}${x.numero == null ? ' <span class="seq-repete">sem ticket</span>' : ''}`;
    return `
      <li class="seq-item ok ${novo && i === seqItens.length - 1 ? 'chegou' : ''}" style="order:${seqItens.length - i}">
        <span class="seq-n">${String(i + 1).padStart(2, '0')}</span>
        <span class="seq-item-danfe"><b class="tk-mono">${esc(x.pedido ? x.danfe : Catalogo.formatarChave(x.danfe))}</b><small>${info}</small></span>
        <button type="button" class="btn key--red key--icon seq-tirar" data-tirar-val="${i}" title="Tirar da lista" aria-label="Tirar a peça ${i + 1} da lista">${ic('x')}</button>
      </li>`;
  }).join('') : `<li class="seq-vazia">${ic('codigo-barras')} As peças bipadas aparecem aqui.</li>`;
  const achados = seqItens.filter((x) => x.numero != null).length;
  const sem = seqItens.length - achados;
  const cont = elSeq('seqContagem');
  if (cont) cont.innerHTML = `<b>${seqItens.length}</b> para validar`;
  placarSessaoVal();
  atualizarPacoteSeq();
  const botao = elSeq('valRevisar');
  if (botao) {
    botao.disabled = !seqItens.length;
    botao.innerHTML = `${ic('documento')} Revisar ${seqItens.length || ''}`;
  }
}

/* ---------- Score da sessão ----------
   Na bipagem e na revisão, o SCORE do canto conta a sessão: peças bipadas,
   tickets encontrados e sem ticket (fora delas, volta ao score do setor). */
function placarSessaoVal() {
  const score = document.getElementById('scoreMesa');
  if (!score) return;
  let caixa = score.querySelector('.score-sessao-itens');
  if (!caixa) {
    score.insertAdjacentHTML('beforeend', `<div class="score-sessao-itens">
      <div class="score-item"><span class="score-valor" data-sessao="bipadas">0</span><span class="score-rotulo">peças bipadas</span></div>
      <div class="score-item score-destaque"><span class="score-valor" data-sessao="achados">0</span><span class="score-rotulo">tickets encontrados</span></div>
      <div class="score-item"><span class="score-valor" data-sessao="sem">0</span><span class="score-rotulo">sem ticket</span></div>
    </div>`);
    caixa = score.querySelector('.score-sessao-itens');
  }
  const achados = seqItens.filter((x) => x.numero != null).length;
  const valores = { bipadas: seqItens.length, achados, sem: seqItens.length - achados };
  caixa.querySelectorAll('[data-sessao]').forEach((el) => {
    const n = valores[el.dataset.sessao];
    if (el.textContent !== String(n)) { if (window.Efeitos) Efeitos.contarAte(el, n); else el.textContent = n; }
  });
  caixa.querySelector('[data-sessao="sem"]').closest('.score-item').classList.toggle('score-alerta', valores.sem > 0);
}

/* ---------- Impressora: o ticket sai com o status ANTERIOR, gira e mostra o NOVO ----------
   Depois vai para a mão do Helpy, que guarda no pacote da mesinha (igual ao Registro em sequência). */
function ticketsDoGiro(x, i, t) {
  const alvo = validacaoAtual();
  const st = Catalogo.statusDe(alvo.status);
  const local = Catalogo.local(alvo.local);
  const agora = new Date().toISOString();
  const opcoes = { clique: false, carimbo: false };
  if (t) {
    const novo = { ...t, status: st.id, status_titulo: st.titulo, local: local.id, local_titulo: local.titulo, awb: x.awb || t.awb, data_saida: st.saida ? agora : null };
    return { frente: TicketUI.padrao(t, opcoes), verso: TicketUI.padrao(novo, opcoes) };
  }
  // sem ticket: sai como peça nova (o #ID só existe se você registrar no fim), sem girar
  const cli = dadosClienteSeq(clienteSeq()?.nome);
  const peca = {
    numero: -(i + 1), codigo: `PEÇA ${String(i + 1).padStart(2, '0')}`, tipo: tipoPalpite(), tipo_titulo: Catalogo.tipo(tipoPalpite())?.titulo || '',
    status: st.id, status_titulo: st.titulo, local: local.id, local_titulo: local.titulo,
    cliente_nome: cli?.nome || clienteSeq()?.nome || '', cliente_cor: cli?.cor,
    nf: x.pedido ? '' : x.nf, pedido: x.pedido ? x.danfe : '', awb: x.awb, chave: x.pedido || x.soNf ? '' : x.danfe, codigo_caixa: x.soNf ? '' : x.danfe, cnpj: x.cnpj || '',
    criado_por: usuario?.nome || '', data_entrada: agora, data_saida: st.saida ? agora : null,
  };
  return { frente: null, verso: TicketUI.padrao(peca, opcoes) };
}
function imprimirTicketVal(x, i, t) {
  seqNaFila += 1;
  seqFila = seqFila.then(async () => {
    try {
      const rapido = seqNaFila > 1 || matchMedia('(prefers-reduced-motion: reduce)').matches;
      const imprime = elSeq('seqImprime');
      const saida = elSeq('seqSaida');
      const status = elSeq('seqImprimeStatus');
      if (!imprime || !seqItens.includes(x)) return;
      if (!rapido) {
        const { frente, verso } = ticketsDoGiro(x, i, t);
        const alvo = validacaoAtual();
        saida.innerHTML = frente
          ? `<div class="ticket-palco"><div class="val-giro"><div class="val-face val-frente"><ul class="seq-tk-unico">${frente}</ul></div><div class="val-face val-verso"><ul class="seq-tk-unico">${verso}</ul></div></div></div>`
          : `<div class="ticket-palco"><ul class="seq-tk-unico">${verso}</ul></div>`;
        TicketUI.alinharPicotes(saida);
        imprime.classList.remove('imprimindo'); void imprime.offsetWidth; imprime.classList.add('imprimindo');
        await esperaSeq(1050);
        const giro = saida.querySelector('.val-giro');
        if (giro) {
          // o ticket sai inteiro da impressora (solto) e gira na horizontal: do outro lado, o status novo
          imprime.classList.add('impresso');   // trava o ticket inteiro fora da impressora
          saida.classList.add('val-solta');
          giro.classList.add('solto');
          await esperaSeq(380);
          giro.classList.add('virado');
          await esperaSeq(800);
          // fica só o lado novo (o que voa para o Helpy)
          giro.style.transition = 'none';
          giro.classList.remove('virado');
          giro.querySelector('.val-frente').innerHTML = `<ul class="seq-tk-unico">${verso}</ul>`;
          giro.querySelector('.val-verso').remove();
          TicketUI.alinharPicotes(saida);
          await esperaSeq(350);
        }
        const ticket = saida.querySelector('.tkp-item');
        const escritorio = document.querySelector('.escritorio');
        const helpyEl = escritorio?.querySelector('.helpy-avatar') || escritorio;
        if (ticket && helpyEl) { ticket.style.visibility = 'hidden'; await Efeitos.voar(ticket, helpyEl, { duracao: 700, escalaFinal: .22 }); }
        if (escritorio) { escritorio.classList.remove('pegou'); void escritorio.offsetWidth; escritorio.classList.add('pegou'); }
        const caixa = caixaHelpySeq();
        if (helpyEl && caixa) {
          const mini = document.createElement('span');
          mini.className = 'seq-mini-ticket';
          mini.innerHTML = `${ic('ticket')} ${t ? esc(t.codigo) : String(i + 1).padStart(2, '0')}`;
          const de = helpyEl.getBoundingClientRect();
          mini.style.cssText = `position:fixed; left:${de.left + de.width * .6}px; top:${de.top + de.height * .45}px;`;
          document.body.appendChild(mini);
          await esperaSeq(120);
          await Efeitos.voar(mini, caixa, { duracao: 450, escalaFinal: .5 });
          mini.remove();
        }
        saida.innerHTML = '';
        saida.classList.remove('val-solta');
        imprime.classList.remove('imprimindo', 'impresso');
        status.hidden = true;
      }
      seqGuardadas += 1;
      atualizarPacoteSeq();
      const caixa = caixaHelpySeq();
      if (caixa) { caixa.classList.remove('recebeu'); void caixa.offsetWidth; caixa.classList.add('recebeu'); }
    } finally {
      seqNaFila -= 1;
    }
  });
  return seqFila;
}

LIGAR_EXTRAS.valbipagem = () => {
  seqItens = seqItens.filter((x) => x.estado !== 'feito');
  seqGuardadas = seqItens.length;   // as que já estavam na lista já estão no pacote do Helpy
  caixaHelpySeq();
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
    else leituraVal('', dicaVisorSeq(n.length));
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
  helpy.dizer(`Pode bipar a <strong>DANFE</strong>${clienteSeq()?.pedido ? ' (ou o nº do pedido)' : clienteSeq()?.nf ? ' (ou o nº da NF)' : ''} e a <strong>AWB</strong> de cada peça do <strong>${esc(clienteSeq()?.nome || '')}</strong> 🔫 Eu acho o ticket de cada uma, de qualquer pacote. No fim, clica em <strong>Revisar</strong>!`).then(() => sumirFalaSeq(12000));
};

/* ---------- Tela: revisão (a tabela antes de concluir) ---------- */
function tiposParaRegistrar() {
  // Outra transportadora fica de fora: cada peça precisaria do nome da transportadora
  return Catalogo.tipos.filter((t) => !t.semDanfe && !t.transportadora && Catalogo.statusDaEntrada(t.id).some((s) => s.id === seq.status));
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
  // caixinha de marcar (à esquerda de cada linha): as marcadas saem pelo X da barra
  const caixa = (i, rotulo) => `<td class="col-caixa"><label class="email-caixa caixa-tabela" title="Marcar"><input type="checkbox" data-marcar-rev="${i}" ${seqItens[i].marcado ? 'checked' : ''} aria-label="Marcar ${esc(rotulo)}" /></label></td>`;
  const todos = (lista, grupo) => `<th scope="col" class="col-caixa"><label class="email-caixa caixa-tabela" title="Marcar todos"><input type="checkbox" data-marcar-todos-rev="${grupo}" ${lista.length && lista.every(({ i }) => seqItens[i].marcado) ? 'checked' : ''} aria-label="Marcar todos" /></label></th>`;
  return `
    <div class="etapa-cabeca">
      <span class="seq-chip">${chipValidacao()}</span>
      <h1>Confere a <span class="acento">validação</span></h1>
      <p>${achados.length} ticket${achados.length === 1 ? '' : 's'} ${achados.length === 1 ? 'vai' : 'vão'} para <b>${esc(st.titulo)}</b>.</p>
    </div>
    ${achados.length ? `
    <div class="mesa-tabela val-tabela">
      <div class="tabela-rolagem">
        <table class="tabela-papel tabela-mesa">
          <thead><tr>${todos(achados, 'achados')}<th scope="col">Ticket</th><th scope="col">NF / Pedido</th><th scope="col">AWB</th><th scope="col">Pacote</th><th scope="col">Status anterior</th><th scope="col"></th><th scope="col">Status novo</th></tr></thead>
          <tbody>${achados.map(({ x: it, i, t }) => `
            <tr class="${t.status === alvo.status ? 'val-igual' : ''} ${it.marcado ? 'marcada' : ''}">
              ${caixa(i, t.codigo)}
              <td><b>${esc(t.codigo)}</b></td>
              <td>${esc(it.pedido ? it.danfe : it.nf)}</td>
              <td class="tk-mono">${esc(it.awb)}</td>
              <td>${t.pacote ? esc(TicketUI.codigoPacote(t.pacote)) : '<span class="val-solto">solto</span>'}</td>
              <td class="quebra">${tag(t.status)}</td>
              <td class="val-seta" aria-hidden="true">→</td>
              <td class="quebra">${t.status === alvo.status ? `<small>já está como ${esc(st.titulo)}</small>` : tag(alvo.status)}</td>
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
            <thead><tr>${todos(sem, 'sem')}<th scope="col">NF / Pedido</th><th scope="col">DANFE</th><th scope="col">AWB</th><th scope="col">Registrar</th></tr></thead>
            <tbody>${sem.map(({ x: it, i }) => `
              <tr class="${it.marcado ? 'marcada' : ''}">
                ${caixa(i, `a NF ${it.nf || it.danfe}`)}
                <td>${esc(it.pedido ? it.danfe : it.nf)}</td>
                <td class="mono">${esc(it.pedido || it.soNf ? '' : it.danfe)}</td>
                <td class="tk-mono">${esc(it.awb)}</td>
                <td><label class="val-registrar" title="Registrar como ${esc(st.titulo)}"><input type="checkbox" data-registrar-val="${i}" ${it.registrar ? 'checked' : ''} aria-label="Registrar a NF ${esc(it.nf || it.danfe)}" /> Registrar</label></td>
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
  dir.push(cancelar, botaoExcluirRev(tecla), tecla('btn-primary', `id="valConcluir" data-val-concluir ${n ? '' : 'disabled'}`, `${ic('check')} Concluir${n ? ` (${n})` : ''}`));
};
TITULOS_EXTRAS.valrevisao = tituloValidacao;
/** O X da barra (no padrão dos X da mesa): apaga as linhas marcadas; sem marcação fica apagado. */
function botaoExcluirRev(tecla) {
  const n = seqItens.filter((x) => x.marcado).length;
  return n
    ? tecla('key--red btn-excluir-marcados com-marcados', `id="valExcluir" data-val-excluir title="Tirar as linhas marcadas" aria-label="Tirar ${n} linha${n > 1 ? 's' : ''} marcada${n > 1 ? 's' : ''}"`, `${ic('x')}<span class="excluir-qtd">${n}</span>`)
    : tecla('key--red key--icon', 'id="valExcluir" data-val-excluir disabled title="Marque as linhas para tirar" aria-label="Tirar as linhas marcadas"', ic('x'));
}
function atualizarBotaoExcluirRev() {
  const b = elSeq('valExcluir');
  if (!b) return;
  const tecla = (classe, atributos, html) => `<button type="button" class="btn ${classe}" ${atributos}>${html}</button>`;
  b.outerHTML = botaoExcluirRev(tecla);
}
function atualizarBotaoConcluir() {
  const b = elSeq('valConcluir');
  if (!b) return;
  const n = contaConcluir().total;
  b.disabled = !n;
  b.innerHTML = `${ic('check')} Concluir${n ? ` (${n})` : ''}`;
}
LIGAR_EXTRAS.valrevisao = () => {
  elPalco.querySelectorAll('[data-marcar-rev]').forEach((c) => c.addEventListener('change', () => {
    seqItens[Number(c.dataset.marcarRev)].marcado = c.checked;
    c.closest('tr')?.classList.toggle('marcada', c.checked);
    const grupo = c.closest('table')?.querySelector('[data-marcar-todos-rev]');
    if (grupo) grupo.checked = [...c.closest('tbody').querySelectorAll('[data-marcar-rev]')].every((x) => x.checked);
    atualizarBotaoExcluirRev();
  }));
  elPalco.querySelectorAll('[data-marcar-todos-rev]').forEach((c) => c.addEventListener('change', () => {
    c.closest('table').querySelectorAll('tbody [data-marcar-rev]').forEach((x) => {
      x.checked = c.checked;
      seqItens[Number(x.dataset.marcarRev)].marcado = c.checked;
      x.closest('tr')?.classList.toggle('marcada', c.checked);
    });
    atualizarBotaoExcluirRev();
  }));
  elPalco.querySelectorAll('[data-registrar-val]').forEach((c) => c.addEventListener('change', () => {
    seqItens[Number(c.dataset.registrarVal)].registrar = c.checked;
    atualizarBotaoConcluir();
  }));
  elPalco.querySelector('#valTipoNovo')?.addEventListener('change', (e) => { valTipoNovo = e.target.value; });
  atualizarBotaoConcluir();
  placarSessaoVal();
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
  const achados = seqItens.filter((x) => volumePorNumero(x.numero));
  const trocar = achados.filter((x) => volumePorNumero(x.numero).status !== alvo.status);
  const novos = seqItens.filter((x) => x.numero == null && x.registrar);
  const total = trocar.length + novos.length;
  if (!total) return;
  concluindoVal = true;
  const feitos = []; const registrados = []; const falhas = [];
  const membros = achados.length + novos.length;
  let pacote = null;
  const tela = Efeitos.carregando(`Validando ${total} ticket${total > 1 ? 's' : ''}`, 'Preparando…');
  try {
    await API.emLote(async () => {
      let passo = 0;
      // por baixo dos panos: todos os tickets validados vão para um pacote NOVO, só deles (ex.: um pacote só de Tratado)
      if (membros > 1) { const np = await API.novoPacote(); pacote = np.ok ? np.dados.id : null; }
      for (const x of trocar) {
        const t = volumePorNumero(x.numero);
        tela.passo(passo++, total, `${t.codigo} → ${st.titulo}`);
        const r = await API.atualizarVolume(t.numero, { status: alvo.status, local: alvo.local, awb: x.awb });
        if (r.ok) { feitos.push({ ...r.dados, antes: t.status_titulo }); x.estado = 'feito'; } else { falhas.push(`${t.codigo}: ${r.dados.erro}`); x.estado = 'falha'; }
      }
      if (novos.length) {
        const tipo = valTipoNovo || tipoPalpite();
        const local = Catalogo.locaisPermitidos(tipo, alvo.status).some((l) => l.id === alvo.local) ? alvo.local : Catalogo.locaisPermitidos(tipo, alvo.status)[0]?.id;
        for (const x of novos) {
          tela.passo(passo++, total, `Registrando a NF ${x.nf || x.danfe}`);
          const cli = clienteSeq();
          const r = await API.inserirVolume({
            tipo, status: alvo.status, local, ...(x.soNf ? { nf: x.nf } : { codigo_caixa: x.danfe }), awb: x.awb,
            cliente_nome: dadosClienteSeq(cli.nome)?.nome || cli.nome, ...(pacote ? { pacote } : {}),
          });
          if (r.ok) { registrados.push(r.dados); x.estado = 'feito'; } else { falhas.push(`NF ${x.nf || x.danfe}: ${r.dados.erro}`); x.estado = 'falha'; }
        }
      }
      // os achados (de outros pacotes ou soltos) entram no pacote novo; os que deram erro ficam onde estavam
      const juntar = achados.filter((x) => x.estado !== 'falha').map((x) => x.numero);
      if (pacote && juntar.length) {
        tela.passo(total, total, 'Montando o pacote…');
        const r = await API.moverParaPacote(juntar, pacote);
        if (!r.ok) falhas.push(`Pacote: ${r.dados.erro}`);
      }
      achados.forEach((x) => { if (x.estado !== 'falha') x.estado = 'feito'; });
      tela.passo(total, total, 'Salvando no banco online…');
    });
    await atualizar(true);
  } finally { tela.fechar(); concluindoVal = false; }

  // só sobra na lista o que deu erro
  seqItens = falhas.length ? seqItens.filter((x) => x.estado !== 'feito') : [];
  if (!feitos.length && !registrados.length) {
    helpy.dizer(`Não consegui validar 😟 ${esc(falhas[0] || 'erro')}`, { tipo: 'alerta', humor: 'alerta' });
    irPara('valrevisao', 'dir', { falar: false });
    return;
  }
  Efeitos.toast(`${feitos.length + registrados.length} ticket${feitos.length + registrados.length > 1 ? 's' : ''} como <b>${esc(st.titulo)}</b>`, { icone: ic('check'), tipo: 'sucesso', duracao: 6000 });
  const noPacote = pacote ? volumes.filter((v) => v.pacote === pacote) : [];
  // tudo certo e com pacote: imprime a etiqueta do PACOTE (igual ao Registro em sequência) e volta para a mesa
  if (noPacote.length > 1 && !falhas.length) {
    await animarPacote(noPacote, { verbo: 'Validei', mais: { rotulo: `${ic('check-circulo')} Validar mais`, fn: () => irPara('valbipagem', 'dir', { falar: false }) } });
    return;
  }
  // um ticket só: pergunta da etiqueta dele
  const sozinho = [...feitos, ...registrados].length === 1 && !falhas.length ? volumes.find((v) => v.numero === (feitos[0] || registrados[0]).numero) : null;
  if (sozinho) {
    const imprimir = await perguntarImpressaoLote([sozinho]);
    if (imprimir) {
      const r = await Impressao.imprimir(sozinho).catch((e) => ({ ok: false, erro: e.message }));
      if (r?.ok) Efeitos.toast('Etiqueta mandada para a impressora.', { icone: ic('impressora'), tipo: 'sucesso' });
      else Efeitos.toast(`Não imprimiu: ${esc(r?.erro || 'impressora indisponível')}`, { icone: ic('alerta'), tipo: 'alerta', duracao: 8000 });
    }
  }
  const sobrou = seqItens.length;
  irPara(falhas.length ? 'valrevisao' : 'mesa', falhas.length ? 'dir' : 'esq', { falar: false });
  helpy.dizer(`<p>Validado! 🎉 ${feitos.length ? `<strong>${feitos.length}</strong> ticket${feitos.length > 1 ? 's foram' : ' foi'} para <strong>${esc(st.titulo)}</strong>:` : ''}</p>
    ${feitos.length ? Helpy.listaTickets(feitos.map((v) => ({ codigo: v.codigo, extra: `${v.antes} → ${st.titulo}` }))) : ''}
    ${registrados.length ? `<p>E registrei <strong>${registrados.length}</strong> DANFE${registrados.length > 1 ? 's' : ''} nova${registrados.length > 1 ? 's' : ''} como ${esc(st.titulo)}:</p>${Helpy.listaTickets(registrados.map((v) => ({ codigo: v.codigo, extra: v.nf ? 'NF ' + v.nf : '' })))}` : ''}
    <p>Já ${feitos.length + registrados.length > 1 ? 'estão' : 'está'} no <a href="historico.html">Histórico de Tickets</a>.</p>
    ${falhas.length ? `<p>${falhas.length} ${falhas.length > 1 ? 'ficaram' : 'ficou'} com erro: ${esc(falhas[0])}</p>` : ''}`, {
    humor: 'comemorando', tipo: 'sucesso',
    acoes: falhas.length || sobrou ? [] : [{ rotulo: `${ic('check-circulo')} Validar mais`, destaque: true, fn: () => irPara('valbipagem', 'dir', { falar: false }) }, { rotulo: '👍 Valeu!', fn: () => {} }],
  });
}

document.addEventListener('click', (e) => {
  const alvo = (s) => e.target.closest(s);
  if (alvo('[data-val-revisar]') && !alvo('[data-val-revisar]').disabled) irPara('valrevisao', 'dir', { falar: false });
  else if (alvo('[data-val-concluir]') && !alvo('[data-val-concluir]').disabled) concluirValidacao();
  else if (alvo('[data-val-excluir]') && !alvo('[data-val-excluir]').disabled && etapaAtual === 'valrevisao') {
    const n = seqItens.filter((x) => x.marcado).length;
    seqItens = seqItens.filter((x) => !x.marcado);
    irPara('valrevisao', 'dir', { falar: false });
    Efeitos.toast(`${n} linha${n > 1 ? 's' : ''} fora da validação`, { icone: ic('x') });
  }
});

RENDER.seqvalidar = telaSeqValidar;
RENDER.valbipagem = telaValBipagem;
RENDER.valrevisao = telaValRevisao;
window.iniciarValidacao = iniciarValidacao;
