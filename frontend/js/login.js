/* =========================================================
   login.js — entrada por perfil (Colaborador | Suporte | Administrador)
   Depois do login, a pessoa escolhe a BASE da empresa em que trabalha.
   As contas ficam no banco local (js/api.js).
   O formulário é um crachá (a cor muda com o cargo) e, ao lado,
   a salinha do Helpy: ele só muda de cara, sem mensagens.
   ========================================================= */

const elForm = document.getElementById('formLogin');
const elEmail = document.getElementById('email');
const elSenha = document.getElementById('senha');
const elLembrar = document.getElementById('lembrar');
const elAviso = document.getElementById('aviso');
const elBotao = document.getElementById('botaoEntrar');
const elCracha = document.getElementById('loginCracha');
const elCargo = document.getElementById('faixaCargo');

const CARGOS = Sessao.ROTULOS;
const params = new URLSearchParams(location.search);
const perfilEscolhido = () => document.querySelector('input[name="perfil"]:checked').value;

// ---------- Salinha do Helpy (carinho sem mensagem; o cabide troca a roupa) ----------
if (window.Vitrine) {
  document.querySelectorAll('[data-salinha]').forEach((el) => Vitrine.salinha(el, { humor: el.dataset.salinha, filtro: false }));
  Vitrine.ligarCarinho();
  Vitrine.ligarEscalas();
}
const HUMORES = window.Helpy?.HUMORES || [];
/** O Helpy só muda a expressão. */
function helpyCara(humor) {
  const av = document.querySelector('.login-lado .helpy-avatar');
  if (!av || av.classList.contains('carinho')) return;
  av.classList.remove(...HUMORES);
  av.classList.add(humor);
}

function escolherPerfil(perfil) {
  const radio = document.querySelector(`input[name="perfil"][value="${perfil}"]`);
  if (radio) radio.checked = true;
  const p = perfilEscolhido();
  elCargo.textContent = CARGOS[p];
  ['usuario', 'suporte', 'admin'].forEach((c) => elCracha.classList.toggle(`p-${c}`, p === c));
}

function mostrarAviso(texto) {
  elAviso.textContent = texto;
  elAviso.className = 'aviso aviso-erro';
  elAviso.hidden = false;
}

/** Só aceita voltar para páginas internas conhecidas (evita redirecionamento aberto). */
function destinoDepoisDoLogin(usuario) {
  // as páginas que o crachá vê (Crachás › Páginas que vê); o administrador vê todas
  const permitidas = [Sessao.INICIO, 'lembretes.html', ...(Sessao.paginas(usuario) || [])];
  if (!Sessao.paginas(usuario)) permitidas.push(...[...Sessao.PAGINAS.map((p) => p.href), 'clientes.html', 'criar-conta.html', 'localizar.html', 'console.html', 'auditoria.html', 'estatisticas.html']);
  const volta = params.get('volta');
  return volta && permitidas.includes(volta) ? volta : Sessao.destino(usuario);
}

// ---------- Depois do login: a BASE em que a pessoa trabalha ----------
const elPassoBase = document.getElementById('passoBase');
const ICONE_PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.6"/></svg>';
function mostrarBases(usuario) {
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  escolherPerfil(usuario.perfil);
  elForm.hidden = true;
  elPassoBase.hidden = false;
  document.getElementById('faixaTitulo').textContent = 'Base';
  document.getElementById('baseOla').innerHTML = `Oi, <strong>${esc(Helpy.apelido ? Helpy.apelido(usuario.nome) : usuario.nome)}</strong>! 👋`;
  document.getElementById('listaBases').innerHTML = Sessao.BASES.map((b) => `
    <button type="button" class="base-cartao" role="listitem" data-base="${b.id}" aria-label="Entrar na base ${esc(b.titulo)}">
      <span class="base-pino">${ICONE_PIN}</span>
      <span class="base-sigla">${esc(b.sigla)}</span>
      <span class="base-nome"><strong>${esc(b.nome)}</strong><small>Base ${esc(b.sigla)} · ${esc(b.uf)}</small></span>
      <span class="base-entrar" aria-hidden="true">Entrar →</span>
    </button>`).join('');
  helpyCara('acenando');
  elPassoBase.querySelector('.base-cartao')?.focus();
}
elPassoBase.addEventListener('click', (e) => {
  const cartao = e.target.closest('[data-base]');
  if (!cartao) return;
  const usuario = Sessao.usuario();
  if (!usuario || !Sessao.escolherBase(cartao.dataset.base)) return;
  cartao.classList.add('escolhida');
  helpyCara('comemorando');
  setTimeout(() => { location.href = destinoDepoisDoLogin(usuario); }, 380);
});
document.getElementById('baseTrocar').addEventListener('click', () => Sessao.sair());

// Já logado (no app e no banco online)? Vai direto para a mesa (ou escolhe a base, se ainda não escolheu).
const atual = Sessao.usuario();
(async () => {
  if (!atual) return;
  if (window.Nuvem?.configurado) {
    await Nuvem.pronto;   // o Nuvem lê o login guardado
    if (!Nuvem.ligado()) { Sessao.limpar(); return; }
  }
  if (!Sessao.base()) { mostrarBases(atual); return; }
  // crachá sem nenhuma página liberada: sai (senão o login e a página ficariam se mandando um para o outro)
  if (/^login\.html/.test(Sessao.destino(atual))) { Sessao.limpar(); mostrarAviso('Este crachá ainda não tem nenhuma página liberada. Fale com o administrador.'); return; }
  location.replace(Sessao.destino(atual));
})();

document.querySelectorAll('input[name="perfil"]').forEach((radio) => {
  radio.addEventListener('change', () => { escolherPerfil(radio.value); helpyCara(radio.value === 'admin' ? 'piscando' : 'feliz'); });
});
escolherPerfil(['admin', 'suporte'].includes(params.get('perfil')) ? params.get('perfil') : 'usuario');

if (params.get('motivo') === 'expirou') mostrarAviso('Sua sessão terminou. Entre novamente para continuar.');
if (params.get('motivo') === 'conectar') mostrarAviso('O M-Utility agora usa o banco online. Entre de novo (com o seu e-mail) para conectar este computador.');

/**
 * Banco online: o Supabase confere o e-mail e a senha; depois o app sincroniza e abre a sessão.
 * Sem internet, entra com a senha guardada neste computador (a do último login online).
 */
async function entrarComNuvem(entrada, senha) {
  let email = entrada;
  if (!entrada.includes('@')) {
    const r = await API.emailDoUsuario(entrada);
    email = r.dados?.email || '';
    if (!email) return { ok: false, dados: { erro: 'Use o seu e-mail para entrar (o nome de usuário só funciona depois do primeiro login neste computador).' } };
  }
  const n = await Nuvem.entrar(email, senha);
  if (n.erro === 'senha') return { ok: false, dados: { erro: 'Usuário ou senha incorretos.' } };
  if (n.erro === 'offline') return API.login(email, senha);   // sem internet: a senha deste computador
  // nada de termo técnico para quem está entrando: o detalhe fica só no console
  if (n.erro === 'sem-acesso') return { ok: false, dados: { erro: 'Seu acesso ao M-Utility ainda não foi liberado. Peça ao administrador para liberar o seu login.' } };
  if (n.erro) { console.warn('Login online recusado:', n.erro); return { ok: false, dados: { erro: 'Não consegui entrar agora. Confira o e-mail e a senha e tente de novo em instantes.' } }; }
  elBotao.textContent = 'Sincronizando…';
  await Nuvem.sincronizar();
  return API.loginConfiado(email, senha);
}

// O Helpy fecha um olho enquanto a senha é digitada
elEmail.addEventListener('focus', () => helpyCara('pensando'));
elSenha.addEventListener('focus', () => helpyCara('piscando'));
elSenha.addEventListener('blur', () => helpyCara('feliz'));

document.querySelectorAll('.ver-senha').forEach((botao) => {
  botao.addEventListener('click', () => {
    const campo = document.getElementById(botao.dataset.alvo);
    const mostrando = campo.type === 'text';
    campo.type = mostrando ? 'password' : 'text';
    botao.textContent = mostrando ? 'Mostrar' : 'Ocultar';
    botao.setAttribute('aria-label', mostrando ? 'Mostrar senha' : 'Ocultar senha');
  });
});

elForm.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  elAviso.hidden = true;
  const email = elEmail.value.trim();
  const senha = elSenha.value;
  if (!email || !senha) {
    mostrarAviso('Informe o usuário (ou e-mail) e a senha.');
    helpyCara('pensando');
    return;
  }

  elBotao.disabled = true;
  elBotao.textContent = 'Entrando…';
  try {
    const { ok, dados } = window.Nuvem?.configurado ? await entrarComNuvem(email, senha) : await API.login(email, senha);
    if (!ok) {
      mostrarAviso(dados.erro || 'Não foi possível entrar.');
      helpyCara('triste');
      return;
    }
    if (dados.usuario.perfil !== perfilEscolhido()) {
      const cargo = CARGOS[dados.usuario.perfil] || 'Colaborador';
      mostrarAviso(`Esta é uma conta de ${cargo.toLowerCase()}. Selecione “${cargo}” para entrar.`);
      helpyCara('desconfiado');
      return;
    }
    helpyCara('comemorando');
    Sessao.salvar(dados, elLembrar.checked);
    mostrarBases(dados.usuario);   // agora escolhe a base (ETR - Extrema MG…)
  } finally {
    elBotao.disabled = false;
    elBotao.textContent = 'Entrar';
  }
});
