-- =========================================================
-- PIVAS CHOCOLATE MANAGER - SCHEMA COMPLETO DO BANCO SUPABASE
-- Execute este script no "SQL Editor" do seu painel Supabase
-- =========================================================

-- 1. Tabela de Insumos (Controle de Estoque de Matérias-Primas)
CREATE TABLE IF NOT EXISTS public.insumo_categorias (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome TEXT NOT NULL UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.insumos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome TEXT NOT NULL,
    categoria TEXT NOT NULL,
    estoque_atual NUMERIC NOT NULL DEFAULT 0,
    estoque_minimo NUMERIC NOT NULL DEFAULT 0,
    unidade_medida TEXT NOT NULL DEFAULT 'kg', -- 'kg', 'un', 'latas', 'potes'
    preco_estimado NUMERIC DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Tabela de Compras Realizadas (Lançamento de Despesas de Insumos)
CREATE TABLE IF NOT EXISTS public.compras (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    data DATE NOT NULL DEFAULT CURRENT_DATE,
    insumo_nome TEXT NOT NULL,
    categoria TEXT NOT NULL,
    quantidade TEXT NOT NULL,
    valor_total NUMERIC(10,2) NOT NULL,
    local_compra TEXT DEFAULT 'Comércio Local',
    forma_pagamento TEXT NOT NULL DEFAULT 'PIX',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Tabela de Pedidos do Kanban de Produção (Sincronização em Tempo Real)
CREATE TABLE IF NOT EXISTS public.pedidos_kanban (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cliente TEXT NOT NULL,
    descricao TEXT NOT NULL,
    data_prazo TEXT NOT NULL DEFAULT 'Hoje',
    urgente_data BOOLEAN DEFAULT FALSE,
    iniciais TEXT NOT NULL DEFAULT 'PC',
    cor_iniciais TEXT DEFAULT 'bg-blue-600',
    valor NUMERIC(10,2) DEFAULT 0,
    coluna TEXT NOT NULL CHECK (coluna IN ('pedidos', 'em_producao', 'concluidos', 'entregues')) DEFAULT 'pedidos',
    ordem INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Tabela de Transações de Caixa do Dia (Para Fechamento de Caixa)
CREATE TABLE IF NOT EXISTS public.transacoes_caixa (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    hora TEXT NOT NULL,
    descricao TEXT NOT NULL,
    tipo TEXT NOT NULL CHECK (tipo IN ('entrada', 'saida')),
    metodo_pagamento TEXT NOT NULL, -- 'PIX', 'Cartão de Crédito', 'Cartão de Débito', 'Dinheiro'
    valor NUMERIC(10,2) NOT NULL,
    data DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Tabela de Fechamentos de Caixa Diários
CREATE TABLE IF NOT EXISTS public.fechamentos_caixa (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    data DATE NOT NULL DEFAULT CURRENT_DATE,
    saldo_liquido NUMERIC(10,2) NOT NULL,
    entradas_totais NUMERIC(10,2) NOT NULL,
    saidas_totais NUMERIC(10,2) NOT NULL,
    status_conferencia TEXT DEFAULT 'Conciliado',
    fechado_por TEXT DEFAULT 'Administrador',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. Tabela de Clientes
CREATE TABLE IF NOT EXISTS public.clientes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome TEXT NOT NULL,
    telefone TEXT NOT NULL DEFAULT '',
    endereco TEXT NOT NULL DEFAULT '',
    categoria TEXT NOT NULL DEFAULT 'Sem categoria',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.clientes
ADD COLUMN IF NOT EXISTS categoria TEXT NOT NULL DEFAULT 'Sem categoria';

-- 7. Tabela de Vendas / Entrada de Caixa
CREATE TABLE IF NOT EXISTS public.vendas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    data DATE NOT NULL DEFAULT CURRENT_DATE,
    produto TEXT NOT NULL,
    valor NUMERIC(10,2) NOT NULL DEFAULT 0,
    taxas NUMERIC(10,2) NOT NULL DEFAULT 0,
    impostos NUMERIC(10,2) NOT NULL DEFAULT 0,
    valor_liquido NUMERIC(10,2) NOT NULL DEFAULT 0,
    cliente TEXT NOT NULL DEFAULT '',
    forma_pagamento TEXT NOT NULL DEFAULT 'PIX',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.vendas DISABLE ROW LEVEL SECURITY;
ALTER PUBLICATION supabase_realtime ADD TABLE public.vendas;

-- 8. Tabela de Produtos / Receitas
CREATE TABLE IF NOT EXISTS public.produtos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome TEXT NOT NULL,
    rendimento NUMERIC DEFAULT 0,
    preco_venda NUMERIC(10,2) DEFAULT 0,
    custo_total NUMERIC(10,2) DEFAULT 0,
    margem_percentual NUMERIC(10,2) DEFAULT 0,
    passo_a_passo TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 7. Tabela de Ingredientes da Receita
CREATE TABLE IF NOT EXISTS public.receita_ingredientes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    produto_id UUID NOT NULL REFERENCES public.produtos(id) ON DELETE CASCADE,
    insumo_id UUID NOT NULL,
    insumo_nome TEXT NOT NULL,
    quantidade NUMERIC(10,2) NOT NULL DEFAULT 0,
    unidade_medida TEXT NOT NULL DEFAULT 'un',
    custo_estimado NUMERIC(10,2) NOT NULL DEFAULT 0,
    ordem INT NOT NULL DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- =========================================================
-- HABILITAR REALTIME (Sincronização instantânea entre celulares e notebooks)
-- =========================================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.insumo_categorias;
ALTER PUBLICATION supabase_realtime ADD TABLE public.insumos;
ALTER PUBLICATION supabase_realtime ADD TABLE public.compras;
ALTER PUBLICATION supabase_realtime ADD TABLE public.clientes;
ALTER PUBLICATION supabase_realtime ADD TABLE public.pedidos_kanban;
ALTER PUBLICATION supabase_realtime ADD TABLE public.transacoes_caixa;
ALTER PUBLICATION supabase_realtime ADD TABLE public.fechamentos_caixa;
ALTER PUBLICATION supabase_realtime ADD TABLE public.produtos;
ALTER PUBLICATION supabase_realtime ADD TABLE public.receita_ingredientes;

-- Desativar RLS inicialmente para acesso direto do app da confeitaria
ALTER TABLE public.insumo_categorias DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.insumos DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.compras DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.clientes DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.pedidos_kanban DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.transacoes_caixa DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.fechamentos_caixa DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.produtos DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.receita_ingredientes DISABLE ROW LEVEL SECURITY;

-- =========================================================
-- DADOS INICIAIS: desabilitados para evitar sujeira no banco.
-- Cadastre os itens reais do dia a dia diretamente pelo app.
-- =========================================================
