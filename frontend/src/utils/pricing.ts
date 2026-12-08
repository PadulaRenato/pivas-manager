import {
  CustosFixosConfig,
  Embalagem,
  Ingrediente,
  Receita,
  ReceitaItemEmbalagem,
  ReceitaItemIngrediente,
  UnitSymbol,
} from '../types'

export interface CategoryOption {
  value: string
  label: string
  emoji: string
}

export const INGREDIENT_CATEGORIES: CategoryOption[] = [
  { value: 'Sem categoria', label: 'Sem categoria', emoji: '🏷️' },
  { value: 'Açúcares', label: 'Açúcares', emoji: '🍬' },
  { value: 'Castanhas', label: 'Castanhas', emoji: '🌰' },
  { value: 'Chocolates', label: 'Chocolates', emoji: '🍫' },
  { value: 'Decoração', label: 'Decoração', emoji: '🍰' },
  { value: 'Farinhas', label: 'Farinhas', emoji: '🌾' },
  { value: 'Frutas', label: 'Frutas', emoji: '🍓' },
  { value: 'Frutas secas', label: 'Frutas secas', emoji: '🍇' },
  { value: 'Gorduras', label: 'Gorduras', emoji: '🧈' },
  { value: 'Lácteos', label: 'Lácteos', emoji: '🥛' },
  { value: 'Ovos', label: 'Ovos', emoji: '🥚' },
  { value: 'Saborizantes', label: 'Saborizantes', emoji: '🏷️' },
]

export const PURCHASE_UNITS: { value: UnitSymbol; label: string }[] = [
  { value: 'mg', label: 'mg - Miligrama' },
  { value: 'g', label: 'g - Grama' },
  { value: 'kg', label: 'kg - Quilograma' },
  { value: 'un', label: 'un - Unidade' },
  { value: 'ml', label: 'ml - Mililitro' },
  { value: 'L', label: 'L - Litro' },
]

export const PACKAGE_UNITS: { value: UnitSymbol; label: string }[] = [
  { value: 'un', label: 'un - Unidade' },
  { value: 'pct', label: 'pct - Pacote' },
  { value: 'cx', label: 'cx - Caixa' },
  { value: 'm', label: 'm - Metro' },
  { value: 'rolo', label: 'rolo - Rolo' },
  { value: 'g', label: 'g - Grama' },
  { value: 'kg', label: 'kg - Quilograma' },
]

export const YIELD_UNITS: { value: UnitSymbol; label: string }[] = [
  { value: 'g', label: 'Grama (g)' },
  { value: 'kg', label: 'Quilograma (kg)' },
  { value: 'ml', label: 'Mililitro (ml)' },
  { value: 'L', label: 'Litro (L)' },
  { value: 'un', label: 'Unidade (un)' },
]

export function getCategoryEmoji(category: string): string {
  return INGREDIENT_CATEGORIES.find((c) => c.value === category)?.emoji || '🏷️'
}

export function getCompatibleUnits(baseUnit: UnitSymbol): UnitSymbol[] {
  if (baseUnit === 'mg' || baseUnit === 'g' || baseUnit === 'kg') {
    return ['mg', 'g', 'kg']
  }
  if (baseUnit === 'ml' || baseUnit === 'L') {
    return ['ml', 'L']
  }
  return [baseUnit]
}

function getUnitFactor(unit: UnitSymbol): number {
  switch (unit) {
    case 'mg':
      return 0.001
    case 'g':
    case 'ml':
      return 1
    case 'kg':
    case 'L':
      return 1000
    default:
      return 1
  }
}

export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number.isFinite(value) ? value : 0)
}

export function formatNumberBR(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0)
}

export function formatDateBR(isoOrDate?: string): string {
  if (!isoOrDate) return '-'
  const d = new Date(isoOrDate)
  if (Number.isNaN(d.getTime())) return isoOrDate
  return d.toLocaleDateString('pt-BR')
}

export function parsePtNumber(raw: string | number): number {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0
  const cleaned = raw.trim().replace(/\s/g, '').replace(/\.(?=\d{3}(,|$))/g, '').replace(',', '.')
  const parsed = Number(cleaned)
  return Number.isFinite(parsed) ? parsed : 0
}

export function calculateUnitCost(valorCompra: number, quantidade: number): number {
  if (quantidade <= 0 || valorCompra < 0) return 0
  return valorCompra / quantidade
}

export function calculateFixedCostsSummary(config: CustosFixosConfig) {
  const sumItems = (items: { valor: number }[]) =>
    items.reduce((acc, item) => acc + (Number(item.valor) || 0), 0)

  const instalacoes =
    (Number(config.aluguel) || 0) +
    (Number(config.energia) || 0) +
    (Number(config.agua) || 0) +
    (Number(config.gas) || 0) +
    sumItems(config.instalacoesExtras)

  const totalMensal =
    instalacoes +
    sumItems(config.pessoas) +
    sumItems(config.servicos) +
    sumItems(config.contabilidade) +
    sumItems(config.marketing) +
    sumItems(config.consumiveis)

  const horas = Number(config.horasTrabalhadas) || 0
  const custoHora = horas > 0 ? totalMensal / horas : 0

  return {
    totalMensal,
    custoHora,
    configurado: horas > 0,
  }
}

export function calculateIngredientLineCost(
  item: ReceitaItemIngrediente,
  ingredientes: Ingrediente[],
  receitasBase: Receita[]
): number {
  const qty = Number(item.quantidade) || 0
  if (qty <= 0) return 0

  if (item.tipo === 'ingrediente') {
    const ing = ingredientes.find((i) => i.id === item.referenciaId)
    if (!ing || ing.quantidade <= 0) return 0
    const baseAmount = ing.quantidade * getUnitFactor(ing.unidade)
    const usedAmount = qty * getUnitFactor(item.unidade)
    return (ing.valorCompra / baseAmount) * usedAmount
  }

  const baseRecipe = receitasBase.find((r) => r.id === item.referenciaId)
  if (!baseRecipe) return 0

  if (item.unidade === 'un') {
    const yieldUn = Math.max(1, Number(baseRecipe.rendimentoUnidade) || 1)
    return (baseRecipe.custoTotal / yieldUn) * qty
  }

  const baseWeight = Math.max(0.0001, (Number(baseRecipe.rendimentoPeso) || 1) * getUnitFactor(baseRecipe.unidadePeso))
  const usedWeight = qty * getUnitFactor(item.unidade)
  return (baseRecipe.custoTotal / baseWeight) * usedWeight
}

export function calculateRecipePricing(params: {
  tipo: 'final' | 'base'
  tempoPreparoMin: number
  rendimentoUnidade: number
  margemLucro: number
  taxaCartao: number
  taxaApp: number
  itemsIngredientes: ReceitaItemIngrediente[]
  itemsEmbalagens: ReceitaItemEmbalagem[]
  allIngredientes: Ingrediente[]
  allEmbalagens: Embalagem[]
  allReceitasBase: Receita[]
  custoHora: number
}) {
  let custoIngredientes = 0
  let custoReceitasBase = 0

  for (const item of params.itemsIngredientes) {
    const cost = calculateIngredientLineCost(item, params.allIngredientes, params.allReceitasBase)
    if (item.tipo === 'ingrediente') {
      custoIngredientes += cost
    } else {
      custoReceitasBase += cost
    }
  }

  let custoEmbalagens = 0
  for (const pkgItem of params.itemsEmbalagens) {
    const pkg = params.allEmbalagens.find((e) => e.id === pkgItem.embalagemId)
    if (pkg) {
      custoEmbalagens += pkg.custoUnitario * (Number(pkgItem.quantidade) || 0)
    }
  }

  const custoOperacional = ((Number(params.tempoPreparoMin) || 0) / 60) * Math.max(0, params.custoHora)
  const custoTotal = custoIngredientes + custoEmbalagens + custoReceitasBase + custoOperacional

  const yieldUn = Math.max(1, Number(params.rendimentoUnidade) || 1)
  const margem = params.tipo === 'final' ? Math.max(0, Number(params.margemLucro) || 0) : 0
  const cartao = params.tipo === 'final' ? Math.max(0, Number(params.taxaCartao) || 0) : 0
  const app = params.tipo === 'final' ? Math.max(0, Number(params.taxaApp) || 0) : 0

  const percentTotal = margem + cartao + app
  const divisor = percentTotal < 99 ? 1 - percentTotal / 100 : 0.01
  const precoTotal = params.tipo === 'final' ? custoTotal / divisor : custoTotal
  const precoUnitario = precoTotal / yieldUn

  return {
    custoIngredientes,
    custoEmbalagens,
    custoReceitasBase,
    custoOperacional,
    custoTotal,
    precoTotal,
    precoUnitario,
    percentOverflow: percentTotal >= 100,
  }
}
