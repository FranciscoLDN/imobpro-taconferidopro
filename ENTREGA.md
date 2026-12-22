# Entrega — ImobPro do Corretor (gratuito)

## Layout da demonstração aplicado (2026-12-18)

Francisco aprovou a amostra e o layout foi aplicado no sistema real, **sem publicar**:

- Mesmas cores da demonstração ImobPro Imobiliária: navy `#0b1f3a`, verde check `#1fae54`, fundo claro, cartões brancos com borda e sombra.
- Títulos fortes com barrinha verde, indicadores com faixa colorida no topo (vermelho atrasado, laranja parado, azul neutro, verde comissão), número grande.
- Menu lateral no computador (marca, abas com selo de alertas, Novo lead/Instalar/Notificações, aviso de dados no aparelho) e menu inferior + topo compacto no celular.
- Funções mantidas: Hoje/alertas, Leads em funil (arrastar, seletor, WhatsApp por etapa, avançar etapa), Agenda, Imóveis com comissão estimada, Relatório de comissões (CSV, impressão/PDF), Backup JSON exportar/importar com aviso "dados só neste aparelho, sem login e sem nuvem", PWA/offline, notificações.
- Regra editar/excluir em toda lista: tarefa, lead (Hoje, funil e comissões do relatório) e imóvel têm Editar e Excluir visíveis no cartão, exclusão com confirmação.
- Ícone do aplicativo atualizado para o check verde sobre navy (SVG + PNG 192/512).
- **Dados de quem já usa preservados**: mesma chave de armazenamento `corretorpro-crm-v1`, nenhuma regra de comissão alterada (`src/lib.ts` intacto). Testado gravando dado na chave antiga e recarregando.
- Service worker `imobpro-2026-12-18-05-layout-demonstracao`.
- Verificação: `npm test` 6/6; `npm run build` ok; Chromium desktop 1280px e celular 390px em todas as abas, sem rolagem lateral; editar abre formulário preenchido e excluir remove (screenshots em `~/workspace/crm-corretor-screenshots/`).
- Publicação pendente: baixar `crm-corretor.zip`, copiar o **conteúdo** da pasta `crm-corretor` por cima do clone `corretorpro`, commit `ImobPro gratuito no layout da demonstração`, Push origin, aguardar Vercel Ready e validar no aparelho. Link não muda: corretorpro-plum.vercel.app.

---

## Layout desktop proporcional (2026-12-14)

- Corrigida a tela principal grande/desproporcional no computador: conteúdo limitado a **1120px** de largura máxima e centralizado, com topo alinhado à mesma largura.
- Título principal reduzido de até 52px para **38px** no desktop; títulos de seção em 30px.
- Hero, número de pendências, cards de KPI (valor em 28px), cards de conteúdo e botões com paddings/raios proporcionais menores no desktop.
- Ajuste aplicado somente em telas **acima de 900px** (`@media(min-width:901px)`); layout mobile/tablet pequeno preservado sem alterações.
- Service worker atualizado para `imobpro-2026-12-14-04-layout-desktop`, para limpar o cache visual anterior após a publicação.
- Verificação: `npm test` 6/6 aprovados; `npm run build` compilou com sucesso.
- Publicação pendente: copiar o conteúdo da pasta `crm-corretor` do pacote por cima da pasta clonada, commit `ImobPro layout desktop` e Push origin. Não foi publicado nesta entrega.

## Nome e logo

- Produto renomeado para **ImobPro CRM** na interface, título da página, notificações, nomes de arquivos exportados, manifesto PWA, README e nesta entrega.
- Novo logo profissional: casa geométrica branca, telhado e porta dourados, sobre fundo azul-marinho com acabamento em degradê.
- Nome no topo como **ImobPro**, com “Pro” em dourado e subtítulo “CRM imobiliário gratuito”.
- Ícones atualizados em SVG, PNG 192×192 e PNG 512×512 para favicon, Apple touch icon, instalação PWA e notificações.
- Service worker daquela entrega: `imobpro-2026-12-14-03-logo` (substituído pelo `04-layout-desktop` acima).
- Pasta técnica `crm-corretor` e repositório técnico atual foram mantidos por ora.
- As chaves locais antigas de armazenamento foram preservadas para não apagar dados já cadastrados no aparelho.

## Incluído

- PWA instalável para celular, tablet e computador, com manifest, ícones e service worker.
- Tela principal de alertas: atrasadas, hoje, leads parados, sem próxima ação e comissão prevista.
- Leads dinâmicos em funil com busca, filtros, histórico, próxima ação e WhatsApp por etapa.
- Agenda com tarefas/visitas/retornos, conclusão, reabertura e grupos por prazo.
- Notificação visual interna e Notification API opcional com autorização do usuário.
- Imóveis, status, preço e comissão percentual/estimada.
- Relatório resolvido x pendente, atrasadas, conversão, etapas, comissão fechada/prevista, impressão/PDF e CSV.
- Dados locais, backup JSON exportar/importar, CSV, exemplos restauráveis e apagar tudo.

## Verificação

- `npm test`: 6/6 testes aprovados.
- `npm run build`: compilou com sucesso.
- Pacote: `~/workspace/crm-corretor.zip`, sem `node_modules` e sem `dist`.

## Publicação pendente

Copiar o conteúdo da pasta `crm-corretor` do pacote por cima da pasta clonada do repositório atual, fazer commit e Push origin. Não foi publicado nesta entrega.

## Não incluído nesta fase

- Login, nuvem, sincronização entre aparelhos, push por servidor, loja de aplicativos e cobrança.
