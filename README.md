# ImobPro Imobiliária — modelo base (Tá ConferidoPro)

Modelo demonstrável do sistema para imobiliárias. **Não é o produto final em nuvem**:
roda 100% no navegador, com dados de exemplo de uma imobiliária fictícia
("Imobiliária Horizonte", Jundiaí/SP) salvos no `localStorage` do aparelho.
Serve para mostrar, vender e validar antes de construir a versão com login,
nuvem, assinatura e painel de controle (base do ContemplaPro).

Preço de referência do produto: **R$ 179/mês (gerente + até 2 corretores) ·
R$ 279/mês (gerente + até 9 corretores)**, preço de lançamento, com **Analisar IA PRO
completa incluída, 600 análises/mês** (na demonstração, IA é exemplo de modelo e só abre no clique). O modelo não mostra preço na tela — quem apresenta é o Francisco.

## Telas

- **Painel** — leads ativos, leads sem retorno (alerta), imóveis disponíveis,
  saldo previsto, próximo corretor do rodízio e resumo do funil.
- **Imóveis** — carteira com foto ilustrativa (placeholder desenhado), preço,
  status (Disponível/Reservado/Vendido/Alugado), filtros venda/locação/status,
  cadastro de novo imóvel e mudança de status. Detalhe atrás de "Ver detalhes".
- **Leads** — funil em 5 etapas (Novo → Contato → Visita → Proposta → Fechado),
  **rodízio automático** entre os 4 corretores, filtro por corretor e por
  "Sem retorno" (3+ dias sem contato, borda amarela), avanço de etapa,
  observações, troca de corretor e fechamento de venda.
- **Comissões** — vendas fechadas, comissão total, parte do corretor e parte da
  imobiliária, resumo por corretor e baixa de comissão recebida.
- **Financeiro** — contas a pagar/receber da imobiliária, saldo previsto,
  lançamento e baixa de títulos (a baixa grava a data real do pagamento).
- **Conciliação** — conciliação bancária no padrão aprovado: extrato do banco
  de um lado, **Lançamentos do sistema** (contas baixadas) do outro, cartões
  compactos de uma linha, botão só **Conferido** com par sugerido por valor e
  data da baixa, Editar/Excluir dos dois lados, par conferido sai dos
  pendentes (histórico em "Ver conferidos", com desfazer). No topo da tela,
  dois painéis abertos o tempo todo, título em negrito: **Lançamento
  Bancário** (lançamento único: item do extrato ou manual a pagar/receber,
  com baixa opcional) e **Cadastro de bancos** (contas com saldo informado,
  editar/excluir). Salvar limpa o formulário e o painel continua aberto;
  Editar item do extrato ou banco preenche o painel aberto.
  Importação de extrato **OFX** lida no aparelho, com prévia e
  anti-duplicidade. Item do extrato sem par tem "+ Criar lançamento e
  conferir". Lançamento automático (comissão/taxa/repasse) não se edita
  direto: mostra a origem e leva à tela certa.
- **Locação** — contratos, aluguel vencendo/atrasado, taxa de administração,
  repasse ao proprietário e registro de aluguel recebido/repasse (lança no Financeiro).
- **Relatório** — relatório do período (últimos 30 dias, este mês, mês
  passado, tudo ou datas escolhidas): entrou / saiu / sobrou, quem deve
  (a receber em aberto), o que temos a pagar, para onde foi o dinheiro
  (saídas por categoria), movimento do período, vendas e comissões
  (corretor e imobiliária, com resumo por corretor), locação/repasses e
  conciliação conferida. Exporta em **PDF** (impressão limpa do relatório,
  "Salvar como PDF") e **Excel (CSV)** — arquivo CSV com ponto e vírgula e
  número com vírgula decimal, que abre e soma no Excel. Atalho também no
  cartão da Conciliação ("Conferiu? Tirar relatório do período").

## Regras do modelo

- **Rodízio**: todo lead novo (manual ou de portal) vai para o próximo corretor
  da fila; a fila gira e o painel mostra quem é o próximo.
- **Entrada por e-mail de portal (simulada)**: botão "Simular lead de portal"
  mostra o e-mail que o ZAP/Viva Real/OLX manda e cria o lead no funil já
  entregue pelo rodízio. **Não é integração oficial com portal** — na implantação,
  os e-mails de lead são direcionados para o sistema e ele extrai nome,
  telefone e imóvel. Não prometer integração oficial ao cliente.
- **Follow-up cobrado**: lead sem contato há 3+ dias (ou novo há 1+ dia sem
  contato) entra no alerta do painel e no filtro "Sem retorno".
- **Fechar venda**: pelo funil, informando valor, % de comissão e % do corretor.
  Lead vira Fechado, imóvel vira Vendido, comissão entra em Comissões e o
  valor a receber entra no Financeiro automaticamente.
- **Locação**: repasse = aluguel − taxa de administração. Registrar aluguel
  recebido lança a taxa no Financeiro; registrar repasse lança a saída.
- **Cobrança organizada pelo WhatsApp**: mensagem pronta (lead ou inquilino),
  conferida e enviada **um a um** pelo botão. Nunca chamar de "automação" —
  disparo em lote é proibido pelo WhatsApp e pode banir o número do cliente.
- **Editar/excluir (regra de 2026-12-18)**: todo registro cadastrado pela
  pessoa tem ✏️ Editar e 🗑 Excluir no próprio cartão/linha — imóveis, leads
  do funil, corretores (em Comissões → Por corretor), contas manuais do
  Financeiro e contratos de locação. A exclusão pede confirmação explicando
  o efeito: imóvel com contrato/venda não exclui (lead interessado sai junto,
  avisado); lead fechado e contrato podem sair sem apagar venda, comissão,
  taxa/repasse já lançados (histórico financeiro fica); corretor com lead ou
  venda não exclui. Registro **automático** (venda/comissão em Comissões,
  comissão/taxa/repasse no Financeiro) não se edita nem exclui direto: mostra
  a origem e leva à tela certa (funil/imóvel, Comissões ou Locação).
- **Conciliação (2026-12-18)**: conferir cruza item do extrato com conta
  baixada de mesmo valor/sentido; excluir conta conferida ou reabrir a conta
  devolve o item do extrato para os pendentes; editar item conferido mudando
  valor/tipo desfaz a conferência (com aviso). O saldo do banco cadastrado é
  **informado** na mão — na demonstração ele não anda sozinho ao conferir.
  Dados antigos salvos no aparelho são migrados: ganham banco/extrato vazios
  e a data da baixa das contas já pagas (vale o vencimento, melhor registro
  disponível).
- **Relatório (2026-12-18)**: entrou/saiu contam só conta **baixada**, pela
  data da baixa dentro do período; quem deve / a pagar e os contratos são a
  foto de hoje (rotulado na tela), para não fingir que título em aberto é do
  período. Tela, PDF e Excel (CSV) saem da mesma conta
  (`relatorioDados`), então não desencontram. O botão diz "Excel (CSV)"
  porque o arquivo é CSV — não prometer .xlsx.
- Dados ficam só no aparelho (localStorage). "Restaurar demonstração" (rodapé
  do menu no PC) volta aos dados de exemplo.

## Limitações honestas do modelo

- Sem login, sem nuvem, sem vários usuários de verdade: é uma demonstração
  em um aparelho só. A versão vendável usa a base do ContemplaPro (login,
  nuvem, backup, painel de controle, bloqueio por assinatura).
- Fotos dos imóveis são placeholders desenhados; na versão final entra upload de foto.
- Lead de portal é simulado; a entrada real depende de direcionar os e-mails
  dos portais na implantação (sem integração oficial prometida).
- Telefones, nomes e valores são fictícios, só para demonstração.

## Como publicar (GitHub Desktop → Vercel)

1. Criar um repositório novo no GitHub (ex.: `imobpro-imobiliaria`) e clonar no PC.
2. Copiar **o conteúdo** do pacote `imobpro-imobiliaria.zip` para dentro da
   pasta do clone (não a pasta inteira por cima).
3. No GitHub Desktop: commit na `main` (ex.: "Modelo base ImobPro Imobiliária")
   e **Push origin**.
4. Na Vercel: importar o repositório, sem comando de build (site estático),
   e publicar. Conferir o link gerado antes de divulgar.
5. Para atualizar depois: copiar o conteúdo novo por cima do clone, commit e push.

É PWA: no celular, "Adicionar à tela inicial" instala com ícone próprio e
funciona offline depois da primeira abertura.

## Arquivos

- `index.html` — o sistema inteiro (telas, regras e dados de exemplo).
- `manifest.webmanifest`, `sw.js`, `icon.svg`, `icon-192.png`, `icon-512.png` — PWA.
- `README.md` — este arquivo.

## Fase 1 de automações (v25, 2026-12-23 — pacote local, não publicado)

- **Correção do modal da IA**: o Analisar IA PRO de modelo não abre mais
  sozinho ao entrar (o pop-up automático de pendências foi removido);
  só abre no clique do botão flutuante.
- **Fila "Hoje na imobiliária"** no Painel: lead novo/sem retorno, visita,
  aluguel vencendo/atrasado, repasse aguardando e comissão a receber,
  priorizada e sem duplicar, com **Aprovar / Editar / Ignorar · lembrar
  amanhã** (5 essenciais, resto em "ver mais"). Aprovar prepara o WhatsApp
  um a um ou abre a tela de origem — nunca envia sozinho e nunca marca
  pago/recebido.
- **Próxima ação sugerida** por etapa ao avançar/editar lead, **registro de
  tentativa e promessa** (lead e inquilino). Abrir o WhatsApp **não** marca
  contato nem enviado.
- **Memória da empresa** editável pelo gerente (regras, horários, tom),
  salva neste aparelho, e atalhos no Painel.
- **Desencontros corrigidos**: rodízio só entrega lead a corretor ativo
  (corretor pode ser inativado); status da locação derivado da data e ciclo
  mensal do repasse reiniciando (aguardando aluguel → aguardando repasse →
  repasse feito → novo ciclo); fechar venda cria também a conta a pagar da
  parte do corretor; marcar comissão recebida baixa junto a conta a receber
  ligada (e baixar a conta marca a comissão recebida).
- Preços preservados: R$ 179/mês e R$ 279/mês, Analisar IA PRO incluída com
  600 análises/mês, banner permanente de demonstração. Cache
  `imobpro-imobiliaria-v25-fase1-automacoes`.

## Correção de nomenclatura (v26, 2026-12-24 — pacote local, não publicado)

- Auditoria 2026-12-24, item 4: a frase do rodapé da tela Leads e funil
  agora diz **"O gerente cobra o corretor daqui mesmo"**.
  Nomenclatura do Francisco é **gerente** para esse cargo, sempre. Varredura em todas
  as superfícies do cliente (tela, IA de modelo, PDF/Excel, mensagens
  prontas de WhatsApp): era a única ocorrência; as demais já diziam gerente.
- Sem preço velho: tela não mostra preço; referência segue R$ 179/mês e
  R$ 279/mês, Analisar IA PRO incluída (600 análises/mês), modal da IA só
  abre no clique (v25 preservado). Cache `imobpro-imobiliaria-v26-gerente`.

## Correção auditoria 2026-12-26 (v28) — sem retorno: card × fila × IA
- Fonte única `leadsSemRetorno()`/`leadsNovosSemContato()`: card, selo do menu, filtro de Leads, fila Hoje e IA contam os mesmos leads. Card detalha a composição (há 3+ dias × novo sem 1º contato há 1+ dia) em vez de dizer "há 3 dias ou mais" para todos.
- Fila Hoje mostra a lista completa (não corta em 5) e o selo diz "· sem retorno" também em lead novo/visita/promessa vencida; retorno vencido sem ser sem-retorno não se chama mais "Sem retorno".
- IA: novo sem contato que já é sem retorno não conta duas vezes; resumo fecha no total do card/fila e a lista nominal é completa (resumo do dia sem cortar a fila em 4).
- Banner honesto: alterações salvas só neste aparelho, nada é enviado. Preço ImobPro Imobiliária R$ 179/279/mês, Analisar IA PRO (600 análises/mês no plano pago), gerente. Cache `imobpro-imobiliaria-v28-sem-retorno-mesma-fonte`.

## Correção auditoria 2026-12-27 (v29) — contas na fila/IA + locação coerente
- Fonte única `contasFilaHoje()`: conta aberta **vencida ou a vencer em até
  7 dias** entra na fila Hoje, detalha os cards do Financeiro (por tipo) e
  alimenta a IA (resumo + novo foco **Financeiro**, lista nominal) — mesma
  lista, contagens fechando card × fila × IA. Sem duplicar o fato já na
  fila: comissão a receber da venda "A receber" (item Comissão) e repasse
  de locação aguardando (item Repasse) não repetem como conta.
- Semente: Energia elétrica do escritório R$ 480 e IPTU do escritório
  R$ 890 vencidas de exemplo no Financeiro (na auditoria eram resíduo do
  perfil; em perfil limpo a v28 não tinha conta vencida — a falha era a
  conta manual vencida nunca entrar na fila/IA).
- Locação coerente: contrato em dia sai do AP-2210 (venda reservada,
  inquilino "—") para o LO-1184 alugado, inquilina de exemplo Renata
  Carvalho; LO-0915 com contrato ativo passa a "Alugado". Migração estreita
  corrige só esse exemplo conhecido em aparelho com a semente antiga salva.
- Aprovar item de conta só revisa no Financeiro — nunca baixa pago/recebido
  sozinho. Preço ImobPro Imobiliária R$ 179/279/mês, Analisar IA PRO (600
  análises/mês no plano pago), gerente. Cache
  `imobpro-imobiliaria-v29-contas-fila-ia-mesma-fonte`.

## Correção auditoria 2026-12-28 (v30) — rodapé/selo da IA = fila Hoje
- Fonte única `alertasHoje()` no config da IA (mesmo padrão do Gestão Pro
  v32): devolve `filaHoje()` — a mesma lista do Painel e dos alertas da
  análise (Resumo). O selo numérico do botão flutuante e o rodapé
  "Agentes de acompanhamento" ("N alerta(s) agora") passam a contar essa
  fila, com a lista nominal atrás de "ver as N pendência(s) da fila";
  lembrete de hoje aparece à parte ("+N lembrete(s) de hoje abaixo"), sem
  somar na contagem. Antes contavam só lembretes: fila/análise 17 na
  auditoria e rodapé "0 alerta(s) agora", selo sem número.
- Selo repinta após clique/envio/mudança na tela (criar/editar/excluir/
  ignorar reflete sem recarregar). Preço ImobPro Imobiliária R$ 179/279/mês,
  Analisar IA PRO (600 análises/mês no plano pago), gerente. Cache
  `imobpro-imobiliaria-v30-rodape-selo-fila-hoje`.

## Correção 2026-12-28 (v31) — botão IA compacto, some com modal aberto
- Botão flutuante só "IA" (ícone + IA + selo), padrão ContemplaPro ativo, em todos os tamanhos; título do painel continua Analisar IA PRO e o selo segue contando a mesma fila Hoje.
- Com qualquer modal/form/sheet aberto (`.overlay.open`, painel/popup da IA, `dialog[open]`, `[aria-modal]` visível — MutationObserver), o botão recua (invisível, sem clique) e reaparece ao fechar; nunca cobre botões/texto.
- Cache `imobpro-imobiliaria-v31-botao-ia-compacto`. Local, sem publicar; validação no aparelho pendente.
