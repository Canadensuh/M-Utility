/* =========================================================
   clientes.js — cadastro de clientes (administrador)
   Nome, CNPJ (liga a DANFE bipada ao cliente) e a cor que pinta
   a faixa do ticket. A grade mostra um ticket de amostra por
   cliente; "Novo cliente" e o lápis abrem o MESMO pop-up
   (criar / editar).
   ========================================================= */

const usuario = Sessao.exigir(['admin']);
const esc = TicketUI.esc;
const elLista = document.getElementById('lista');
const elBusca = document.getElementById('busca');
const elOffline = document.getElementById('avisoOffline');
const elModal = document.getElementById('modalCliente');
const elForm = document.getElementById('formCliente');
const elErro = document.getElementById('erroCliente');

let clientes = [];
let volumes = [];
let editando = null;      // null = criando; senão o id do cliente

// ---------- E-mails (do cliente e da filial) ----------
let cadastro = { filial: [], clientes: {} };
const emailsDe = (c) => cadastro.clientes[c.id] || [];

/** Campo com a lista de e-mails: digita (ou cola vários de uma vez, do jeito que o Outlook copia) e o X remove. */
function campoEmails(caixa, idCampo) {
  let lista = [];
  caixa.innerHTML = `
    <ul class="emails-chips"></ul>
    <div class="emails-novo"><input class="input" id="${idCampo}" type="text" inputmode="email" placeholder="nome@empresa.com.br" autocomplete="off" spellcheck="false" />
      <button type="button" class="btn btn-sm" data-add>${ic('mais')} Adicionar</button></div>`;
  const entrada = caixa.querySelector('input');
  const desenhar = () => {
    caixa.querySelector('ul').innerHTML = lista.map((x, i) => `<li><span title="${esc(x)}">${esc(x)}</span><button type="button" data-tirar="${i}" title="Remover ${esc(x)}" aria-label="Remover ${esc(x)}">${ic('x')}</button></li>`).join('');
  };
  /** Passa o que foi digitado para a lista. Devolve false se sobrou algo que não é e-mail. */
  const adicionar = () => {
    const texto = entrada.value.trim();
    if (!texto) return true;
    const achados = texto.match(ACHAR_EMAILS) || [];
    if (!achados.length || (texto.match(/@/g) || []).length !== achados.length) return false;
    achados.forEach((x) => { if (!lista.some((y) => y.toLowerCase() === x.toLowerCase())) lista.push(x); });
    entrada.value = '';
    desenhar();
    return true;
  };
  const tentar = () => { caixa.classList.toggle('com-erro', !adicionar()); entrada.focus(); };
  caixa.querySelector('[data-add]').addEventListener('click', tentar);
  entrada.addEventListener('keydown', (e) => { if (['Enter', ',', ';'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); if (entrada.value.trim()) tentar(); } });
  entrada.addEventListener('input', () => caixa.classList.remove('com-erro'));
  caixa.querySelector('ul').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tirar]');
    if (b) { lista.splice(Number(b.dataset.tirar), 1); desenhar(); entrada.focus(); }
  });
  return {
    definir(l) { lista = [...l]; entrada.value = ''; caixa.classList.remove('com-erro'); desenhar(); },
    /** A lista para salvar (o que ficou digitado entra junto), ou null se o digitado não é um e-mail. */
    ler() { const ok = adicionar(); caixa.classList.toggle('com-erro', !ok); return ok ? [...lista] : null; },
  };
}
const ACHAR_EMAILS = /[^\s<>,;"'()]+@[^\s<>,;"'()]+\.[^\s<>,;"'()]+/g;
const ERRO_EMAIL = 'Esse e-mail não parece certo. Confira se tem o @ e o final (ex.: .com.br).';
const campoCliente = campoEmails(document.getElementById('emailsCliente'), 'novoEmail');
const campoFilial = campoEmails(document.getElementById('emailsFilial'), 'novoEmailFilial');

const elFilial = document.getElementById('modalFilial');
const erroFilial = document.getElementById('erroFilial');
const elColada = document.getElementById('listaColada');
const elLidos = document.getElementById('emailsLidos');
const soLetras = (t) => Busca.normalizar(t).replace(/[^a-z0-9]/gi, '').toLowerCase();

/**
 * Lê a lista colada: uma linha com o nome do cliente e, embaixo, os e-mails (do jeito que o Outlook copia).
 * "FILIAL" é o Cc. Cliente sem e-mail na lista fica como está. Devolve { filial, linhas: [{ nome, emails, clientes }] }.
 */
function lerListaColada(texto) {
  const blocos = [];
  texto.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).forEach((l) => {
    const emails = l.match(ACHAR_EMAILS);
    if (emails) { if (blocos.length) blocos[blocos.length - 1].emails.push(...emails); } else if (!/^[(<]/.test(l)) blocos.push({ nome: l, emails: [] });
  });
  const semRepetir = (l) => [...new Map(l.map((x) => [x.toLowerCase(), x])).values()];
  const r = { filial: null, linhas: [] };
  blocos.forEach((b) => {
    const k = soLetras(b.nome);
    const emails = semRepetir(b.emails);
    if (k.startsWith('filial')) { if (emails.length) r.filial = emails; return; }
    r.linhas.push({ nome: b.nome, emails, clientes: clientes.filter((c) => soLetras(c.nome) === k) });
  });
  return r;
}
elColada.addEventListener('input', () => {
  const { filial, linhas } = lerListaColada(elColada.value);
  if (filial) campoFilial.definir(filial);
  // primeiro o que precisa de atenção: nome que não existe no cadastro
  elLidos.innerHTML = [...linhas].sort((a, b) => !!a.clientes.length - !!b.clientes.length).map((l) => `
    <li class="${!l.clientes.length ? 'ruim' : l.emails.length ? 'bom' : ''}" title="${esc(l.emails.join('\n'))}"><span>${esc(l.nome)}</span><b>${!l.clientes.length ? 'não cadastrado' : l.emails.length || '—'}</b></li>`).join('');
});
document.getElementById('abrirFilial').addEventListener('click', () => { campoFilial.definir(cadastro.filial); elColada.value = ''; elLidos.innerHTML = ''; erroFilial.hidden = true; elFilial.showModal(); });
document.getElementById('formFilial').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (e.submitter?.value === 'cancelar') { elFilial.close(); return; }
  const emails = campoFilial.ler();
  const daLista = Object.fromEntries(lerListaColada(elColada.value).linhas.filter((l) => l.emails.length).flatMap((l) => l.clientes.map((x) => [x.id, l.emails])));
  const { ok, dados } = emails ? await API.salvarEmails({ filial: emails, clientes: daLista }) : { ok: false, dados: { erro: ERRO_EMAIL } };
  if (!ok) { erroFilial.textContent = dados.erro; erroFilial.hidden = false; return; }
  elFilial.close();
  const n = Object.keys(daLista).length;
  Efeitos.toast(n ? `E-mails de <strong>${n}</strong> cliente${n > 1 ? 's' : ''} salvos.` : 'E-mails salvos.', { icone: ic('check'), tipo: 'sucesso' });
  carregar();
});

/** Volume de mentira para a amostra do ticket. */
function amostra(c, extra = {}) {
  return {
    numero: 0, codigo: '#000', tipo: 'duplicidade', tipo_titulo: 'Duplicidade', status: 'aguardando-entrega',
    status_titulo: 'Aguardando entrega realizada', local: 'pallet-fora', local_titulo: 'Pallet de fora', nf: '123456',
    cliente_nome: c.nome || 'Cliente', cliente_cor: c.cor, cliente_cor2: c.cor2, cliente_estilo: c.estilo, cliente_logo: c.logo, cliente_logo_ajuste: c.logo_ajuste,
    data_entrada: new Date(Date.now() - 3 * 86400000).toISOString(), awb: '', ...extra,
  };
}

/** Quadradinho do cliente (a logo, ou a inicial na cor dele) e a cor do cartão: os mesmos do Registrar em sequência. */
const inicial = (c) => TicketUI.inicialCliente(c);
const estiloCartao = (c) => TicketUI.estiloCartaoCliente(c);
const ticketAmostra = (c) => TicketUI.padrao(amostra(c), { clique: false });
/** Pacote de amostra: 3 tickets do cliente, um deles já com o e-mail enviado. */
const pacoteAmostra = (c) => TicketUI.pacote([
  amostra(c, { numero: 1, codigo: '#101', pacote: 'pct-007' }),
  amostra(c, { numero: 2, codigo: '#102', pacote: 'pct-007' }),
  amostra(c, { numero: 3, codigo: '#103', pacote: 'pct-007', status: 'email-enviado', status_titulo: 'E-mail enviado' }),
]);

const CHAVE_VISAO = 'mutility-clientes-visao';
let visao = (() => { try { return localStorage.getItem(CHAVE_VISAO) === 'tabela' ? 'tabela' : 'cards'; } catch { return 'cards'; } })();

const doCliente = (c) => volumes.filter((v) => v.cliente_id === c.id);
const noSetor = (c) => doCliente(c).filter((v) => !Catalogo.saiu(v)).length;
const cnpjDe = (c) => (c.cnpj ? esc(Catalogo.formatarCnpj(c.cnpj)) : '<span class="cli-sem">sem CNPJ</span>');
const lapis = (c) => `<button type="button" class="btn key--icon cli-lapis" data-editar="${c.id}" title="Editar ${esc(c.nome)}" aria-label="Editar ${esc(c.nome)}">${ic('caneta')}</button>`;

function cartao(c, i) {
  const total = doCliente(c).length;
  const setor = noSetor(c);
  return `
    <article class="cli-card" style="${estiloCartao(c)} --i:${i}">
      <span class="cli-faixa" aria-hidden="true"></span>
      <header class="cli-topo">
        ${inicial(c)}
        <div class="cli-nome"><strong title="${esc(c.nome)}">${esc(c.nome)}</strong><span class="tk-mono">${cnpjDe(c)}</span></div>
        ${lapis(c)}
      </header>
      <dl class="cli-numeros">
        <div><dt>No setor</dt><dd>${setor}</dd></div>
        <div><dt>Total</dt><dd>${total}</dd></div>
        <div title="${esc(emailsDe(c).join('\n') || 'Nenhum e-mail cadastrado')}"><dt>E-mails</dt><dd>${emailsDe(c).length}</dd></div>
      </dl>
    </article>`;
}

function tabela(lista) {
  return `
    <div class="tabela-rolagem">
      <table class="tabela-papel cli-tabela">
        <thead><tr><th scope="col">Cliente</th><th scope="col">CNPJ</th><th scope="col">Cor</th><th scope="col">No setor</th><th scope="col">Total</th><th scope="col">E-mails</th><th scope="col"><span class="sr-only">Editar</span></th></tr></thead>
        <tbody>${lista.map((c) => `
          <tr>
            <td><b class="cliente-ponto" style="--cor:${c.cor || '#A39A7C'}"></b> ${TicketUI.logoMini(c)}<b>${esc(c.nome)}</b></td>
            <td class="mono">${cnpjDe(c)}</td>
            <td><span class="cli-cor" style="${estiloCartao(c)}"></span> <span class="mono">${esc([c.cor, Catalogo.estiloCliente(c).includes('gradient') ? c.cor2 : ''].filter(Boolean).join(' + ').toUpperCase())}</span>
              ${c.estilo && c.estilo !== 'lisa' && c.cor2 ? `<small class="cli-estilo-nome">${esc(Catalogo.ESTILOS_FAIXA.find((e) => e.id === c.estilo)?.titulo || '')}</small>` : ''}</td>
            <td>${noSetor(c)}</td>
            <td>${doCliente(c).length}</td>
            <td title="${esc(emailsDe(c).join('\n') || 'Nenhum e-mail cadastrado')}">${emailsDe(c).length}</td>
            <td class="cli-acao">${lapis(c)}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>`;
}

function renderizar() {
  document.querySelectorAll('[data-visao]').forEach((b) => {
    const ativo = b.dataset.visao === visao;
    b.classList.toggle('ativo', ativo);
    b.setAttribute('aria-checked', String(ativo));
  });
  const termo = Busca.normalizar(elBusca.value);
  const lista = clientes.filter((c) => !termo || Busca.normalizar(`${c.nome} ${c.cnpj}`).includes(termo))
    .sort((a, b) => a.nome.localeCompare(b.nome));
  if (!lista.length) {
    elLista.innerHTML = `<p class="cartao-vazio">${clientes.length ? 'Nenhum cliente com esse nome.' : 'Nenhum cliente cadastrado ainda.'}</p>`;
    return;
  }
  elLista.innerHTML = visao === 'tabela' ? tabela(lista) : `<div class="cli-grade">${lista.map(cartao).join('')}</div>`;
}

document.querySelectorAll('[data-visao]').forEach((b) => b.addEventListener('click', () => {
  visao = b.dataset.visao;
  try { localStorage.setItem(CHAVE_VISAO, visao); } catch { /* só lembra a escolha */ }
  renderizar();
}));

// ---------- Pop-up: criar e editar ----------
function abrirModal(c = null) {
  editando = c ? c.id : null;
  const dados = c || { nome: '', cnpj: '', cor: Catalogo.cores[clientes.length % Catalogo.cores.length] };
  document.getElementById('tituloModalCliente').innerHTML = c ? `${ic('caneta')} Editar cliente` : `${ic('mais')} Novo cliente`;
  elForm.elements.nome.value = dados.nome;
  elForm.elements.cnpj.value = dados.cnpj ? Catalogo.formatarCnpj(dados.cnpj) : '';
  elForm.elements.cor.value = dados.cor || '#6E9BC4';
  campoCliente.definir(c ? emailsDe(c) : []);
  paleta('coresCliente', 'cor', dados.cor);
  // segunda cor: a que veio salva, ou uma da paleta diferente da primeira
  const cor2 = dados.cor2 || Catalogo.cores.find((x) => x.toLowerCase() !== (dados.cor || '').toLowerCase() && Catalogo.tintaPara(x) !== Catalogo.tintaPara(dados.cor || '#6E9BC4')) || '#E3C567';
  elForm.elements.cor2.value = cor2;
  paleta('cores2Cliente', 'cor2', dados.cor2 ? cor2 : '');
  escolherEstilo(dados.cor2 && dados.estilo ? dados.estilo : 'lisa');
  definirLogo(dados.logo || '');
  definirAjuste(dados.logo_ajuste);
  const qtd = c ? volumes.filter((v) => v.cliente_id === c.id).length : 0;
  document.getElementById('infoCliente').textContent = c ? `${qtd} volume${qtd === 1 ? '' : 's'} com este cliente` : '';
  document.getElementById('removerCliente').hidden = !c;
  document.getElementById('salvarCliente').innerHTML = `${ic('check')} ${c ? 'Salvar alterações' : 'Cadastrar'}`;
  elErro.hidden = true;
  atualizarAmostra();
  elModal.showModal();
  setTimeout(() => elForm.elements.nome.focus(), 30);
}

/** Quadradinhos de cor da paleta (campo = 'cor' ou 'cor2'). */
function paleta(idCaixa, campo, atual) {
  document.getElementById(idCaixa).innerHTML = Catalogo.cores.map((cor) =>
    `<button type="button" data-cor="${cor}" data-campo="${campo}" style="background:${cor}" class="${cor.toLowerCase() === (atual || '').toLowerCase() ? 'ativo' : ''}" aria-label="Cor ${cor}"></button>`).join('');
}

/** Lisa · Degradê · Listrada: teclas iguais às de Tickets | Tabela, cada uma com a amostra da faixa. */
function escolherEstilo(estilo) {
  elForm.elements.estilo.value = estilo;
  const visual = (id) => Catalogo.estiloCliente({ cor: elForm.elements.cor.value, cor2: elForm.elements.cor2.value, estilo: id });
  document.getElementById('estilosCliente').innerHTML = Catalogo.ESTILOS_FAIXA.map((e) => `
    <button type="button" class="btn btn-sm ${e.id === estilo ? 'ativo' : ''}" data-estilo="${e.id}" role="radio" aria-checked="${e.id === estilo}">
      <span class="cli-estilo-amostra" style="${visual(e.id)}" aria-hidden="true"></span> ${e.titulo}</button>`).join('');
  document.getElementById('campoCor2').hidden = estilo === 'lisa';
}

// ---------- Logo: a imagem é reduzida aqui (no máximo 160 px) e vai junto com o cliente ----------
function definirLogo(logo) {
  elForm.elements.logo.value = logo;
  const previa = document.getElementById('previaLogo');
  previa.innerHTML = logo ? `<img src="${Catalogo.logoOk(logo)}" alt="" />` : ic('predio');
  previa.classList.toggle('vazia', !logo);
  document.getElementById('tirarLogo').hidden = !logo;
  document.getElementById('campoAjusteLogo').hidden = !logo;
  document.getElementById('rotuloLogo').textContent = logo ? 'Trocar imagem' : 'Escolher imagem';
}

// ---------- Ajuste da logo no ticket: tamanho, rotação e posição (a prévia acompanha) ----------
const AJUSTES_LOGO = [
  { k: 'tam', rot: 'Tamanho', un: '%' },
  { k: 'rot', rot: 'Rotação', un: '°' },
  { k: 'x', rot: 'Horizontal', un: ' px' },
  { k: 'y', rot: 'Vertical', un: ' px' },
];
function definirAjuste(ajuste) {
  const a = Catalogo.ajusteLogo(ajuste);
  document.getElementById('ajustesLogo').innerHTML = AJUSTES_LOGO.map(({ k, rot, un }) => {
    const [min, max] = Catalogo.LOGO_AJUSTE[k];
    return `<label class="cli-ajuste">${rot}
      <input type="range" name="logo_${k}" min="${min}" max="${max}" step="1" value="${a[k]}" data-un="${un}" />
      <output for="logo_${k}">${a[k]}${un}</output></label>`;
  }).join('');
}
const lerAjuste = () => Catalogo.ajusteLogo(Object.fromEntries(AJUSTES_LOGO.map(({ k }) => [k, elForm.elements[`logo_${k}`]?.value])));
document.getElementById('zerarAjusteLogo').addEventListener('click', () => { definirAjuste(null); atualizarAmostra(); });

async function reduzirLogo(arquivo) {
  if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(arquivo.type)) throw new Error('Escolha uma imagem PNG, JPG, WEBP ou SVG.');
  if (arquivo.size > 8 * 1024 * 1024) throw new Error('Essa imagem é muito grande (máximo 8 MB).');
  const url = URL.createObjectURL(arquivo);
  try {
    const img = await new Promise((ok, falhou) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => falhou(new Error('Não consegui abrir essa imagem.'));
      i.src = url;
    });
    for (const lado of [160, 112, 80]) {
      const w0 = img.naturalWidth || lado;
      const h0 = img.naturalHeight || lado;
      const k = Math.min(1, lado / Math.max(w0, h0));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(w0 * k));
      canvas.height = Math.max(1, Math.round(h0 * k));
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      let dados = canvas.toDataURL('image/webp', 0.88);
      if (!dados.startsWith('data:image/webp')) dados = canvas.toDataURL('image/png');   // navegador sem WEBP
      if (dados.length <= 100000) return dados;
    }
    throw new Error('A logo ficou grande demais. Tente uma imagem mais simples.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

document.getElementById('arquivoLogo').addEventListener('change', async (e) => {
  const arquivo = e.target.files?.[0];
  e.target.value = '';
  if (!arquivo) return;
  try {
    definirLogo(await reduzirLogo(arquivo));
    elErro.hidden = true;
    atualizarAmostra();
  } catch (erro) {
    elErro.textContent = erro.message;
    elErro.hidden = false;
  }
});
document.getElementById('tirarLogo').addEventListener('click', () => { definirLogo(''); atualizarAmostra(); });

const visualDoForm = () => ({
  nome: elForm.elements.nome.value.trim(), cor: elForm.elements.cor.value,
  cor2: elForm.elements.estilo.value === 'lisa' ? '' : elForm.elements.cor2.value,
  estilo: elForm.elements.estilo.value, logo: elForm.elements.logo.value, logo_ajuste: lerAjuste(),
});

function atualizarAmostra() {
  const ul = document.getElementById('amostraCliente');
  const visual = visualDoForm();
  ul.innerHTML = ticketAmostra(visual);
  document.getElementById('amostraPacote').innerHTML = pacoteAmostra(visual);
  TicketUI.alinharPicotes(ul.closest('.cliente-previa'));
  // as amostrinhas nas teclas de estilo acompanham as cores escolhidas
  document.querySelectorAll('#estilosCliente [data-estilo]').forEach((b) => {
    b.querySelector('.cli-estilo-amostra')?.setAttribute('style', Catalogo.estiloCliente({ cor: elForm.elements.cor.value, cor2: elForm.elements.cor2.value, estilo: b.dataset.estilo }));
  });
}

elForm.addEventListener('input', (e) => {
  if (e.target.name === 'cor') document.querySelectorAll('#coresCliente [data-cor]').forEach((b) => b.classList.remove('ativo'));
  if (e.target.name === 'cor2') document.querySelectorAll('#cores2Cliente [data-cor]').forEach((b) => b.classList.remove('ativo'));
  if (e.target.name === 'cnpj') {
    const d = Catalogo.somenteDigitos(e.target.value).slice(0, 14);
    if (d.length === 14) e.target.value = Catalogo.formatarCnpj(d);
  }
  if (e.target.type === 'range') e.target.nextElementSibling.textContent = `${e.target.value}${e.target.dataset.un || ''}`;
  if (e.target.type !== 'file') atualizarAmostra();
});
elForm.addEventListener('click', (e) => {
  const botaoEstilo = e.target.closest('[data-estilo]');
  if (botaoEstilo) { escolherEstilo(botaoEstilo.dataset.estilo); atualizarAmostra(); return; }
  const botaoCor = e.target.closest('[data-cor]');
  if (!botaoCor) return;
  const campo = botaoCor.dataset.campo || 'cor';
  elForm.elements[campo].value = botaoCor.dataset.cor;
  botaoCor.parentElement.querySelectorAll('[data-cor]').forEach((b) => b.classList.toggle('ativo', b === botaoCor));
  atualizarAmostra();
});

elForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (e.submitter?.value === 'cancelar') { elModal.close(); return; }
  const dados = Object.fromEntries(new FormData(elForm));
  const emails = campoCliente.ler();
  if (!emails) { elErro.textContent = ERRO_EMAIL; elErro.hidden = false; elErro.scrollIntoView({ block: 'nearest' }); return; }
  const { ok, dados: resposta } = await API.salvarCliente({ ...(editando ? { id: editando } : {}), ...dados, emails });
  if (!ok) { elErro.textContent = resposta.erro; elErro.hidden = false; return; }
  elModal.close();
  Efeitos.toast(`Cliente <strong>${esc(resposta.nome)}</strong> ${editando ? 'salvo' : 'cadastrado'}.`, { icone: ic('check'), tipo: 'sucesso' });
  carregar();
});

document.getElementById('removerCliente').addEventListener('click', async () => {
  const c = clientes.find((x) => x.id === editando);
  if (!c || !confirm(`Remover o cliente "${c.nome}"? Os volumes dele continuam com o nome no histórico, mas perdem a cor.`)) return;
  const { ok, dados } = await API.removerCliente(c.id);
  if (!ok) { elErro.textContent = dados.erro; elErro.hidden = false; return; }
  elModal.close();
  Efeitos.toast(`Cliente <strong>${esc(c.nome)}</strong> removido.`, { icone: ic('x') });
  carregar();
});

elLista.addEventListener('click', (e) => {
  const b = e.target.closest('[data-editar]');
  if (b) abrirModal(clientes.find((c) => c.id === Number(b.dataset.editar)));
});
document.getElementById('novoCliente').addEventListener('click', () => abrirModal());
elBusca.addEventListener('input', renderizar);

async function carregar() {
  const [rc, rv, re] = await Promise.all([API.clientes(), API.volumes(), API.emailsCadastro()]);
  if (!rc.ok) {
    if (rc.status === 401) Sessao.sair('expirou');
    else mostrarOffline(elOffline);
    return;
  }
  clientes = rc.dados;
  volumes = rv.ok ? rv.dados : [];
  if (re.ok) cadastro = re.dados;
  renderizar();
}

if (usuario) {
  Sessao.montarMenu(usuario);
  carregar();
}
