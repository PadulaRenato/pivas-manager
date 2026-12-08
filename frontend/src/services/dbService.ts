import { supabase } from '../lib/supabase'
import { KanbanCard, KanbanColumnId } from '../pages/ProducaoPage'

const CLIENTES_LOCAL_KEY = 'pivas_clientes'

export function readClientesLocal(): ClienteDB[] {
  try {
    const value = JSON.parse(localStorage.getItem(CLIENTES_LOCAL_KEY) || '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

function writeClientesLocal(clientes: ClienteDB[]): void {
  try {
    localStorage.setItem(CLIENTES_LOCAL_KEY, JSON.stringify(clientes))
  } catch {
    // Mantém o fluxo da tela mesmo quando o armazenamento estiver indisponível.
  }
}

export interface ClienteDB {
  id: string
  nome: string
  telefone: string
  endereco: string
  categoria: string
  created_at?: string
}

export const fetchClientes = async (): Promise<ClienteDB[]> => {
  const local = readClientesLocal()

  try {
    const { data, error } = await supabase
    .from('clientes')
    .select('*')
    .order('nome')

    if (error) {
      console.warn('Tabela clientes ainda não criada ou erro:', error.message)
      return local
    }

    const remote = (data || []).map((cliente: any) => ({
    id: cliente.id,
    nome: cliente.nome,
    telefone: cliente.telefone || '',
    endereco: cliente.endereco || '',
    categoria: cliente.categoria || 'Sem categoria',
      created_at: cliente.created_at
    }))

    writeClientesLocal(remote)
    return remote
  } catch (error: any) {
    console.warn('Supabase indisponível; usando clientes locais:', error?.message || error)
    return local
  }
}

export const insertCliente = async (cliente: Omit<ClienteDB, 'id'>): Promise<ClienteDB> => {
  const payload = {
    nome: cliente.nome,
    telefone: cliente.telefone,
    endereco: cliente.endereco,
    categoria: cliente.categoria || 'Sem categoria'
  }

  try {
    let result = await supabase.from('clientes').insert([payload]).select()

    if (result.error) {
      const missingCategory = /categoria|column/i.test(result.error.message)
      if (missingCategory) {
        result = await supabase.from('clientes').insert([{
          nome: cliente.nome,
          telefone: cliente.telefone,
          endereco: cliente.endereco
        }]).select()
      }
    }

    if (!result.error && result.data?.[0]) {
      const saved: ClienteDB = {
        id: result.data[0].id,
        nome: result.data[0].nome,
        telefone: result.data[0].telefone || '',
        endereco: result.data[0].endereco || '',
        categoria: result.data[0].categoria || 'Sem categoria',
        created_at: result.data[0].created_at
      }
      const local = readClientesLocal()
      writeClientesLocal([saved, ...local.filter((item) => item.id !== saved.id)])
      return saved
    }

    if (result.error) {
      console.warn('Não foi possível salvar no Supabase:', result.error.message)
    }
  } catch (error: any) {
    console.warn('Supabase indisponível; salvando cliente local:', error?.message || error)
  }

  const id = typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `cliente-${Date.now()}`
  const localCliente: ClienteDB = {
    id,
    nome: cliente.nome,
    telefone: cliente.telefone,
    endereco: cliente.endereco,
    categoria: cliente.categoria || 'Sem categoria',
    created_at: new Date().toISOString()
  }
  const local = readClientesLocal()
  writeClientesLocal([localCliente, ...local])
  return localCliente
}

// ================= INSUMOS =================
export interface InsumoDB {
  id: string
  nome: string
  categoria: string
  estoque_atual: number
  estoque_minimo: number
  unidade_medida: string
  preco_estimado: number
  created_at?: string
}

export interface InsumoCategoriaDB {
  id: string
  nome: string
  created_at?: string
}

export const fetchInsumos = async (): Promise<InsumoDB[]> => {
  const { data, error } = await supabase
    .from('insumos')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Erro ao buscar insumos:', error)
    return []
  }

  return (data || []).map((item: any) => ({
    id: item.id,
    nome: item.nome,
    categoria: item.categoria,
    estoque_atual: Number(item.estoque_atual || 0),
    estoque_minimo: Number(item.estoque_minimo || 0),
    unidade_medida: item.unidade_medida || 'kg',
    preco_estimado: Number(item.preco_estimado || 0),
    created_at: item.created_at
  }))
}

export const insertInsumo = async (insumo: Omit<InsumoDB, 'id' | 'created_at'>) => {
  const { data, error } = await supabase
    .from('insumos')
    .insert([{
      nome: insumo.nome,
      categoria: insumo.categoria,
      estoque_atual: Number(insumo.estoque_atual || 0),
      estoque_minimo: Number(insumo.estoque_minimo || 0),
      unidade_medida: insumo.unidade_medida || 'kg',
      preco_estimado: Number(insumo.preco_estimado || 0)
    }])
    .select()

  if (error) throw error
  return data?.[0]
}

export const updateInsumo = async (id: string, insumo: Partial<Omit<InsumoDB, 'id' | 'created_at'>>) => {
  const { data, error } = await supabase
    .from('insumos')
    .update({
      nome: insumo.nome,
      categoria: insumo.categoria,
      estoque_atual: Number(insumo.estoque_atual || 0),
      estoque_minimo: Number(insumo.estoque_minimo || 0),
      unidade_medida: insumo.unidade_medida || 'kg',
      preco_estimado: Number(insumo.preco_estimado || 0)
    })
    .eq('id', id)
    .select()

  if (error) throw error
  return data?.[0]
}

export const removeInsumo = async (id: string) => {
  const { error } = await supabase
    .from('insumos')
    .delete()
    .eq('id', id)

  if (error) throw error
}

export const fetchInsumoCategorias = async (): Promise<InsumoCategoriaDB[]> => {
  // Retry on transient schema cache errors (PostgREST PGRST205)
  const attempt = async () => {
    const { data, error } = await supabase
      .from('insumo_categorias')
      .select('*')
      .order('nome')

    if (error) throw error
    return data || []
  }

  try {
    return await withRetry(attempt, 3, 400)
  } catch (error: any) {
    console.warn('Erro ao buscar categorias de insumo:', error?.message || error)
    return []
  }
}

export const insertInsumoCategoria = async (categoria: { nome: string }) => {
  const attempt = async () => {
    const { data, error } = await supabase
      .from('insumo_categorias')
      .insert([{ nome: categoria.nome.trim() }])
      .select()

    if (error) throw error
    return data?.[0]
  }

  return await withRetry(attempt, 3, 400)
}

// Generic retry helper for transient PostgREST schema/cache errors
async function withRetry<T>(fn: () => Promise<T>, retries = 3, delay = 400): Promise<T> {
  try {
    return await fn()
  } catch (err: any) {
    const msg = String(err?.message || err?.hint || '')
    const isTransient = err?.code === 'PGRST205' || /schema cache|Could not find the table|404/.test(msg)
    if (retries > 0 && isTransient) {
      await new Promise((res) => setTimeout(res, delay))
      return withRetry(fn, retries - 1, Math.min(delay * 2, 2000))
    }
    throw err
  }
}

// ================= PRODUTOS / RECEITAS =================
export interface ProdutoIngredienteDB {
  id: string
  produto_id: string
  insumo_id: string
  insumo_nome: string
  quantidade: number
  unidade_medida: string
  custo_estimado: number
  ordem: number
}

export interface ProdutoReceitaDB {
  id: string
  nome: string
  rendimento: number
  preco_venda: number
  custo_total: number
  margem_percentual: number
  passo_a_passo: string[]
  ingredientes: ProdutoIngredienteDB[]
  created_at?: string
}

export const fetchProdutos = async (): Promise<ProdutoReceitaDB[]> => {
  const { data, error } = await supabase
    .from('produtos')
    .select('*')
    .order('nome')

  if (error) {
    console.warn('Tabela produtos ainda não criada ou erro:', error.message)
    return []
  }

  const produtos = data || []

  const receitasComIngredientes = await Promise.all(
    produtos.map(async (produto: any) => {
      const { data: ingredientesData, error: ingredientesError } = await supabase
        .from('receita_ingredientes')
        .select('*')
        .eq('produto_id', produto.id)
        .order('ordem', { ascending: true })

      if (ingredientesError) {
        console.warn('Erro ao buscar ingredientes da receita:', ingredientesError.message)
      }

      return {
        id: produto.id,
        nome: produto.nome,
        rendimento: Number(produto.rendimento) || 0,
        preco_venda: Number(produto.preco_venda) || 0,
        custo_total: Number(produto.custo_total) || 0,
        margem_percentual: Number(produto.margem_percentual) || 0,
        passo_a_passo: Array.isArray(produto.passo_a_passo) ? produto.passo_a_passo : [],
        ingredientes: (ingredientesData || []).map((ingrediente: any) => ({
          id: ingrediente.id,
          produto_id: ingrediente.produto_id,
          insumo_id: ingrediente.insumo_id,
          insumo_nome: ingrediente.insumo_nome,
          quantidade: Number(ingrediente.quantidade) || 0,
          unidade_medida: ingrediente.unidade_medida || 'un',
          custo_estimado: Number(ingrediente.custo_estimado) || 0,
          ordem: Number(ingrediente.ordem) || 0
        }))
      }
    })
  )

  return receitasComIngredientes
}

export const insertProdutoReceita = async (produto: {
  nome: string
  rendimento: number
  preco_venda: number
  custo_total: number
  margem_percentual: number
  passo_a_passo: string[]
  ingredientes: Array<{
    insumo_id: string
    insumo_nome: string
    quantidade: number
    unidade_medida: string
    custo_estimado: number
    ordem: number
  }>
}) => {
  const { data: produtoData, error: produtoError } = await supabase
    .from('produtos')
    .insert([{
      nome: produto.nome,
      rendimento: produto.rendimento,
      preco_venda: produto.preco_venda,
      custo_total: produto.custo_total,
      margem_percentual: produto.margem_percentual,
      passo_a_passo: produto.passo_a_passo
    }])
    .select()

  if (produtoError) throw produtoError

  const produtoCriado = produtoData?.[0]
  if (!produtoCriado) return undefined

  const ingredientesPayload = produto.ingredientes.map((ingrediente) => ({
    produto_id: produtoCriado.id,
    insumo_id: ingrediente.insumo_id,
    insumo_nome: ingrediente.insumo_nome,
    quantidade: ingrediente.quantidade,
    unidade_medida: ingrediente.unidade_medida,
    custo_estimado: ingrediente.custo_estimado,
    ordem: ingrediente.ordem
  }))

  const { data: ingredientesData, error: ingredientesError } = await supabase
    .from('receita_ingredientes')
    .insert(ingredientesPayload)
    .select()

  if (ingredientesError) throw ingredientesError

  return {
    id: produtoCriado.id,
    nome: produtoCriado.nome,
    rendimento: Number(produtoCriado.rendimento) || 0,
    preco_venda: Number(produtoCriado.preco_venda) || 0,
    custo_total: Number(produtoCriado.custo_total) || 0,
    margem_percentual: Number(produtoCriado.margem_percentual) || 0,
    passo_a_passo: Array.isArray(produtoCriado.passo_a_passo) ? produtoCriado.passo_a_passo : [],
    ingredientes: (ingredientesData || []).map((ingrediente: any) => ({
      id: ingrediente.id,
      produto_id: ingrediente.produto_id,
      insumo_id: ingrediente.insumo_id,
      insumo_nome: ingrediente.insumo_nome,
      quantidade: Number(ingrediente.quantidade) || 0,
      unidade_medida: ingrediente.unidade_medida || 'un',
      custo_estimado: Number(ingrediente.custo_estimado) || 0,
      ordem: Number(ingrediente.ordem) || 0
    }))
  }
}

export const updateProdutoReceita = async (id: string, produto: {
  nome: string
  rendimento: number
  preco_venda: number
  custo_total: number
  margem_percentual: number
  passo_a_passo: string[]
  ingredientes: Array<{
    insumo_id: string
    insumo_nome: string
    quantidade: number
    unidade_medida: string
    custo_estimado: number
    ordem: number
  }>
}) => {
  const { data: produtoData, error: produtoError } = await supabase
    .from('produtos')
    .update({
      nome: produto.nome,
      rendimento: produto.rendimento,
      preco_venda: produto.preco_venda,
      custo_total: produto.custo_total,
      margem_percentual: produto.margem_percentual,
      passo_a_passo: produto.passo_a_passo
    })
    .eq('id', id)
    .select()

  if (produtoError) throw produtoError

  const { error: deleteError } = await supabase
    .from('receita_ingredientes')
    .delete()
    .eq('produto_id', id)

  if (deleteError) throw deleteError

  const ingredientesPayload = produto.ingredientes.map((ingrediente) => ({
    produto_id: id,
    insumo_id: ingrediente.insumo_id,
    insumo_nome: ingrediente.insumo_nome,
    quantidade: ingrediente.quantidade,
    unidade_medida: ingrediente.unidade_medida,
    custo_estimado: ingrediente.custo_estimado,
    ordem: ingrediente.ordem
  }))

  const { data: ingredientesData, error: ingredientesError } = await supabase
    .from('receita_ingredientes')
    .insert(ingredientesPayload)
    .select()

  if (ingredientesError) throw ingredientesError

  const atualizado = produtoData?.[0]
  if (!atualizado) return undefined

  return {
    id: atualizado.id,
    nome: atualizado.nome,
    rendimento: Number(atualizado.rendimento) || 0,
    preco_venda: Number(atualizado.preco_venda) || 0,
    custo_total: Number(atualizado.custo_total) || 0,
    margem_percentual: Number(atualizado.margem_percentual) || 0,
    passo_a_passo: Array.isArray(atualizado.passo_a_passo) ? atualizado.passo_a_passo : [],
    ingredientes: (ingredientesData || []).map((ingrediente: any) => ({
      id: ingrediente.id,
      produto_id: ingrediente.produto_id,
      insumo_id: ingrediente.insumo_id,
      insumo_nome: ingrediente.insumo_nome,
      quantidade: Number(ingrediente.quantidade) || 0,
      unidade_medida: ingrediente.unidade_medida || 'un',
      custo_estimado: Number(ingrediente.custo_estimado) || 0,
      ordem: Number(ingrediente.ordem) || 0
    }))
  }
}

export const removeProdutoReceita = async (id: string) => {
  const { error: deleteIngredientesError } = await supabase
    .from('receita_ingredientes')
    .delete()
    .eq('produto_id', id)

  if (deleteIngredientesError) throw deleteIngredientesError

  const { error } = await supabase
    .from('produtos')
    .delete()
    .eq('id', id)

  if (error) throw error
}

// ================= KANBAN PRODUÇÃO DIÁRIA =================
export const fetchKanbanCards = async (): Promise<KanbanCard[]> => {
  const { data, error } = await supabase
    .from('pedidos_kanban')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Erro ao buscar cartões Kanban:', error)
    return []
  }

  return (data || []).map((row: any) => ({
    id: row.id,
    cliente: row.cliente,
    descricao: row.descricao,
    data: row.data_prazo,
    urgenteData: row.urgente_data,
    iniciais: row.iniciais,
    corIniciais: row.cor_iniciais,
    valor: Number(row.valor) || 0,
    coluna: row.coluna as KanbanColumnId
  }))
}

export const insertKanbanCard = async (card: Omit<KanbanCard, 'id'>) => {
  const { data, error } = await supabase
    .from('pedidos_kanban')
    .insert([{
      cliente: card.cliente,
      descricao: card.descricao,
      data_prazo: card.data,
      urgente_data: card.urgenteData || false,
      iniciais: card.iniciais,
      corIniciais: card.corIniciais || 'bg-blue-600',
      valor: card.valor || 0,
      coluna: card.coluna
    }])
    .select()

  if (error) throw error
  return data?.[0] ? {
    id: data[0].id,
    cliente: data[0].cliente,
    descricao: data[0].descricao,
    data: data[0].data_prazo,
    urgenteData: data[0].urgente_data,
    iniciais: data[0].iniciais,
    corIniciais: data[0].cor_iniciais,
    valor: Number(data[0].valor) || 0,
    coluna: data[0].coluna as KanbanColumnId
  } : undefined
}

export const updateKanbanCardColumn = async (id: string, coluna: KanbanColumnId) => {
  const { error } = await supabase
    .from('pedidos_kanban')
    .update({ coluna, updated_at: new Date().toISOString() })
    .eq('id', id)

  if (error) throw error
}

export const removeKanbanCard = async (id: string) => {
  const { error } = await supabase
    .from('pedidos_kanban')
    .delete()
    .eq('id', id)

  if (error) throw error
}

// ================= CAMPANHAS & KANBAN DE EVENTOS =================
export interface CampanhaDB {
  id: string
  nome: string
  descricao?: string
  icone?: string
  data_evento?: string
  meta_faturamento?: number
  ativa: boolean
}

export const fetchCampanhas = async (): Promise<CampanhaDB[]> => {
  const { data, error } = await supabase
    .from('campanhas_eventos')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    console.warn('Tabela campanhas_eventos ainda não criada ou erro:', error.message)
    return []
  }
  return data || []
}

export const insertCampanha = async (campanha: Omit<CampanhaDB, 'id'>) => {
  const { data, error } = await supabase
    .from('campanhas_eventos')
    .insert([campanha])
    .select()

  if (error) throw error
  return data?.[0]
}

export const fetchEventosCards = async (campanhaNome?: string): Promise<KanbanCard[]> => {
  let query = supabase.from('pedidos_eventos').select('*')
  if (campanhaNome) {
    query = query.eq('campanha_nome', campanhaNome)
  }
  const { data, error } = await query.order('created_at', { ascending: false })

  if (error) {
    console.warn('Tabela pedidos_eventos ainda não criada ou erro:', error.message)
    return []
  }

  return (data || []).map((row: any) => ({
    id: row.id,
    cliente: row.cliente,
    descricao: row.descricao,
    data: row.data_prazo,
    urgenteData: row.urgente_data,
    iniciais: row.iniciais,
    corIniciais: row.cor_iniciais || 'bg-purple-600',
    valor: Number(row.valor) || 0,
    coluna: row.coluna as KanbanColumnId
  }))
}

export const insertEventoCard = async (card: Omit<KanbanCard, 'id'> & { campanhaNome: string }) => {
  const { data, error } = await supabase
    .from('pedidos_eventos')
    .insert([{
      campanha_nome: card.campanhaNome,
      cliente: card.cliente,
      descricao: card.descricao,
      data_prazo: card.data,
      urgente_data: card.urgenteData || false,
      iniciais: card.iniciais,
      corIniciais: card.corIniciais || 'bg-purple-600',
      valor: card.valor || 0,
      coluna: card.coluna
    }])
    .select()

  if (error) throw error
  return data?.[0] ? {
    id: data[0].id,
    cliente: data[0].cliente,
    descricao: data[0].descricao,
    data: data[0].data_prazo,
    urgenteData: data[0].urgente_data,
    iniciais: data[0].iniciais,
    corIniciais: data[0].cor_iniciais,
    valor: Number(data[0].valor) || 0,
    coluna: data[0].coluna as KanbanColumnId
  } : undefined
}

export const updateEventoCardColumn = async (id: string, coluna: KanbanColumnId) => {
  const { error } = await supabase
    .from('pedidos_eventos')
    .update({ coluna, updated_at: new Date().toISOString() })
    .eq('id', id)

  if (error) throw error
}

export const removeEventoCard = async (id: string) => {
  const { error } = await supabase
    .from('pedidos_eventos')
    .delete()
    .eq('id', id)

  if (error) throw error
}

// ================= TRANSAÇÕES / FECHAMENTO =================
export interface TransacaoDB {
  id: string
  hora: string
  descricao: string
  tipo: 'entrada' | 'saida'
  metodo_pagamento: string
  valor: number
}

export const fetchTransacoes = async (): Promise<TransacaoDB[]> => {
  const { data, error } = await supabase
    .from('transacoes_caixa')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Erro ao buscar transações:', error)
    return []
  }
  return data || []
}

// ================= REALTIME SUBSCRIPTIONS =================
export const subscribeToTable = (tableName: string, onPayload: () => void) => {
  const channel = supabase
    .channel(`public:${tableName}_${Date.now()}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: tableName }, () => {
      onPayload()
    })
    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}
