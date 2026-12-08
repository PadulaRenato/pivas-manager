-- =========================================================
-- PIVAS MANAGER - SCHEMA CADASTROS & RECEITAS (INSPIRADO NO CALCULADOCE)
-- Execute este script no "SQL Editor" do seu painel Supabase
-- =========================================================

-- 1. Custos Fixos do Ateliê (Singleton / por usuário ou loja)
CREATE TABLE IF NOT EXISTS public.custos_fixos (
    id TEXT PRIMARY KEY DEFAULT 'default',
    aluguel NUMERIC(10,2) NOT NULL DEFAULT 0,
    energia NUMERIC(10,2) NOT NULL DEFAULT 0,
    agua NUMERIC(10,2) NOT NULL DEFAULT 0,
    gas NUMERIC(10,2) NOT NULL DEFAULT 0,
    instalacoes_extras JSONB NOT NULL DEFAULT '[]'::jsonb,
    pessoas JSONB NOT NULL DEFAULT '[{"id":"pro-labore","descricao":"Pró-labore (seu salário)","valor":0}]'::jsonb,
    servicos JSONB NOT NULL DEFAULT '[]'::jsonb,
    contabilidade JSONB NOT NULL DEFAULT '[]'::jsonb,
    marketing JSONB NOT NULL DEFAULT '[]'::jsonb,
    consumiveis JSONB NOT NULL DEFAULT '[]'::jsonb,
    horas_trabalhadas NUMERIC(10,2) NOT NULL DEFAULT 0,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Fornecedores
CREATE TABLE IF NOT EXISTS public.fornecedores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome TEXT NOT NULL,
    contato TEXT NOT NULL DEFAULT '',
    telefone TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    observacoes TEXT NOT NULL DEFAULT '',
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Ingredientes
CREATE TABLE IF NOT EXISTS public.ingredientes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome TEXT NOT NULL,
    marca TEXT NOT NULL DEFAULT '',
    categoria TEXT NOT NULL DEFAULT 'Sem categoria',
    fornecedor_id TEXT NOT NULL DEFAULT '',
    quantidade NUMERIC(12,4) NOT NULL DEFAULT 1,
    unidade TEXT NOT NULL DEFAULT 'g',
    valor_compra NUMERIC(10,2) NOT NULL DEFAULT 0,
    custo_unitario NUMERIC(12,6) NOT NULL DEFAULT 0,
    observacoes TEXT NOT NULL DEFAULT '',
    imagem_url TEXT NOT NULL DEFAULT '',
    revisar BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Embalagens
CREATE TABLE IF NOT EXISTS public.embalagens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome TEXT NOT NULL,
    tamanho TEXT NOT NULL DEFAULT '',
    fornecedor_id TEXT NOT NULL DEFAULT '',
    quantidade NUMERIC(12,4) NOT NULL DEFAULT 1,
    unidade TEXT NOT NULL DEFAULT 'un',
    valor_compra NUMERIC(10,2) NOT NULL DEFAULT 0,
    custo_unitario NUMERIC(12,6) NOT NULL DEFAULT 0,
    observacoes TEXT NOT NULL DEFAULT '',
    imagem_url TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Receitas e Receitas Base
CREATE TABLE IF NOT EXISTS public.receitas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tipo TEXT NOT NULL CHECK (tipo IN ('final', 'base')) DEFAULT 'final',
    nome TEXT NOT NULL,
    rendimento_peso NUMERIC(12,2) NOT NULL DEFAULT 1000,
    unidade_peso TEXT NOT NULL DEFAULT 'g',
    rendimento_unidade NUMERIC(12,2) NOT NULL DEFAULT 1,
    tempo_preparo_min NUMERIC(10,2) NOT NULL DEFAULT 30,
    descricao TEXT NOT NULL DEFAULT '',
    ingredientes JSONB NOT NULL DEFAULT '[]'::jsonb,
    embalagens JSONB NOT NULL DEFAULT '[]'::jsonb,
    modo_preparo TEXT NOT NULL DEFAULT '',
    margem_lucro NUMERIC(8,2) NOT NULL DEFAULT 0,
    taxa_cartao NUMERIC(8,2) NOT NULL DEFAULT 0,
    taxa_app NUMERIC(8,2) NOT NULL DEFAULT 0,
    imagem_url TEXT NOT NULL DEFAULT '',
    favorita BOOLEAN NOT NULL DEFAULT FALSE,
    ativa BOOLEAN NOT NULL DEFAULT TRUE,
    custo_ingredientes NUMERIC(10,2) NOT NULL DEFAULT 0,
    custo_embalagens NUMERIC(10,2) NOT NULL DEFAULT 0,
    custo_receitas_base NUMERIC(10,2) NOT NULL DEFAULT 0,
    custo_operacional NUMERIC(10,2) NOT NULL DEFAULT 0,
    custo_total NUMERIC(10,2) NOT NULL DEFAULT 0,
    preco_total NUMERIC(10,2) NOT NULL DEFAULT 0,
    preco_unitario NUMERIC(10,2) NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Habilitar Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.custos_fixos;
ALTER PUBLICATION supabase_realtime ADD TABLE public.fornecedores;
ALTER PUBLICATION supabase_realtime ADD TABLE public.ingredientes;
ALTER PUBLICATION supabase_realtime ADD TABLE public.embalagens;
ALTER PUBLICATION supabase_realtime ADD TABLE public.receitas;

-- Políticas de acesso para o app (compatível com anon e authenticated)
ALTER TABLE public.custos_fixos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fornecedores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ingredientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.embalagens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.receitas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Acesso Livre Custos Fixos" ON public.custos_fixos;
DROP POLICY IF EXISTS "Acesso Livre Fornecedores" ON public.fornecedores;
DROP POLICY IF EXISTS "Acesso Livre Ingredientes" ON public.ingredientes;
DROP POLICY IF EXISTS "Acesso Livre Embalagens" ON public.embalagens;
DROP POLICY IF EXISTS "Acesso Livre Receitas" ON public.receitas;

CREATE POLICY "Acesso Livre Custos Fixos" ON public.custos_fixos FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acesso Livre Fornecedores" ON public.fornecedores FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acesso Livre Ingredientes" ON public.ingredientes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acesso Livre Embalagens" ON public.embalagens FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acesso Livre Receitas" ON public.receitas FOR ALL USING (true) WITH CHECK (true);
