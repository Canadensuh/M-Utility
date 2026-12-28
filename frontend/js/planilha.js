/* =========================================================
   planilha.js — as colunas do Histórico de Tickets
   Mesma ordem e nomes do controle de NC. É daqui que sai o CSV
   e, no futuro, a integração com a planilha online: se uma
   coluna mudar, muda só aqui.
   ========================================================= */

const Planilha = {
  dataBr: (iso) => (iso ? new Date(iso).toLocaleDateString('pt-BR') : ''),

  /* As colunas B a L da planilha do controle de NC, nesta ordem. */
  COLUNAS: [
    { titulo: '#ID', valor: (v) => v.codigo },
    { titulo: 'DATA (E)', valor: (v) => Planilha.dataBr(v.data_entrada) },
    { titulo: 'NOTA FISCAL (NF)', valor: (v) => v.nf || '' },
    { titulo: 'SÉRIE', valor: (v) => v.serie || '' },
    { titulo: 'DANFE/PEDIDO', valor: (v) => v.chave || v.pedido || '' },
    { titulo: 'CLIENTE', valor: (v) => v.cliente_nome || '' },
    { titulo: 'CNPJ', valor: (v) => (v.cnpj ? Catalogo.formatarCnpj(v.cnpj) : '') },
    // Outra transportadora leva o nome dela junto: "Outra transportadora (Jadlog)"
    { titulo: 'TIPO DE NC', valor: (v) => (v.transportadora ? `${v.tipo_titulo} (${v.transportadora})` : v.tipo_titulo) },
    { titulo: 'STATUS', valor: (v) => v.status_titulo },
    { titulo: 'AWB', valor: (v) => v.awb || '' },
    { titulo: 'DATA (S)', valor: (v) => Planilha.dataBr(v.data_saida) },
  ],

  linhas(volumes) {
    return volumes.map((v) => this.COLUNAS.map((c) => c.valor(v)));
  },

  /** CSV com ";" e BOM: abre certo no Excel/Google Planilhas em português. */
  csv(volumes) {
    const celula = (t) => {
      const s = String(t ?? '');
      // DANFE vira texto (senão a planilha transforma os 44 dígitos em notação científica)
      const texto = /^\d{15,}$/.test(s) ? `="${s}"` : s;
      return /[";\n\r]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
    };
    const linhas = [this.COLUNAS.map((c) => c.titulo), ...this.linhas(volumes)];
    return '﻿' + linhas.map((l) => l.map(celula).join(';')).join('\r\n');
  },

  baixar(nome, conteudo, tipo = 'text/csv;charset=utf-8') {
    const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
    const a = document.createElement('a');
    a.href = url;
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  nomeArquivo(prefixo, extensao = 'csv') {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return `${prefixo}-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.${extensao}`;
  },
};

window.Planilha = Planilha;

/**
 * Copia as linhas para colar na planilha online (a partir da coluna B).
 * Vai em HTML (a DANFE marcada como texto, para não virar 3,5E+43) e em texto separado por TAB.
 */
Planilha.copiar = async function copiar(volumes, { cabecalho = false, email = false, colunas = this.COLUNAS, mensagem = null } = {}) {
  const linhas = [...(cabecalho ? [colunas.map((c) => c.titulo)] : []), ...volumes.map((v) => colunas.map((c) => c.valor(v)))];
  const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // email: tabela com bordas e cabeçalho, para colar no corpo do e-mail (Outlook / Gmail)
  const cel = email ? 'border:1px solid #9A9A9A;padding:4px 8px;font-family:Calibri,Arial,sans-serif;font-size:11pt;color:#000000;' : '';
  const tabela = `<table${email ? ' style="border-collapse:collapse"' : ''}>${linhas.map((l, i) => `<tr>${l.map((c) => (email && cabecalho && i === 0
    ? `<th style="${cel}background:#E8E2CF;text-align:left">${esc(c)}</th>`
    : `<td style="${cel}mso-number-format:'@'">${esc(c)}</td>`)).join('')}</tr>`).join('')}</table>`;
  let tsv = linhas.map((l) => l.map((c) => String(c ?? '').replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\r\n');
  // mensagem: { antes: [linhas], depois: [linhas] } = o texto do e-mail em volta da tabela.
  // A cor vai escrita (preto): no modo escuro o Outlook mostra branco, igual ao texto digitado.
  let html = tabela;
  if (mensagem) {
    const linha = (t) => `<div style="margin:0;font-family:Calibri,Arial,sans-serif;font-size:11pt;color:#000000">${t ? esc(t) : '<br>'}</div>`;
    const meio = volumes.length ? [tabela, tsv] : null;   // sem volumes = só o texto (e-mail cobrando)
    html = `${[...mensagem.antes, ''].map(linha).join('')}${meio ? meio[0] + linha('') : ''}${mensagem.depois.map(linha).join('')}`;
    tsv = [...mensagem.antes, '', ...(meio ? [meio[1], ''] : []), ...mensagem.depois].join('\r\n');
  }
  if (window.ClipboardItem && navigator.clipboard?.write) {
    await navigator.clipboard.write([new ClipboardItem({
      'text/html': new Blob([html], { type: 'text/html' }),
      'text/plain': new Blob([tsv], { type: 'text/plain' }),
    })]);
  } else {
    await navigator.clipboard.writeText(tsv);
  }
  return linhas.length;
};

/* ---------- Relatório do mês (fechamento do ciclo) ----------
   As 11 colunas da planilha + o mês do #ID (um volume pode ter vindo do mês anterior),
   o local, a nota e quem inseriu. É esse CSV que o Localizar lê de volta. */
Planilha.EXTRAS = [
  { titulo: 'MÊS DO #ID', valor: (v) => v.ciclo_titulo || '' },
  { titulo: 'LOCAL', valor: (v) => v.local_titulo || '' },
  { titulo: 'NOTA', valor: (v) => v.nota || '' },
  { titulo: 'INSERIDO POR', valor: (v) => v.criado_por || '' },
];
Planilha.csvRelatorio = function csvRelatorio(volumes) {
  const colunas = [...this.COLUNAS, ...this.EXTRAS];
  const celula = (t) => {
    const s = String(t ?? '');
    const texto = /^\d{15,}$/.test(s) ? `="${s}"` : s;
    return /[";\n\r]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
  };
  const linhas = [colunas.map((c) => c.titulo), ...volumes.map((v) => colunas.map((c) => c.valor(v)))];
  return '﻿' + linhas.map((l) => l.map(celula).join(';')).join('\r\n');
};

/** Lê um CSV (; ou ,) e devolve as linhas como objetos { 'TÍTULO DA COLUNA': valor }. */
Planilha.lerCsv = function lerCsv(texto) {
  const t = String(texto || '').replace(/^﻿/, '');
  const primeira = t.split(/\r?\n/, 1)[0] || '';
  const sep = (primeira.match(/;/g) || []).length >= (primeira.match(/,/g) || []).length ? ';' : ',';
  const linhas = []; let campo = ''; let linha = []; let aspas = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (aspas) {
      if (c === '"' && t[i + 1] === '"') { campo += '"'; i++; } else if (c === '"') aspas = false; else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === sep) { linha.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      linha.push(campo); campo = ''; if (linha.some((x) => x !== '')) linhas.push(linha); linha = [];
    } else campo += c;
  }
  linha.push(campo); if (linha.some((x) => x !== '')) linhas.push(linha);
  const [cab, ...resto] = linhas;
  if (!cab) return [];
  const titulos = cab.map((h) => h.trim().toUpperCase());
  const limpa = (v) => String(v ?? '').trim().replace(/^="(.*)"$/, '$1');
  return resto.map((l) => Object.fromEntries(titulos.map((h, i) => [h, limpa(l[i])])));
};

/** Uma linha do CSV vira um "volume" só para consulta (Localizar). */
Planilha.volumeDaLinha = function volumeDaLinha(l, cicloDoArquivo, indice) {
  const pega = (...nomes) => {
    for (const n of nomes) {
      const k = Object.keys(l).find((h) => h === n) || Object.keys(l).find((h) => h.startsWith(n));
      if (k && l[k]) return l[k];
    }
    return '';
  };
  const data = (txt) => {
    const m = /(\d{2})\/(\d{2})\/(\d{4})(?:\D+(\d{2}):(\d{2}))?/.exec(txt || '');
    return m ? new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), Number(m[4] || 12), Number(m[5] || 0)).toISOString() : null;
  };
  const porTitulo = (lista, txt) => lista.find((x) => Busca.normalizar(x.titulo) === Busca.normalizar(txt));
  // "Outra transportadora (Jadlog)": o tipo e, entre parênteses, o nome da transportadora
  const tipoTxt = pega('TIPO DE NC');
  const comTransp = /^(.*?)\s*\((.+)\)\s*$/.exec(tipoTxt);
  const tipoTransp = comTransp && porTitulo(Catalogo.tipos, comTransp[1]);
  const tipo = tipoTransp?.transportadora ? tipoTransp : porTitulo(Catalogo.tipos, tipoTxt);
  const status = porTitulo(Catalogo.status, pega('STATUS'));
  const local = porTitulo(Catalogo.locais, pega('LOCAL'));
  const codigo = pega('#ID');
  const idCiclo = Number(String(codigo).replace(/\D/g, '')) || indice + 1;
  const ref = pega('DANFE');
  const ciclo = Catalogo.cicloDoTexto(pega('MÊS DO #ID', 'MES DO #ID')) || cicloDoArquivo;
  return {
    numero: -(indice + 1), id_ciclo: idCiclo, codigo: codigo || Catalogo.codigo(idCiclo),
    ciclo, ciclo_titulo: Catalogo.tituloCiclo(ciclo),
    data_entrada: data(pega('DATA (E)')) || new Date().toISOString(), data_saida: data(pega('DATA (S)')),
    nf: pega('NOTA FISCAL'), serie: pega('SÉRIE', 'SERIE'),
    chave: /^\d{44}$/.test(ref) ? ref : '', pedido: /^\d{44}$/.test(ref) ? '' : ref,
    cliente_nome: pega('CLIENTE'), cnpj: Catalogo.somenteDigitos(pega('CNPJ')),
    tipo: tipo?.id || '', tipo_titulo: tipo?.titulo || tipoTxt,
    transportadora: tipo?.transportadora && comTransp ? comTransp[2].trim() : '',
    status: status?.id || '', status_titulo: status?.titulo || pega('STATUS'),
    local: local?.id || '', local_titulo: local?.titulo || pega('LOCAL'),
    awb: pega('AWB'), nota: pega('NOTA'), criado_por: pega('INSERIDO POR'), cliente_cor: '',
    historico: [], anexos: [],
  };
};

/** Colunas do e-mail de "Enviar e-mail" por cliente: de #ID até STATUS (sem AWB e DATA (S)). */
Planilha.COLUNAS_EMAIL = Planilha.COLUNAS.slice(0, Planilha.COLUNAS.findIndex((c) => c.titulo === 'STATUS') + 1);

/* =========================================================
   Baixar como PLANILHA (.xlsx) e como IMAGEM (.png)
   - .xlsx feito aqui mesmo (zip sem compressão + XML do Excel): abre no Excel
     e no Google Planilhas com cabeçalho em negrito, bordas, filtro e a 1ª linha
     congelada. Tudo vai como texto (a DANFE não vira 3,5E+43).
   - .png: a tabela desenhada num canvas, com cantos arredondados e o fundo
     fora da borda TRANSPARENTE.
   ========================================================= */
Planilha._crc = null;
Planilha._crc32 = function crc32(bytes) {
  if (!this._crc) {
    this._crc = new Uint32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; this._crc[n] = c >>> 0; }
  }
  let c = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) c = this._crc[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
};

/** Zip "guardado" (sem compressão): [{ nome, texto }] → Blob */
Planilha._zip = function zip(arquivos, tipo) {
  const enc = new TextEncoder();
  const partes = []; const central = [];
  let offset = 0;
  const d = new Date();
  const hora = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const data = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  for (const a of arquivos) {
    const nome = enc.encode(a.nome);
    const dados = enc.encode(a.texto);
    const crc = this._crc32(dados);
    const loc = new DataView(new ArrayBuffer(30));
    loc.setUint32(0, 0x04034b50, true); loc.setUint16(4, 20, true); loc.setUint16(6, 0x0800, true); loc.setUint16(8, 0, true);
    loc.setUint16(10, hora, true); loc.setUint16(12, data, true); loc.setUint32(14, crc, true);
    loc.setUint32(18, dados.length, true); loc.setUint32(22, dados.length, true); loc.setUint16(26, nome.length, true); loc.setUint16(28, 0, true);
    partes.push(loc.buffer, nome, dados);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true); cen.setUint16(8, 0x0800, true); cen.setUint16(10, 0, true);
    cen.setUint16(12, hora, true); cen.setUint16(14, data, true); cen.setUint32(16, crc, true);
    cen.setUint32(20, dados.length, true); cen.setUint32(24, dados.length, true); cen.setUint16(28, nome.length, true);
    cen.setUint32(42, offset, true);
    central.push(cen.buffer, nome);
    offset += 30 + nome.length + dados.length;
  }
  const tamCentral = central.reduce((s, p) => s + p.byteLength, 0);
  const fim = new DataView(new ArrayBuffer(22));
  fim.setUint32(0, 0x06054b50, true); fim.setUint16(8, arquivos.length, true); fim.setUint16(10, arquivos.length, true);
  fim.setUint32(12, tamCentral, true); fim.setUint32(16, offset, true);
  return new Blob([...partes, ...central, fim.buffer], { type: tipo });
};

/** Planilha do Excel com as linhas (cabeçalho + volumes). Devolve um Blob. */
Planilha.xlsx = function xlsx(volumes, { colunas = this.COLUNAS, aba = 'Controle NC' } = {}) {
  const x = (t) => String(t ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const letra = (i) => { let s = ''; let n = i + 1; while (n) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); } return s; };
  const linhas = [colunas.map((c) => c.titulo), ...volumes.map((v) => colunas.map((c) => c.valor(v)))];
  const larguras = colunas.map((_, i) => Math.min(60, Math.max(8, ...linhas.map((l) => String(l[i] ?? '').length + 2))));
  const fimCol = letra(colunas.length - 1);
  const nomeAba = String(aba).replace(/[\\/?*[\]:]/g, ' ').slice(0, 31);
  const nomeAbaXml = x(nomeAba);
  const sheet = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
    + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
    + '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
    + `<cols>${larguras.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>`
    + `<sheetData>${linhas.map((l, r) => `<row r="${r + 1}">${l.map((c, i) => `<c r="${letra(i)}${r + 1}" t="inlineStr" s="${r ? 2 : 1}"><is><t xml:space="preserve">${x(c)}</t></is></c>`).join('')}</row>`).join('')}</sheetData>`
    + `<autoFilter ref="A1:${fimCol}${linhas.length}"/></worksheet>`;
  const borda = (lado) => `<${lado} style="thin"><color rgb="FF9A9A9A"/></${lado}>`;
  const styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
    + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
    + '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>'
    + '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8E2CF"/><bgColor indexed="64"/></patternFill></fill></fills>'
    + `<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>${borda('left')}${borda('right')}${borda('top')}${borda('bottom')}<diagonal/></border></borders>`
    + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
    + '<cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
    + '<xf numFmtId="49" fontId="1" fillId="2" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>'
    + '<xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/></cellXfs>'
    + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  const cab = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const PKG = 'http://schemas.openxmlformats.org/package/2006/relationships';
  const CT = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  return this._zip([
    { nome: '[Content_Types].xml', texto: `${cab}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${CT}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${CT}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${CT}.styles+xml"/></Types>` },
    { nome: '_rels/.rels', texto: `${cab}<Relationships xmlns="${PKG}"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { nome: 'xl/workbook.xml', texto: `${cab}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${REL}"><sheets><sheet name="${nomeAbaXml}" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${x(nomeAba.replace(/'/g, "''"))}'!$A$1:$${fimCol}$${linhas.length}</definedName></definedNames></workbook>` },
    { nome: 'xl/_rels/workbook.xml.rels', texto: `${cab}<Relationships xmlns="${PKG}"><Relationship Id="rId1" Type="${REL}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${REL}/styles" Target="styles.xml"/></Relationships>` },
    { nome: 'xl/worksheets/sheet1.xml', texto: sheet },
    { nome: 'xl/styles.xml', texto: styles },
  ], `${CT}.sheet`);
};

/**
 * A tabela como imagem PNG: papel com cantos arredondados (fora da borda é transparente),
 * título, cabeçalho e as linhas. Devolve uma Promise<Blob>.
 */
Planilha.imagem = async function imagem(volumes, { colunas = this.COLUNAS, titulo = 'M-Utility · Controle NC', subtitulo = '' } = {}) {
  try { await document.fonts?.ready; } catch { /* sem fontes: usa a do sistema */ }
  const escala = 2;
  const fonte = getComputedStyle(document.body).fontFamily || 'Nunito, Arial, sans-serif';
  const medir = document.createElement('canvas').getContext('2d');
  const F = { cel: `600 13px ${fonte}`, id: `800 13px ${fonte}`, cab: `800 11.5px ${fonte}`, tit: `800 19px ${fonte}`, sub: `600 12.5px ${fonte}` };
  const MAX = 280; const PX = 12; const ALT = 30; const ALT_CAB = 32; const M = 22; const TOPO = 72; const R = 18;
  const linhas = volumes.map((v) => colunas.map((c) => String(c.valor(v) ?? '') || '—'));
  const cortar = (t, w) => {
    if (medir.measureText(t).width <= w) return t;
    let s = t;
    while (s.length > 1 && medir.measureText(`${s}…`).width > w) s = s.slice(0, -1);
    return `${s}…`;
  };
  const larg = colunas.map((c, i) => {
    medir.font = F.cab;
    let w = medir.measureText(c.titulo).width;
    medir.font = c.titulo === '#ID' ? F.id : F.cel;
    linhas.forEach((l) => { w = Math.max(w, medir.measureText(l[i]).width); });
    return Math.ceil(Math.min(MAX, w) + PX * 2);
  });
  const larguraTabela = larg.reduce((s, w) => s + w, 0);
  const W = Math.max(larguraTabela, 440) + M * 2;
  const H = TOPO + ALT_CAB + linhas.length * ALT + M;
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(W * escala); cv.height = Math.ceil(H * escala);
  const g = cv.getContext('2d');
  g.scale(escala, escala);
  // papel arredondado: o que fica fora do raio continua transparente
  const papel = new Path2D();
  if (papel.roundRect) papel.roundRect(1, 1, W - 2, H - 2, R);
  else papel.rect(1, 1, W - 2, H - 2);
  g.save();
  g.clip(papel);
  g.fillStyle = '#FFFCF2'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#8FA858'; g.fillRect(0, 0, W, 6);
  g.textBaseline = 'middle';
  g.fillStyle = '#23291B'; g.font = F.tit;
  g.fillText(titulo, M, 31);
  const agora = new Date();
  g.fillStyle = '#6B6650'; g.font = F.sub;
  g.fillText(subtitulo || `${volumes.length} volume${volumes.length > 1 ? 's' : ''} · ${agora.toLocaleDateString('pt-BR')} às ${agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`, M, 53);
  // cabeçalho
  const x0 = M;
  let y = TOPO;
  g.fillStyle = '#E8E2CF'; g.fillRect(x0, y, larguraTabela, ALT_CAB);
  g.fillStyle = '#23291B'; g.font = F.cab; medir.font = F.cab;
  let x = x0;
  colunas.forEach((c, i) => { g.fillText(cortar(c.titulo, larg[i] - PX * 2), x + PX, y + ALT_CAB / 2); x += larg[i]; });
  y += ALT_CAB;
  // linhas (zebradas)
  linhas.forEach((l, r) => {
    if (r % 2) { g.fillStyle = '#F6F0DE'; g.fillRect(x0, y, larguraTabela, ALT); }
    x = x0;
    l.forEach((t, i) => {
      const f = colunas[i].titulo === '#ID' ? F.id : F.cel;
      g.font = f; medir.font = f;
      g.fillStyle = t === '—' ? '#A39A7C' : '#23291B';
      g.fillText(cortar(t, larg[i] - PX * 2), x + PX, y + ALT / 2 + 0.5);
      x += larg[i];
    });
    y += ALT;
  });
  // grade
  const baseTabela = TOPO + ALT_CAB + linhas.length * ALT;
  g.strokeStyle = 'rgba(35, 41, 27, .22)'; g.lineWidth = 1;
  g.beginPath();
  for (let r = 0; r <= linhas.length; r++) { const yy = Math.round(TOPO + ALT_CAB + r * ALT) + 0.5; g.moveTo(x0, yy); g.lineTo(x0 + larguraTabela, yy); }
  x = x0;
  larg.slice(0, -1).forEach((w) => { x += w; g.moveTo(Math.round(x) + 0.5, TOPO); g.lineTo(Math.round(x) + 0.5, baseTabela); });
  g.stroke();
  g.strokeStyle = '#23291B'; g.lineWidth = 1.5;
  g.strokeRect(x0, TOPO, larguraTabela, ALT_CAB + linhas.length * ALT);
  g.restore();
  // borda do papel
  g.strokeStyle = '#23291B'; g.lineWidth = 2;
  g.stroke(papel);
  return new Promise((ok) => cv.toBlob(ok, 'image/png'));
};

/** Baixa um Blob com nome. */
Planilha.baixarBlob = function baixarBlob(nome, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = nome;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};

/**
 * Menuzinho do botão de baixar: Planilha (.xlsx) · Imagem (.png) [· CSV].
 * opcoes: { planilha(), imagem(), csv()? } — cada uma faz o download.
 */
Planilha.menuBaixar = function menuBaixar(botao, opcoes) {
  document.querySelector('.menu-baixar')?.remove();
  const icone = window.ic || (() => '');
  const m = document.createElement('div');
  m.className = 'menu-baixar';
  m.setAttribute('role', 'menu');
  m.setAttribute('aria-label', 'Baixar a tabela');
  m.innerHTML = `
    <strong class="menu-baixar-titulo">${icone('download')} Baixar a tabela</strong>
    <button type="button" class="menu-baixar-op" role="menuitem" data-op="planilha"><span class="menu-baixar-ico ico-xlsx">${icone('planilha')}</span><span><b>Planilha</b><small>Excel (.xlsx)</small></span></button>
    <button type="button" class="menu-baixar-op" role="menuitem" data-op="imagem"><span class="menu-baixar-ico ico-png">${icone('imagem')}</span><span><b>Imagem</b><small>PNG, cantos transparentes</small></span></button>
    ${opcoes.csv ? `<button type="button" class="menu-baixar-op" role="menuitem" data-op="csv"><span class="menu-baixar-ico">${icone('documento')}</span><span><b>CSV</b><small>Texto separado por ;</small></span></button>` : ''}`;
  document.body.appendChild(m);
  const r = botao.getBoundingClientRect();
  const w = m.offsetWidth;
  const esq = Math.max(8, Math.min(innerWidth - w - 8, r.right - w));
  m.style.left = `${esq}px`;
  m.style.top = `${r.bottom + 10}px`;
  m.style.setProperty('--seta', `${Math.min(w - 20, Math.max(20, r.left + r.width / 2 - esq))}px`);
  const fora = (e) => { if (!m.contains(e.target) && !botao.contains(e.target)) fechar(); };
  const tecla = (e) => { if (e.key === 'Escape') { e.stopPropagation(); fechar(); botao.focus?.(); } };
  function fechar() {
    m.remove();
    document.removeEventListener('pointerdown', fora, true);
    document.removeEventListener('keydown', tecla, true);
  }
  setTimeout(() => { document.addEventListener('pointerdown', fora, true); document.addEventListener('keydown', tecla, true); }, 0);
  m.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-op]');
    if (!b) return;
    fechar();
    try { await opcoes[b.dataset.op]?.(); } catch (erro) {
      window.Efeitos?.toast('Não consegui gerar o arquivo 😕 Tente de novo.', { icone: icone('alerta'), tipo: 'alerta' });
      console.error(erro);
    }
  });
  m.querySelector('[data-op]')?.focus();
  return { fechar };
};

/**
 * Faz o download pronto: tipo 'planilha' | 'imagem' | 'csv'.
 * { volumes, colunas, prefixo, titulo, aba } — devolve o nome do arquivo.
 */
Planilha.exportar = async function exportar(tipo, { volumes, colunas = this.COLUNAS, prefixo = 'mutility-controle-nc', titulo, aba } = {}) {
  if (tipo === 'csv') { const nome = this.nomeArquivo(prefixo, 'csv'); this.baixar(nome, this.csv(volumes)); return nome; }
  if (tipo === 'imagem') { const nome = this.nomeArquivo(prefixo, 'png'); this.baixarBlob(nome, await this.imagem(volumes, { colunas, titulo })); return nome; }
  const nome = this.nomeArquivo(prefixo, 'xlsx');
  this.baixarBlob(nome, this.xlsx(volumes, { colunas, aba }));
  return nome;
};
