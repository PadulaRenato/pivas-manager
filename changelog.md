# Changelog

## 2026-12-09

### Autenticação — Fluxo Esqueci Minha Senha
- `LoginPage.tsx`: adicionado modo `forgot` com campo de e-mail, lógica via `resetPassword` e link "Esqueci minha senha".
- `ResetPasswordPage.tsx`: criada do zero — captura token do Supabase, formulário nova senha + confirmação, chama `updatePassword`, redireciona após sucesso.
- `App.tsx`: usa `onAuthStateChange` com evento `PASSWORD_RECOVERY` para detectar fluxo de reset antes de setar usuário; `isResetFlow` tem prioridade sobre `user`.
- `atelierService.ts`: adicionados `resetPassword` (envia e-mail com `redirectTo: window.location.origin`) e `updatePassword`.
- Redirect URL corrigida no Supabase de `localhost:3000` para `localhost:5173`.

### Header — Dropdown de Perfil e Personalização
- `Header.tsx`: substituído botão de logout direto por dropdown com "Personalizar" e "Sair".
- Modal de personalização com troca de foto (base64 via FileReader), edição do nome de exibição e botão "Redefinir senha por e-mail".
- `atelierService.ts`: adicionado `updateProfile` (atualiza `name` e `avatar_url` via `supabase.auth.updateUser`).
- `getActiveSession` e `onAuthStateChange` passaram a popular o campo `avatarUrl` no `AuthUser`.

### Fornecedores — Campo Endereço
- `types.ts`: campo `endereco: string` adicionado ao tipo `Fornecedor`.
- `atelierService.ts`: `saveFornecedor` inclui `endereco` no payload; `fetchFornecedores` mapeia `endereco`.
- `FornecedoresPage.tsx`: form e `openEdit` incluem `endereco`; modal com campo endereço entre telefone/email e observações.
- SQL executado no Supabase: `ALTER TABLE public.fornecedores ADD COLUMN IF NOT EXISTS endereco TEXT NOT NULL DEFAULT ''`.
- `supabase_mvp_schema.sql`: tabela `fornecedores` atualizada com coluna `endereco`.

### Adicionar Fornecedor Inline
- `FornecedorModal.tsx`: criado — modal reutilizável com campos nome, contato, telefone, email, endereço, observações. Props: `open`, `onClose`, `onSaved`.
- `IngredientesPage.tsx`: prop `onChangeFornecedores` adicionada; select de fornecedor com opção `__add__` que abre `FornecedorModal`; ao salvar, lista global atualizada e novo fornecedor selecionado.
- `EmbalagensPage.tsx`: mesmas mudanças que `IngredientesPage`.
- `App.tsx`: passa `onChangeFornecedores` para `IngredientesPage` e `EmbalagensPage`.

### Receitas — Picker com Scroll e Novo Ingrediente Inline
- `ReceitasPage.tsx`: pickers de ingrediente e receita base usam `useRef` + `scrollIntoView` para scroll automático e destaque visual.
- `IngredienteModal.tsx`: criado — modal reutilizável com campos nome, marca, categoria, fornecedor (opcional), quantidade, unidade, valor compra; exibe custo unitário calculado em tempo real. Props: `open`, `fornecedores?`, `onClose`, `onSaved`.
- Botão "Novo Ingrediente" no modal de receita abre `IngredienteModal` sobreposto; ao salvar, ingrediente adicionado à lista global e inserido na tabela da receita com quantidade 0.
- Form inline antigo (`showNewIng`, `ingForm`, `savingIng`, `handleSaveNewIng`) removido da `ReceitasPage`.
- Imports não usados (`PURCHASE_UNITS`, `calculateUnitCost`) removidos da `ReceitasPage`.
- Build validado sem erros.

## 2026-12-08

### Integração Supabase — Clientes, Vendas e Encomendas
- Adicionadas funções `fetchClientes`, `saveCliente`, `readClientesLocal` ao `atelierService.ts`.
- Adicionadas funções `fetchVendas`, `saveVenda`, `readVendasLocal` ao `atelierService.ts`.
- Adicionadas funções `fetchEncomendas`, `saveEncomenda`, `removeEncomenda`, `readEncomendasLocal` ao `atelierService.ts`.
- Tipos `Cliente`, `Venda`, `VendaItem`, `Encomenda`, `EncomendaItem`, `EncomendaStatus`, `EncomendaTagColor` movidos para `atelierService.ts` e removidos das páginas.
- `ClientesPage` migrada do `dbService` legado para `atelierService`; removida dependência de `fetchKanbanCards` e `onNavigateToPedidos`.
- `VendasPage` passa a carregar dados do Supabase no mount e salvar via `saveVenda`; localStorage mantido como fallback.
- `EncomendasKanbanPage` passa a sincronizar cada criação, edição, movimentação e exclusão com o Supabase via `saveEncomenda` e `removeEncomenda`.
- `App.tsx` atualizado para remover a prop `onNavigateToPedidos` do `ClientesPage`.
- Build validado sem erros de TypeScript.
- Limitações: sincronização de Vendas cobre apenas inserção (sem edição/exclusão remota ainda).

## 2026-12-07

### Encomendas
- Criada a seção Encomendas na navegação principal desktop e mobile, separada da antiga página operacional estática.
- Implementado quadro Kanban com as raias Pedidos, Em produção, Concluídos e Entregues.
- Cartões mostram primeiro o cliente, seguido dos produtos e quantidades, data de entrega quando informada e um único valor total.
- Cartões podem ser arrastados entre raias ou movidos pelos controles de etapa; também é possível pesquisar e excluir encomendas.
- Modal Nova Encomenda usa data de entrega opcional, cliente, múltiplos produtos, quantidade, preço unitário, frete e observações.
- O total inclui o frete e é recalculado ao alterar produtos, quantidades, preços ou frete.
- A criação de encomendas ficou disponível apenas pelo botão do cabeçalho e pela raia Pedidos.
- O frete agora é opcional por checkbox; o campo de valor aparece somente quando habilitado e o total o ignora quando desmarcado.
- O título do cliente nos cartões abre o modal para editar os dados da encomenda sem mudar sua raia.
- Adicionadas tags opcionais verdes, azuis, vermelhas e amarelas, exibidas na borda esquerda dos cartões.
- O botão Fechar mês abre um relatório das encomendas entregues com cliente, produtos, valores e somatório; o CSV é baixado antes da limpeza confirmada da raia.
- Encomendas são persistidas localmente em `localStorage` pela chave `pivas_encomendas`; integração Supabase ainda pendente.
- A barra de navegação mobile passou a rolar horizontalmente para acomodar o novo item sem comprimir os atalhos.
- Validados o build e o fluxo visual pelo Playwright, incluindo inclusão de produto e cálculo de total com frete.

## 2026-12-06

### Estrutura nova do projeto
- A navegação principal passou a ser organizada em Dashboard, Cadastros e Receitas.
- O menu desktop recebeu Custos Fixos, Ingredientes, Embalagens, Fornecedores, Receitas e Receitas Base.
- A navegação mobile foi ajustada para acompanhar a estrutura ativa da aplicação.

### Clientes
- Clientes foi integrado à navegação principal da versão nova.
- A página passou a utilizar abas Ativos e Desativados, busca, modo Lista e modo Cards.
- O estado vazio foi reformulado para indicar que nenhum cliente está cadastrado e permitir a criação direta.
- O modal Novo Cliente foi alinhado a um layout com identificação, endereço, observações e ações de cancelar/salvar.
- Foi adicionada categoria aos clientes, com opções predefinidas para Familia, Amigos e Instagram.
- O cadastro permite criar novas categorias e o filtro da listagem permite selecionar Todas as categorias ou uma categoria específica.
- Categoria passou a ser exibida na tabela e nos cards de clientes.
- A coluna `categoria` foi incluída no schema de `clientes`, com alteração compatível para bancos já existentes.

### Persistencia e desempenho
- Clientes passou a usar `localStorage` como fallback quando o Supabase não está disponível.
- Novo cliente é salvo localmente quando não existe conexão ou a resposta remota falha.
- Dados locais são carregados imediatamente ao abrir a página, sem bloquear a tela enquanto a nuvem responde.
- Sincronização com Supabase e consulta de pedidos passaram a ocorrer em segundo plano.

### Vendas
- Criada a seção Vendas na navegação desktop e mobile da estrutura nova.
- A tela segue o padrão de Entrada de Caixa do CalculaDoce: cabeçalho, Nova Venda, busca, Lista/Cards e filtro mensal.
- A tabela vazia informa quando não há vendas no período e permite abrir o cadastro diretamente.
- O modal Nova Venda registra data, cliente, produtos, valor unitário, quantidade, taxas percentuais e forma de pagamento.
- Produtos podem ser pesquisados ou digitados livremente, com quantidade inicial 1 e remoção individual de linhas.
- O valor total da venda é calculado pela soma do preço unitário multiplicado pela quantidade de cada produto.
- O valor líquido é calculado como valor bruto menos taxas e impostos.
- As vendas são armazenadas em `localStorage` pela chave `pivas_vendas`.
- Foi criada a tabela SQL `public.vendas` no schema do Supabase para persistência futura.

### Infraestrutura e documentação
- Foi criada a configuração `.vscode/mcp.json` para o Playwright MCP.
- O Chromium do Playwright foi instalado no ambiente local.
- Foi criado o arquivo `AGENTS.md` como guia de arquitetura e convenções para agentes de IA.

### Correções
- Corrigida a incoerência entre a estrutura antiga do `App.tsx` e os tipos da versão nova de precificacao.
- Corrigidos imports não utilizados e problemas de compilação relacionados aos componentes antigos.
- Confirmada a compilação completa do projeto com `npm run build`.

## 2026-09-07

### Ajustes na tela de Compras & Insumos
- Simplificação da interface para focar na operação principal de registro e acompanhamento de compras.
- Remoção do recurso de níveis de estoque da tela, reduzindo complexidade visual e de manutenção.
- Eliminação dos dados mockados para que a página reflita apenas registros reais do banco de dados.
- Remoção do campo de forma de pagamento dos lançamentos de compra, considerando que esta informação não é relevante no momento.
- Exclusão dos alertas de reposição e indicadores de estoque crítico, mantendo a visibilidade mais direta do histórico financeiro e dos registros de compra.
- Mantém-se a estrutura de código já existente no projeto, evitando reestruturação ampla da arquitetura atual.

### Ajustes na estrutura de produtos e receitas
- Criação da seção Produtos para centralizar o cadastro de receitas da confeitaria.
- Implementação de formulário para registrar nome do item, rendimento, custo, preço de venda, ingredientes e passo a passo de produção.
- Relacionamento dos ingredientes com os itens de insumos já existentes no sistema, permitindo cálculo automático do custo total da receita.
- Cálculo de margem percentual diretamente com base no custo total e no preço de venda definido.
- Estrutura preparada para permitir a consulta e edição das receitas no futuro, além de servir como base para a criação de pedidos.

### Ajustes na experiência de cadastro de categorias e clientes
- Revertida a abordagem de criação inline de nova categoria na tela de compras, retornando ao fluxo mais simples e visualmente estável, em linha com a estrutura já existente no projeto.
- Criação da seção Clientes no menu lateral e no fluxo principal do app, com foco em cadastro, busca e organização da base de clientes.
- Implementação do formulário de cadastro de clientes com nome, telefone e endereço, mantendo o processo leve e direto.
- Listagem dos clientes em ordem alfabética com busca por nome, telefone e endereço.
- Visualização dos últimos pedidos vinculados a cada cliente, com acesso direto ao fluxo de produção.

### Observação macro
- Este conjunto de ajustes deixa a área de compras mais enxuta e mais alinhada com a operação atual do negócio.
- A seção de produtos entrega a base operacional necessária para registrar receitas, controlar custo e preparar a expansão futura do fluxo de pedidos no contexto do Antigravity.
- A área de clientes agora dá suporte ao relacionamento com os pedidos e melhora a organização da operação mesmo em um estágio inicial de Gestão.
- A intenção é manter o sistema funcional e simples, com espaço para evoluções futuras quando a atividade for retomada no contexto do Antigravity.
