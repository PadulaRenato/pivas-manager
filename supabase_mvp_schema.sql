-- Pivas Manager MVP schema
-- Apply once to a new Supabase project using the SQL Editor.
-- All application tables are available only to authenticated users.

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
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.fornecedores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome TEXT NOT NULL,
    contato TEXT NOT NULL DEFAULT '',
    telefone TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    endereco TEXT NOT NULL DEFAULT '',
    observacoes TEXT NOT NULL DEFAULT '',
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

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
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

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
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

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
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.clientes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome TEXT NOT NULL,
    telefone TEXT NOT NULL DEFAULT '',
    endereco TEXT NOT NULL DEFAULT '',
    categoria TEXT NOT NULL DEFAULT 'Sem categoria',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

ALTER TABLE public.clientes ADD COLUMN IF NOT EXISTS categoria TEXT NOT NULL DEFAULT 'Sem categoria';

CREATE TABLE IF NOT EXISTS public.vendas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    data DATE NOT NULL DEFAULT CURRENT_DATE,
    produto TEXT NOT NULL,
    itens JSONB NOT NULL DEFAULT '[]'::jsonb,
    valor NUMERIC(10,2) NOT NULL DEFAULT 0,
    taxas NUMERIC(10,2) NOT NULL DEFAULT 0,
    impostos NUMERIC(10,2) NOT NULL DEFAULT 0,
    valor_liquido NUMERIC(10,2) NOT NULL DEFAULT 0,
    cliente TEXT NOT NULL DEFAULT '',
    forma_pagamento TEXT NOT NULL DEFAULT 'PIX',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

ALTER TABLE public.vendas ADD COLUMN IF NOT EXISTS itens JSONB NOT NULL DEFAULT '[]'::jsonb;

CREATE TABLE IF NOT EXISTS public.encomendas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cliente TEXT NOT NULL,
    data_entrega DATE,
    observacoes TEXT NOT NULL DEFAULT '',
    frete NUMERIC(10,2) NOT NULL DEFAULT 0,
    itens JSONB NOT NULL DEFAULT '[]'::jsonb,
    total NUMERIC(10,2) NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pedidos' CHECK (status IN ('pedidos', 'em_producao', 'concluidos', 'entregues')),
    tag_color TEXT NOT NULL DEFAULT '' CHECK (tag_color IN ('', 'green', 'blue', 'red', 'yellow')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

DO $$
DECLARE
    table_name TEXT;
BEGIN
    FOREACH table_name IN ARRAY ARRAY[
        'custos_fixos', 'fornecedores', 'ingredientes', 'embalagens',
        'receitas', 'clientes', 'vendas', 'encomendas'
    ] LOOP
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
        EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO authenticated', table_name);
        EXECUTE format('DROP POLICY IF EXISTS app_authenticated_access ON public.%I', table_name);
        EXECUTE format(
            'CREATE POLICY app_authenticated_access ON public.%I FOR ALL TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL)',
            table_name
        );
    END LOOP;
END $$;

-- Remove permissive policies left by the legacy setup, if present.
DROP POLICY IF EXISTS "Acesso Livre Custos Fixos" ON public.custos_fixos;
DROP POLICY IF EXISTS "Acesso Livre Fornecedores" ON public.fornecedores;
DROP POLICY IF EXISTS "Acesso Livre Ingredientes" ON public.ingredientes;
DROP POLICY IF EXISTS "Acesso Livre Embalagens" ON public.embalagens;
DROP POLICY IF EXISTS "Acesso Livre Receitas" ON public.receitas;

GRANT USAGE ON SCHEMA public TO authenticated;
