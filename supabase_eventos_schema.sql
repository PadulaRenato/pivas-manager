-- =========================================================
-- PIVAS CHOCOLATE MANAGER - MÓDULO DE EVENTOS & CAMPANHAS SAZONAIS
-- Execute este script no SQL Editor do Supabase
-- =========================================================

-- 1. Tabela de Campanhas / Eventos Sazonais (Páscoa, Dia das Mães, Natal, etc.)
CREATE TABLE IF NOT EXISTS public.campanhas_eventos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome TEXT NOT NULL,
    descricao TEXT,
    icone TEXT DEFAULT 'Gift', -- 'Egg', 'Heart', 'Gift', 'Sparkles'
    data_evento TEXT,
    meta_faturamento NUMERIC(10,2) DEFAULT 0,
    ativa BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Tabela de Pedidos do Kanban de Eventos (Apartado da Produção Regular)
CREATE TABLE IF NOT EXISTS public.pedidos_eventos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campanha_id UUID REFERENCES public.campanhas_eventos(id) ON DELETE CASCADE,
    campanha_nome TEXT NOT NULL DEFAULT 'Páscoa',
    cliente TEXT NOT NULL,
    descricao TEXT NOT NULL,
    data_prazo TEXT NOT NULL DEFAULT 'Hoje',
    urgente_data BOOLEAN DEFAULT FALSE,
    iniciais TEXT NOT NULL DEFAULT 'PC',
    cor_iniciais TEXT DEFAULT 'bg-purple-600',
    valor NUMERIC(10,2) DEFAULT 0,
    coluna TEXT NOT NULL CHECK (coluna IN ('pedidos', 'em_producao', 'concluidos', 'entregues')) DEFAULT 'pedidos',
    ordem INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Habilitar Realtime para Eventos
ALTER PUBLICATION supabase_realtime ADD TABLE public.campanhas_eventos;
ALTER PUBLICATION supabase_realtime ADD TABLE public.pedidos_eventos;

-- Políticas de Acesso Livre (RLS)
ALTER TABLE public.campanhas_eventos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pedidos_eventos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Acesso Livre Campanhas" ON public.campanhas_eventos FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acesso Livre Pedidos Eventos" ON public.pedidos_eventos FOR ALL USING (true) WITH CHECK (true);

-- Inserir Campanhas Padrão
INSERT INTO public.campanhas_eventos (nome, descricao, icone, data_evento, meta_faturamento, ativa) VALUES
('Campanha de Páscoa', 'Ovos de colher, ovos trufados e caixas especiais de Páscoa', 'Egg', '05/04/2026', 15000.00, true),
('Dia das Mães', 'Cestas de presentes, corações lapidados e caixas de bombons', 'Heart', '10/05/2026', 10000.00, true),
('Natal Encantado', 'Panetones trufados, guirlandas de chocolate e lembranças corporativas', 'Gift', '24/12/2026', 20000.00, false);
