# AGENTS.md

## Objetivo deste documento

Este arquivo orienta agentes de IA que trabalham neste repositorio. Ele descreve a estrutura atual, as responsabilidades dos principais arquivos e os cuidados necessarios antes de alterar codigo.

## Visao geral do projeto

Pivas Manager e uma aplicacao PWA de gestao da Piva's Chocolates.

Stack principal:

- React 19
- TypeScript
- Vite 8
- Tailwind CSS 3
- Supabase
- Lucide React
- vite-plugin-pwa

O projeto possui uma versao nova focada em precificacao e cadastro. Ela convive no repositorio com modulos antigos do Kanban, estoque, clientes e fechamento de caixa. Nao presuma que todos os arquivos antigos fazem parte da estrutura ativa atual.

## Referencias obrigatorias

Antes de iniciar qualquer alteração, consulte:

- `changelog.md`: historico oficial das mudanças já realizadas no projeto, decisões anteriores e estado conhecido das funcionalidades.
- `AGENTS.md`: arquitetura, convenções e limites de implementação deste repositório.

Ao concluir uma alteração, atualize `changelog.md` na entrada da data atual. O registro deve ser curto e objetivo, agrupado por módulo ou tema, e incluir:

- Mudanças implementadas.
- Arquivos ou áreas principais afetados.
- Correções de comportamento e problemas resolvidos.
- Migrações, schemas ou dados persistidos alterados.
- Limitações conhecidas ou funcionalidades ainda pendentes.

Não finalize uma alteração sem registrar o changelog. Ao iniciar em uma nova sessão, use o changelog como contexto histórico antes de presumir o comportamento atual do sistema.

## Estrutura principal

```text
Pivas/
|-- AGENTS.md
|-- changelog.md
|-- Readme.md
|-- start.bat
|-- iniciar.bat
|-- supabase_schema.sql
|-- supabase_eventos_schema.sql
|-- supabase_cadastros_receitas.sql
|-- supabase_mvp_schema.sql
`-- frontend/
    |-- .env
    |-- package.json
    |-- vite.config.ts
    |-- index.html
    `-- src/
        |-- App.tsx
        |-- main.tsx
        |-- types.ts
        |-- index.css
        |-- components/
        |   |-- FornecedorModal.tsx
        |   |-- IngredienteModal.tsx
        |   |-- Header.tsx
        |   |-- Sidebar.tsx
        |   `-- BottomNav.tsx
        |-- lib/
        |-- pages/
        |-- services/
        `-- utils/
```

## Arquivos centrais

- `frontend/src/App.tsx`: composicao da aplicacao autenticada, estado global das entidades, navegacao por aba e integracao das paginas.
- `frontend/src/main.tsx`: ponto de entrada React.
- `frontend/src/types.ts`: tipos compartilhados, incluindo `TabType`, usuarios, fornecedores, ingredientes, embalagens e receitas.
- `frontend/src/components/Sidebar.tsx`: menu lateral desktop organizado por secoes.
- `frontend/src/components/BottomNav.tsx`: navegacao inferior mobile.
- `frontend/src/components/Header.tsx`: pesquisa global, atalho de criacao e notificacoes.
- `frontend/src/services/atelierService.ts`: autenticacao, persistencia local e integracao Supabase da versao nova.
- `frontend/src/lib/supabase.ts`: criacao do cliente Supabase.
- `frontend/src/utils/pricing.ts`: calculos de custo unitario, custos fixos e precificacao das receitas.

## Estrutura de navegação atual

A estrutura ativa foi criada para organizar o sistema pelos seguintes modulos:

- Dashboard
- Cadastros
  - Custos Fixos
  - Ingredientes
  - Embalagens
  - Fornecedores
- Financeiro
  - Clientes
  - Vendas
  - Encomendas
- Receitas
  - Receitas
  - Receitas Base

Os tipos desses modulos ficam em `frontend/src/types.ts`.

A tela de receita ainda pode estar em transicao. Hoje, `App.tsx` usa placeholders informativos para `receitas` e `receitas_base`. Antes de criar uma implementacao completa, procure por componentes ou scripts ja existentes no repositorio e preserve o modelo de dados de `Receita`.

## Paginas da versao nova

- `DashboardPage.tsx`: indicadores, alertas e navegacao resumida.
- `CustosFixosPage.tsx`: custos mensais, horas trabalhadas e calculo do custo por hora.
- `IngredientesPage.tsx`: cadastro e classificacao de ingredientes; suporta criacao inline de fornecedor via `FornecedorModal`.
- `EmbalagensPage.tsx`: cadastro e custo unitario de embalagens; suporta criacao inline de fornecedor via `FornecedorModal`.
- `FornecedoresPage.tsx`: cadastro de fornecedores com campo endereco.
- `LoginPage.tsx`: login com Supabase, acesso rapido local e fluxo de recuperacao de senha (modo `forgot`).
- `ResetPasswordPage.tsx`: captura token de recuperacao, formulario nova senha, redireciona apos sucesso.
- `ReceitasPage.tsx`: modal completo de receita com picker de ingredientes (scroll automatico via `useRef`) e criacao inline de ingrediente via `IngredienteModal`.
- `EncomendasKanbanPage.tsx`: quadro Kanban de encomendas, com cadastro de produtos, frete, observacoes e data de entrega opcional.

A prioridade atual do produto e precificacao, custos fixos e fichas tecnicas.

## Paginas legadas presentes no repositorio

Os seguintes arquivos ainda existem e nao representam necessariamente a estrutura atual do menu:

- `ComprasPage.tsx`
- `InsumosPage.tsx`
- `ProducaoPage.tsx`
- `ProdutosPage.tsx`
- `ClientesPage.tsx`
- `EventosPage.tsx`
- `EncomendasPage.tsx` (tela antiga, não conectada ao menu atual)
- `FechamentoPage.tsx`

Eles pertencem a uma versao anterior mais operacional, baseada em insumos, Kanban, clientes e caixa. Evite importar ou misturar os modelos dessa versao com os tipos novos sem tratar explicitamente a conversao.

## Autenticacao

A aplicacao pode usar:

- Sessao Supabase Auth
- Sessao local armazenada em `localStorage`

O acesso rapido local esta implementado em `signInLocalDemo`.

Credenciais locais de fallback:

- Administrador: `admin@pivas.com.br`
- Equipe: `equipe@pivas.com.br`
- Senha dos dois perfis: `123456`

Nao coloque novas credenciais reais no codigo. Para producao, use Supabase Auth e variaveis de ambiente.

## Dados e persistencia

A versao nova utiliza uma estrategia hibrida em todos os modulos ativos:

1. Carrega dados do Supabase em segundo plano.
2. Mantem fallback em `localStorage` para uso offline.
3. Atualiza o estado React imediatamente via callbacks locais.
4. Sincroniza com Supabase de forma assincrona (fire-and-forget com fallback silencioso).

Todos os modulos novos usam exclusivamente `atelierService.ts` para persistencia. O `dbService.ts` e legado e serve apenas aos modulos antigos (Kanban de producao, eventos, insumos).

Chaves locais conhecidas:

- `pivas_auth_session`
- `pivas_custos_fixos`
- `pivas_fornecedores`
- `pivas_ingredientes`
- `pivas_embalagens`
- `pivas_receitas`
- `pivas_clientes`
- `pivas_vendas`
- `pivas_encomendas`
- `pivas_cliente_categorias`

Antes de alterar o formato dos dados persistidos, considere migracoes ou compatibilidade com dados ja armazenados no navegador.

## Servicos e responsabilidades

- `atelierService.ts`: fonte unica de persistencia para todos os modulos da versao nova (Custos Fixos, Fornecedores, Ingredientes, Embalagens, Receitas, Clientes, Vendas, Encomendas). Sempre prefira adicionar funcoes aqui a acessar o Supabase diretamente nas paginas.
- `dbService.ts`: servico legado. Contem funcoes para Kanban de producao, eventos sazonais, insumos e produtos antigos. Nao misture tipos ou logica deste servico com os modulos novos sem conversao explicita.

O arquivo `frontend/src/lib/supabase.ts` usa:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Existe um fallback embutido no codigo atual, mas o arquivo `.env` deve permanecer a fonte recomendada para configuracao local.

Nao expose a chave de service role no frontend. A chave anonima apenas pode ser usada no navegador.

Arquivos SQL existentes:

- `supabase_schema.sql`: modelo antigo para insumos, compras, clientes, produtos, pedidos Kanban e caixa.
- `supabase_eventos_schema.sql`: modelo do modulo de eventos sazonais.
- `supabase_cadastros_receitas.sql`: estrutura voltada ao cadastro de dados da nova area de precificacao.
- `supabase_mvp_schema.sql`: schema principal da versao nova (fornecedores com `endereco`, ingredientes, embalagens, receitas, custos fixos, clientes, vendas, encomendas).
- `supabase_schema.sql` agora inclui a tabela `vendas` para entradas de caixa. Execute os scripts no Supabase somente depois de revisar o ambiente e os dados existentes.

Confirme a tabela e a coluna exata antes de escrever uma consulta em `atelierService.ts` ou `dbService.ts`.

## Como executar

A partir da raiz no Windows:

```bat
start.bat
```

Ou diretamente:

```bat
cd frontend
npm install
npm run dev
```

URL local padrao:

```text
http://localhost:5173
```

Os scripts `start.bat` e `iniciar.bat` encerram um processo anterior na porta 5173 e iniciam o Vite.

## Validacao obrigatoria

Antes de concluir uma alteracao que afete frontend ou tipos:

```bat
cd frontend
npm run build
```

Para validacao visual ou comportamental no navegador, use Playwright MCP ou Playwright Test. Confira:

- estado de login
- responsividade desktop
- navegacao mobile
- pagina em branco
- erros no console
- erros de rede Supabase

## Convencoes de implementacao

- Use React funcional e hooks.
- Preserve tipagem TypeScript explicita em entidades e props.
- Use os componentes existentes em `components/` antes de criar novos.
- Mantenha os modulos novos separados dos modulos legados enquanto houver duplicidade funcional.
- Prefira atualizar `atelierService.ts` para salvar dados em vez de acessar Supabase diretamente dentro das paginas.
- Use `lucide-react` para icones.
- Use classes Tailwind consistentes com o visual atual.
- Mantenha suporte mobile e desktop.
- Nao remova dados de `localStorage` ou altere tabelas Supabase sem migracao explicita.
- Nao trate warnings de build como erros resolvidos sem validar o resultado.

## Estado conhecido da implementacao

- Login implementado, incluindo fluxo completo de recuperação de senha por e-mail.
- Dashboard implementado.
- Custos Fixos implementado e sincronizado com Supabase.
- Ingredientes implementado e sincronizado com Supabase; suporta criação inline de fornecedor e de novo ingrediente a partir do modal de receita.
- Embalagens implementado e sincronizado com Supabase; suporta criação inline de fornecedor.
- Fornecedores implementado e sincronizado com Supabase; campo `endereco` adicionado.
- Clientes implementado com categorias; sincronizado com Supabase via `atelierService`.
- Vendas implementado no padrão de Entrada de Caixa; sincronizado com Supabase (inserção). Edição e exclusão remota ainda pendentes.
- Encomendas implementado como Kanban com quatro raias; criação, edição, movimentação e exclusão sincronizadas com Supabase via `atelierService`.
- Receitas implementado com modal completo, picker de ingredientes com scroll automático e criação inline de ingrediente via `IngredienteModal`.
- Receitas Base ainda nao possui tela completa ativa.
- Header possui dropdown de perfil com personalização (foto, nome) e redefinição de senha.
- Existem modulos antigos que nao fazem parte da nova navegacao principal.

## Areas sensiveis

- `App.tsx`: erros de tipos ou importacoes antigas podem impedir o React de carregar.
- `types.ts`: altera o contrato usado por varias paginas e servicos.
- `atelierService.ts`: dados persistidos podem ser locais, remotos ou ambos.
- `pricing.ts`: mudancas afetam custo operacional e precificacao final.
- `vite.config.ts`: altera PWA, manifest e processo de build.
- `.env`: pode mudar a conexao com Supabase.

## MCP Playwright

O projeto contem a configuracao `.vscode/mcp.json` para iniciar o servidor oficial do Playwright MCP via:

```text
npx -y @playwright/mcp@latest
```

O Chromium necessario foi instalado no ambiente Windows. Para testes de navegador:

1. Abra o projeto no VS Code.
2. Confirme que o servidor `playwright` esta habilitado nas configurações MCP.
3. Inicie o projeto com `start.bat`.
4. Valide a aplicacao em `http://localhost:5173`.
