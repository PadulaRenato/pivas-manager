import React from 'react'
import {
  AlertTriangle,
  Percent,
  TrendingUp,
  Clock,
  Wallet,
  CakeSlice,
  Wheat,
  FlaskConical,
  ArrowRight,
} from 'lucide-react'
import { AuthUser, Ingrediente, Receita, TabType } from '../types'
import { formatBRL, getCategoryEmoji } from '../utils/pricing'

interface DashboardPageProps {
  user: AuthUser
  custosFixosPendentes: boolean
  custoHora: number
  horasTrabalhadas: number
  ingredientes: Ingrediente[]
  receitas: Receita[]
  onNavigate: (tab: TabType, openModal?: boolean) => void
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  user,
  custosFixosPendentes,
  custoHora,
  horasTrabalhadas,
  ingredientes,
  receitas,
  onNavigate,
}) => {
  const receitasFinais = receitas.filter((r) => r.tipo === 'final' && r.ativa)
  const receitasBase = receitas.filter((r) => r.tipo === 'base' && r.ativa)

  const margemMedia =
    receitasFinais.length > 0
      ? receitasFinais.reduce((acc, r) => acc + r.margemLucro, 0) / receitasFinais.length
      : null

  const precoMedio =
    receitasFinais.length > 0
      ? receitasFinais.reduce((acc, r) => acc + r.precoUnitario, 0) / receitasFinais.length
      : 0

  return (
    <div className="space-y-6">
      {/* Hero Welcome Banner */}
      <section
        aria-label="Boas-vindas"
        className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0B3721] via-[#125B36] to-[#1D7A4B] px-6 sm:px-8 py-9 sm:py-12 text-white shadow-sm"
      >
        {/* Decorative ambient light simulating glossy truffles */}
        <div className="absolute right-10 -top-10 w-56 h-56 rounded-full bg-emerald-400/20 blur-3xl pointer-events-none" />
        <div className="absolute right-44 -bottom-16 w-48 h-48 rounded-full bg-amber-300/20 blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-xl">
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
            Olá, <span className="block sm:inline text-amber-300">{user.name}!</span>
          </h1>
          <p className="text-xs sm:text-sm text-emerald-100/90 mt-2">
            Gerencie seus custos fixos, ingredientes, embalagens, fornecedores e fichas técnicas com precisão.
          </p>
        </div>
      </section>

      {/* Alert Card when Custos Fixos pendentes */}
      {custosFixosPendentes && (
        <div className="bg-white rounded-2xl border border-stone-200/90 shadow-xs px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-10 h-10 rounded-full bg-red-50 text-red-500 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-red-600">
                Configuração pendente
              </p>
              <p className="text-sm font-bold text-stone-900">
                Horas trabalhadas no mês não informadas
              </p>
              <p className="text-xs text-stone-500">
                Cadastre os custos fixos e horas do ateliê para calcular automaticamente o custo operacional das receitas.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('custos_fixos')}
            className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shrink-0 transition-colors"
          >
            Lançar agora
          </button>
        </div>
      )}

      {/* 4 Main Indicator Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <article className="bg-white rounded-2xl border border-stone-200/80 border-b-2 border-b-brand-600 p-5 shadow-xs">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-brand-50 text-brand-700 flex items-center justify-center">
              <Percent className="w-4 h-4" />
            </div>
            <h3 className="text-xs font-bold text-stone-700">Margem de lucro média</h3>
          </div>
          <p className="text-2xl font-extrabold text-stone-900">
            {margemMedia !== null ? `${margemMedia.toFixed(1)}%` : '-'}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">Percentual sobre o preço de venda</p>
        </article>

        <article className="bg-white rounded-2xl border border-stone-200/80 border-b-2 border-b-amber-400 p-5 shadow-xs">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
            <h3 className="text-xs font-bold text-stone-700">Preço unitário médio</h3>
          </div>
          <p className="text-2xl font-extrabold text-stone-900">
            {receitasFinais.length > 0 ? formatBRL(precoMedio) : '-'}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">Média das receitas finais ativas</p>
        </article>

        <article className="bg-white rounded-2xl border border-stone-200/80 border-b-2 border-b-purple-600 p-5 shadow-xs">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
            <h3 className="text-xs font-bold text-stone-700">Horas trabalhadas (mês)</h3>
          </div>
          <p className="text-2xl font-extrabold text-stone-900">{horasTrabalhadas} h</p>
          <p className="text-[11px] text-stone-500 mt-1">Base de rateio dos custos fixos</p>
        </article>

        <article className="bg-white rounded-2xl border border-stone-200/80 border-b-2 border-b-sky-500 p-5 shadow-xs">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-sky-50 text-sky-600 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
            <h3 className="text-xs font-bold text-stone-700">Custo hora do ateliê</h3>
          </div>
          <p className="text-2xl font-extrabold text-stone-900">{formatBRL(custoHora)}</p>
          <p className="text-[11px] text-stone-500 mt-1">Aplicado ao tempo de preparo</p>
        </article>
      </div>

      {/* 3 Counter Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('receitas')}
          className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs text-left hover:border-brand-300 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-brand-50 text-brand-700 flex items-center justify-center">
              <CakeSlice className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-stone-500">Receitas</p>
              <p className="text-2xl font-extrabold text-stone-900">{receitasFinais.length}</p>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('ingredientes')}
          className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs text-left hover:border-brand-300 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
              <Wheat className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-stone-500">Ingredientes</p>
              <p className="text-2xl font-extrabold text-stone-900">{ingredientes.length}</p>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('receitas_base')}
          className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs text-left hover:border-brand-300 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center">
              <FlaskConical className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-stone-500">Receitas Base</p>
              <p className="text-2xl font-extrabold text-stone-900">{receitasBase.length}</p>
            </div>
          </div>
        </button>
      </div>

      {/* Recent Recipes & Recent Ingredients */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Receitas Recentes */}
        <section className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-stone-900">Receitas recentes</h2>
            <button
              type="button"
              onClick={() => onNavigate('receitas')}
              className="text-xs font-semibold text-brand-700 hover:underline inline-flex items-center gap-1"
            >
              <span>Ver todas</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {receitasFinais.length === 0 ? (
            <div className="py-10 text-center space-y-1.5">
              <p className="text-sm font-bold text-stone-800">Nenhuma receita ainda</p>
              <p className="text-xs text-stone-500">
                Crie sua primeira receita para ver o preço de venda calculado.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('receitas', true)}
                className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold hover:bg-brand-700"
              >
                Nova Receita
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-stone-100">
              {receitasFinais.slice(0, 5).map((rec) => (
                <li key={rec.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-stone-900">{rec.nome}</p>
                    <p className="text-[11px] text-stone-500">
                      Rende {rec.rendimentoUnidade} un • Margem {rec.margemLucro}%
                    </p>
                  </div>
                  <span className="text-xs font-extrabold text-brand-700">
                    {formatBRL(rec.precoUnitario)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Ingredientes Recentes */}
        <section className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-stone-900">Ingredientes recentes</h2>
            <button
              type="button"
              onClick={() => onNavigate('ingredientes')}
              className="text-xs font-semibold text-brand-700 hover:underline inline-flex items-center gap-1"
            >
              <span>Ver todos</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {ingredientes.length === 0 ? (
            <div className="py-10 text-center space-y-1.5">
              <p className="text-sm font-bold text-stone-800">Nenhum ingrediente cadastrado</p>
              <p className="text-xs text-stone-500">
                Cadastre seus primeiros insumos para montar as fichas técnicas.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('ingredientes', true)}
                className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold hover:bg-brand-700"
              >
                Novo Ingrediente
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-stone-100">
              {ingredientes.slice(0, 5).map((ing) => (
                <li key={ing.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-lg bg-brand-50 flex items-center justify-center text-sm">
                      {getCategoryEmoji(ing.categoria)}
                    </span>
                    <div>
                      <p className="text-xs font-bold text-stone-900">{ing.nome}</p>
                      <p className="text-[11px] text-stone-500">{ing.categoria}</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-stone-800">
                    {formatBRL(ing.custoUnitario)} / {ing.unidade}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
