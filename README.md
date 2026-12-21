# M-Utility

> Utilitário para empresas logísticas. A primeira ferramenta é o **Controle NC**: o controle de tudo
> o que entra e sai do setor de **não conformidades**.
>
> Desenvolvido por **MPS · MapleProjectSeries**.

O M-Utility nasceu do código do HelpIA (portal de chamados) e herdou a identidade visual
"Papelaria Oliva": mesa verde-oliva, tickets de papel com contorno de tinta, botões em forma de
tecla e o assistente **Helpy**.

## Como acessar

- **Online**: o site fica no GitHub Pages deste repositório (a página inicial leva para `frontend/index.html`).
- **No computador**: no VS Code, clique com o botão direito em `frontend/index.html` → **Open with Live Server**.

É HTML, CSS e JavaScript puro, sem instalação. O site publicado é a pasta `frontend/`
(veja `.github/workflows/pages.yml`).

## Banco de dados (Supabase)

Os dados ficam num banco online no **Supabase**, e todos os computadores veem as mesmas informações:

- cada volume, crachá, cliente e registro de auditoria é uma linha da tabela `mutility_registros`;
  só o que muda trafega (`js/nuvem.js`);
- o que um computador grava chega aos outros **ao vivo**, e a tela se atualiza sozinha;
- o navegador guarda uma cópia de trabalho: **sem internet** o app continua funcionando e envia
  o que ficou pendente quando a conexão volta;
- o **#ID** é reservado no banco, então dois computadores nunca pegam o mesmo número;
- as **fotos dos anexos** ficam no Storage do Supabase (bucket `anexos`, privado);
- travas de segurança: backup automático antes da primeira conexão de cada navegador e bloqueio
  de apagar muitos volumes de uma vez (só o fechamento do mês faz isso).

### Login e crachás

Cada pessoa entra com o **e-mail e a senha do seu login no Supabase** (Authentication › Users).
Sem esse login o banco não abre, mesmo com o endereço e a chave pública que estão no código.
Depois do primeiro login num computador, o nome de usuário também serve para entrar, e a equipe
consegue entrar sem internet (o computador guarda só o **hash** da senha, nunca a senha em texto).
**Nenhuma senha fica no código.**

- **Crachá novo**: crie o crachá em **Crachás** (cargo e foto), o login dele no Supabase
  (**Authentication › Users › Add user**, com o mesmo e-mail e *Auto Confirm User* marcado) **e** libere o
  acesso no SQL Editor (veja [Segurança](#segurança)): sem isso o login entra no Supabase, mas o M-Utility
  não abre nada.
- **Trocar a própria senha**: em **Configurações** (cartão do usuário); a troca vale no Supabase.
- **Senha de outra pessoa**: no painel do Supabase (**Authentication › Users** › ⋯).
- Os cadastros novos pelo próprio Supabase ficam **desligados** (só o administrador cria logins).
- Usuário e senha do **ICS** não ficam no código: o administrador cadastra em
  **Crachás › engrenagem › Editar usuário e senha do ICS**.

### Cargos e base

No login há três cargos: **Colaborador** (Rafaela S.B, FRAN E.S, Total Guest e CROSS ETR), **Suporte** e **Administrador**
(Murilo N.B). Depois de entrar, a pessoa escolhe a **base** em que trabalha (por enquanto só
**ETR - Extrema MG**); a base fica no cartão do usuário e nas Configurações.

- **Suporte** (crachá `SUPORTE CX`, `suportecx@mutility.com.br`): uma pessoa **de fora do setor** (suporte ao
  cliente) que só **acompanha** as peças e o status delas. Vê a **Mesa ETR - Extrema MG**, o **Histórico** e as
  **Estatísticas**, só com os tickets dos clientes do crachá dele (hoje só a **NEWELL BRANDS**).
  - **Pode**: ver como Tickets ou Tabela, abrir o ticket, buscar, copiar para a planilha e **baixar como planilha ou imagem**.
  - **Não pode** (as teclas nem aparecem, o clique é barrado e o banco online recusa): inserir, editar, excluir,
    mexer em pacote, imprimir, montar e-mail, tirar da bandeja, Localizador de AWB, Enviar E-mail.
  - **Estatísticas**: só os gráficos **No setor por tipo de NC**, **Entradas e saídas da semana** e
    **Há mais tempo no setor** (dos clientes do crachá).
  - **Helpy**: fala de outro jeito com ele. Nada de cobrança interna (e-mail pendente, "virar devolução",
    conferir integração, inserir volume) nem dos horários do time (almoço, saída, hora extra): só o resumo das
    peças e, ao abrir um ticket, quando entrou e o status atual.
  - Só entra **com internet**, não guarda senha no computador e, ao sair, a cópia dos dados do navegador é apagada.
    As **fotos dos anexos** não abrem para ele.
- Os clientes que o suporte vê ficam em **Crachás › engrenagem do crachá › Clientes que vê**
  (começa só com a **NEWELL BRANDS**). O banco online usa essa mesma lista para decidir o que ele pode baixar.
- O Helpy do suporte e o do Total Guest já começam como **Helpy BOT** com a skin **Total Express**.
  A skin agora é de cada crachá (no mesmo computador, cada um tem a sua).
- O login do suporte no Supabase também precisa existir (Authentication › Users › Add user).
- **CROSS ETR** (`crossetr@mutility.com.br`): é um Colaborador com **uma função só**, o **Crossdocking**
  (entra direto nele e não vê o Controle NC nem os outros utilitários). Usa a foto da Total e o Helpy BOT
  com a skin Total Express. O login dele no Supabase também precisa existir.
- Crachás "sérios" (Suporte e CROSS ETR) não têm o **Desafio da Água**: no lugar do mini jogo, o Helpy só
  lembra de beber água de vez em quando (a cada 1 h a 1 h 40, mais ou menos). A garrafa continua na mesinha.

## Segurança

O site é público (GitHub Pages) e o código também: **o endereço e a chave pública do Supabase ficam no
código de propósito**, isso é normal. Quem protege os dados são as **regras do banco (RLS)**, que valem no
servidor: nada que alguém mude no navegador (console, localStorage, chamar a API direto) passa por elas.

**Uma vez (e sempre que mudar quem tem acesso)**: abra `supabase/seguranca.sql`, cole no **Supabase › SQL
Editor** e clique em **Run**. Ele:

1. cria a tabela `mutility_acessos` (e-mail → `equipe` ou `suporte`). **Só entra quem estiver nela**;
2. deixa a **equipe** ler e gravar como sempre;
3. deixa o **suporte** só **ler**, e só os volumes e o cadastro dos clientes do crachá dele, o próprio crachá e o mês
   aberto. Ele não vê outros clientes, outros crachás, a auditoria, as etiquetas nem as fotos, e não grava nada
   (a auditoria dele sobe pela função `mutility_auditar`, com o e-mail do login);
4. apaga as regras antigas dessas tabelas (uma regra "todo logado pode tudo" liberaria o suporte).

**Uma vez, para o Ambiente Virtual ficar privado**: rode também `supabase/fliperama.sql` (sempre depois do `seguranca.sql`).

Antes de rodar, confira os e-mails em **Authentication › Users**. Para liberar um crachá novo:
`insert into public.mutility_acessos values ('email@mutility.com.br', 'equipe');` (ou `'suporte'`).
Para tirar o acesso de alguém: `delete from public.mutility_acessos where email = '...';`.

No app, além disso:

- o `js/api.js` só aceita do suporte as rotas de leitura (`ROTAS_DO_SUPORTE`), e o `js/nuvem.js` nunca envia
  volumes, crachás ou clientes do computador dele;
- a mesa e o Histórico escondem as teclas de edição do suporte e barram o clique (`perfil-suporte`);
- nenhuma senha fica no código; o login sem internet guarda só o hash (SHA-256) da senha do último login online;
- usuário e senha do **ICS** não ficam no código (o administrador cadastra em Crachás).

**Ainda depende de você, no painel do Supabase**:

- **Troque as senhas** que já estiveram no código em versões antigas (o histórico do Git é público): a do administrador e a padrão `1234`.
- Em **Authentication › Providers › Email**, deixe *Allow new users to sign up* **desligado**.
- A função `mutility_proximo` (reserva do #ID) não está no `seguranca.sql`: veja o fim do arquivo para travá-la para a equipe.
- Se o `seguranca.sql` não conseguir trocar as regras do **Storage**, apague em **Storage › Policies** as regras
  antigas do bucket `anexos`.
- Os PINs (ICS e etiquetas, padrão `0109`) são uma trava a mais **para quem já entrou**, não substituem o login.
  Troque o PIN das etiquetas no Painel do administrador.

## Controle NC

### Inserir volume (passo a passo com o Helpy)

1. **Tipo de NC**: CEP · Duplicidade · Reimpressão · Sem integração · Ticket de bloqueio ·
   Problemas operacionais · Sem identificação · Extravio (crítico, vai para o setor GRIS).
2. **Status**: Enviar e-mail · E-mail enviado · Aguardando entrega realizada · Tratado · Devolução.
3. **Dados**: bipe a **DANFE** (44 dígitos) e o sistema preenche **NF, série e CNPJ** sozinho
   (confere o dígito verificador). Com número de **pedido**, esses campos são digitados.
   Escolha o **cliente** (vem sozinho se o CNPJ estiver cadastrado) e a **AWB**.
4. **Local**: Prateleira · Pallet de dentro · Pallet de fora.
5. **Nota** (opcional).
6. **Revisão** → o ticket é impresso e o Helpy leva para a mesa.

### Registro em sequência (várias peças de uma vez)

É o 9º cartão em "Qual é a não conformidade?". Escolha o modo, depois o destino (cartões), e bipe uma linha atrás da outra:

| Modo | Destino → status | Colunas |
|---|---|---|
| **Sem arquivo** (Sem integração) | Prateleira ou Pallet de dentro → Enviar e-mail | DANFE |
| **Ticket de bloqueio** | Devolução → Devolução (já sai para o Histórico) | DANFE + AWB |
| **Problemas operacionais** | Devolução → Devolução (já sai para o Histórico) | DANFE + AWB |
| **Reimpressão** | Crossdocking → Tratado · Devolução → Devolução (já saem para o Histórico) | DANFE + AWB |

O cursor pula sozinho (DANFE → AWB → linha de baixo), com ou sem "Enter" do leitor. Cada linha confere a DANFE
(44 dígitos e dígito verificador) e a AWB. **DANFE ou AWB repetida é permitida** (aparece "2ª vez", sem bloquear).
Dá para colar uma lista do Excel (DANFE e AWB separadas por TAB). No fim, dá para imprimir todas as etiquetas.

### AWB (código da transportadora)

Sempre gravada como `TXAQ123456789tx`: 4 letras maiúsculas, 9 números e `tx` minúsculo. Se o leitor mandar
`txaq123456789TX` (Caps Lock trocado), o M-Utility corrige sozinho (`Catalogo.formatarAwb`).

### Enviar e-mail

As duas telas têm o mesmo **guia em 3 passos**: **1) Confira os tickets** (desmarque na tabela o que não vai) ·
**2) Leve a tabela para o e-mail**: **Copiar tabela** (cola com bordas no corpo do e-mail), **Planilha** (.xlsx) ou
**Imagem** (.png) para anexar · **3) Marcar como E-mail enviado**. O passo da vez fica em destaque.

- **Página Enviar E-mail** (menu lateral): só os tickets em "Enviar e-mail", separados por cliente, com a
  tabela de **#ID até STATUS** (sem AWB e DATA (S)).
- **Na Minha Mesa**: marque as caixinhas dos tickets (ou na tabela) e clique no **envelope**: a mesma tela,
  com **todas** as colunas da planilha.

### Mesinha do Helpy

Configurações · **Reorganizar** · Filtro · Cabide · **Controle** (Ambiente Virtual). No **Reorganizar**, o Helpy pergunta como arrumar a mesa e os
tickets deslizam para as casas novas (a Tabela segue a mesma ordem): #ID mais novo/mais velho primeiro, há mais
tempo na mesa primeiro, data mais recente primeiro, por cliente, por tipo de NC, tickets em cima e pacotes embaixo
(ou o contrário). No **Cabide**, as abas são só os ícones (Roupa, Gênero, Cor, Nome) e o balão cabe entre o SCORE e
a mesinha (em tela baixa, sai a frase de abertura). O PIN do ICS confere sozinho no 4º dígito.

Nas operações demoradas (registrar várias peças, marcar e-mails enviados), o foco vai para o Helpy: a tela escurece,
ele "trabalha" na mesinha e o balão em cima mostra o progresso. Acabou, o foco sai (`Efeitos.carregando`).

### Tipo × status × destino

Todos os tipos entram como **Enviar e-mail, E-mail enviado, Tratado ou Devolução**. Destino padrão:
e-mail (enviar/enviado) → Prateleira ou Pallet de dentro · Tratado → Crossdocking · Devolução → setor de Devolução.

| Tipo de NC | Status a mais | Destino diferente do padrão |
|---|---|---|
| CEP | — | Tratado e Devolução → Crossdocking |
| Duplicidade | Aguardando entrega realizada (→ Pallet de fora) | — |
| Reimpressão | — | Tratado e Devolução → Crossdocking ou Devolução |
| Sem integração | — | — (prazo de 10 dias) |
| Ticket de bloqueio | — | — |
| Problemas operacionais | — | Tratado e Devolução → Prateleira, Pallet de dentro, Crossdocking ou Devolução |
| Sem identificação (caixa sem etiqueta) | — | — (AWB gerada a partir do número de referência) |
| Extravio | GRIS (→ Setor GRIS) | — |

**Sem identificação**: só pede um número de pedido (qualquer um; o botão "Usar a data de hoje"
gera `SI-ddmmaaaa-hhmm`) e o cliente.

Quando só existe uma opção, a etapa é preenchida e pulada. Na edição (lápis) o status pode ser
trocado por qualquer outro (GRIS só para extravio) e o destino acompanha.
Imagens da nota sobem para o Storage do Supabase; cada computador guarda uma cópia no IndexedDB
do navegador depois de abrir a imagem pela primeira vez.

### Regras

| Regra | Onde |
|---|---|
| Todo volume recebe um **#ID** sequencial e a **DATA (E)** na inserção | `js/api.js` → `inserirVolume` |
| **Tratado** e **Devolução** tiram o volume do NC: exigem **AWB** e gravam a **DATA (S)** | `js/api.js` → `normalizar` |
| Os demais status não têm data de saída | `js/api.js` → `normalizar` |
| **Sem integração**: relógio no ticket (passe o mouse: quantos dias faltam); a partir do **8º dia** fica vermelho e treme; passou de **10 dias**, fica **vencido** (virar devolução) | `js/catalogo.js` → `prazo`, `js/ticket-ui.js` → `aviso` |
| Os clientes cadastrados ficam no banco online (os iniciais vêm em `CLIENTES_PADRAO`) | `js/api.js` → `CLIENTES_PADRAO` |
| A faixa do ticket tem a **cor do cliente** | `js/catalogo.js` → `estiloCliente` |
| Toda alteração entra na **linha do tempo** do volume e no **Registro de Auditoria** | `js/api.js` |

### A mesa

- **Centro — Minha Mesa**: os volumes que estão no setor, com busca por #ID, NF, DANFE, AWB, cliente ou tipo.
  `#001` acha o ticket e `PCT 030` acha o pacote (vale também no Histórico; `PCT` sozinho mostra só os pacotes).
  Filtro do Helpy BOT: **Apenas pacotes** / **Apenas tickets** e, separado, o tipo de NC; ligado, o nome aparece ao lado do título e o botão de filtro ganha um pontinho vermelho.
  Reorganizar: #ID mais novo, #ID mais velho, Mais antigo, Mais recente, A - Z, Tipo, Tickets > Pacotes, Pacotes > Tickets.
  **Módulo de segurança** (js/guarda-saida.js): no Registro em sequência e no Localizador de AWB, com peça bipada e não registrada, sair pelo menu, pelo filtro/reorganizar ou fechando a aba pergunta antes. Cancelar e Registrar continuam diretos.
  Na Tabela (mesa, pacote e Histórico), a caixinha do título marca todas as linhas e a última coluna tem **Copiar** a DANFE/pedido.
  **Montar pacote**: na mesa, marque 2 ou mais tickets (ou pacotes) e clique no botão do **pacote** (só o ícone, com o número de marcados); os que estavam em outro pacote mudam para o novo.
  **Tirar do pacote**: dentro do pacote, marque os tickets e clique na **seta para cima** (Tirar do pacote); eles vão soltos para a mesa (pacote que fica com 1 ticket só se desfaz).
  Pacote com **clientes diferentes**: faixa listrada na diagonal com a cor de cada cliente, cartão cinza com borda tracejada e, aberto, um chip por cliente.
  Cabem 4 colunas × 3 linhas sem rolagem (os tickets encolhem para caber). O ícone na faixa mostra
  onde a caixa está. Dá para arrastar os tickets e excluir (caixinha + X).
  O botão de **menu** (canto esquerdo) volta para a escolha: Todos · Pallet de fora · Prateleira · Pallet de dentro.
  Cada visão guarda as **suas** posições: arrastar um ticket na Prateleira não muda onde ele está em Todos.
  **Tickets / Tabela**: a tabela tem as mesmas colunas da planilha e o botão **Copiar**.
- Volume que sai (Tratado, Devolução, GRIS) vai direto para o **Histórico de Tickets**.
- **Direita**: **Score** (sem integração · aguardando entrega · resolvidos hoje) e o **Helpy**, que
  dá o resumo do setor, avisa dos volumes perto dos 10 dias, cobra os e-mails pendentes e lembra de
  conferir se os **Aguardando entrega realizada** já integraram (com quantos dias cada um tem).
- Clicando num ticket: atualizar status, AWB, local, cliente, tipo e nota.

## Crossdocking (etiquetas de rota)

A tela do CROSS ETR (o administrador também tem, em Utilitários). A mesa mostra **todas as etiquetas que
o Helpy pegou** (ela é o histórico), vistas como **Etiquetas** ou como **Tabela** (igual ao Controle NC),
com busca, a planilha e a **caixinha + X** para excluir. Sem etiqueta na mesa, só aparece o botão
**Gerar etiqueta** no meio.

1. **Gerar etiqueta** abre a impressora (o mesmo desenho da impressora do HelpIA) no meio da mesa.
2. O **botão de configurações da impressora** (a tecla com a engrenagem) abre no balão do Helpy a **rota**
   (dois cliques no texto para trocar; até 10 letras ou números, rota longa diminui a letra na etiqueta) e a
   **próxima etiqueta**. O lápis pede o **PIN** (padrão `0109`) no balão, igual ao PIN do ICS; liberado, são
   **dois cliques na impressora** e o número é escrito no próprio visor (Enter crava). O administrador não
   precisa de PIN e troca o PIN no **Painel do administrador**. O tamanho da etiqueta fica na engrenagem da
   mesinha do Helpy.
3. As teclas **1** e **4** (também pelo teclado) e o campo **Qtd** (1 a 99): todas com o **MESMO código**. Ela sai da
   impressora, vai para a mão do Helpy e segue para a Zebra de verdade (Browser Print, rede ou janela).
4. O código é progressivo (`etr9502482`, `etr9502483`…) e **nunca repete**: se a próxima já estiver na mesa,
   a impressora pula para o próximo número livre (editou para 480 e a 482 existe: sai 480, 481, 483).

A etiqueta segue o padrão da Total Express: a rota gigante no meio, a logo da Total em preto e branco, o
**código de barras Code 128** (bipável) com o código embaixo e, à direita, `ETR EXTREMA MG`, o dia da
semana, a data e a cidade. Padrão **100 × 50 mm**; outros tamanhos na engrenagem do Helpy › **Tamanho da
etiqueta**. O desenho (HTML e ZPL) fica em `js/etiqueta-cross.js`.

## Localizador de AWB (utilitário)

Fica no grupo **Utilitários** do menu lateral (`localizador-awb.html`) e está disponível para o Colaborador e o Administrador (o Suporte não tem).

1. **Cliente**: por enquanto, só o **PET LOVE**. A cor e o CNPJ vêm da tela Clientes.
2. **Separação**: escolha **por lote** ou **parcial e integral**.
3. **Importar**: cole as colunas da planilha.
   - Por lote: a coluna AWB e a coluna LOTE. A linha N de uma casa com a linha N da outra. Se as duas colunas forem coladas juntas no campo AWB, o sistema separa pelo TAB.
   - Parcial e integral: uma lista de AWBs INTEGRAL e outra de AWBs PARCIAL.
   - AWBs inválidas ou repetidas são avisadas e não entram na lista.
4. **Scan**: bipe as peças. Cada leitura mostra um aviso com som próprio:
   - **ENCONTRADO** (verde), com o lote ou o selo PARCIAL / INTEGRAL;
   - **NÃO ENCONTRADO** (amarelo): é uma AWB, mas não está na lista;
   - **INVÁLIDO** (vermelho): o código não segue o padrão.

O padrão da AWB é `TXA` + 1 letra + 9 números + `tx`. Ela pode ser bipada em maiúsculas ou minúsculas, mas aparece sempre como `TXAQ123456789tx`. A separação em andamento fica guardada no navegador, então recarregar a página não perde a lista.

## Localizador de CEP (utilitário)

Fica no grupo **Utilitários** do menu lateral (`localizador-cep.html`), para o Colaborador e o Administrador (o Suporte não tem). Serve para corrigir o CEP que o cliente cadastrou errado.

1. A ficha do endereço fica no balão do Helpy (a mesa é toda do mapa). Preencha **Rua**, **Número**, **Bairro**, **Cidade**, **UF** e o **CEP do cliente** e clique em **Localizar**. Depois do resultado, **Editar endereço** (no balão) ou **Endereço** (no canto do mapa) reabre a ficha com o que foi digitado. Colar o endereço inteiro no campo Rua ("Rua X, 123, Cidade - UF") separa sozinho nos campos. O bairro ajuda quando a cidade tem ruas com o mesmo nome.
2. O mapa mostra o endereço com um alfinete verde. O Helpy diz o **CEP correto** e confere o do cliente:
   - **não existe**;
   - **mesma rua, outro trecho** (ex.: o CEP é "de 612 a 1510, lado par" e a casa é a 1578);
   - **outra rua ou outra cidade**: um alfinete vermelho mostra onde o CEP do cliente cai, com a distância;
   - **está certo**.
3. Sem o número da casa, quando a rua tem vários CEPs, o Helpy mostra os trechos para escolher.
4. Se o alfinete não estiver na casa certa, arraste-o: o CEP é refeito para o novo ponto.
5. Em cima do mapa: **Endereço** (reabre a ficha) e **Mapa | Satélite**. Os créditos do OpenStreetMap/Esri ficam nessa barra.
6. **Copiar CEP** (no balão ou clicando no CEP correto da lateral) copia só os números (`06709340`).
7. **Criar ticket de CEP** abre o Controle NC já no Inserir volume do tipo CEP, com a nota preenchida (CEP correto, CEP do cliente e endereço). Só aparece para quem vê o Controle NC.

De onde vêm os dados (grátis, sem chave):
- **Mapa e busca do endereço**: OpenStreetMap (Nominatim). Desenho do mapa com o Leaflet, guardado em `vendor/leaflet/`. Satélite: Esri.
- **CEP oficial**: ViaCEP (base dos Correios). Pesquisa a rua na cidade e escolhe o CEP pela faixa de números.
- O Nominatim aceita no máximo 1 busca por segundo: as buscas entram numa fila (`js/cep-busca.js`).

## Ambiente Virtual

É o segundo item do menu, para todos os crachás (`ambiente-virtual.html`; sair leva para a Página inicial). O **controle** na
mesinha do Helpy (em todas as telas com o escritório) abre o mesmo ambiente por cima da mesa: a sala de
**jogos**, a sala dos **sofás** e, à direita, o **escritório**. Os Helpys moram ali: quem fecha a tela ou vai para outro
módulo continua onde parou (nome cinza = não está com o ambiente aberto). Em cima da cabeça aparece o nick do Helpy, com o
ícone do crachá (coroa = administrador, fone = suporte, bonequinho = colaborador).

- **Andar**: WASD ou setas. **E**: jogar, sentar, usar o computador, abrir um módulo, pegar um lanche, ver o ranking.
- **Emotes**: segurar **R** abre a roda (`EMOTES` em `js/fliperama-salao.js`); o clique mostra o emoji num balão, para todo mundo,
  sem ir para o chat.
- **Chat**: Enter para escrever, com emojis; a fala também sai num balão. Ficam guardadas as **últimas 100 mensagens**
  (a 101ª apaga a mais antiga do banco), com a hora de cada uma e uma linha separando os dias.
- **Escritório**: 4 computadores (`DONOS_DOS_COMPUTADORES` em `js/api.js`), com o nome do Helpy do dono. Sentado, **E** pede o
  **PIN de 4 dígitos** e abre a Página inicial. Quem entra continua com o **próprio crachá**: usar o computador de um
  administrador não libera os módulos dele. A chave no teclado troca o PIN do próprio computador (campo `pin_pc` do crachá).
- **Móveis que abrem módulos** (`PONTOS` em `js/ambiente-escritorio.js`, só se o crachá tem acesso): impressora → Crossdocking,
  gráfico → Estatísticas, notas em PDF → Controle de NF, mapa → Localizador de CEP, bebedouro → Desafio da Água.
- **Café e cookie**: **E** pega (fica na mão, com o emoji em cima da cabeça) e **E** de novo toma ou come.
- **Sacada**: o deck pequeno à direita do escritório (`DECK`), com duas cadeiras viradas para a vista da cidade.
- **Esc** pausa, volta e fecha. A partida solo pausa sozinha se a janela perde o foco.

| Máquina | Controle | Modos | Placar |
|---|---|---|---|
| Esteira Maluca (música) | setas ou WASD no tempo da batida; perfeitas e combos enchem o fôlego, erros esvaziam | CPU ou duelo | segundos |
| Torre de Pallet | Espaço (ou clique) solta a caixa; o que passa da pilha cai | solo ou duelo | caixas |
| Helpy Entregador | ↑/W pula, ↓/S abaixa; cidade, floresta, praia, deserto e serra, de dia e de noite; pacote +25 | solo | metros |
| Sobe, Helpy! | ←/→ ou A/D; da terra até a lua. As MUTI Coins são só visuais | solo | metros |

- **Ranking do mês**: o recorde de cada jogo vai no crachá (`conta.jogos`, rotas `salvarJogos` / `rankingJogos`), e
  também o de sempre. **Duelo não conta** no ranking.
- **Tempo real**: Supabase Realtime (`Nuvem.sala`). O lugar de cada Helpy e o chat ficam em `mutility_registros` (coleções
  `ambiente` e `ambiente-chat`, `Nuvem.ambiente`), fora da cópia local do app. Rode `supabase/fliperama.sql` para a sala ficar
  **só para quem tem acesso**; sem ele, ela funciona num canal comum, que qualquer um com a chave pública do site consegue escutar.
- Os arquivos só baixam no primeiro clique no controle ou na página do Ambiente Virtual (não pesam nas outras telas).

## Ciclo do mês e arquivos

Os dados de cada mês viram dois arquivos na pasta escolhida pelo administrador (de preferência uma
pasta do OneDrive ou do Google Drive, para ter cópia na nuvem). O fechamento também deixa o banco
online leve: o que já saiu do NC fica só nos arquivos.

- `M-Utility - Controle NC (Nov-2026).csv`: a planilha do mês (colunas B a L + mês do #ID, local, nota, quem inseriu)
- `M-Utility - Controle NC (Nov-2026).backup.json`: a cópia completa, com linha do tempo e imagens das notas

**Salvamento automático**: em **Localizar › Escolher pasta** (Edge/Chrome) o sistema grava os dois arquivos a cada
alteração. Ao reabrir o navegador, o Helpy mostra **Permitir acesso à pasta** (um clique). Em outros navegadores, os
arquivos são baixados.

**Fechar o ciclo** (Localizar, ou o aviso do Helpy quando o mês vira):
1. salva a planilha e o backup do mês;
2. o que já saiu do NC sai do banco online e do navegador (fica no arquivo, com as fotos);
3. o que está no setor passa para o mês novo **com o mesmo #ID**, com o mesmo visual de sempre e só o carimbo do mês (ex.: "OUTUBRO")
   no ticket e no pacote, e ganha um cartão próprio
   ("Mês de Outubro") na escolha da Minha Mesa;
   quando o ticket ou o pacote é carimbado (Tratado, Devolução…), o carimbo do mês some e fica só o de saída;
4. o #ID recomeça do **#001**.

**Consultar meses anteriores**: em Localizar, **Importar planilhas** (.csv ou .backup.json, vários de uma vez) ou
**Carregar da pasta**, e procurar com a mesma busca da mesa (#ID, NF, DANFE, AWB, cliente). Só consulta.

**Restaurar**: **Restaurar backup** com o `.backup.json` do mês (por exemplo, para trazer de volta um mês fechado).

**Limpeza opcional**: cada volume apagado deixa no banco uma linha vazia marcada como apagada (cerca de
100 bytes), para os computadores desligados ficarem sabendo da exclusão. Para limpar as antigas, rode no
SQL Editor do Supabase de tempos em tempos:

```sql
delete from public.mutility_registros where apagado and atualizado_em < now() - interval '60 days';
```

## Impressão do ticket (Zebra ZT410)

Ao gerar o ticket (e no botão **Imprimir ticket** de um volume) sai uma etiqueta física com
**#ID, DATA (E), CLIENTE, TIPO DE NC e o STATUS atual**, mais um código de barras Code128 do ID.

- A ZT410 é térmica de 4": até 104 mm de largura, 203 dpi no modelo padrão (300/600 opcionais).
  Etiqueta padrão: **100 × 150 mm** (4" × 6", a de AWB). Também há 100×100, 100×75 e 100×50.
- Configuração: botão de engrenagem no escritório do Helpy → **Impressora Zebra** (tamanho,
  resolução, método, cópias, prévia, impressão de teste e "Copiar ZPL").
- **Zebra Browser Print** (recomendado): o M-Utility gera ZPL e manda direto para a impressora,
  sem janela. Instale o Browser Print, escolha a ZT410 como padrão e aceite este site na primeira vez.
- **Pela rede**: com a ZT410 no cabo de rede/Wi-Fi, informe o IP (visor da impressora) e o ZPL vai
  direto para ela (`http://IP/pstprnt`), sem janela e sem instalar nada.
- **Sem janela pelo Chrome**: deixe a ZDesigner ZT410 como impressora padrão do Windows e abra o
  sistema pelo **`Abrir M-Utility.bat`** (Chrome com `--kiosk-printing` e perfil próprio; os dados
  vêm do banco online, então basta entrar com o seu login na primeira vez).
- **Janela de impressão**: escolha a **ZDesigner ZT410**, papel do tamanho da etiqueta e margens "Nenhuma".
- **Reimprimir**: o botão de impressora na tela do volume (clique no ticket) imprime de novo com o **status atual**.
- A data sai como **ENTRADA NA NC** enquanto o volume está no setor e **SAÍDA DA NC** depois de Tratado/Devolução;
  "Enviar e-mail" sai impresso como **E-mail enviado**.
- O layout fica em `js/impressao.js` (ZPL e versão HTML).

## Telas

| Tela | Quem vê | O que faz |
|---|---|---|
| `controle-nc.html` | Todos | A mesa do setor NC (no Suporte: "Mesa ETR - Extrema MG", só os clientes do crachá, só acompanhar) |
| `historico.html` | Todos (Suporte: só os clientes do crachá, só ver, copiar e baixar) | Todos os volumes (tickets ou tabela), filtros, **copiar para a planilha**, **exportar CSV** e marcar (caixinha) + **X** para excluir |
| `crossdocking.html` | CROSS ETR e Administrador | Crossdocking: as etiquetas (cartões ou tabela, excluir; aberta: copiar o código, baixar a imagem, imprimir de novo 1, 4 ou a quantidade), a impressora (1, 4 ou Qtd, o mesmo código), o botão de configurações (rota e próxima com PIN) e o painel do administrador |
| `emails.html` | Colaborador e Administrador | Enviar E-mail: tickets em "Enviar e-mail" por cliente, tabela para o e-mail e marcar como enviado |
| `estatisticas.html` | Administrador e Suporte (só os clientes do crachá e só 3 gráficos: tipo de NC, semana e há mais tempo) | Indicadores e gráficos (cada um vira Barras, Colunas, Pizza ou Rosca; 7 dias em Colunas ou Linhas) e **Exportar imagem** (PNG) |
| `clientes.html` | Administrador | Nome, CNPJ e cor; **Novo cliente** e o **lápis** do ticket abrem o mesmo pop-up |
| `localizar.html` | Administrador | O mês aberto, **fechar o ciclo**, a pasta dos arquivos, restaurar backup e a consulta dos meses anteriores |
| `criar-conta.html` | Administrador | Crachás: emitir, editar, trocar cargo, suspender, ICS (o login de cada crachá é criado no Supabase) |
| `console.html` | Administrador | Tela inteira de comandos de texto (`help`, `nextid`, `list`, `show`, `status`, `awb`, `move`, `export`, `import`, `drop`…). `drop` apaga todos os tickets e pede um código de 6 dígitos |
| `auditoria.html` | Administrador | Quem fez o quê e quando, com filtros e CSV |

Dica: no Console, `demo` insere 12 volumes de exemplo para ver a mesa e as estatísticas cheias.

## Histórico → planilha

As colunas ficam em `js/planilha.js`, na ordem das colunas **B a L** da planilha do controle de NC:
#ID · DATA (E) · NOTA FISCAL (NF) · SÉRIE · DANFE/PEDIDO · CLIENTE · CNPJ · TIPO DE NC · STATUS · AWB · DATA (S).

- **Copiar para a planilha** (Histórico, com os filtros aplicados) e **Copiar** (Minha Mesa em tabela):
  clique na coluna **B** da primeira linha vazia da planilha online e cole (Ctrl+V). A DANFE vai como texto.
- **Baixar** (ícone de download, na Minha Mesa entre o envelope e o X, e no Histórico): **Planilha** do Excel (.xlsx,
  com cabeçalho, bordas e filtro), **Imagem** (.png, cantos transparentes) ou **CSV** (Histórico). No modo Tickets,
  ele troca sozinho para a Tabela, que é o que vai no arquivo. Dentro de um **pacote** (Minha Mesa e Histórico) também
  tem o botão: baixa os tickets do pacote (ou só os marcados).
- **Dentro do pacote** (Minha Mesa e Histórico): **busca** só nos tickets do pacote (#ID, AWB, DANFE, NF…) e o **lápis**
  para editar o pacote inteiro: abre só a tela de edição (sem os tickets embaixo), com status, tipo, local e nota
  para todos ("Manter…" deixa o de cada ticket). A AWB continua sendo de cada ticket.
  Trocou o status: pergunta se imprime a etiqueta do pacote com o status novo. No cartão, os #IDs aparecem como
  faixa ("#324 a 329"), do menor ao maior, mesmo que algum ticket tenha saído do meio.
- **Inserir volume dentro do pacote**: na tela do pacote, o botão **Inserir volume** faz o cadastro normal e o ticket
  já nasce dentro do pacote (no fim, volta para o pacote). Ticket de outro mês ganha a faixa dele ("#324 a 329 · #023").
- **#ID igual ao da planilha**: no Console, `nextid` mostra o próximo número e `nextid 250`
  faz a numeração continuar do 250 (precisa ser maior que o último #ID do sistema).
- Sincronizar sozinho com o SharePoint exige Microsoft Graph (app registrado no Azure AD da empresa)
  ou um fluxo do Power Automate; ainda não está feito.

## Estrutura

```
M-Utility/
├── index.html               # leva para frontend/ (GitHub Pages pelo branch)
├── .github/workflows/pages.yml  # publica frontend/ no GitHub Pages
└── frontend/
    ├── index.html · login.html  # site público (apresentação em slides) e login
    ├── controle-nc.html · historico.html · emails.html · localizador-awb.html · localizador-cep.html
    ├── estatisticas.html · clientes.html · criar-conta.html · localizar.html · console.html · auditoria.html
    ├── assets/
    ├── css/                 # identidade "Papelaria Oliva" + css/vitrine.css (site e login)
    └── js/
        ├── nuvem.js         # banco online (Supabase): login, sincronização, ao vivo, fotos
        ├── api.js           # cópia de trabalho no navegador e as regras; registra a auditoria
        ├── landing.js · vitrine.js  # a apresentação em slides e a salinha do Helpy do site
        ├── catalogo.js      # tipos de NC, status, locais, DANFE, prazo, cores
        ├── controle-nc.js   # a mesa e o passo a passo de inserir volume
        ├── sequencia-emails.js  # registro em sequência e e-mail dos tickets marcados na mesa
        ├── email-tabela.js  # a tabela do e-mail (mesa e página Enviar E-mail)
        ├── emails.js        # página Enviar E-mail
        ├── ticket-ui.js     # o ticket do volume em todas as telas
        ├── planilha.js      # colunas do histórico / CSV / relatório do mês
        ├── arquivos.js      # arquivos do mês na pasta, fechar e restaurar o ciclo
        ├── demo.js          # volumes de exemplo (comando "demo")
        ├── fliperama.js     # o Ambiente Virtual: telas, PIN, placar, ranking e duelos (baixado só ao abrir)
        ├── fliperama-salao.js · fliperama-jogos.js  # o salão com chat e os 4 jogos
        ├── ambiente-escritorio.js  # o desenho do escritório e da sacada
        └── …                # sessão, menu, Helpy, telas de administração
```

## Próximos passos

1. Planilha do fechamento em `.xlsx` formatado (hoje é `.csv`).
2. Sincronização automática com a planilha online (Microsoft Graph ou Power Automate).
3. Novas ferramentas do M-Utility além do Controle NC.
