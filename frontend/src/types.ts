export type UserRole = 'admin' | 'usuario'

export type TabType =
  | 'dashboard'
  | 'insumos'
  | 'producao'
  | 'produtos'
  | 'clientes'
  | 'vendas'
  | 'eventos'
  | 'encomendas'
  | 'fechamento'
  | 'custos_fixos'
  | 'ingredientes'
  | 'embalagens'
  | 'fornecedores'
  | 'receitas'
  | 'receitas_base'

export interface AuthUser {
  id: string
  name: string
  email: string
  role: UserRole
  avatarUrl?: string
  mode: 'supabase' | 'local'
}

export type UnitSymbol = 'mg' | 'g' | 'kg' | 'un' | 'ml' | 'L' | 'pct' | 'cx' | 'm' | 'rolo'

export interface CustomCostItem {
  id: string
  descricao: string
  valor: number
}

export interface CustosFixosConfig {
  id?: string
  aluguel: number
  energia: number
  agua: number
  gas: number
  instalacoesExtras: CustomCostItem[]
  pessoas: CustomCostItem[]
  servicos: CustomCostItem[]
  contabilidade: CustomCostItem[]
  marketing: CustomCostItem[]
  consumiveis: CustomCostItem[]
  horasTrabalhadas: number
  updatedAt?: string
}

export interface Fornecedor {
  id: string
  nome: string
  contato: string
  telefone: string
  email: string
  endereco: string
  observacoes: string
  ativo: boolean
  createdAt?: string
  updatedAt?: string
}

export interface Ingrediente {
  id: string
  nome: string
  marca: string
  categoria: string
  fornecedorId: string
  quantidade: number
  unidade: UnitSymbol
  valorCompra: number
  custoUnitario: number
  observacoes: string
  imagemUrl: string
  revisar: boolean
  updatedAt: string
}

export interface Embalagem {
  id: string
  nome: string
  tamanho: string
  fornecedorId: string
  quantidade: number
  unidade: UnitSymbol
  valorCompra: number
  custoUnitario: number
  observacoes: string
  imagemUrl: string
  updatedAt: string
}

export interface ReceitaItemIngrediente {
  id: string
  tipo: 'ingrediente' | 'receita_base'
  referenciaId: string
  nome: string
  quantidade: number
  unidade: UnitSymbol
}

export interface ReceitaItemEmbalagem {
  id: string
  embalagemId: string
  nome: string
  quantidade: number
}

export interface Receita {
  id: string
  tipo: 'final' | 'base'
  nome: string
  rendimentoPeso: number
  unidadePeso: UnitSymbol
  rendimentoUnidade: number
  tempoPreparoMin: number
  descricao: string
  ingredientes: ReceitaItemIngrediente[]
  embalagens: ReceitaItemEmbalagem[]
  modoPreparo: string
  margemLucro: number
  taxaCartao: number
  taxaApp: number
  imagemUrl: string
  favorita: boolean
  ativa: boolean
  custoIngredientes: number
  custoEmbalagens: number
  custoReceitasBase: number
  custoOperacional: number
  custoTotal: number
  precoTotal: number
  precoUnitario: number
  updatedAt: string
}
