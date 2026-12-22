/* =========================================================
   contas.js — Crachás (administrador)
   Abas Geral / Usuários / Administradores. Cada crachá tem a
   cor do cargo e uma engrenagem que abre o PAINEL do crachá (tela inteira):
   dados, acesso, cargo, suspender, o Desafio da Água e a auditoria dele.
   Emitir crachá: o crachá é "impresso" na prévia e voa para a lista.
   Tudo fica no Registro de Auditoria.
   ========================================================= */

const usuario = Sessao.exigir(['admin']);

const elForm = document.getElementById('formConta');
const elNome = document.getElementById('nome');
const elEmail = document.getElementById('email');
const elSenha = document.getElementById('senha');
const elAviso = document.getElementById('aviso');
const elBotao = document.getElementById('botaoCriar');
const elDica = document.getElementById('perfilDica');
const elLista = document.getElementById('listaContas');
const elPrevia = document.getElementById('previaCracha');
const elOffline = document.getElementById('avisoOffline');
const elCredencial = document.getElementById('credencial');
const modalPoder = document.getElementById('modalPoder');
const modalEmissor = document.getElementById('modalEmissor');
const modalEditar = document.getElementById('modalEditar');

const esc = (texto) => escaparHtml(String(texto ?? ''));
const ROTULOS = Sessao.ROTULOS;   // Colaborador · Suporte · Administrador
const DICAS = {
  usuario: 'Insere volumes, troca status, registra AWB e saída no Controle NC.',
  suporte: 'Confere os pendentes só dos clientes do crachá (Mesa, Histórico e Estatísticas). Não insere nem exclui.',
  admin: 'Tudo do colaborador, mais estatísticas, crachás, clientes, console e auditoria.',
};
const ICONES_CARGO = { usuario: 'usuario', suporte: 'fone', admin: 'coroa' };
const ORDEM_CARGO = { admin: 0, usuario: 1, suporte: 2 };

let contas = [];
let filtro = 'geral';
let soSuspensos = false;
let idDestacado = null;
let contaEmEdicao = null;
let assinatura = '';

const perfilEscolhido = () => document.querySelector('input[name="perfil"]:checked').value;

function gerarSenha() {
  const letras = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
  return Array.from(crypto.getRandomValues(new Uint32Array(10)), (n) => letras[n % letras.length]).join('');
}

function mostrarAviso(texto) {
  elAviso.textContent = texto;
  elAviso.hidden = false;
}

// ---------- Crachá ----------
function crachaHtml(conta, { previa = false, grande = false } = {}) {
  const suspenso = conta.ativo === false;
  const eu = conta.id === usuario.id;
  // o próprio crachá também tem engrenagem (sem trocar de cargo nem suspender), com o selo "você" ao lado
  const engrenagem = previa || grande ? '' : `${eu ? '<span class="cracha-voce com-config"><i class="ic ic-coroa" aria-hidden="true"></i> você</span>' : ''}<button type="button" class="cracha-config" data-menu="${conta.id}" aria-haspopup="dialog"
         aria-label="Configurações do crachá de ${esc(conta.nome)}" title="Configurações">
         <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
       </button>`;
  return `
    <li class="cracha-item" data-id="${conta.id ?? ''}">
      <span class="cordao" aria-hidden="true"></span>
      <article class="cracha p-${conta.perfil} ${suspenso ? 'suspenso' : ''} ${conta.id === idDestacado ? 'emitido' : ''}">
        <span class="cracha-faixa"></span>
        ${engrenagem}
        <span class="cracha-foto" aria-hidden="true">${Avatar.conteudo(conta)}</span>
        <span class="cracha-nome">${esc(conta.nome || 'Nome da pessoa')}</span>
        <span class="cracha-cargo">${ROTULOS[conta.perfil]}</span>
        <span class="cracha-email">${esc(conta.email || 'email@mutility.com.br')}</span>
        <span class="cracha-senha" aria-label="Senha oculta">Senha <b>••••••••</b></span>
        <span class="cracha-id">ID ${String(conta.id ?? 0).padStart(4, '0')} · ${previa ? 'Setor NC' : rotuloAcesso(conta)}</span>
        <span class="codigo-barras" aria-hidden="true"></span>
        ${suspenso ? '<span class="cracha-suspenso">SUSPENSO</span>' : ''}
      </article>
    </li>`;
}

/** Pé do crachá: o que ele vê (uma página só = o nome dela) e quantos clientes, se tiver limite. */
function rotuloAcesso(conta) {
  if (conta.perfil === 'admin') return 'Setor NC';
  const pags = Sessao.paginas(conta) || [];
  const nomes = pags.map((h) => Sessao.PAGINAS.find((p) => p.href === h)?.rotulo).filter(Boolean);
  const onde = nomes.length === 1 ? nomes[0] : pags.some((h) => Sessao.PAGINAS.find((p) => p.href === h)?.funcao === 'nc') ? 'Setor NC' : `${nomes.length} páginas`;
  const n = Array.isArray(conta.clientes) ? conta.clientes.length : null;
  return n === null ? onde : `${onde} · ${n} cliente${n === 1 ? '' : 's'}`;
}

function renderizarPrevia() {
  elPrevia.innerHTML = `<ul class="crachas" style="grid-template-columns:1fr">${crachaHtml({
    id: null, nome: elNome.value.trim(), email: elEmail.value.trim(), perfil: perfilEscolhido(), ativo: true,
  }, { previa: true })}</ul>`;
}

// ---------- Painel do crachá (tela inteira, abre na engrenagem) ----------
// Tudo daquele crachá num lugar só: o crachá grande e o Helpy dele, dados, acesso,
// o Desafio da Água (ligar/desligar, dar ou tirar XP e MC, zerar) e a auditoria do que ele fez.
const elPainel = document.getElementById('painelCracha');
let painelDe = null;
let auditoriaPainel = null;   // null = carregando · [] = nada
let auditoriaVisao = 'fez';   // 'fez' = o que ele fez · 'nele' = o que fizeram no crachá dele
let quantiaAgua = 50;

/** As medalhas do mês do Desafio da Água (as mesmas do js/agua.js): nome e o XP onde começa. */
const MEDALHAS_AGUA = [['Sem medalha', 0], ['Copinho', 200], ['Caneca', 600], ['Garrafinha', 1200], ['Jarra', 2000], ['Galão', 2800], ['Cachoeira', 3600], ['Oceano', 4500]];
const nivelAgua = (xp) => Math.floor(Math.sqrt(Math.max(0, xp) / 40)) + 1;
const mesAgua = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`; };
const numBr = (n) => Math.round(Number(n) || 0).toLocaleString('pt-BR');
const quando = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }); };

function abrirPainel(id) {
  const conta = contas.find((c) => c.id === Number(id));
  if (!conta) return;
  painelDe = conta.id;
  auditoriaPainel = null;
  auditoriaVisao = 'fez';
  desenharPainel();
  elPainel.hidden = false;
  document.body.classList.add('com-painel-cracha');
  elPainel.scrollTop = 0;
  elPainel.querySelector('[data-pc="fechar"]')?.focus();
  carregarAuditoriaPainel();
}
function fecharPainel() {
  if (elPainel.hidden) return;
  elPainel.hidden = true;
  document.body.classList.remove('com-painel-cracha');
  const id = painelDe;
  painelDe = null;
  elLista.querySelector(`[data-menu="${id}"]`)?.focus();
}
async function carregarAuditoriaPainel() {
  const { ok, dados } = await API.auditoria();
  auditoriaPainel = ok && Array.isArray(dados) ? dados : [];
  if (painelDe !== null) desenharAuditoriaPainel();
}

/** O estado do Desafio da Água daquele crachá (o que o jogo dele mandou + os ajustes que ainda não chegaram). */
function aguaDoCracha(conta) {
  const a = conta.agua || {};
  const adm = conta.aguaAdmin || {};
  const feitos = new Set(Array.isArray(a.feitos) ? a.feitos : []);
  const pendentes = (Array.isArray(adm.ajustes) ? adm.ajustes : []).filter((x) => x && !feitos.has(x.id));
  const doMes = a.semana === mesAgua();
  const xpMes = doMes ? Number(a.xp) || 0 : 0;
  const total = a.total === undefined ? null : Number(a.total) || 0;
  let m = 0; MEDALHAS_AGUA.forEach(([, de], i) => { if (xpMes >= de) m = i; });
  const indisponivel = conta.perfil === 'suporte';
  return {
    jogou: !!conta.agua, saldo: Math.max(0, (Number(a.estrelas) || 0) - (Number(a.gastos) || 0)), gastas: Number(a.gastos) || 0,
    total, nivel: total === null ? null : nivelAgua(total), xpMes, medalha: MEDALHAS_AGUA[m][0], garrafas: Array.isArray(a.garrafas) ? a.garrafas.length : 0,
    em: a.em || '', pendentes, indisponivel,
    desligado: !indisponivel && Helpy.aguaDesligada(conta), escolha: typeof adm.bloqueado === 'boolean' ? adm.bloqueado : null,
  };
}

/** Os recursos do crachá (Sessao.RECURSOS): os textos do painel e da confirmação. */
const TEXTO_RECURSO = {
  ambiente: { ic: 'controle', desc: 'Jogos, chat e escritório.', on: 'Ligado', off: 'Desligado', nome: 'o Ambiente Virtual',
    ligar: (n) => `${n} volta a ter o Ambiente Virtual.`, desligar: (n) => `${n} fica sem o Ambiente Virtual.` },
  conversa: { ic: 'chat', desc: 'Desligada, o Helpy só ajuda no módulo.', on: 'Ligada', off: 'Desligada', nome: 'a conversa do Helpy',
    ligar: (n) => `O Helpy de ${n} volta a conversar.`, desligar: (n) => `O Helpy de ${n} só fala para ajudar no módulo.` },
};

function desenharPainel() {
  const conta = contas.find((c) => c.id === painelDe);
  if (!conta) { fecharPainel(); return; }
  const eu = conta.id === usuario.id;
  const suspenso = conta.ativo === false;
  const h = conta.helpy || {};
  const skin = Helpy.SKINS.some((s) => s.id === h.visual?.skin) ? h.visual.skin : 'padrao';
  const avatar = Helpy.avatar('pc-helpy-av', { genero: h.genero === 'f' ? 'f' : 'm', cor: h.cor || '', skin, modelo: Helpy.visualValido(h.visual || {}) });
  const ag = aguaDoCracha(conta);
  const pags = Sessao.paginas(conta);
  const nomePag = (href) => Sessao.PAGINAS.find((p) => p.href === href)?.rotulo || href;
  const chips = (lista, vazio) => (lista.length ? lista.map((t) => `<span class="pc-chip">${t}</span>`).join('') : `<span class="pc-vazio">${vazio}</span>`);
  const modulos = Navegacao.modulos(conta).map((g) => `<div class="pc-modulo"><small>${esc(g.titulo)}</small><div class="pc-chips">${g.itens.map((i) => `<span class="pc-chip">${ic(i.ic || 'janela')} ${esc(i.rotulo)}</span>`).join('')}</div></div>`).join('');
  const clientesTxt = conta.perfil === 'admin' ? 'Todos (administrador)'
    : Array.isArray(conta.clientes) ? `${conta.clientes.length} cliente${conta.clientes.length === 1 ? '' : 's'} marcado${conta.clientes.length === 1 ? '' : 's'}` : 'Todos os clientes';
  const pend = ag.pendentes.map((x) => [x.reset === 'tudo' ? 'zerar tudo' : x.reset === 'xp' ? 'zerar XP' : x.reset === 'moedas' ? 'zerar MC' : '',
    x.xp ? `${x.xp > 0 ? '+' : '−'}${numBr(Math.abs(x.xp))} XP` : '', x.mc ? `${x.mc > 0 ? '+' : '−'}${numBr(Math.abs(x.mc))} MC` : ''].filter(Boolean).join(' · ')).filter(Boolean);

  const acao = (a, icone, rotulo, cls = '', extra = '') => `<button type="button" class="btn btn-sm pc-acao ${cls}" data-pc="${a}" ${extra}>${ic(icone)} <span>${rotulo}</span></button>`;
  const linha = (rot, desc, conteudo, botao = '', cls = '') => `
          <div class="pc-linha ${cls}">
            <div class="pc-rot"><b>${rot}</b>${desc ? `<small>${desc}</small>` : ''}</div>
            <div class="pc-val">${conteudo}</div>
            <div class="pc-col-acao">${botao}</div>
          </div>`;
  const cab = (icone, titulo, desc, direita = '') => `
          <header class="pc-card-cab">
            <span class="pc-card-ico">${ic(icone)}</span>
            <div><h3>${titulo}</h3>${desc ? `<p>${desc}</p>` : ''}</div>
            ${direita ? `<div class="pc-card-dir">${direita}</div>` : ''}
          </header>`;
  const kpi = (icone, rot, valor, cls = '') => `<div class="pc-kpi ${cls}"><span class="pc-kpi-ico">${icone}</span><div><small>${rot}</small><b>${valor}</b></div></div>`;
  const nPags = conta.perfil === 'admin' ? 'Todas' : String((pags || []).length);
  const nCli = conta.perfil === 'admin' || !Array.isArray(conta.clientes) ? 'Todos' : String(conta.clientes.length);
  const aguaKpi = ag.indisponivel ? 'Sem o jogo' : ag.desligado ? 'Desligado' : ag.nivel === null ? 'Ligado' : `Nível ${ag.nivel}`;

  elPainel.innerHTML = `
    <header class="pc-barra">
      <button type="button" class="btn" data-pc="fechar">${ic('x')} Voltar</button>
      <div class="pc-titulo">
        <small>Painel de controle · Crachás</small>
        <h2>${esc(conta.nome)}</h2>
      </div>
      <span class="pc-selo ${suspenso ? 'perigo' : 'ok'}">${suspenso ? 'Suspenso' : 'Ativo'}</span>
      <span class="pc-barra-id">ID ${String(conta.id).padStart(4, '0')}</span>
    </header>

    <div class="pc-resumo">
      ${kpi(ic(ICONES_CARGO[conta.perfil]), 'Cargo', ROTULOS[conta.perfil])}
      ${kpi(ic(suspenso ? 'bloqueio' : 'cadeado-aberto'), 'Acesso', suspenso ? 'Suspenso' : 'Liberado', suspenso ? 'perigo' : 'ok')}
      ${kpi(ic('janela'), 'Páginas', nPags)}
      ${kpi(ic('predio'), 'Clientes', nCli)}
      ${kpi(ic('gota'), 'Desafio da Água', aguaKpi, ag.desligado ? 'perigo' : '')}
      ${kpi(Helpy.iconePontos('pc-moeda'), `Saldo ${Helpy.MOEDA}`, ag.indisponivel ? '—' : numBr(ag.saldo), 'moeda')}
    </div>

    <div class="pc-grade">
      <aside class="pc-lado">
        <div class="pc-vitrine">
          <ul class="crachas pc-cracha">${crachaHtml(conta, { grande: true })}</ul>
        </div>
        <section class="pc-card pc-helpy">
          <div class="pc-helpy-palco">${avatar}</div>
          <div><small>Helpy BOT</small><b>${esc(h.nome || 'Helpy BOT')}</b>
            <span>${h.genero === 'f' ? 'Menina' : 'Menino'} · ${esc(Helpy.SKINS.find((s) => s.id === skin)?.nome || 'Clássico')}${h.cor ? ` · cor ${esc(h.cor)}` : ''}</span></div>
        </section>
      </aside>

      <div class="pc-cards">
        <section class="pc-card">
          ${cab('usuario', 'Identificação', 'Os dados que aparecem no crachá e no login.',
            `${acao('editar', 'caneta', 'Editar dados')}${acao('senha', 'chave', 'Nova senha')}`)}
          <dl class="pc-dados">
            <div><dt>Nome</dt><dd>${esc(conta.nome)}</dd></div>
            <div><dt>E-mail</dt><dd>${esc(conta.email)}</dd></div>
            <div><dt>Senha</dt><dd class="pc-senha">••••••••••</dd></div>
            <div><dt>Criado em</dt><dd>${conta.criado_em ? new Date(conta.criado_em).toLocaleDateString('pt-BR') : '—'}</dd></div>
          </dl>
        </section>

        <section class="pc-card">
          ${cab('cadeado', 'Permissões', 'O cargo e tudo o que esta pessoa enxerga no M-Utility.')}
          ${linha('Cargo', eu ? 'Você não pode trocar o seu próprio cargo.' : 'Define o nível de acesso.',
            `<div class="pc-cargos" role="group" aria-label="Cargo">${['usuario', 'suporte', 'admin'].map((p) => `<button type="button" class="btn btn-sm ${conta.perfil === p ? 'btn-primary ativo' : ''}" data-pc="${conta.perfil === p ? '' : `cargo-${p}`}" ${eu && conta.perfil !== p ? 'disabled' : ''} aria-pressed="${conta.perfil === p}">${ic(ICONES_CARGO[p])} ${ROTULOS[p]}</button>`).join('')}</div>`)}
          ${conta.perfil !== 'admin' ? `
          ${linha('Páginas', 'Telas liberadas no menu.', `<div class="pc-chips">${chips((pags || []).map((p) => esc(nomePag(p))), 'Nenhuma')}</div>`, acao('paginas', 'janela', 'Alterar'))}
          ${linha('Clientes', 'Tickets que aparecem para ela.', `<div class="pc-chips"><span class="pc-chip">${clientesTxt}</span></div>`, acao('clientes', 'predio', 'Alterar'))}` : ''}
          ${linha('Módulos', 'Calculado a partir das páginas.', `<div class="pc-modulos">${modulos || '<span class="pc-vazio">Nenhum</span>'}</div>`, '', 'pc-linha-topo')}
          ${conta.perfil !== 'suporte' ? linha('ICS', 'Usuário e senha do aplicativo de trabalho.', '<span class="pc-vazio">Usuário e senha ficam ocultos aqui</span>', acao('ics', 'chave', 'Editar ICS')) : ''}
        </section>

        ${conta.perfil !== 'admin' ? `
        <section class="pc-card pc-recursos">
          ${cab('robo', 'Recursos', 'O que fica ligado neste crachá.')}
          ${Sessao.RECURSOS.map((r) => {
            const t = TEXTO_RECURSO[r.id];
            const on = Sessao.recurso(conta, r.id);
            const escolha = typeof conta.recursos?.[r.id] === 'boolean';
            return linha(r.rotulo, t.desc, `<span class="pc-estado ${on ? 'on' : 'off'}"><i></i>${on ? t.on : t.off}<small>${escolha ? 'pelo admin' : 'padrão'}</small></span>`,
              on ? acao(`rec-${r.id}-desligar`, 'pausa', 'Desligar', 'key--red') : acao(`rec-${r.id}-ligar`, 'play', 'Ligar', 'btn-primary'));
          }).join('')}
        </section>` : ''}

        <section class="pc-card pc-agua">
          ${cab('gota', 'Desafio da Água', ag.indisponivel ? 'Indisponível para este crachá.' : ag.jogou ? `Último placar recebido: ${quando(ag.em) || '—'}` : 'Ainda não jogou.',
            ag.indisponivel ? '' : `<span class="pc-estado ${ag.desligado ? 'off' : 'on'}"><i></i>${ag.desligado ? 'Desligado' : 'Ligado'}<small>${ag.escolha === null ? 'padrão' : 'pelo admin'}</small></span>
            ${ag.desligado ? acao('agua-ligar', 'play', 'Ligar', 'btn-primary') : acao('agua-desligar', 'pausa', 'Desligar', 'key--red')}`)}
          ${ag.indisponivel ? '<p class="pc-nota">O suporte fica só com o lembrete de beber água.</p>' : `
          <div class="pc-stats">
            <div class="pc-stat moeda">${Helpy.iconePontos('pc-moeda')}<div><small>Saldo</small><b>${numBr(ag.saldo)} ${Helpy.MOEDA}</b><span>${numBr(ag.gastas)} gastas</span></div></div>
            <div class="pc-stat">${ic('estrela')}<div><small>Nível</small><b>${ag.nivel === null ? '—' : ag.nivel}</b><span>${ag.total === null ? 'XP ainda não chegou' : `${numBr(ag.total)} XP no total`}</span></div></div>
            <div class="pc-stat">${ic('medalha')}<div><small>Mês</small><b>${numBr(ag.xpMes)} XP</b><span>${ag.medalha}</span></div></div>
            <div class="pc-stat">${ic('trofeu')}<div><small>Garrafas</small><b>${ag.garrafas}</b><span>compradas</span></div></div>
          </div>
          ${pend.length ? `<p class="pc-pendente">${ic('relogio')} Aguardando a pessoa abrir o M-Utility: <b>${pend.join(' | ')}</b></p>` : ''}
          <div class="pc-sub">Ajuste manual</div>
          <div class="pc-ajuste">
            <label class="pc-quantia"><span>Quantidade</span><input class="input" type="number" min="1" max="99999" step="1" value="${quantiaAgua}" data-pc-quantia /></label>
            <div class="pc-ajuste-grupo"><span>XP</span>${acao('agua-xp-menos', 'seta-baixo', 'Tirar')}${acao('agua-xp-mais', 'seta-cima', 'Dar', 'btn-primary')}</div>
            <div class="pc-ajuste-grupo"><span>${Helpy.MOEDA}</span>${acao('agua-mc-menos', 'seta-baixo', 'Tirar')}${acao('agua-mc-mais', 'seta-cima', 'Dar', 'btn-primary')}</div>
          </div>
          <div class="pc-sub">Zerar</div>
          <div class="pc-zerar">${acao('agua-zerar-xp', 'atualizar', 'Zerar XP', 'key--red')}${acao('agua-zerar-moedas', 'atualizar', `Zerar ${Helpy.MOEDA}`, 'key--red')}${acao('agua-zerar-tudo', 'atualizar', 'Zerar o jogo', 'key--red')}</div>`}
        </section>

        <section class="pc-card pc-auditoria">
          ${cab('documento', 'Auditoria', 'Os últimos 40 registros.',
            `<div class="pc-abas" role="tablist">
              <button type="button" class="btn btn-sm ${auditoriaVisao === 'fez' ? 'btn-primary ativo' : ''}" data-pc="aud-fez" role="tab" aria-selected="${auditoriaVisao === 'fez'}">O que ${esc(conta.nome.split(' ')[0])} fez</button>
              <button type="button" class="btn btn-sm ${auditoriaVisao === 'nele' ? 'btn-primary ativo' : ''}" data-pc="aud-nele" role="tab" aria-selected="${auditoriaVisao === 'nele'}">Mudanças no crachá</button>
            </div>`)}
          <ol class="pc-aud" data-pc-aud></ol>
        </section>

        ${eu ? '' : `
        <section class="pc-card pc-zona">
          ${cab('alerta', 'Zona de perigo', 'Ações que mudam o acesso desta pessoa.')}
          ${linha(suspenso ? 'Acesso suspenso' : 'Acesso liberado', suspenso ? 'A pessoa não consegue entrar no M-Utility.' : 'A pessoa entra normalmente.', '',
            suspenso ? acao('reativar', 'cadeado-aberto', 'Reativar', 'btn-primary') : acao('suspender', 'bloqueio', 'Suspender', 'key--red'))}
        </section>`}
      </div>
    </div>`;
  desenharAuditoriaPainel();
}

function desenharAuditoriaPainel() {
  const el = elPainel.querySelector('[data-pc-aud]');
  const conta = contas.find((c) => c.id === painelDe);
  if (!el || !conta) return;
  if (auditoriaPainel === null) { el.innerHTML = '<li class="pc-vazio">Carregando…</li>'; return; }
  const lista = auditoriaPainel.filter((r) => (auditoriaVisao === 'fez' ? r.usuario_id === conta.id : r.alvo === conta.nome && r.usuario_id !== conta.id)).slice(0, 40);
  el.innerHTML = lista.length ? lista.map((r) => `
    <li><time>${quando(r.em)}</time><span><b>${esc(r.acao)}</b>${r.alvo ? ` · ${esc(r.alvo)}` : ''}${r.detalhe ? `<small>${esc(r.detalhe)}</small>` : ''}</span>
      ${auditoriaVisao === 'nele' ? `<em>${esc(r.usuario)}</em>` : ''}</li>`).join('')
    : `<li class="pc-vazio">${auditoriaVisao === 'fez' ? 'Nada registrado ainda.' : 'Ninguém mexeu neste crachá ainda.'}</li>`;
}

/** Manda um ajuste do Desafio da Água (e atualiza o painel e a auditoria). */
async function ajustarAgua(conta, dados, aviso) {
  const { ok, dados: resp } = await API.aguaAdmin(conta.id, dados);
  if (!ok) { Efeitos.toast(esc(resp?.erro || 'Não foi possível ajustar.'), { tipo: 'alerta' }); return { erro: resp?.erro || 'Não foi possível ajustar.' }; }
  Efeitos.toast(aviso, { icone: ic('gota'), tipo: 'sucesso' });
  await carregar();
  carregarAuditoriaPainel();
  return {};
}

/** Liga ou desliga um recurso do crachá (e atualiza o painel e a auditoria). */
async function mudarRecurso(conta, r, ligar) {
  const { ok, dados } = await API.atualizarConta(conta.id, { recursos: { [r.id]: ligar } });
  if (!ok) { Efeitos.toast(esc(dados?.erro || 'Não foi possível mudar.'), { tipo: 'alerta' }); return { erro: dados?.erro || 'Não foi possível mudar.' }; }
  const t = TEXTO_RECURSO[r.id];
  Efeitos.toast(`${r.rotulo} ${(ligar ? t.on : t.off).toLowerCase()} para <strong>${esc(conta.nome)}</strong>.`, { icone: ic(t.ic), tipo: 'sucesso' });
  await carregar();
  carregarAuditoriaPainel();
  return {};
}

elPainel.addEventListener('input', (e) => {
  if (e.target.matches('[data-pc-quantia]')) quantiaAgua = Math.max(1, Math.min(99999, Math.round(Number(e.target.value) || 0)));
});
elPainel.addEventListener('click', (e) => {
  const b = e.target.closest('[data-pc]');
  const acao = b?.dataset.pc;
  if (!acao || b.disabled) return;
  const conta = contas.find((c) => c.id === painelDe);
  if (acao === 'fechar' || !conta) { fecharPainel(); return; }
  if (acao === 'aud-fez' || acao === 'aud-nele') {
    auditoriaVisao = acao.slice(4);
    elPainel.querySelectorAll('[data-pc^="aud-"]').forEach((x) => { const on = x === b; x.classList.toggle('ativo', on); x.classList.toggle('btn-primary', on); x.setAttribute('aria-selected', String(on)); });
    desenharAuditoriaPainel();
    return;
  }
  const nome = `<span class="modal-alvo">${esc(conta.nome)}</span>`;
  if (acao === 'agua-ligar' || acao === 'agua-desligar') {
    const desligar = acao === 'agua-desligar';
    autorizar({
      conta, icone: ic(desligar ? 'pausa' : 'play'), titulo: desligar ? 'Desligar o Desafio da Água' : 'Ligar o Desafio da Água',
      texto: desligar ? `${nome} fica sem o jogo (o Helpy só lembra de beber água). O XP e as MC continuam guardados.` : `${nome} volta a ter o jogo da garrafinha.`,
      rotulo: desligar ? 'desligar' : 'ligar', perigo: desligar,
      acao: () => ajustarAgua(conta, { bloqueado: desligar }, `Desafio da Água ${desligar ? 'desligado' : 'ligado'} para <strong>${esc(conta.nome)}</strong>.`),
    });
    return;
  }
  const rec = /^rec-(\w+)-(ligar|desligar)$/.exec(acao);
  if (rec) {
    const r = Sessao.RECURSOS.find((x) => x.id === rec[1]);
    const t = r && TEXTO_RECURSO[r.id];
    if (!t) return;
    const ligar = rec[2] === 'ligar';
    autorizar({
      conta, icone: ic(ligar ? 'play' : 'pausa'), titulo: `${ligar ? 'Ligar' : 'Desligar'} ${t.nome}`,
      texto: ligar ? t.ligar(nome) : t.desligar(nome), rotulo: ligar ? 'ligar' : 'desligar', perigo: !ligar,
      acao: () => mudarRecurso(conta, r, ligar),
    });
    return;
  }
  const mexer = /^agua-(xp|mc)-(mais|menos)$/.exec(acao);
  if (mexer) {
    const n = quantiaAgua * (mexer[2] === 'mais' ? 1 : -1);
    const un = mexer[1] === 'xp' ? 'XP' : Helpy.MOEDA;
    ajustarAgua(conta, { [mexer[1]]: n }, `${n > 0 ? '+' : '−'}${numBr(Math.abs(n))} ${un} para <strong>${esc(conta.nome)}</strong> (aplica quando a pessoa abrir o M-Utility).`);
    return;
  }
  const zerar = /^agua-zerar-(xp|moedas|tudo)$/.exec(acao);
  if (zerar) {
    const r = zerar[1];
    const txt = { xp: 'o XP (o nível e a medalha do mês voltam ao começo; as MC ficam)', moedas: 'as MC (as garrafas compradas ficam)', tudo: 'o jogo inteiro: XP, medalhas, MC, garrafas compradas, metas e histórico' }[r];
    autorizar({
      conta, icone: ic('atualizar'), titulo: r === 'tudo' ? 'Zerar o Desafio da Água' : `Zerar ${r === 'xp' ? 'o XP' : `as ${Helpy.MOEDA}`}`,
      texto: `Zera ${txt} de ${nome}. Não dá para desfazer.`, rotulo: 'zerar', perigo: true,
      acao: () => ajustarAgua(conta, { reset: r }, `Pronto: ${r === 'tudo' ? 'o jogo' : r === 'xp' ? 'o XP' : 'as MC'} de <strong>${esc(conta.nome)}</strong> ${r === 'moedas' ? 'vão' : 'vai'} zerar.`),
    });
    return;
  }
  aplicarPoder(acao, conta.id);
});
document.addEventListener('click', (e) => {
  const botao = e.target.closest('[data-menu]');
  if (botao) { e.stopPropagation(); abrirPainel(botao.dataset.menu); }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !elPainel.hidden && !document.querySelector('dialog[open]')) fecharPainel();
});

// ---------- Lista ----------
function renderizarEquipe() {
  const termo = document.getElementById('busca').value.trim();
  const visiveis = contas
    .filter((c) => filtro === 'geral' || c.perfil === filtro)
    .filter((c) => !soSuspensos || c.ativo === false)
    .filter((c) => !termo || Busca.normalizar(`${c.nome} ${c.email} ${String(c.id).padStart(4, '0')} ${c.id} ${ROTULOS[c.perfil]}`).includes(Busca.normalizar(termo)))
    .sort((a, b) => ORDEM_CARGO[a.perfil] - ORDEM_CARGO[b.perfil] || a.nome.localeCompare(b.nome) || a.id - b.id);
  // (sem contador no título)
  document.querySelectorAll('[data-aba]').forEach((b) => {
    const qtd = b.dataset.aba === 'geral' ? contas.length : contas.filter((c) => c.perfil === b.dataset.aba).length;
    const el = b.querySelector('.aba-qtd');
    if (el) el.textContent = qtd;
  });
  elLista.innerHTML = visiveis.length
    ? visiveis.map((c) => crachaHtml(c)).join('')
    : `<li class="mesa-vazia mesa-vazia-centro"><span class="mesa-vazia-ico">${ic('cracha')}</span>
        <strong>${soSuspensos ? 'Ninguém suspenso aqui' : 'Ninguém nesta aba ainda'}</strong>
        <span>${soSuspensos ? 'Ótimo: todo mundo com acesso.' : 'Clique em “Emitir crachá” para criar o acesso.'}</span></li>`;
}

async function carregar() {
  const { ok, status, dados } = await API.listarContas();
  if (status === 401) { Sessao.sair('expirou'); return; }
  if (!ok) { mostrarOffline(elOffline); return; }
  elOffline.hidden = true;
  contas = dados;
  const nova = JSON.stringify(contas);
  if (nova === assinatura) return;
  assinatura = nova;
  setTimeout(() => { idDestacado = null; }, 1500);
  renderizarEquipe();
  if (painelDe !== null) desenharPainel();
}

// ---------- Autorização: segurar para confirmar ----------
function autorizar({ icone, titulo, texto, rotulo, perigo = false, acao, conta = null }) {
  const conteudo = document.getElementById('conteudoPoder');
  const DURACAO = 1200;
  const DICA = `Mantenha pressionado por ${(DURACAO / 1000).toLocaleString('pt-BR')} segundo · ou segure Enter`;
  conteudo.innerHTML = `
    <div class="poder-icone ${perigo ? 'perigo' : ''}">${icone}</div>
    <h2>${titulo}</h2>
    ${conta ? `<div class="poder-alvo">${Avatar.html(conta, 'poder-avatar')}
      <span><b>${esc(conta.nome)}</b><small>${ROTULOS[conta.perfil]} · ${esc(conta.email)}</small></span></div>` : ''}
    <p>${texto}</p>
    <button type="button" class="segurar ${perigo ? 'perigo' : ''}" id="botaoSegurar" aria-label="Segure para ${rotulo}">
      <span class="segurar-barra" aria-hidden="true"></span>
      <span class="segurar-texto">${icone}<span data-rotulo>Segure para ${rotulo}</span></span>
      <span class="segurar-pct" aria-hidden="true"></span>
    </button>
    <p class="dica-segurar" id="dicaSegurar" aria-live="polite">${DICA}</p>
    <p class="aviso aviso-erro" id="erroPoder" hidden></p>
    <div class="modal-acoes"><button type="button" class="btn" data-fechar>Cancelar</button></div>`;
  modalPoder.showModal();

  const botao = document.getElementById('botaoSegurar');
  const elRotulo = botao.querySelector('[data-rotulo]');
  const elPct = botao.querySelector('.segurar-pct');
  const elDicaSegurar = document.getElementById('dicaSegurar');
  let inicio = null;
  let quadro = null;
  let feito = false;
  let progresso = 0;

  const pintar = (p) => {
    progresso = p;
    botao.style.setProperty('--p', p.toFixed(3));
    botao.classList.toggle('meio', p > .5);
    elPct.textContent = p > 0 && p < 1 ? `${Math.round(p * 100)}%` : '';
  };
  const parar = () => {
    if (feito || inicio === null) return;
    cancelAnimationFrame(quadro);
    inicio = null;
    botao.classList.remove('segurando');
    if (progresso > .05) {
      elDicaSegurar.textContent = 'Quase! Segure até a barra encher por completo.';
      elDicaSegurar.classList.add('alerta');
      botao.classList.remove('tremeu'); void botao.offsetWidth; botao.classList.add('tremeu');
    }
    pintar(0);
  };
  const passo = (agora) => {
    const p = Math.min(1, (agora - inicio) / DURACAO);
    pintar(p);
    if (p < 1) { quadro = requestAnimationFrame(passo); return; }
    feito = true;
    executar();
  };
  const comecar = (e) => {
    if (feito || inicio !== null) return;
    if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    inicio = performance.now();
    botao.classList.add('segurando');
    elDicaSegurar.textContent = 'Segurando… não solte';
    elDicaSegurar.classList.remove('alerta');
    navigator.vibrate?.(12);
    quadro = requestAnimationFrame(passo);
  };
  const executar = async () => {
    botao.classList.remove('segurando');
    botao.classList.add('processando');
    elRotulo.textContent = 'Aplicando…';
    const resultado = await acao();
    botao.classList.remove('processando');
    if (resultado?.erro) {
      feito = false;
      inicio = null;
      pintar(0);
      elRotulo.textContent = `Segure para ${rotulo}`;
      elDicaSegurar.textContent = DICA;
      const erro = document.getElementById('erroPoder');
      erro.textContent = resultado.erro;
      erro.hidden = false;
      return;
    }
    navigator.vibrate?.([20, 40, 20]);
    botao.classList.add('autorizado');
    botao.querySelector('.segurar-texto').innerHTML = '<i class="ic ic-check" aria-hidden="true"></i><span>Feito!</span>';
    if (resultado?.html) {
      elDicaSegurar.outerHTML = resultado.html;
      conteudo.querySelector('[data-fechar]').textContent = 'Concluir';
    } else {
      elDicaSegurar.textContent = 'Autorizado.';
      setTimeout(() => modalPoder.close(), 900);
    }
  };

  botao.addEventListener('pointerdown', comecar);
  botao.addEventListener('keydown', comecar);
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => botao.addEventListener(ev, parar));
  botao.addEventListener('keyup', parar);
  botao.addEventListener('contextmenu', (e) => e.preventDefault());
  botao.focus();
}

modalPoder.addEventListener('click', (e) => {
  if (e.target === modalPoder || e.target.closest('[data-fechar]')) modalPoder.close();
});

async function aplicarPoder(tipo, id) {
  const conta = contas.find((c) => c.id === Number(id));
  if (!conta) return;
  const nome = `<span class="modal-alvo">${esc(conta.nome)}</span>`;
  const destacar = async () => {
    await carregar();
    elLista.querySelector(`[data-id="${conta.id}"] .cracha`)?.classList.add('recebeu-poder');
  };

  if (tipo === 'editar') { abrirEdicao(conta); return; }
  if (tipo === 'ics') { abrirIcs(conta); return; }
  if (tipo === 'clientes') { abrirClientes(conta); return; }
  if (tipo === 'paginas') { abrirPaginas(conta); return; }

  if (tipo.startsWith('cargo-')) {
    const novo = tipo.slice(6);
    autorizar({
      conta,
      icone: ic(ICONES_CARGO[novo]),
      titulo: `Tornar ${ROTULOS[novo].toLowerCase()}`,
      texto: {
        admin: `${nome} passa a ver estatísticas, crachás, clientes, console e auditoria.`,
        usuario: `${nome} fica com o Controle NC, o Histórico, o Enviar E-mail e o Localizador de AWB.`,
        suporte: `${nome} passa a ver só os clientes que você marcar em <b>Clientes que vê</b> (Mesa, Histórico e Estatísticas), sem inserir nem excluir.`,
      }[novo],
      rotulo: 'confirmar',
      perigo: novo === 'admin',
      acao: async () => {
        const { ok, dados } = await API.atualizarConta(conta.id, { perfil: novo });
        if (!ok) return { erro: dados.erro || 'Não foi possível concluir.' };
        Efeitos.toast(`${esc(conta.nome)} agora é <strong>${ROTULOS[novo].toLowerCase()}</strong>`, { icone: ic(ICONES_CARGO[novo]), tipo: 'sucesso' });
        if (filtro !== 'geral') escolherAba(novo);
        destacar();
        return {};
      },
    });
    return;
  }

  if (tipo === 'suspender' || tipo === 'reativar') {
    const suspender = tipo === 'suspender';
    autorizar({
      conta,
      icone: ic(suspender ? 'bloqueio' : 'cadeado-aberto'),
      titulo: suspender ? 'Suspender acesso' : 'Reativar acesso',
      texto: suspender
        ? `${nome} não consegue mais entrar e, se estiver usando, é desconectado na próxima ação.`
        : `${nome} volta a entrar normalmente no M-Utility.`,
      rotulo: suspender ? 'suspender' : 'reativar',
      perigo: suspender,
      acao: async () => {
        const { ok, dados } = await API.atualizarConta(conta.id, { ativo: !suspender });
        if (!ok) return { erro: dados.erro || 'Não foi possível concluir.' };
        Efeitos.toast(`${esc(conta.nome)} ${suspender ? 'foi suspenso(a)' : 'foi reativado(a)'}`, { icone: ic(suspender ? 'bloqueio' : 'cadeado-aberto') });
        destacar();
        return {};
      },
    });
    return;
  }

  if (tipo === 'senha') {
    const nova = gerarSenha();
    autorizar({
      conta,
      icone: ic('chave'),
      titulo: 'Gerar senha nova',
      texto: `Uma nova senha será gerada para ${nome}. A senha atual deixa de funcionar.`,
      rotulo: 'gerar',
      acao: async () => {
        const { ok, dados } = await API.redefinirSenha(conta.id, nova);
        if (!ok) return { erro: dados.erro || 'Não foi possível gerar a senha.' };
        destacar();
        return { html: `<div><p>Nova senha de ${esc(conta.nome)}:</p><p class="senha-nova">${esc(nova)}</p></div>` };
      },
    });
  }
}

// ---------- Emissão de crachá ----------
elForm.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  elAviso.hidden = true;
  const dados = { nome: elNome.value.trim(), email: elEmail.value.trim(), perfil: perfilEscolhido(), senha: elSenha.value };
  if (!dados.nome || !dados.email) { mostrarAviso('Preencha nome e e-mail.'); return; }
  if (dados.senha.length < 4) { mostrarAviso('A senha deve ter pelo menos 4 caracteres.'); return; }

  elBotao.disabled = true;
  elBotao.textContent = 'Emitindo…';
  try {
    const { ok, status, dados: resposta } = await API.criarConta(dados);
    if (status === 401) { Sessao.sair('expirou'); return; }
    if (!ok) { mostrarAviso(resposta.erro || 'Não foi possível criar a conta.'); return; }

    // Imprime o crachá na prévia e voa para a lista
    elPrevia.innerHTML = `<ul class="crachas" style="grid-template-columns:1fr">${crachaHtml(resposta, { previa: true })}</ul>`;
    elPrevia.classList.remove('imprimindo');
    void elPrevia.offsetWidth;
    elPrevia.classList.add('imprimindo');
    await new Promise((r) => setTimeout(r, 1050));
    await Efeitos.voar(elPrevia.querySelector('.cracha-item'), elLista, { duracao: 750, escalaFinal: .6 });

    idDestacado = resposta.id;
    if (filtro !== 'geral') escolherAba(resposta.perfil);
    await carregar();
    elLista.querySelector(`[data-id="${resposta.id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    Efeitos.confete(elLista.querySelector(`[data-id="${resposta.id}"]`), 50);
    Efeitos.toast(`Crachá de <strong>${esc(resposta.nome)}</strong> emitido!`, { icone: ic('cracha'), tipo: 'sucesso' });

    document.getElementById('credNome').textContent = resposta.nome;
    document.getElementById('credArea').textContent = ROTULOS[resposta.perfil];
    document.getElementById('credEmail').textContent = resposta.email;
    document.getElementById('credSenha').textContent = dados.senha;
    elCredencial.hidden = false;

    elForm.reset();
    elSenha.value = gerarSenha();
    elDica.textContent = DICAS[perfilEscolhido()];
    renderizarPrevia();
  } finally {
    elBotao.disabled = false;
    elBotao.textContent = 'Emitir crachá';
  }
});

[elNome, elEmail].forEach((campo) => campo.addEventListener('input', renderizarPrevia));
document.querySelectorAll('input[name="perfil"]').forEach((radio) => radio.addEventListener('change', () => {
  elDica.textContent = DICAS[perfilEscolhido()];
  renderizarPrevia();
}));
document.getElementById('gerarSenha').addEventListener('click', () => { elSenha.value = gerarSenha(); });

document.getElementById('copiarCredencial').addEventListener('click', async (evento) => {
  const dd = elCredencial.querySelectorAll('dd');
  const texto = `Acesso ao M-Utility\nEntrar como: ${dd[0].textContent}\nE-mail: ${dd[1].textContent}\nSenha: ${dd[2].textContent}`;
  const botao = evento.currentTarget;
  try {
    await navigator.clipboard.writeText(texto);
    botao.innerHTML = `${ic('check')} Copiado`;
  } catch {
    botao.textContent = 'Não foi possível copiar';
  }
  setTimeout(() => { botao.innerHTML = `${ic('copiar')} Copiar dados`; }, 2000);
});

// ---------- Abas e "só suspensos" ----------
function escolherAba(aba) {
  filtro = aba;
  document.querySelectorAll('[data-aba]').forEach((b) => {
    b.classList.toggle('ativo', b.dataset.aba === aba);
    b.setAttribute('aria-selected', String(b.dataset.aba === aba));
  });
  renderizarEquipe();
}
document.querySelectorAll('[data-aba]').forEach((b) => b.addEventListener('click', () => escolherAba(b.dataset.aba)));
document.getElementById('soSuspensos').addEventListener('click', (e) => {
  soSuspensos = !soSuspensos;
  e.currentTarget.classList.toggle('ativo', soSuspensos);
  e.currentTarget.setAttribute('aria-pressed', String(soSuspensos));
  renderizarEquipe();
});

// ---------- Emitir crachá (modal) ----------
document.getElementById('abrirEmissor').addEventListener('click', () => {
  elCredencial.hidden = true;
  elAviso.hidden = true;
  elNome.value = '';
  elEmail.value = '';
  elSenha.value = gerarSenha();
  document.getElementById({ admin: 'novoAdmin', suporte: 'novoSuporte' }[filtro] || 'novoUsuario').checked = true;
  elDica.textContent = DICAS[perfilEscolhido()];
  renderizarPrevia();
  modalEmissor.showModal();
  setTimeout(() => elNome.focus(), 50);
});
document.querySelectorAll('dialog').forEach((d) => d.addEventListener('click', (e) => {
  if ((e.target === d || e.target.closest('[data-fechar]')) && d !== modalPoder) d.close();
}));

// ---------- Editar crachá ----------
function abrirEdicao(conta) {
  contaEmEdicao = conta;
  document.getElementById('editarNome').value = conta.nome;
  document.getElementById('editarEmail').value = conta.email;
  document.getElementById('erroEditar').hidden = true;
  document.getElementById('editarSenha').innerHTML = `
    <strong>${ic('chave')} Senha</strong>
    <p>Esqueceu a senha? Gere uma senha nova e passe para a pessoa.</p>
    <div class="editar-senha-acoes"><button type="button" class="btn btn-sm" data-nova-senha>${ic('dado')} Gerar senha nova</button></div>`;
  modalEditar.showModal();
}
document.getElementById('editarSenha').addEventListener('click', (e) => {
  if (!e.target.closest('[data-nova-senha]') || !contaEmEdicao) return;
  modalEditar.close();
  aplicarPoder('senha', contaEmEdicao.id);
});
document.getElementById('formEditar').addEventListener('submit', async (e) => {
  e.preventDefault();
  const conta = contaEmEdicao;
  const erro = document.getElementById('erroEditar');
  const nome = document.getElementById('editarNome').value.trim();
  const email = document.getElementById('editarEmail').value.trim();
  const { ok, dados } = await API.atualizarConta(conta.id, { nome, email });
  if (!ok) { erro.textContent = dados.erro || 'Não foi possível salvar.'; erro.hidden = false; return; }
  modalEditar.close();
  Efeitos.toast(`Crachá de <strong>${esc(dados.nome)}</strong> atualizado.`, { icone: ic('caneta'), tipo: 'sucesso' });
  await carregar();
  elLista.querySelector(`[data-id="${conta.id}"] .cracha`)?.classList.add('recebeu-poder');
});

// ---------- Usuário e senha do ICS (o aplicativo de trabalho) ----------
// A pessoa vê com dois cliques no Helpy BOT + PIN; aqui o administrador cadastra e edita.
const modalIcs = document.getElementById('modalIcs');
let contaIcs = null;
async function abrirIcs(conta) {
  const { ok, dados } = await API.icsDaConta(conta.id);
  if (!ok) { Efeitos.toast(esc(dados.erro || 'Não consegui abrir o ICS.'), { tipo: 'alerta' }); return; }
  contaIcs = conta;
  document.getElementById('icsAlvo').textContent = conta.nome;
  document.getElementById('icsUsuario').value = dados.usuario;
  const senha = document.getElementById('icsSenha');
  senha.value = dados.senha;
  senha.type = 'password';
  document.getElementById('icsVerSenha').setAttribute('aria-pressed', 'false');
  document.getElementById('erroIcs').hidden = true;
  modalIcs.showModal();
  document.getElementById('icsUsuario').focus();
}
document.getElementById('icsVerSenha').addEventListener('click', (e) => {
  const senha = document.getElementById('icsSenha');
  const ver = senha.type === 'password';
  senha.type = ver ? 'text' : 'password';
  e.currentTarget.setAttribute('aria-pressed', String(ver));
  e.currentTarget.setAttribute('aria-label', ver ? 'Esconder a senha' : 'Mostrar a senha');
});
document.getElementById('formIcs').addEventListener('submit', async (e) => {
  e.preventDefault();
  const conta = contaIcs;
  if (!conta) return;
  const erro = document.getElementById('erroIcs');
  const usuarioIcs = document.getElementById('icsUsuario').value.trim();
  const senhaIcs = document.getElementById('icsSenha').value;
  if (!usuarioIcs && senhaIcs) { erro.textContent = 'Informe o usuário do ICS.'; erro.hidden = false; return; }
  const { ok, dados } = await API.salvarIcs(conta.id, usuarioIcs, senhaIcs);
  if (!ok) { erro.textContent = dados.erro || 'Não foi possível salvar.'; erro.hidden = false; return; }
  modalIcs.close();
  document.getElementById('icsSenha').value = '';
  Efeitos.toast(`ICS de <strong>${esc(conta.nome)}</strong> ${usuarioIcs ? 'salvo' : 'apagado'}.`, { icone: ic('chave'), tipo: 'sucesso' });
  elLista.querySelector(`[data-id="${conta.id}"] .cracha`)?.classList.add('recebeu-poder');
});
modalIcs.addEventListener('close', () => { document.getElementById('icsSenha').value = ''; contaIcs = null; });

document.getElementById('busca').addEventListener('input', renderizarEquipe);

// ---------- Clientes que o crachá de SUPORTE vê ----------
const modalClientes = document.getElementById('modalClientes');
let contaClientes = null;
let todosClientes = [];
let marcadosClientes = new Set();
function desenharClientes() {
  const termo = Busca.normalizar(document.getElementById('clientesBusca').value.trim());
  const lista = todosClientes.filter((c) => !termo || Busca.normalizar(`${c.nome} ${c.cnpj}`).includes(termo));
  document.getElementById('clientesLista').innerHTML = lista.length ? lista.map((c) => `
    <li><label class="cliente-cracha ${marcadosClientes.has(c.id) ? 'marcado' : ''}">
      <input type="checkbox" data-cliente-cracha="${c.id}" ${marcadosClientes.has(c.id) ? 'checked' : ''} />
      <span class="cliente-cracha-cor" style="background:${esc(c.cor || '#A39A7C')}"></span>
      <span class="cliente-cracha-nome"><strong>${esc(c.nome)}</strong><small>${c.cnpj ? esc(Catalogo.formatarCnpj(c.cnpj)) : 'sem CNPJ'}</small></span>
    </label></li>`).join('') : '<li class="clientes-cracha-vazio">Nenhum cliente com esse nome.</li>';
  const n = marcadosClientes.size;
  document.getElementById('clientesQtd').textContent = `${n} marcado${n === 1 ? '' : 's'}`;
}
async function abrirClientes(conta) {
  const { ok, dados } = await API.clientes();
  if (!ok) { Efeitos.toast(esc(dados.erro || 'Não consegui abrir os clientes.'), { tipo: 'alerta' }); return; }
  contaClientes = conta;
  todosClientes = dados.slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  marcadosClientes = new Set((conta.clientes || []).map(Number));
  const todos = conta.perfil !== 'suporte' && !Array.isArray(conta.clientes);
  document.getElementById('clientesTodosCampo').hidden = conta.perfil === 'suporte';
  document.getElementById('clientesTodos').checked = todos;
  document.getElementById('clientesTodosCampo').classList.toggle('marcado', todos);
  modalClientes.classList.toggle('com-todos', todos);
  document.getElementById('clientesAlvo').textContent = conta.nome;
  document.getElementById('clientesBusca').value = '';
  document.getElementById('erroClientes').hidden = true;
  desenharClientes();
  modalClientes.showModal();
}
document.getElementById('clientesBusca').addEventListener('input', desenharClientes);
document.getElementById('clientesTodos').addEventListener('change', (e) => {
  modalClientes.classList.toggle('com-todos', e.target.checked);
  document.getElementById('clientesTodosCampo').classList.toggle('marcado', e.target.checked);
});
document.getElementById('clientesLista').addEventListener('change', (e) => {
  const caixa = e.target.closest('[data-cliente-cracha]');
  if (!caixa) return;
  const id = Number(caixa.dataset.clienteCracha);
  if (caixa.checked) marcadosClientes.add(id); else marcadosClientes.delete(id);
  caixa.closest('.cliente-cracha').classList.toggle('marcado', caixa.checked);
  const n = marcadosClientes.size;
  document.getElementById('clientesQtd').textContent = `${n} marcado${n === 1 ? '' : 's'}`;
});
document.getElementById('formClientes').addEventListener('submit', async (e) => {
  e.preventDefault();
  const conta = contaClientes;
  if (!conta) return;
  const erro = document.getElementById('erroClientes');
  const todos = conta.perfil !== 'suporte' && document.getElementById('clientesTodos').checked;
  if (!todos && !marcadosClientes.size) { erro.textContent = 'Marque pelo menos um cliente (ou Todos os clientes).'; erro.hidden = false; return; }
  const { ok, dados } = await API.atualizarConta(conta.id, { clientes: todos ? null : [...marcadosClientes] });
  if (!ok) { erro.textContent = dados.erro || 'Não foi possível salvar.'; erro.hidden = false; return; }
  modalClientes.close();
  const nomes = todos ? ['todos os clientes'] : todosClientes.filter((c) => marcadosClientes.has(c.id)).map((c) => esc(c.nome));
  Efeitos.toast(`<strong>${esc(conta.nome)}</strong> agora vê: ${nomes.join(', ')}`, { icone: ic('predio'), tipo: 'sucesso', duracao: 6000 });
  await carregar();
  elLista.querySelector(`[data-id="${conta.id}"] .cracha`)?.classList.add('recebeu-poder');
});
modalClientes.addEventListener('close', () => { contaClientes = null; });

// ---------- Páginas que o crachá vê ----------
const modalPaginas = document.getElementById('modalPaginas');
let contaPaginas = null;
function abrirPaginas(conta) {
  contaPaginas = conta;
  const vistas = new Set(Sessao.paginas(conta) || []);
  const icones = Object.fromEntries([...Navegacao.COMUNS, ...Navegacao.UTILITARIOS, Navegacao.CROSS, ...Navegacao.ADMIN].map((i) => [i.href, i.ic]));
  document.getElementById('paginasAlvo').textContent = conta.nome;
  document.getElementById('erroPaginas').hidden = true;
  document.getElementById('paginasLista').innerHTML = Sessao.PAGINAS.filter((p) => p.perfis.includes(conta.perfil)).map((p) => `
    <li><label class="cliente-cracha ${vistas.has(p.href) ? 'marcado' : ''}">
      <input type="checkbox" data-pagina-cracha="${p.href}" ${vistas.has(p.href) ? 'checked' : ''} />
      ${ic(icones[p.href] || 'janela')}
      <span class="cliente-cracha-nome"><strong>${esc(p.rotulo)}</strong></span>
    </label></li>`).join('');
  modalPaginas.showModal();
}
document.getElementById('paginasLista').addEventListener('change', (e) => {
  const caixa = e.target.closest('[data-pagina-cracha]');
  if (caixa) caixa.closest('.cliente-cracha').classList.toggle('marcado', caixa.checked);
});
async function salvarPaginas(paginas) {
  const conta = contaPaginas;
  if (!conta) return;
  const erro = document.getElementById('erroPaginas');
  if (paginas && !paginas.length) { erro.textContent = 'Marque pelo menos uma página.'; erro.hidden = false; return; }
  const { ok, dados } = await API.atualizarConta(conta.id, { paginas });
  if (!ok) { erro.textContent = dados.erro || 'Não foi possível salvar.'; erro.hidden = false; return; }
  modalPaginas.close();
  const nomes = (Sessao.paginas(dados) || []).map((h) => esc(Sessao.PAGINAS.find((p) => p.href === h)?.rotulo || h));
  Efeitos.toast(`<strong>${esc(conta.nome)}</strong> agora vê: ${nomes.join(', ')}`, { icone: ic('janela'), tipo: 'sucesso', duracao: 6000 });
  await carregar();
  elLista.querySelector(`[data-id="${conta.id}"] .cracha`)?.classList.add('recebeu-poder');
}
document.getElementById('formPaginas').addEventListener('submit', (e) => {
  e.preventDefault();
  salvarPaginas([...document.querySelectorAll('[data-pagina-cracha]:checked')].map((c) => c.dataset.paginaCracha));
});
document.getElementById('paginasPadrao').addEventListener('click', () => salvarPaginas(null));
modalPaginas.addEventListener('close', () => { contaPaginas = null; });

// ---------- Início ----------
if (usuario) {
  Sessao.montarMenu(usuario);
  elDica.textContent = DICAS[perfilEscolhido()];
  elSenha.value = gerarSenha();
  renderizarPrevia();
  carregar();
}
