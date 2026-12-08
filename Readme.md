# Pivas Manager 🍫✨

Plataforma PWA (Progressive Web App) desenvolvida para a gestão completa da **Piva's Chocolates**. O sistema possui interface responsiva (Mobile First com Dashboard Desktop) e comunicação em tempo real com o banco de dados.

## 🛠️ Stack Tecnológico
* **Frontend:** React + TypeScript + Vite
* **Estilização:** Tailwind CSS
* **Banco de Dados & Backend:** Supabase (PostgreSQL) com WebSockets (Realtime)
* **Arquitetura:** PWA (Instalável no celular sem loja de aplicativos)

## 📁 Estrutura de Pastas

A organização do código foi pensada para facilitar a manutenção e a escalabilidade dos módulos da confeitaria.

* **`/frontend/src/`**: Diretório principal do código-fonte.
  * **`assets/`**: Imagens estáticas e SVGs (ex: `hero.png`, logos).
  * **`components/`**: Peças visuais reutilizáveis.
    * `Sidebar.tsx`: Menu lateral exclusivo para a visão Desktop.
    * `BottomNav.tsx`: Barra de navegação inferior exclusiva para celulares.
    * `Header.tsx`: Cabeçalho superior com barra de busca e perfil.
  * **`lib/`**: Configurações de bibliotecas externas (como o cliente de conexão do Supabase).
  * **`pages/`**: As telas principais que representam os módulos de negócio:
    * `ComprasPage.tsx`: Gestão de insumos, alertas de estoque crítico e lançamentos de gastos.
    * `ProducaoPage.tsx`: Kanban diário da linha de produção.
    * `EventosPage.tsx`: Kanban isolado para campanhas sazonais (Páscoa, Dia das Mães).
    * `EncomendasPage.tsx`: Gestão de clientes, controle de entregas e pagamentos.
    * `FechamentoPage.tsx`: Dashboard financeiro e conciliação de caixa.
  * **`services/`**: Funções de regra de negócio (BOM/Ficha técnica, cálculos).
* **`/frontend/` (Raiz)**: 
  * `iniciar.bat` / `start.bat`: Scripts de automação para limpar portas travadas e iniciar o servidor de desenvolvimento com um duplo clique.
  * `supabase_schema.sql` / `supabase_eventos_schema.sql`: Arquivos de backup com a estrutura de tabelas do banco de dados para rápida recriação.

## 🚀 Como Executar o Projeto Localmente

1. Certifique-se de ter o [Node.js](https://nodejs.org/) instalado.
2. Clone o repositório e acesse a pasta `frontend`.
3. Preencha o arquivo `.env` com as chaves `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
4. Dê um duplo clique no arquivo **`iniciar.bat`** (no Windows) ou rode os comandos abaixo no terminal:

```bash
npm install
npm run dev