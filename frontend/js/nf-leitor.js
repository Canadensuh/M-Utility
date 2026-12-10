/* =========================================================
   nf-leitor.js — lê o que está ESCRITO dentro do PDF da nota
   O cliente manda a nota com o nome que quiser ("006392.pdf",
   "etiqueta_01.pdf", "etiqueta_NF_006402.pdf",
   "NF_006373_Edson_Viana_Filho.pdf"…), então o nome do arquivo
   não basta: o pdf.js tira o texto da página e daqui saem a NF,
   o pedido, o rastreio, o destinatário e o remetente.
   Funciona com a etiqueta dos Correios (Bling) em qualquer lugar
   da folha e também com a DANFE (chave de acesso de 44 dígitos).
   Uso: const linhas = await NfLeitor.linhas(pdfjsLib, bytes);
        const info = NfLeitor.ler(linhas);
   ========================================================= */

const NfLeitor = {
  /** O texto das primeiras páginas, em linhas (de cima para baixo, da esquerda para a direita). */
  async linhas(lib, bytes, { paginas = 2 } = {}) {
    const doc = await lib.getDocument({ data: bytes, isEvalSupported: false }).promise;
    const saida = [];
    try {
      for (let p = 1; p <= Math.min(paginas, doc.numPages); p++) {
        const pagina = await doc.getPage(p);
        const { items } = await pagina.getTextContent();
        const pedacos = items.filter((i) => i.str && i.str.trim())
          .map((i) => ({ x: i.transform[4], y: i.transform[5], h: Math.abs(i.transform[3]) || 8, w: i.width || 0, t: i.str }));
        // mesma altura (com folga de meia letra) = mesma linha
        pedacos.sort((a, b) => b.y - a.y || a.x - b.x);
        const grupos = [];
        pedacos.forEach((q) => {
          const g = grupos.find((x) => Math.abs(x.y - q.y) <= Math.max(2, Math.min(x.h, q.h) * 0.45));
          if (g) g.itens.push(q); else grupos.push({ y: q.y, h: q.h, itens: [q] });
        });
        grupos.sort((a, b) => b.y - a.y).forEach((g) => {
          g.itens.sort((a, b) => a.x - b.x);
          let linha = '';
          let fim = null;
          g.itens.forEach((q) => {
            // espaço entre pedaços afastados (colunas diferentes ganham dois espaços)
            if (fim !== null) linha += q.x - fim > g.h * 2 ? '  ' : q.x - fim > g.h * 0.15 && !/\s$/.test(linha) ? ' ' : '';
            linha += q.t;
            fim = q.x + q.w;
          });
          linha = linha.replace(/\s+$/, '');
          if (linha.trim()) saida.push(linha);
        });
        pagina.cleanup?.();
      }
    } finally { doc.destroy?.(); }
    return saida;
  },

  /** NF com 6 dígitos, como vem na etiqueta (6392 → 006392). */
  numero(d) {
    const s = String(d || '').replace(/\D/g, '');
    if (!s) return '';
    const n = String(Number(s));
    return n.length < 6 ? n.padStart(6, '0') : n;
  },

  /** Rastreio dos Correios: AE268030394BR → "AE 268 030 394 BR". */
  rastreioBonito(r) {
    const m = String(r || '').match(/^([A-Z]{2})(\d{3})(\d{3})(\d{3})([A-Z]{2})$/);
    return m ? `${m[1]} ${m[2]} ${m[3]} ${m[4]} ${m[5]}` : String(r || '');
  },

  /**
   * O que dá para tirar das linhas:
   * { nf, volume, pedido, lojaVirtual, contrato, servico, rastreio, chaveAcesso, cnpjs[],
   *   destinatario: { nome, endereco, cep, cidade, uf }, remetente: { nome, endereco, cep, cidade, uf } }
   */
  ler(linhas = []) {
    const limpas = linhas.map((l) => String(l).normalize('NFC').replace(/\s+/g, ' ').trim()).filter(Boolean);
    const texto = limpas.join('\n');
    const pega = (re, i = 1) => (texto.match(re) || [])[i] || '';
    const CEP = /\b(\d{5})-?(\d{3})\b/;
    const CIDADE = /\b(\d{5})-?(\d{3})\s+(.+?)\s*[/-]\s*([A-Z]{2})\b/;

    // números da etiqueta
    const nf = pega(/\bN(?:F|ota\s*Fiscal)(?:-?e)?\s*(?:N[ºo°.]\s*)?[:#.]?\s*([\d.]{3,13})\b/i)
      || pega(/\bDANFE[\s\S]{0,80}?N[ºo°.]\s*:?\s*([\d.]{3,13})/i);
    const chave = (texto.replace(/[ .]/g, '').match(/(?<!\d)\d{44}(?!\d)/) || [])[0] || '';
    const r = texto.match(/\b([A-Z]{2}) ?(\d{3}) ?(\d{3}) ?(\d{3}) ?(BR)\b/);

    /** Um bloco de endereço: começa depois do título e vai até a linha do CEP. */
    const bloco = (titulo) => {
      const i = limpas.findIndex((l) => titulo.test(l));
      if (i < 0) return null;
      const resto = limpas[i].replace(titulo, '').replace(/^[\s:.-]+/, '').replace(/\bcorreios\b/i, '').trim();
      const partes = resto ? [resto] : [];
      let cepLinha = '';
      for (let k = i + 1; k < Math.min(limpas.length, i + 9); k++) {
        if (CEP.test(limpas[k])) { cepLinha = limpas[k]; break; }
        if (/^(remetente|destinat\S{1,2}rio|recebedor|assinatura)/i.test(limpas[k])) break;
        partes.push(limpas[k]);
      }
      if (CEP.test(resto) && !cepLinha) { cepLinha = resto; partes.shift(); }
      const c = cepLinha.match(CIDADE);
      const cep = cepLinha.match(CEP);
      // o nome pode quebrar no meio da palavra ("…DE ARTIG" + "OS ESPORTIVOS LTDA")
      let nome = partes.shift() || '';
      while (partes.length && !/\d/.test(partes[0]) && nome.length >= 36 && /[A-Z]$/.test(nome) && /^[A-Z]{2}/.test(partes[0])) nome += partes.shift();
      return {
        nome: nome.trim(),
        // linha que termina no número = fim da rua (vírgula); senão o texto só quebrou de linha (espaço)
        endereco: partes.reduce((s, p) => (s ? `${s}${/\d$/.test(s) ? ', ' : ' '}${p}` : p), '').replace(/\s+,/g, ','),
        cep: cep ? `${cep[1]}-${cep[2]}` : '',
        cidade: c ? c[3].trim() : '',
        uf: c ? c[4] : '',
      };
    };

    const info = {
      nf: NfLeitor.numero(nf) || (chave ? NfLeitor.numero(chave.slice(25, 34)) : ''),
      volume: pega(/\bVolume\s*:?\s*(\d+\s*\/\s*\d+)/i).replace(/\s/g, ''),
      pedido: pega(/\bPedido\s*(?:N[ºo°.]\s*)?:?\s*(\d{2,})/i),
      lojaVirtual: pega(/\bLoja\s*Virtual\s*:?\s*(\d{3,})/i),
      contrato: pega(/\bContrato\s*:?\s*(\d{4,})/i),
      servico: pega(/\b(SEDEX(?: ?1[02]| HOJE)?|PAC(?: MINI)?|MINI ENVIOS|IMPRESSO)\b/).toUpperCase(),
      rastreio: r ? r.slice(1).join('') : '',
      chaveAcesso: chave,
      // CNPJ: só o escrito com pontuação (00.000.000/0000-00) ou logo depois de "CNPJ" (o nº da loja virtual também tem 14 dígitos)
      cnpjs: [...new Set([...(texto.match(/\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/g) || []), ...[...texto.matchAll(/CNPJ\s*:?\s*([\d./-]{14,18})/gi)].map((m) => m[1])]
        .map((x) => x.replace(/\D/g, '')).filter((x) => x.length === 14))],
      destinatario: bloco(/^DESTINAT\S{1,2}RIO:?/i),
      remetente: bloco(/^Remetente\b:?/i),
    };
    if (chave) { info.cnpj = chave.slice(6, 20); info.serie = String(Number(chave.slice(22, 25))); info.emissao = `${chave.slice(4, 6)}/20${chave.slice(2, 4)}`; }
    info.achou = !!(info.nf || info.rastreio || info.destinatario?.nome || chave);
    return info;
  },
};

window.NfLeitor = NfLeitor;
