/* =========================================================
   ticket-ui.js — o ticket do volume, igual em todas as telas
   - TicketUI.padrao(v, {...}): ticket 300×200 da mesa/bandeja/listas.
     A FAIXA DO TOPO tem a cor do CLIENTE.
   - TicketUI.grande(d): ticket grande (revisão, impressão, rever).
   - TicketUI.abrir(v): modal com o ticket grande.
   - Busca.volume(v, termo): busca tolerante (acento, caixa, erros).
   ========================================================= */

/* ---------- Busca tolerante: sem acento, sem caixa alta e com pequenos erros ---------- */
const Busca = {
  normalizar(texto) {
    return String(texto ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase().replace(/[^a-z0-9#\s]/g, ' ').replace(/\s+/g, ' ').trim();
  },
  /** Distância de edição (Levenshtein), parando cedo quando passa do limite. */
  distancia(a, b, limite = 2) {
    if (Math.abs(a.length - b.length) > limite) return limite + 1;
    let anterior = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const atual = [i];
      let menor = i;
      for (let j = 1; j <= b.length; j++) {
        atual[j] = Math.min(anterior[j] + 1, atual[j - 1] + 1, anterior[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        menor = Math.min(menor, atual[j]);
      }
      if (menor > limite) return limite + 1;
      anterior = atual;
    }
    return anterior[b.length];
  },
  palavraCombina(q, palavras) {
    const limite = q.length >= 7 ? 2 : q.length >= 4 ? 1 : 0;
    return palavras.some((p) => p.includes(q)
      || (limite && (this.distancia(q, p, limite) <= limite || this.distancia(q, p.slice(0, q.length), limite) <= limite)));
  },
  /** O volume combina com TODAS as palavras da busca? (#ID, NF, AWB, DANFE, cliente, tipo, status, local…) */
  volume(v, consulta) {
    // DANFE / CNPJ digitados com espaço, ponto ou barra ("3526 1144 …", "11.222.333/0001-44") viram um número só
    const bruto = String(consulta ?? '').trim();
    // "PCT 030" / "pct030" / "PCT-30" → o pacote 030 · "PCT" sozinho → todos os pacotes
    const pct = /^pct\s*-?\s*(\d*)$/i.exec(bruto);
    if (pct) {
      const m = /^pct-(\d+)$/.exec(String(v.pacote || ''));
      return pct[1] ? !!m && Number(m[1]) === Number(pct[1]) : !!v.pacote;
    }
    const soNumero = /^[\d\s.\-/]+$/.test(bruto) && bruto.replace(/\D/g, '').length >= 10;
    const termos = soNumero ? [bruto.replace(/\D/g, '')] : this.normalizar(consulta).split(' ').filter(Boolean);
    if (!termos.length) return true;
    const palavras = this.normalizar([
      v.codigo, v.tipo_titulo, v.status_titulo, v.local_titulo, v.cliente_nome, v.nf, v.serie, v.cnpj,
      v.chave, v.pedido, v.awb, v.transportadora, v.nota, v.criado_por, Catalogo.prazo(v) === 'vencido' ? 'vencido' : '',
    ].filter(Boolean).join(' ')).split(' ');
    return termos.every((q) => this.termoCombina(v, q, palavras));
  },

  /**
   * Cada termo é reconhecido pelo formato e procurado só no campo dele (busca certeira):
   *  #020                → #ID exato
   *  TXAQ123456789tx     → AWB (TXA + letra + 9 números + tx); "TXA…" incompleto = começo da AWB
   *  44 dígitos          → DANFE exata · 10 a 43 dígitos → pedaço da DANFE / CNPJ (bipando)
   *  até 9 dígitos       → NF exata (ou número do pedido)
   *  texto               → cliente, tipo, status, local, nota… (tolera acento e erro de digitação)
   */
  termoCombina(v, q, palavras) {
    const digitos = (t) => String(t ?? '').replace(/\D/g, '');
    const semZeros = (t) => digitos(t).replace(/^0+(?=\d)/, '');
    if (q.startsWith('#')) {
      const n = q.slice(1);
      return /^\d+$/.test(n) && Number(n) === (v.id_ciclo ?? v.numero);
    }
    if (/^txa/.test(q)) {
      const awb = String(v.awb || '').toLowerCase();
      return /^txa[a-z]\d{9}tx$/.test(q) ? awb === q : awb.startsWith(q);
    }
    if (/^\d+$/.test(q)) {
      if (q.length === 44) return digitos(v.chave) === q;
      if (q.length >= 10) return digitos(v.chave).includes(q) || digitos(v.cnpj) === q || digitos(v.pedido) === q;
      return (v.nf && semZeros(v.nf) === semZeros(q)) || String(v.pedido || '').toLowerCase() === q;
    }
    if (String(v.pedido || '').toLowerCase() === q) return true;
    return this.palavraCombina(q, palavras);
  },
};
window.Busca = Busca;

const TicketUI = {
  esc: (texto) => escaparHtml(String(texto ?? '')),
  dataBr: (iso) => (iso ? new Date(iso).toLocaleDateString('pt-BR') : '—'),
  dataHoraBr(iso) { return iso ? `${this.dataBr(iso)} às ${formatarHora(iso)}` : '—'; },

  /** "entrou hoje", "há 1 dia", "há 5 dias" (ou "ficou 5 dias" se já saiu). */
  tempoNoSetor(v) {
    const d = Catalogo.dias(v);
    const dia = (iso) => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
    if (Catalogo.saiu(v)) return d === 0 ? `entrou e saiu ${dia(v.data_saida)}` : `ficou ${d} dia${d > 1 ? 's' : ''} no NC`;
    return d === 0 ? 'entrou hoje' : d === 1 ? 'entrou ontem' : `há ${d} dias`;
  },

  /** Selo do cliente no canto da faixa. */
  selo(v) {
    const nome = v.cliente_nome || 'Sem cliente';
    return `<span class="tkp-pri tkp-cliente ${this.temLogo(v) ? 'com-logo' : ''}" title="${this.esc(nome)}">${this.logoMini(v)}${this.esc(nome)}</span>`;
  },

  /** Logo do cliente (cadastrada em Clientes) num quadradinho branco, ao lado do nome. */
  temLogo(x) { return !!Catalogo.logoOk(Catalogo.visualDe(x).logo); },
  logoMini(x, classe = '') {
    const visual = Catalogo.visualDe(x);
    const logo = Catalogo.logoOk(visual.logo);
    if (!logo) return '';
    // tamanho, rotação e posição escolhidos em Clientes (só o ticket, o pacote e o ticket aberto usam)
    const a = Catalogo.ajusteLogo(visual.ajuste);
    return `<img class="cli-logo-mini ${classe}" src="${logo}" alt="" draggable="false" style="--lt:${a.tam / 100};--lr:${a.rot}deg;--lx:${a.x};--ly:${a.y}" />`;
  },

  /** Relógio dos Sem integração (passe o mouse: quanto falta para os 10 dias) e selo do Extravio. */
  aviso(v) {
    const prazo = Catalogo.prazo(v);
    if (prazo) {
      const resta = Catalogo.diasRestantes(v);
      const limite = new Date(new Date(v.data_entrada).getTime() + Catalogo.PRAZO_DIAS * 86400000).toLocaleDateString('pt-BR');
      const texto = prazo === 'vencido'
        ? `Passou de ${Catalogo.PRAZO_DIAS} dias (limite era ${limite}): precisa virar devolução`
        : resta <= 0 ? `Último dia: o prazo vence hoje (${limite})` : `${resta > 1 ? 'Faltam' : 'Falta'} ${resta} dia${resta > 1 ? 's' : ''} para os ${Catalogo.PRAZO_DIAS} dias (até ${limite})`;
      // "10 DIAS RESTANTES" … "1 DIA RESTANTE": com 1 dia (ou menos) o relógio fica vermelho e treme
      const rotulo = prazo === 'vencido' ? 'Prazo vencido'
        : resta <= 0 ? 'Último dia'
          : `${resta} ${resta === 1 ? 'dia restante' : 'dias restantes'}`;
      const urgente = prazo === 'vencido' || resta <= 1;
      return `<span class="nc-relogio ${urgente ? 'rel-urgente' : ''}" title="${texto}" aria-label="${texto}" tabindex="0">${ic('relogio')}<span class="rel-txt">${rotulo}</span></span>`;
    }
    if (Catalogo.tipo(v.tipo)?.critico && !Catalogo.saiu(v)) return `<span class="nc-prazo critico" title="Extravio: encaminhar ao setor GRIS">${ic('sirene')} GRIS</span>`;
    return '';
  },

  classesExtras(v) {
    const prazo = Catalogo.prazo(v);
    return [
      prazo && prazo !== 'ok' ? `prazo-${prazo}` : '',
      Catalogo.tipo(v.tipo)?.critico && !Catalogo.saiu(v) ? 'nc-critico' : '',
      Catalogo.daTransportadora(v.tipo) ? 'nc-transp' : '',
    ].join(' ');
  },

  /** Selo dos tickets de outra transportadora (o caminhãozinho e o aviso). */
  seloTransp(v) {
    if (!Catalogo.daTransportadora(v.tipo)) return '';
    return `<span class="nc-transp-selo" title="Caixa de outra transportadora${v.transportadora ? `: ${this.esc(v.transportadora)}` : ''}">${ic('caminhao')}Outra transportadora</span>`;
  },

  /** Carimbo de saída: só o status e a data. */
  carimbo(v, grande = false) {
    if (!Catalogo.saiu(v)) return '';
    const st = Catalogo.statusDe(v.status);
    return `<div class="carimbo-resolvido carimbo-${v.status} ${grande ? 'grande' : ''}" role="img" aria-label="${st.titulo} em ${this.dataBr(v.data_saida)}">
      <b>${st.titulo}</b><small>${this.dataBr(v.data_saida)}</small></div>`;
  },

  /** Ícone de onde a caixa está (na faixa do ticket). */
  /** Marcador do mês: do mês anterior = carimbo desbotado com o nome do mês ("NOVEMBRO"); na consulta, só o mês. */
  marcaMes(v, mostrar = false) {
    if (!v.ciclo_titulo || (!v.anterior && !mostrar)) return '';
    // já carimbado (Tratado, Devolução…): fica só o carimbo de saída, o do mês anterior some
    if (v.anterior && Catalogo.saiu(v)) return '';
    if (v.anterior) return this.mesVelho(v);
    return `<span class="tkp-mes" title="${this.esc(`Mês: ${v.ciclo_titulo}`)}">${ic('relogio')}${this.esc(v.ciclo_titulo)}</span>`;
  },
  /** Carimbo do mês anterior (ticket ou pacote): o nome do mês, torto e desbotado. */
  mesVelho(v, pacote = false) {
    const id = v.ciclo || Catalogo.cicloDoTexto(v.ciclo_titulo || '');
    const mes = id ? Catalogo.nomeMes(id) : 'Mês anterior';
    const dica = pacote
      ? `Pacote do mês anterior (${v.ciclo_titulo || mes}): passou para o mês atual com os mesmos #IDs`
      : `Do mês anterior (${v.ciclo_titulo || mes}): passou para o mês atual com o mesmo #ID`;
    return `<span class="pacote-mes-velho ${pacote ? '' : 'mes-velho-ticket'}" title="${this.esc(dica)}" aria-label="${this.esc(dica)}">${this.esc(mes.toUpperCase())}</span>`;
  },
  mesDoPacoteVelho(v) { return this.mesVelho(v, true); },

  /** Nome do status para os cards ("Aguardando entrega realizada" → "Aguardando..."). */
  statusCurto(id) { const st = Catalogo.statusDe(id); return st ? (st.curto || st.titulo) : ''; },

  /** Status só com o ícone colorido (as mesmas cores da escolha do status ao inserir). Passe o mouse: o nome. */
  statusIcone(id) {
    const st = Catalogo.statusDe(id);
    if (!st) return '';
    return `<span class="st-ico nc-st st-${st.id}" role="img" title="${this.esc(st.titulo)}" aria-label="Status: ${this.esc(st.titulo)}">${ic(st.ic)}</span>`;
  },

  /** Nome do cliente na faixa colorida (sem a logo: ela fica no corpo, à direita). */
  nomeNaFaixa(nome, { icone = '' } = {}) {
    return `<span class="tkp-pri tkp-cliente" title="${this.esc(nome)}">${icone}${this.esc(nome)}</span>`;
  },

  /** Cartão de cliente (tela Clientes, Registrar em sequência…): o quadradinho com a logo, ou a inicial na cor dele. */
  inicialCliente(c) {
    const logo = Catalogo.logoOk(c?.logo);
    return logo
      ? `<span class="cli-inicial com-logo" aria-hidden="true"><img src="${logo}" alt="" draggable="false" /></span>`
      : `<span class="cli-inicial" aria-hidden="true">${this.esc(String(c?.nome || '?').trim().charAt(0).toUpperCase())}</span>`;
  },
  /** style="" do cartão de cliente: a cor (e o degradê/listras) do cadastro na lateral e na inicial. */
  estiloCartaoCliente(c) {
    const cor = /^#[0-9a-f]{6}$/i.test(c?.cor || '') ? c.cor : '#A39A7C';
    return `--cor:${cor}; --cor-tinta:${Catalogo.tintaPara(cor)}; ${Catalogo.estiloCliente(c, { angulo: 180 })}`;
  },

  /** Lugar fixo da logo (à direita do corpo). Sem logo, o espaço fica vazio. */
  logoNoCorpo(x) {
    return `<span class="tkp-cli-logo" aria-hidden="true">${this.temLogo(x) ? this.logoMini(x, 'tkp-logo') : ''}</span>`;
  },

  seloLocal(v) {
    const l = Catalogo.local(v.local);
    if (!l) return '';
    return `<span class="tkp-local" title="${this.esc(l.titulo)}" aria-label="Está em: ${this.esc(l.titulo)}">${ic(this.iconeLocal(v.local))}</span>`;
  },

  /**
   * Ticket padrão.
   * caixa: 'mesa' | 'hist' | null (caixinha de seleção) · marcado · giro (graus) · clique (abre no centro/modal)
   * enxuto: só tipo, NF e destino (bandeja "Saíram hoje")
   */
  padrao(v, { i = 0, giro = 0, caixa = null, marcado = false, clique = true, classe = '', carimbo = null, enxuto = false, mes = false } = {}) {
    const esc = this.esc;
    const comCarimbo = carimbo ?? Catalogo.saiu(v);
    const rotulo = `Volume ${v.codigo}: ${v.tipo_titulo}, ${v.status_titulo}, ${v.local_titulo}, ${v.cliente_nome || 'sem cliente'}`;
    const caixinha = caixa ? `
      <label class="tkp-caixa" title="${caixa === 'hist' ? 'Marcar para tirar da bandeja' : 'Marcar para excluir'}">
        <input type="checkbox" data-marcar="${v.numero}" ${caixa === 'hist' ? 'data-lista="hist"' : ''} ${marcado ? 'checked' : ''} aria-label="Marcar ${esc(v.codigo)}" />
        <span aria-hidden="true">${ic('check')}</span>
      </label>` : '';
    /* Desenho do ticket (o pacote segue o mesmo): cada informação tem o SEU lugar, nada tampa nada.
       ┌ faixa ─ [caixinha] #ID (mês) ············· [ícone do local] NOME DO CLIENTE ┐
       │ [ícone do tipo] Nome do tipo                                  [logo do     ] │
       │                 NF 123456                                     [ cliente    ] │
       │ [dias restantes]                                                             │
       ├ picote ──────────────────────────────────────────────────────────────────────┤
       │ [ícone do status] Entrou 12/11 · há 3 dias            ┌ espaço do carimbo ┐  │
       └───────────────────────────────────────────────────────└───────────────────┘──┘ */
    const ref = v.nf ? `NF ${v.nf}` : v.pedido ? `Pedido ${v.pedido}` : 'NF —';
    const nomeCliente = v.cliente_nome || 'Sem cliente';
    // outra transportadora: o nome dela no lugar do tipo (o selo embaixo diz que é de outra transportadora)
    const transp = Catalogo.daTransportadora(v.tipo);
    const titulo = transp ? (v.transportadora || v.tipo_titulo) : v.tipo_titulo;
    const dias = Catalogo.dias(v);
    const quanto = Catalogo.saiu(v)
      ? (dias === 0 ? 'saiu no mesmo dia' : `ficou ${dias} dia${dias > 1 ? 's' : ''}`)
      : '';   // aberto: só a data de entrada, sem os dias
    const entrou = `Entrou ${new Date(v.data_entrada).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}${quanto ? ` · ${quanto}` : ''}`;
    const statusOuDestino = enxuto
      ? `<span class="tkp-destino">${ic(this.iconeLocal(v.local))} ${esc(v.local_titulo)}</span>`
      : this.statusIcone(v.status);
    // o mês anterior é um carimbo (vai no espaço do carimbo); o mês da consulta é uma etiqueta na faixa
    const mesHtml = this.marcaMes(v, mes);
    const mesNaFaixa = mesHtml && !v.anterior ? mesHtml : '';
    const mesCarimbo = mesHtml && v.anterior ? mesHtml : '';
    const prazo = enxuto ? '' : (this.aviso(v) || this.seloTransp(v));
    return `
      <li class="tkp-item ${comCarimbo ? 'tkp-hist' : ''} ${enxuto ? 'tkp-enxuto' : ''} ${marcado ? 'marcado' : ''} ${v.anterior && !comCarimbo ? 'tkp-antigo' : ''} ${this.classesExtras(v)} ${classe}" style="--i:${i}; --giro:${giro}deg" data-numero="${v.numero}">
        <div class="tkp-sombra">
          <article class="tkp tkp-v2 ticket pri-cliente" style="${Catalogo.estiloCliente(v)}">
            <header class="tkp-faixa"><span class="tkp-codigo">${esc(v.codigo)}</span>${mesNaFaixa}
              <span class="tkp-faixa-dir">${this.seloLocal(v)}${this.nomeNaFaixa(nomeCliente)}</span></header>
            <div class="tkp-corpo ${prazo ? 'com-prazo' : ''}">
              <div class="tkp-tipo-linha">
                <span class="mini-ico">${Catalogo.icone(v.tipo)}</span>
                <div class="tkp-tipo"><strong title="${esc(transp ? `${v.tipo_titulo}: ${titulo}` : titulo)}">${esc(titulo)}</strong><span class="tk-mono">${esc(ref)}</span></div>
              </div>
              ${this.logoNoCorpo(v)}
              <span class="tkp-prazo">${prazo}</span>
            </div>
            <span class="ticket-picote"></span>
            <footer class="tkp-rodape">
              <span class="tkp-linha-st">${statusOuDestino}
                <span class="tkp-quando" title="${esc(`Entrou em ${this.dataHoraBr(v.data_entrada)}`)}">${esc(entrou)}</span></span>
            </footer>
            <span class="tkp-vaga-carimbo" aria-hidden="true"></span>
            ${comCarimbo ? this.carimbo(v) : mesCarimbo}
          </article>
          ${clique ? `<button type="button" class="tkp-abrir" data-ver="${v.numero}" aria-label="${esc(rotulo)}. Abrir"></button>` : ''}
          ${caixinha}
        </div>
      </li>`;
  },

  /* ---------- Pacote de tickets (Registro em sequência) ----------
     As peças registradas na mesma leva têm o mesmo "pacote". Na mesa e no
     Histórico elas aparecem como UM cartão; clicando, abre com todas dentro. */

  /**
   * Junta os volumes do mesmo pacote, na ordem da lista.
   * Devolve [{ volume }] ou [{ pacote, membros }]. Pacote com 1 peça só vira ticket normal.
   */
  agrupar(lista) {
    // quem já saiu do setor (ex.: um ticket do pacote foi Tratado sozinho) se separa dos que
    // continuam na mesa: o pacote fica com um a menos e o ticket que saiu aparece solto
    const chave = (v) => `${v.pacote}|${Catalogo.saiu(v) ? 'fora' : 'dentro'}`;
    const grupos = new Map();
    lista.forEach((v) => { if (v.pacote) (grupos.get(chave(v)) || grupos.set(chave(v), []).get(chave(v))).push(v); });
    const feitos = new Set();
    const saida = [];
    for (const v of lista) {
      const g = v.pacote ? grupos.get(chave(v)) : null;
      if (g && g.length > 1) {
        if (feitos.has(chave(v))) continue;
        feitos.add(chave(v));
        saida.push({ pacote: v.pacote, membros: g.slice().sort(TicketUI.ordemNoPacote) });
      } else {
        saida.push({ volume: v });
      }
    }
    return saida;
  },

  /** Ordem dentro do pacote: o mês primeiro (os do mês anterior antes), depois o #ID. */
  ordemNoPacote(a, b) { return String(a.ciclo || '').localeCompare(String(b.ciclo || '')) || (a.id_ciclo ?? a.numero) - (b.id_ciclo ?? b.numero); },

  /** "#324 a 329": do menor ao maior #ID (mesmo que algum ticket tenha saído do meio).
   *  Ticket de outro mês inserido no pacote ganha a faixa dele: "#324 a 329 · #022". */
  faixaCodigos(membros) {
    if (!membros.length) return '';
    const meses = new Map();
    membros.slice().sort(this.ordemNoPacote).forEach((v) => { const c = String(v.ciclo || ''); (meses.get(c) || meses.set(c, []).get(c)).push(v); });
    return [...meses.values()].map((ordem) => {
      const primeiro = ordem[0].codigo;
      const ultimo = ordem[ordem.length - 1].codigo;
      return ordem.length === 1 || primeiro === ultimo ? primeiro : `${primeiro} a ${String(ultimo).replace(/^#/, '')}`;
    }).join(' · ');
  },

  /** "pct-007" → "PCT 007" (pacotes antigos, sem número, ficam só "Pacote"). */
  codigoPacote(id) {
    const m = /^pct-(\d+)$/.exec(String(id || ''));
    return m ? `PCT ${m[1]}` : 'Pacote';
  },

  /** Cabeça do pacote aberto com vários clientes: um chip (na cor) por cliente. Um cliente só: nada. */
  clientesDoPacote(membros) {
    const vistos = new Map();
    membros.forEach((x) => { const nome = x.cliente_nome || 'Sem cliente'; if (!vistos.has(nome)) vistos.set(nome, { v: x, n: 0 }); vistos.get(nome).n += 1; });
    if (vistos.size < 2) return '';
    return `<p class="pacote-clientes" aria-label="Pacote com ${vistos.size} clientes">${ic('equipe')} <b>${vistos.size} clientes</b>
      ${[...vistos].map(([nome, c]) => `<span class="pacote-cliente-chip" style="${Catalogo.estiloCliente(c.v)}">${this.logoMini(c.v)}${this.esc(nome)} <small>${c.n}</small></span>`).join('')}</p>`;
  },

  /**
   * Cartão do pacote: tickets empilhados e amarrados com barbante. Mesmo tamanho de um ticket.
   * caixa: mostra a caixinha de seleção (marca todos os tickets do pacote de uma vez).
   */
  pacote(membros, { i = 0, giro = 0, classe = '', caixa = false, marcado = false } = {}) {
    const esc = this.esc;
    const v = membros[0];
    const n = membros.length;
    const saiu = membros.every((x) => Catalogo.saiu(x));
    const status = [...new Set(membros.map((x) => x.status_titulo))].join(' / ');
    const rotulo = `Pacote de ${n} tickets ${this.faixaCodigos(membros)}: ${v.tipo_titulo}, ${status}`;
    // o cliente do pacote: nome no canto e a cor dele na faixa de cima (vários clientes: cor neutra)
    const clientes = [...new Set(membros.map((x) => x.cliente_nome || 'Sem cliente'))];
    const umCliente = clientes.length === 1;
    const corPacote = umCliente ? v.cliente_cor : '';
    const nomeCliente = umCliente ? clientes[0] : `${clientes.length} clientes`;
    // vários clientes: a faixa fica listrada na diagonal com a cor de cada um (até 4) e o cartão fica cinza, com borda tracejada
    const coresMistas = umCliente ? [] : [...new Set(membros.map((x) => (/^#[0-9a-f]{6}$/i.test(x.cliente_cor || '') ? x.cliente_cor : '#A39A7C')))].slice(0, 4);
    const faixaMista = coresMistas.length
      ? `--faixa-mista:repeating-linear-gradient(135deg,${coresMistas.map((c, k) => `${c} ${k * 16}px ${(k + 1) * 16}px`).join(',')});` : '';
    // carimbado (todos saíram): o carimbo de saída fica no lugar do carimbo do mês anterior
    const antigo = saiu ? null : membros.find((x) => x.anterior);
    const statusIds = [...new Set(membros.map((x) => x.status))];
    const locais = [...new Map(membros.map((x) => [x.local, x])).values()];
    // na mesa só a data de entrada ("Entrou 04/12"), sem os dias
    const entrou = `Entrou ${new Date(v.data_entrada).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}`;
    return `
      <li class="tkp-item tkp-pacote-item ${saiu ? 'tkp-hist' : ''} ${caixa ? 'com-caixa' : ''} ${marcado ? 'marcado' : ''} ${antigo ? 'tkp-antigo' : ''} ${classe}" style="--i:${i}; --giro:${giro}deg" data-numero="p:${esc(v.pacote)}" data-pacote="${esc(v.pacote)}" data-membros="${membros.map((x) => x.numero).join(',')}">
        <div class="tkp-sombra">
          <article class="tkp tkp-v2 ticket tkp-pacote pri-cliente ${corPacote ? 'com-cor' : ''} ${umCliente ? '' : 'pacote-misto'}" style="${corPacote ? Catalogo.estiloCliente(v) : faixaMista}">
            <header class="tkp-faixa"><span class="tkp-codigo">${esc(this.codigoPacote(v.pacote))}</span>
              <span class="tkp-faixa-dir">${locais.map((x) => this.seloLocal(x)).join('')}${umCliente
                ? this.nomeNaFaixa(nomeCliente)
                : `<span class="pacote-cliente" title="${esc(clientes.join(', '))}">${ic('equipe')}${esc(nomeCliente)}</span>`}</span></header>
            <div class="tkp-corpo">
              <div class="tkp-tipo-linha">
                <span class="mini-ico">${Catalogo.icone(v.tipo)}</span>
                <div class="tkp-tipo"><strong title="${esc(v.tipo_titulo)}">${esc(v.tipo_titulo)}</strong><span class="tk-mono">${esc(this.faixaCodigos(membros))}</span></div>
              </div>
              ${umCliente ? this.logoNoCorpo(v) : '<span class="tkp-cli-logo" aria-hidden="true"></span>'}
            </div>
            <span class="ticket-picote"></span>
            <footer class="tkp-rodape">
              <span class="tkp-linha-st">${statusIds.map((s) => this.statusIcone(s)).join('')}
                <span class="tkp-quando" title="${esc(`Entrou em ${this.dataHoraBr(v.data_entrada)}`)}">${esc(entrou)}</span></span>
            </footer>
            <span class="pacote-barbante" aria-hidden="true"></span>
            <span class="pacote-etiqueta" aria-hidden="true">${n}</span>
            ${antigo ? this.mesDoPacoteVelho(antigo) : ''}
            ${saiu ? this.carimbo(membros.slice().sort((a, b) => String(b.data_saida || '').localeCompare(String(a.data_saida || '')))[0]) : ''}
          </article>
          <button type="button" class="tkp-abrir" data-abrir-pacote="${esc(v.pacote)}" data-pacote-fora="${saiu ? 1 : 0}" aria-label="${esc(rotulo)}. Abrir o pacote"></button>
          ${caixa ? `<label class="tkp-caixa" title="Marcar o pacote inteiro (${n} tickets) para excluir">
            <input type="checkbox" data-marcar-pacote="${esc(v.pacote)}" ${marcado ? 'checked' : ''} aria-label="Marcar o pacote ${esc(this.codigoPacote(v.pacote))}" />
            <span aria-hidden="true">${ic('check')}</span>
          </label>` : ''}
        </div>
      </li>`;
  },

  /** Linhas [rótulo, valor já escapado] do ticket grande de um volume salvo. */
  dadosDe(v) {
    const esc = this.esc;
    return [
      ['DATA (E)', this.dataHoraBr(v.data_entrada)],
      ['DATA (S)', v.data_saida ? this.dataHoraBr(v.data_saida) : '—'],
      ['Cliente', esc(v.cliente_nome || '—')],
      ['CNPJ', esc(v.cnpj ? Catalogo.formatarCnpj(v.cnpj) : '—')],
      ['Nota fiscal', esc(v.nf || '—')],
      ['Série', esc(v.serie || '—')],
      Catalogo.daTransportadora(v.tipo) ? ['Transportadora', esc(v.transportadora || '—')] : ['AWB', esc(v.awb || '—')],
      ['Local', esc(v.local_titulo)],
      ['Inserido por', esc(v.criado_por || '—')],
    ];
  },

  /**
   * Ticket grande. d: { codigo, tipo, status, local?, clienteCor (a cor, o cliente ou o volume), clienteNome, dados, nota, carimbo, compacto, aviso, transportadora? }
   */
  grande(d) {
    const esc = this.esc;
    const st = Catalogo.statusDe(d.status);
    return `
      <div class="ticket-palco">
        <article class="card ticket tk ${d.compacto ? 'tk-compacto' : ''} pri-cliente ${d.extra || ''}" style="${Catalogo.estiloCliente(d.clienteCor)}">
          <header class="tk-faixa">
            <span class="tk-marca">M-<b>Utility</b> · Controle NC</span>
            ${this.nomeNaFaixa(d.clienteNome || 'Sem cliente')}
            <!-- presa embaixo do nome do cliente, à direita (não depende da largura da tela): a logo e, embaixo dela, os dias restantes -->
            <div class="tk-lado">${d.aviso || ''}</div>
          </header>
          <div class="tk-cabeca">
            <div class="tk-numero ${d.codigo ? '' : 'rascunho'}" data-numero>${d.codigo ? esc(d.codigo) : '#···'}</div>
            <div class="tk-tipo">
              <span class="mini-ico">${Catalogo.icone(d.tipo)}</span>
              <div><strong>${esc(Catalogo.tipo(d.tipo)?.titulo || '')}</strong>
                ${d.transportadora ? `<b class="tk-transp-nome">${esc(d.transportadora)}</b>` : ''}
                <span class="tk-st">${this.statusIcone(d.status)}</span></div>
            </div>
          </div>
          <span class="ticket-picote"></span>
          <dl class="tk-dados">${d.dados.map(([r, v]) => `<div><dt>${r}</dt><dd>${v}</dd></div>`).join('')}</dl>
          ${this.codigoCaixa(d.codigoCaixa)}
          <div class="codigo-barras"></div>
          ${d.carimbo || ''}
        </article>
      </div>`;
  },

  /** Ticket grande de um volume salvo. */
  grandeDe(v, { compacto = true } = {}) {
    return this.grande({
      compacto, codigo: v.codigo, tipo: v.tipo, status: v.status,
      clienteCor: v, clienteNome: v.cliente_nome,
      dados: this.dadosDe(v), nota: v.nota, carimbo: this.carimbo(v, true), codigoCaixa: this.codigoDe(v),
      transportadora: Catalogo.daTransportadora(v.tipo) ? v.transportadora : '',
      aviso: this.aviso(v) + this.seloTransp(v) + this.marcaMes(v), extra: `${this.classesExtras(v)} ${v.anterior && !Catalogo.saiu(v) ? 'tk-antigo' : ''}`,
    });
  },

  alinharPicotes(raiz = document) {
    raiz.querySelectorAll('.tk').forEach((t) => {
      const picote = t.querySelector('.ticket-picote');
      if (picote) t.style.setProperty('--corte', `${picote.offsetTop + 1}px`);
    });
  },

  /** Linha do tempo do volume (mudanças registradas). */
  linhaDoTempo(v) {
    const itens = (v.historico || []).slice().reverse();
    if (!itens.length) return '';
    return `<ol class="nc-tempo">${itens.map((h) => `
      <li><time>${this.dataHoraBr(h.em)}</time><span>${this.esc(h.texto)}</span><small>${this.esc(h.por || '')}</small></li>`).join('')}</ol>`;
  },

  _modal: null,
  /** Abre o volume num modal (histórico e estatísticas). */
  abrir(v, { acoes = '', barra = '' } = {}) {
    if (!this._modal) {
      this._modal = document.createElement('dialog');
      this._modal.className = 'modal modal-ticket';
      this._modal.addEventListener('click', (e) => {
        if (e.target.closest('[data-nota-modal]')) { const x = this._modalVolume; if (x) this.lerNota(x.nota, x.codigo, x.anexos); return; }
        if (e.target === this._modal || e.target.closest('[data-fechar-modal]')) this._modal.close();
      });
      document.body.appendChild(this._modal);
    }
    this._modalVolume = v;
    // sem barra própria (estatísticas, localizar), a nota fica ao lado de Fechar
    const nota = this.botaoNota(v, 'data-nota-modal');
    this._modal.innerHTML = `
      <div class="modal-conteudo">
        <header class="modal-topo ${barra ? 'com-barra' : ''}">
          <h2>${ic('olho')} Volume ${this.esc(v.codigo)}</h2>
          ${barra ? `<div class="modal-barra">${barra}</div>` : '<button type="button" class="btn btn-ghost btn-sm" data-fechar-modal aria-label="Fechar"><i class="ic ic-x" aria-hidden="true"></i></button>'}
        </header>
        ${this.grandeDe(v)}
        ${v.historico?.length ? `<details class="nc-tempo-caixa"><summary>${ic('relogio')} Linha do tempo (${v.historico.length})</summary>${this.linhaDoTempo(v)}</details>` : ''}
        <div class="modal-acoes">${barra ? '' : nota}${acoes}<button type="button" class="btn" data-fechar-modal>Fechar</button></div>
      </div>`;
    this._modal.showModal();
    this.alinharPicotes(this._modal);
    return this._modal;
  },

  /** Filtros das telas de lista. */
  filtrar(lista, { termo = '', tipo = '', status = '', cliente = '', local = '', situacao = '' } = {}) {
    return lista.filter((v) => {
      if (tipo && v.tipo !== tipo) return false;
      if (status && v.status !== status) return false;
      if (local && v.local !== local) return false;
      if (cliente && (v.cliente_nome || '') !== cliente) return false;
      if (situacao === 'no-setor' && Catalogo.saiu(v)) return false;
      if (situacao === 'saiu' && !Catalogo.saiu(v)) return false;
      if (situacao === 'vencido' && Catalogo.prazo(v) !== 'vencido') return false;
      return Busca.volume(v, termo);
    });
  },

  /** Opções de <select> (sem repetir), já escapadas. */
  opcoes(valores, rotuloTodos) {
    const unicos = [...new Set(valores.filter(Boolean))].sort((a, b) => a.localeCompare(b));
    return `<option value="">${rotuloTodos}</option>${unicos.map((v) => `<option value="${this.esc(v)}">${this.esc(v)}</option>`).join('')}`;
  },
};

window.TicketUI = TicketUI;

/** Mesmo dia (horário local)? */
window.mesmoDia = (iso, ref = new Date()) => {
  if (!iso) return false;
  const d = new Date(iso);
  return d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth() && d.getDate() === ref.getDate();
};

/* ---------- DANFE / pedido em cima do código de barras, com botão de copiar ---------- */
Object.assign(TicketUI, {
  iconeLocal(id) {
    return { prateleira: 'prateleira', 'pallet-dentro': 'pallet-dentro', 'pallet-fora': 'pallet-fora', crossdocking: 'caminhao', 'setor-devolucao': 'atualizar', gris: 'escudo' }[id] || 'pacote';
  },
  /** { rotulo, texto (formatado), copiar (o que vai para o Ctrl+C) } */
  codigoDe(v) {
    if (v.chave) return { rotulo: 'DANFE', texto: Catalogo.formatarChave(v.chave), copiar: v.chave };
    if (v.pedido) return { rotulo: 'Pedido', texto: v.pedido, copiar: v.pedido };
    return null;
  },
  /** Última coluna das tabelas (mesa, pacote, histórico): copiar a DANFE (ou pedido) da linha sem abrir o ticket. */
  thCopiar: '<th scope="col" class="col-copiar">COPIAR</th>',
  tdCopiar(v) {
    const c = this.codigoDe(v);
    if (!c) return '<td class="col-copiar">—</td>';
    return `<td class="col-copiar"><button type="button" class="btn btn-sm tk-copiar tab-copiar" data-copiar="${this.esc(c.copiar)}" title="Copiar ${this.esc(c.rotulo)} do ${this.esc(v.codigo)}" aria-label="Copiar ${this.esc(c.rotulo)} do ${this.esc(v.codigo)}">${ic('copiar')} Copiar</button></td>`;
  },
  codigoCaixa(c) {
    if (!c) return '';
    return `
      <div class="tk-codigo-caixa">
        <div class="tk-codigo-texto"><small>${this.esc(c.rotulo)}</small><b class="tk-mono">${this.esc(c.texto)}</b></div>
        <button type="button" class="btn btn-sm tk-copiar" data-copiar="${this.esc(c.copiar)}" title="Copiar ${this.esc(c.rotulo)} (Ctrl+C)">${ic('copiar')} Copiar</button>
      </div>`;
  },
});

document.addEventListener('click', async (e) => {
  const botao = e.target.closest('[data-copiar]');
  if (!botao) return;
  e.stopPropagation();
  // na tabela: a linha do último Copiar fica marcada (a pessoa não se perde ao voltar do aplicativo do trabalho)
  const linha = botao.closest('tr');
  if (linha) {
    linha.closest('table')?.querySelectorAll('tr.ultimo-copiado').forEach((tr) => tr.classList.remove('ultimo-copiado'));
    linha.classList.add('ultimo-copiado');
    TicketUI.ultimoCopiado = linha.dataset.numero || linha.dataset.verNf || linha.dataset.ver || null;
  }
  try {
    await navigator.clipboard.writeText(botao.dataset.copiar);
    botao.innerHTML = `${ic('check')} Copiado`;
    botao.classList.add('copiado');
  } catch {
    botao.textContent = 'Não copiou';
  }
  setTimeout(() => { botao.innerHTML = `${ic('copiar')} Copiar`; botao.classList.remove('copiado'); }, 1800);
});

/* ---------- "Ler nota": a nota aparece num papelzinho (como a nota do colaborador no HelpIA) ---------- */
TicketUI.lerNota = function lerNota(texto, de = '', anexos = []) {
  let d = document.getElementById('modalNotaPapel');
  if (!d) {
    d = document.createElement('dialog');
    d.id = 'modalNotaPapel';
    d.className = 'modal modal-nota-papel';
    d.addEventListener('click', (e) => {
      const foto = e.target.closest('[data-nota-foto]');
      if (foto) { e.stopPropagation(); if (window.Anexos) Anexos.ampliar(foto.dataset.notaFoto); return; }
      if (e.target === d || e.target.closest('[data-fechar-nota]')) d.close();
    });
    document.body.appendChild(d);
  }
  const fotos = (anexos || []).filter((a) => a && a.id);
  // imagem(ns) em cima, mensagem embaixo, no mesmo papelzinho
  d.innerHTML = `
    <div class="nota-papel">
      <span class="nota-fita" aria-hidden="true"></span>
      <header><strong>${ic('documento')} Nota${de ? ` do volume ${this.esc(de)}` : ''}</strong>
        <button type="button" class="btn btn-ghost btn-sm" data-fechar-nota aria-label="Fechar">${ic('x')}</button></header>
      ${fotos.length ? `<div class="nota-fotos ${fotos.length > 1 ? 'varias' : ''}">${fotos.map((a) => `
        <button type="button" class="nota-foto anexo" data-nota-foto="${this.esc(a.id)}" title="Ampliar a imagem">
          <img alt="${this.esc(a.nome || 'Imagem anexada')}" data-anexo="${this.esc(a.id)}" /></button>`).join('')}</div>` : ''}
      ${texto ? `<p class="nota-papel-texto">${this.esc(texto)}</p>` : ''}
    </div>`;
  if (fotos.length && window.Anexos) Anexos.preencher(d);
  d.showModal();
};

/** Tecla "Ver nota" (texto e/ou imagens) de um volume; vazio se ele não tiver nenhum dos dois. */
TicketUI.botaoNota = function botaoNota(v, atributos = '') {
  const fotos = v.anexos?.length || 0;
  if (!v.nota && !fotos) return '';
  const dica = fotos ? `Ver a nota e ${fotos > 1 ? `as ${fotos} imagens` : 'a imagem'}` : 'Ler a nota deste volume';
  return `<button type="button" class="btn btn-ver-nota" ${atributos} title="${dica}">${ic('documento')} Ver nota${fotos ? ` <span class="nota-qtd" aria-label="${fotos} imagem(ns)">${fotos}</span>` : ''}</button>`;
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ler-nota]');
  if (!b) return;
  e.stopPropagation();
  TicketUI.lerNota(b.dataset.lerNota, b.dataset.lerNotaDe);
});

/* ---------- Tabelas sem corte (Controle NC, Enviar E-mail, Histórico, Controle de NF, Crossdocking) ----------
   Com o M-Utility em meia tela, a tabela não fica cortada nem rola para o lado à toa:
   se as colunas não cabem, ela encolhe inteira (zoom) até caber na largura que sobrou.
   Só se ficar pequena demais (menos de 60%) é que ela para de encolher e rola para o lado.
   Vale para toda .tabela-rolagem da página: na troca de tela, ao redimensionar a janela
   e quando a lateral (Helpy) aparece ou some. */
TicketUI.ZOOM_MIN_TABELA = 0.6;
TicketUI.encaixarTabela = (rolagem) => {
  const tabela = rolagem?.querySelector('table');
  if (!tabela || !rolagem.isConnected) return;
  rolagem.style.zoom = '';
  rolagem.classList.remove('tabela-rola');
  const cs = getComputedStyle(rolagem);
  const cabe = rolagem.clientWidth - parseFloat(cs.paddingLeft || 0) - parseFloat(cs.paddingRight || 0);
  if (cabe <= 0) return;   // escondida
  const precisa = tabela.offsetWidth;
  if (precisa <= cabe + 1) return;
  const zoom = cabe / precisa;
  rolagem.style.zoom = Math.max(TicketUI.ZOOM_MIN_TABELA, zoom).toFixed(3);
  if (zoom < TicketUI.ZOOM_MIN_TABELA) rolagem.classList.add('tabela-rola');
};
(() => {
  let pedido = 0;
  const todas = () => document.querySelectorAll('.tabela-rolagem');
  const observadas = new WeakSet();
  const ro = 'ResizeObserver' in window ? new ResizeObserver(() => agendar()) : null;
  function encaixarTodas() {
    pedido = 0;
    todas().forEach((r) => {
      const pai = r.parentElement;
      if (ro && pai && !observadas.has(pai)) { observadas.add(pai); ro.observe(pai); }
      TicketUI.encaixarTabela(r);
    });
  }
  function agendar() { if (!pedido) pedido = requestAnimationFrame(encaixarTodas); }
  const ligar = () => {
    new MutationObserver((mudancas) => {
      // só o que mexe nas tabelas (o zoom que esta função põe não conta: é atributo, não filho)
      if (mudancas.some((m) => m.target.closest?.('.tabela-rolagem') || [...m.addedNodes].some((n) => n.nodeType === 1 && (n.matches('.tabela-rolagem') || n.querySelector?.('.tabela-rolagem'))))) agendar();
    }).observe(document.body, { childList: true, subtree: true });
    addEventListener('resize', agendar);
    document.fonts?.ready.then(agendar);
    agendar();
  };
  if (document.body) ligar(); else document.addEventListener('DOMContentLoaded', ligar);
})();
