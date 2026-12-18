# ImobPro Imobiliária — modelo base (Tá ConferidoPro)

Modelo demonstrável do sistema para imobiliárias. **Não é o produto final em nuvem**:
roda 100% no navegador, com dados de exemplo de uma imobiliária fictícia
("Imobiliária Horizonte", Jundiaí/SP) salvos no `localStorage` do aparelho.
Serve para mostrar, vender e validar antes de construir a versão com login,
nuvem, assinatura e painel de controle (base do ContemplaPro).

Preço de referência do produto: **R$ 149/mês até 3 usuários · R$ 249/mês até 10 usuários**
(preço de lançamento). O modelo não mostra preço na tela — quem apresenta é o Francisco.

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
  lançamento e baixa de títulos.
- **Locação** — contratos, aluguel vencendo/atrasado, taxa de administração,
  repasse ao proprietário e registro de aluguel recebido/repasse (lança no Financeiro).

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
