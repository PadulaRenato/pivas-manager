import { supabase } from '../lib/supabase'
import {
  AuthUser,
  CustosFixosConfig,
  Embalagem,
  Fornecedor,
  Ingrediente,
  Receita,
  UnitSymbol,
} from '../types'

const STORAGE_KEYS = {
  SESSION: 'pivas_auth_session',
  CUSTOS_FIXOS: 'pivas_custos_fixos',
  FORNECEDORES: 'pivas_fornecedores',
  INGREDIENTES: 'pivas_ingredientes',
  EMBALAGENS: 'pivas_embalagens',
  RECEITAS: 'pivas_receitas',
}

export const DEFAULT_CUSTOS_FIXOS: CustosFixosConfig = {
  id: 'default',
  aluguel: 0,
  energia: 0,
  agua: 0,
  gas: 0,
  instalacoesExtras: [],
  pessoas: [{ id: 'pro-labore', descricao: 'Pró-labore (seu salário)', valor: 0 }],
  servicos: [],
  contabilidade: [],
  marketing: [],
  consumiveis: [],
  horasTrabalhadas: 0,
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // ignore quota errors
  }
}

function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

// ==================== AUTH ====================
export async function getActiveSession(): Promise<AuthUser | null> {
  try {
    const { data } = await supabase.auth.getSession()
    const user = data.session?.user
    if (user) {
      return {
        id: user.id,
        name: (user.user_metadata?.name as string) || user.email?.split('@')[0] || 'Usuário',
        email: user.email || '',
        role: (user.user_metadata?.role as 'admin' | 'usuario') || 'admin',
        avatarUrl: (user.user_metadata?.avatar_url as string) || undefined,
        mode: 'supabase',
      }
    }
  } catch {
    // fallback to local session
  }
  return readLocal<AuthUser | null>(STORAGE_KEYS.SESSION, null)
}

export async function signInWithEmail(email: string, password: string): Promise<AuthUser> {
  const cleanEmail = email.trim().toLowerCase()
  if (!cleanEmail || !password) {
    throw new Error('Informe seu e-mail e senha.')
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    })

    if (!error && data.user) {
      const authUser: AuthUser = {
        id: data.user.id,
        name: (data.user.user_metadata?.name as string) || cleanEmail.split('@')[0],
        email: data.user.email || cleanEmail,
        role: (data.user.user_metadata?.role as 'admin' | 'usuario') || 'admin',
        mode: 'supabase',
      }
      writeLocal(STORAGE_KEYS.SESSION, authUser)
      return authUser
    }

    if (error && !/Invalid login credentials/i.test(error.message)) {
      throw new Error(error.message)
    }
  } catch (err: any) {
    if (err?.message && !/fetch|network|Invalid login/i.test(err.message)) {
      throw err
    }
  }

  if (!import.meta.env.DEV) {
    throw new Error('Não foi possível autenticar. Verifique a conexão e seus dados de acesso.')
  }

  // Fallback for pre-configured local/team access or when offline
  if (cleanEmail === 'admin@pivas.com.br' && password === '123456') {
    const demoUser: AuthUser = {
      id: 'local-admin',
      name: 'Admin Pivas',
      email: cleanEmail,
      role: 'admin',
      mode: 'local',
    }
    writeLocal(STORAGE_KEYS.SESSION, demoUser)
    return demoUser
  }

  if (cleanEmail === 'equipe@pivas.com.br' && password === '123456') {
    const teamUser: AuthUser = {
      id: 'local-user',
      name: 'Equipe Pivas',
      email: cleanEmail,
      role: 'usuario',
      mode: 'local',
    }
    writeLocal(STORAGE_KEYS.SESSION, teamUser)
    return teamUser
  }

  throw new Error('E-mail ou senha inválidos. Verifique seus dados ou crie uma conta.')
}

export async function signUpWithEmail(params: {
  name: string
  email: string
  password: string
  role?: 'admin' | 'usuario'
}): Promise<{ user: AuthUser | null; needsEmailConfirmation: boolean }> {
  const cleanEmail = params.email.trim().toLowerCase()
  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password: params.password,
    options: {
      data: {
        name: params.name.trim(),
        role: params.role || 'admin',
      },
    },
  })

  if (error) {
    throw new Error(error.message)
  }

  if (data.session && data.user) {
    const authUser: AuthUser = {
      id: data.user.id,
      name: params.name.trim() || cleanEmail.split('@')[0],
      email: data.user.email || cleanEmail,
      role: params.role || 'admin',
      mode: 'supabase',
    }
    writeLocal(STORAGE_KEYS.SESSION, authUser)
    return { user: authUser, needsEmailConfirmation: false }
  }

  return { user: null, needsEmailConfirmation: true }
}

export function signInLocalDemo(role: 'admin' | 'usuario' = 'admin'): AuthUser {
  if (!import.meta.env.DEV) {
    throw new Error('Acesso local de demonstração disponível apenas em desenvolvimento.')
  }

  const user: AuthUser = {
    id: `demo-${role}`,
    name: role === 'admin' ? 'juliana_piva' : 'equipe_pivas',
    email: role === 'admin' ? 'juliana_piva@yahoo.com.br' : 'equipe@pivas.com.br',
    role,
    mode: 'local',
  }
  writeLocal(STORAGE_KEYS.SESSION, user)
  return user
}

export async function updateProfile(params: { name?: string; avatarUrl?: string }): Promise<void> {
  const updates: Record<string, any> = {}
  if (params.name !== undefined) updates.name = params.name.trim()
  if (params.avatarUrl !== undefined) updates.avatar_url = params.avatarUrl
  const { error } = await supabase.auth.updateUser({ data: updates })
  if (error) throw new Error(error.message)
}

export async function resetPassword(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo: `${window.location.origin}/`,
  })
  if (error) throw new Error(error.message)
}

export async function updatePassword(newPassword: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password: newPassword })
  if (error) throw new Error(error.message)
}

export async function signOutUser(): Promise<void> {
  try {
    await supabase.auth.signOut()
  } catch {
    // ignore offline signout error
  }
  localStorage.removeItem(STORAGE_KEYS.SESSION)
}

// ==================== CUSTOS FIXOS ====================
export async function fetchCustosFixos(): Promise<CustosFixosConfig> {
  const local = readLocal<CustosFixosConfig>(STORAGE_KEYS.CUSTOS_FIXOS, DEFAULT_CUSTOS_FIXOS)
  try {
    const { data, error } = await supabase
      .from('custos_fixos')
      .select('*')
      .eq('id', 'default')
      .maybeSingle()

    if (!error && data) {
      const mapped: CustosFixosConfig = {
        id: data.id,
        aluguel: Number(data.aluguel) || 0,
        energia: Number(data.energia) || 0,
        agua: Number(data.agua) || 0,
        gas: Number(data.gas) || 0,
        instalacoesExtras: Array.isArray(data.instalacoes_extras) ? data.instalacoes_extras : [],
        pessoas: Array.isArray(data.pessoas) && data.pessoas.length > 0
          ? data.pessoas
          : DEFAULT_CUSTOS_FIXOS.pessoas,
        servicos: Array.isArray(data.servicos) ? data.servicos : [],
        contabilidade: Array.isArray(data.contabilidade) ? data.contabilidade : [],
        marketing: Array.isArray(data.marketing) ? data.marketing : [],
        consumiveis: Array.isArray(data.consumiveis) ? data.consumiveis : [],
        horasTrabalhadas: Number(data.horas_trabalhadas) || 0,
        updatedAt: data.updated_at,
      }
      writeLocal(STORAGE_KEYS.CUSTOS_FIXOS, mapped)
      return mapped
    }
  } catch {
    // fallback
  }
  return local
}

export async function saveCustosFixos(config: CustosFixosConfig): Promise<{ synced: boolean }> {
  const updated = { ...config, id: 'default', updatedAt: new Date().toISOString() }
  writeLocal(STORAGE_KEYS.CUSTOS_FIXOS, updated)

  try {
    const { error } = await supabase.from('custos_fixos').upsert({
      id: 'default',
      aluguel: Number(config.aluguel) || 0,
      energia: Number(config.energia) || 0,
      agua: Number(config.agua) || 0,
      gas: Number(config.gas) || 0,
      instalacoes_extras: config.instalacoesExtras,
      pessoas: config.pessoas,
      servicos: config.servicos,
      contabilidade: config.contabilidade,
      marketing: config.marketing,
      consumiveis: config.consumiveis,
      horas_trabalhadas: Number(config.horasTrabalhadas) || 0,
      updated_at: new Date().toISOString(),
    })

    if (!error) return { synced: true }
  } catch {
    // saved locally
  }
  return { synced: false }
}

// ==================== FORNECEDORES ====================
export async function fetchFornecedores(): Promise<Fornecedor[]> {
  const local = readLocal<Fornecedor[]>(STORAGE_KEYS.FORNECEDORES, [])
  try {
    const { data, error } = await supabase
      .from('fornecedores')
      .select('*')
      .order('nome', { ascending: true })

    if (!error && data) {
      const mapped: Fornecedor[] = data.map((row: any) => ({
        id: row.id,
        nome: row.nome,
        contato: row.contato || '',
        telefone: row.telefone || '',
        email: row.email || '',
        endereco: row.endereco || '',
        observacoes: row.observacoes || '',
        ativo: row.ativo !== false,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }))
      writeLocal(STORAGE_KEYS.FORNECEDORES, mapped)
      return mapped
    }
  } catch {
    // fallback
  }
  return local
}

export async function saveFornecedor(item: Omit<Fornecedor, 'id'> & { id?: string }): Promise<Fornecedor> {
  const now = new Date().toISOString()
  const localList = readLocal<Fornecedor[]>(STORAGE_KEYS.FORNECEDORES, [])
  const payload = {
    nome: item.nome.trim(),
    contato: item.contato.trim(),
    telefone: item.telefone.trim(),
    email: item.email.trim(),
    endereco: (item.endereco || '').trim(),
    observacoes: item.observacoes.trim(),
    ativo: item.ativo,
    updated_at: now,
  }

  try {
    if (item.id && !item.id.startsWith('local-')) {
      const { data, error } = await supabase
        .from('fornecedores')
        .update(payload)
        .eq('id', item.id)
        .select()
        .single()
      if (!error && data) {
        const saved: Fornecedor = { ...payload, id: data.id, endereco: data.endereco || '', updatedAt: data.updated_at }
        writeLocal(STORAGE_KEYS.FORNECEDORES, localList.map((f) => (f.id === saved.id ? saved : f)))
        return saved
      }
    } else {
      const { data, error } = await supabase
        .from('fornecedores')
        .insert([payload])
        .select()
        .single()
      if (!error && data) {
        const saved: Fornecedor = { ...payload, id: data.id, endereco: data.endereco || '', updatedAt: data.updated_at }
        writeLocal(STORAGE_KEYS.FORNECEDORES, [saved, ...localList])
        return saved
      }
    }
  } catch {
    // local fallback below
  }

  const localRecord: Fornecedor = {
    id: item.id || `local-${generateId('forn')}`,
    nome: payload.nome,
    contato: payload.contato,
    telefone: payload.telefone,
    email: payload.email,
    endereco: payload.endereco,
    observacoes: payload.observacoes,
    ativo: payload.ativo,
    updatedAt: now,
  }
  const next = item.id
    ? localList.map((f) => (f.id === item.id ? localRecord : f))
    : [localRecord, ...localList]
  writeLocal(STORAGE_KEYS.FORNECEDORES, next)
  return localRecord
}

export async function removeFornecedor(id: string): Promise<void> {
  const localList = readLocal<Fornecedor[]>(STORAGE_KEYS.FORNECEDORES, [])
  writeLocal(STORAGE_KEYS.FORNECEDORES, localList.filter((f) => f.id !== id))
  try {
    await supabase.from('fornecedores').delete().eq('id', id)
  } catch {
    // ignore
  }
}

// ==================== INGREDIENTES ====================
export async function fetchIngredientes(): Promise<Ingrediente[]> {
  const local = readLocal<Ingrediente[]>(STORAGE_KEYS.INGREDIENTES, [])
  try {
    const { data, error } = await supabase
      .from('ingredientes')
      .select('*')
      .order('updated_at', { ascending: false })

    if (!error && data) {
      const mapped: Ingrediente[] = data.map((row: any) => ({
        id: row.id,
        nome: row.nome,
        marca: row.marca || '',
        categoria: row.categoria || 'Sem categoria',
        fornecedorId: row.fornecedor_id || '',
        quantidade: Number(row.quantidade) || 0,
        unidade: (row.unidade || 'g') as UnitSymbol,
        valorCompra: Number(row.valor_compra) || 0,
        custoUnitario: Number(row.custo_unitario) || 0,
        observacoes: row.observacoes || '',
        imagemUrl: row.imagem_url || '',
        revisar: Boolean(row.revisar),
        updatedAt: row.updated_at || row.created_at,
      }))
      writeLocal(STORAGE_KEYS.INGREDIENTES, mapped)
      return mapped
    }
  } catch {
    // fallback
  }
  return local
}

export async function saveIngrediente(item: Omit<Ingrediente, 'id' | 'updatedAt'> & { id?: string }): Promise<Ingrediente> {
  const now = new Date().toISOString()
  const localList = readLocal<Ingrediente[]>(STORAGE_KEYS.INGREDIENTES, [])
  const custoUnitario = item.quantidade > 0 ? item.valorCompra / item.quantidade : 0
  const payload = {
    nome: item.nome.trim(),
    marca: item.marca.trim(),
    categoria: item.categoria || 'Sem categoria',
    fornecedor_id: item.fornecedorId || '',
    quantidade: Number(item.quantidade) || 0,
    unidade: item.unidade,
    valor_compra: Number(item.valorCompra) || 0,
    custo_unitario: custoUnitario,
    observacoes: item.observacoes.trim(),
    imagem_url: item.imagemUrl || '',
    revisar: Boolean(item.revisar),
    updated_at: now,
  }

  try {
    if (item.id && !item.id.startsWith('local-')) {
      const { data, error } = await supabase
        .from('ingredientes')
        .update(payload)
        .eq('id', item.id)
        .select()
        .single()
      if (!error && data) {
        const saved: Ingrediente = {
          id: data.id,
          nome: data.nome,
          marca: data.marca || '',
          categoria: data.categoria,
          fornecedorId: data.fornecedor_id || '',
          quantidade: Number(data.quantidade),
          unidade: data.unidade,
          valorCompra: Number(data.valor_compra),
          custoUnitario: Number(data.custo_unitario),
          observacoes: data.observacoes || '',
          imagemUrl: data.imagem_url || '',
          revisar: Boolean(data.revisar),
          updatedAt: data.updated_at,
        }
        writeLocal(STORAGE_KEYS.INGREDIENTES, localList.map((i) => (i.id === saved.id ? saved : i)))
        return saved
      }
    } else {
      const { data, error } = await supabase
        .from('ingredientes')
        .insert([payload])
        .select()
        .single()
      if (!error && data) {
        const saved: Ingrediente = {
          id: data.id,
          nome: data.nome,
          marca: data.marca || '',
          categoria: data.categoria,
          fornecedorId: data.fornecedor_id || '',
          quantidade: Number(data.quantidade),
          unidade: data.unidade,
          valorCompra: Number(data.valor_compra),
          custoUnitario: Number(data.custo_unitario),
          observacoes: data.observacoes || '',
          imagemUrl: data.imagem_url || '',
          revisar: Boolean(data.revisar),
          updatedAt: data.updated_at,
        }
        writeLocal(STORAGE_KEYS.INGREDIENTES, [saved, ...localList])
        return saved
      }
    }
  } catch {
    // local fallback
  }

  const localRecord: Ingrediente = {
    id: item.id || `local-${generateId('ing')}`,
    nome: payload.nome,
    marca: payload.marca,
    categoria: payload.categoria,
    fornecedorId: payload.fornecedor_id,
    quantidade: payload.quantidade,
    unidade: payload.unidade,
    valorCompra: payload.valor_compra,
    custoUnitario,
    observacoes: payload.observacoes,
    imagemUrl: payload.imagem_url,
    revisar: payload.revisar,
    updatedAt: now,
  }
  const next = item.id
    ? localList.map((i) => (i.id === item.id ? localRecord : i))
    : [localRecord, ...localList]
  writeLocal(STORAGE_KEYS.INGREDIENTES, next)
  return localRecord
}

export async function removeIngrediente(id: string): Promise<void> {
  const localList = readLocal<Ingrediente[]>(STORAGE_KEYS.INGREDIENTES, [])
  writeLocal(STORAGE_KEYS.INGREDIENTES, localList.filter((i) => i.id !== id))
  try {
    await supabase.from('ingredientes').delete().eq('id', id)
  } catch {
    // ignore
  }
}

// ==================== EMBALAGENS ====================
export async function fetchEmbalagens(): Promise<Embalagem[]> {
  const local = readLocal<Embalagem[]>(STORAGE_KEYS.EMBALAGENS, [])
  try {
    const { data, error } = await supabase
      .from('embalagens')
      .select('*')
      .order('updated_at', { ascending: false })

    if (!error && data) {
      const mapped: Embalagem[] = data.map((row: any) => ({
        id: row.id,
        nome: row.nome,
        tamanho: row.tamanho || '',
        fornecedorId: row.fornecedor_id || '',
        quantidade: Number(row.quantidade) || 0,
        unidade: (row.unidade || 'un') as UnitSymbol,
        valorCompra: Number(row.valor_compra) || 0,
        custoUnitario: Number(row.custo_unitario) || 0,
        observacoes: row.observacoes || '',
        imagemUrl: row.imagem_url || '',
        updatedAt: row.updated_at || row.created_at,
      }))
      writeLocal(STORAGE_KEYS.EMBALAGENS, mapped)
      return mapped
    }
  } catch {
    // fallback
  }
  return local
}

export async function saveEmbalagem(item: Omit<Embalagem, 'id' | 'updatedAt'> & { id?: string }): Promise<Embalagem> {
  const now = new Date().toISOString()
  const localList = readLocal<Embalagem[]>(STORAGE_KEYS.EMBALAGENS, [])
  const custoUnitario = item.quantidade > 0 ? item.valorCompra / item.quantidade : 0
  const payload = {
    nome: item.nome.trim(),
    tamanho: item.tamanho.trim(),
    fornecedor_id: item.fornecedorId || '',
    quantidade: Number(item.quantidade) || 0,
    unidade: item.unidade,
    valor_compra: Number(item.valorCompra) || 0,
    custo_unitario: custoUnitario,
    observacoes: item.observacoes.trim(),
    imagem_url: item.imagemUrl || '',
    updated_at: now,
  }

  try {
    if (item.id && !item.id.startsWith('local-')) {
      const { data, error } = await supabase
        .from('embalagens')
        .update(payload)
        .eq('id', item.id)
        .select()
        .single()
      if (!error && data) {
        const saved: Embalagem = {
          id: data.id,
          nome: data.nome,
          tamanho: data.tamanho || '',
          fornecedorId: data.fornecedor_id || '',
          quantidade: Number(data.quantidade),
          unidade: data.unidade,
          valorCompra: Number(data.valor_compra),
          custoUnitario: Number(data.custo_unitario),
          observacoes: data.observacoes || '',
          imagemUrl: data.imagem_url || '',
          updatedAt: data.updated_at,
        }
        writeLocal(STORAGE_KEYS.EMBALAGENS, localList.map((e) => (e.id === saved.id ? saved : e)))
        return saved
      }
    } else {
      const { data, error } = await supabase
        .from('embalagens')
        .insert([payload])
        .select()
        .single()
      if (!error && data) {
        const saved: Embalagem = {
          id: data.id,
          nome: data.nome,
          tamanho: data.tamanho || '',
          fornecedorId: data.fornecedor_id || '',
          quantidade: Number(data.quantidade),
          unidade: data.unidade,
          valorCompra: Number(data.valor_compra),
          custoUnitario: Number(data.custo_unitario),
          observacoes: data.observacoes || '',
          imagemUrl: data.imagem_url || '',
          updatedAt: data.updated_at,
        }
        writeLocal(STORAGE_KEYS.EMBALAGENS, [saved, ...localList])
        return saved
      }
    }
  } catch {
    // local fallback
  }

  const localRecord: Embalagem = {
    id: item.id || `local-${generateId('emb')}`,
    nome: payload.nome,
    tamanho: payload.tamanho,
    fornecedorId: payload.fornecedor_id,
    quantidade: payload.quantidade,
    unidade: payload.unidade,
    valorCompra: payload.valor_compra,
    custoUnitario,
    observacoes: payload.observacoes,
    imagemUrl: payload.imagem_url,
    updatedAt: now,
  }
  const next = item.id
    ? localList.map((e) => (e.id === item.id ? localRecord : e))
    : [localRecord, ...localList]
  writeLocal(STORAGE_KEYS.EMBALAGENS, next)
  return localRecord
}

export async function removeEmbalagem(id: string): Promise<void> {
  const localList = readLocal<Embalagem[]>(STORAGE_KEYS.EMBALAGENS, [])
  writeLocal(STORAGE_KEYS.EMBALAGENS, localList.filter((e) => e.id !== id))
  try {
    await supabase.from('embalagens').delete().eq('id', id)
  } catch {
    // ignore
  }
}

// ==================== RECEITAS & RECEITAS BASE ====================
function mapReceitaRow(row: any): Receita {
  return {
    id: row.id,
    tipo: row.tipo === 'base' ? 'base' : 'final',
    nome: row.nome,
    rendimentoPeso: Number(row.rendimento_peso) || 0,
    unidadePeso: (row.unidade_peso || 'g') as UnitSymbol,
    rendimentoUnidade: Number(row.rendimento_unidade) || 1,
    tempoPreparoMin: Number(row.tempo_preparo_min) || 0,
    descricao: row.descricao || '',
    ingredientes: Array.isArray(row.ingredientes) ? row.ingredientes : [],
    embalagens: Array.isArray(row.embalagens) ? row.embalagens : [],
    modoPreparo: row.modo_preparo || '',
    margemLucro: Number(row.margem_lucro) || 0,
    taxaCartao: Number(row.taxa_cartao) || 0,
    taxaApp: Number(row.taxa_app) || 0,
    imagemUrl: row.imagem_url || '',
    favorita: Boolean(row.favorita),
    ativa: row.ativa !== false,
    custoIngredientes: Number(row.custo_ingredientes) || 0,
    custoEmbalagens: Number(row.custo_embalagens) || 0,
    custoReceitasBase: Number(row.custo_receitas_base) || 0,
    custoOperacional: Number(row.custo_operacional) || 0,
    custoTotal: Number(row.custo_total) || 0,
    precoTotal: Number(row.preco_total) || 0,
    precoUnitario: Number(row.preco_unitario) || 0,
    updatedAt: row.updated_at || row.created_at,
  }
}

export async function fetchReceitas(): Promise<Receita[]> {
  const local = readLocal<Receita[]>(STORAGE_KEYS.RECEITAS, [])
  try {
    const { data, error } = await supabase
      .from('receitas')
      .select('*')
      .order('updated_at', { ascending: false })

    if (!error && data) {
      const mapped = data.map(mapReceitaRow)
      writeLocal(STORAGE_KEYS.RECEITAS, mapped)
      return mapped
    }
  } catch {
    // fallback
  }
  return local
}

export async function saveReceita(item: Omit<Receita, 'id' | 'updatedAt'> & { id?: string }): Promise<Receita> {
  const now = new Date().toISOString()
  const localList = readLocal<Receita[]>(STORAGE_KEYS.RECEITAS, [])
  const payload = {
    tipo: item.tipo,
    nome: item.nome.trim(),
    rendimento_peso: Number(item.rendimentoPeso) || 0,
    unidade_peso: item.unidadePeso,
    rendimento_unidade: Number(item.rendimentoUnidade) || 1,
    tempo_preparo_min: Number(item.tempoPreparoMin) || 0,
    descricao: item.descricao.trim(),
    ingredientes: item.ingredientes,
    embalagens: item.embalagens,
    modo_preparo: item.modoPreparo.trim(),
    margem_lucro: Number(item.margemLucro) || 0,
    taxa_cartao: Number(item.taxaCartao) || 0,
    taxa_app: Number(item.taxaApp) || 0,
    imagem_url: item.imagemUrl || '',
    favorita: Boolean(item.favorita),
    ativa: item.ativa !== false,
    custo_ingredientes: Number(item.custoIngredientes) || 0,
    custo_embalagens: Number(item.custoEmbalagens) || 0,
    custo_receitas_base: Number(item.custoReceitasBase) || 0,
    custo_operacional: Number(item.custoOperacional) || 0,
    custo_total: Number(item.custoTotal) || 0,
    preco_total: Number(item.precoTotal) || 0,
    preco_unitario: Number(item.precoUnitario) || 0,
    updated_at: now,
  }

  try {
    if (item.id && !item.id.startsWith('local-')) {
      const { data, error } = await supabase
        .from('receitas')
        .update(payload)
        .eq('id', item.id)
        .select()
        .single()
      if (!error && data) {
        const saved = mapReceitaRow(data)
        writeLocal(STORAGE_KEYS.RECEITAS, localList.map((r) => (r.id === saved.id ? saved : r)))
        return saved
      }
    } else {
      const { data, error } = await supabase
        .from('receitas')
        .insert([payload])
        .select()
        .single()
      if (!error && data) {
        const saved = mapReceitaRow(data)
        writeLocal(STORAGE_KEYS.RECEITAS, [saved, ...localList])
        return saved
      }
    }
  } catch {
    // local fallback
  }

  const localRecord: Receita = {
    ...item,
    id: item.id || `local-${generateId('rec')}`,
    updatedAt: now,
  }
  const next = item.id
    ? localList.map((r) => (r.id === item.id ? localRecord : r))
    : [localRecord, ...localList]
  writeLocal(STORAGE_KEYS.RECEITAS, next)
  return localRecord
}

export async function removeReceita(id: string): Promise<void> {
  const localList = readLocal<Receita[]>(STORAGE_KEYS.RECEITAS, [])
  writeLocal(STORAGE_KEYS.RECEITAS, localList.filter((r) => r.id !== id))
  try {
    await supabase.from('receitas').delete().eq('id', id)
  } catch {
    // ignore
  }
}

// ==================== CLIENTES ====================
export interface Cliente {
  id: string
  nome: string
  telefone: string
  endereco: string
  categoria: string
  createdAt?: string
}

const CLIENTES_KEY = 'pivas_clientes'

export async function fetchClientes(): Promise<Cliente[]> {
  const local = readLocal<Cliente[]>(CLIENTES_KEY, [])
  try {
    const { data, error } = await supabase
      .from('clientes')
      .select('*')
      .order('nome', { ascending: true })
    if (!error && data) {
      const mapped: Cliente[] = data.map((row: any) => ({
        id: row.id,
        nome: row.nome,
        telefone: row.telefone || '',
        endereco: row.endereco || '',
        categoria: row.categoria || 'Sem categoria',
        createdAt: row.created_at,
      }))
      writeLocal(CLIENTES_KEY, mapped)
      return mapped
    }
  } catch {
    // fallback
  }
  return local
}

export async function saveCliente(item: Omit<Cliente, 'id'> & { id?: string }): Promise<Cliente> {
  const now = new Date().toISOString()
  const localList = readLocal<Cliente[]>(CLIENTES_KEY, [])
  const payload = {
    nome: item.nome.trim(),
    telefone: item.telefone.trim(),
    endereco: item.endereco.trim(),
    categoria: item.categoria || 'Sem categoria',
  }

  try {
    if (item.id && !item.id.startsWith('local-')) {
      const { data, error } = await supabase
        .from('clientes')
        .update(payload)
        .eq('id', item.id)
        .select()
        .single()
      if (!error && data) {
        const saved: Cliente = { id: data.id, ...payload, createdAt: data.created_at }
        writeLocal(CLIENTES_KEY, localList.map((c) => (c.id === saved.id ? saved : c)))
        return saved
      }
    } else {
      const { data, error } = await supabase
        .from('clientes')
        .insert([payload])
        .select()
        .single()
      if (!error && data) {
        const saved: Cliente = { id: data.id, ...payload, createdAt: data.created_at }
        writeLocal(CLIENTES_KEY, [saved, ...localList])
        return saved
      }
    }
  } catch {
    // local fallback
  }

  const localRecord: Cliente = {
    id: item.id || `local-${generateId('cli')}`,
    ...payload,
    createdAt: now,
  }
  const next = item.id
    ? localList.map((c) => (c.id === item.id ? localRecord : c))
    : [localRecord, ...localList]
  writeLocal(CLIENTES_KEY, next)
  return localRecord
}

export function readClientesLocal(): Cliente[] {
  return readLocal<Cliente[]>(CLIENTES_KEY, [])
}

// ==================== VENDAS ====================
export interface VendaItem {
  produtoId: string
  produto: string
  quantidade: number
  valorUnitario: number
}

export interface Venda {
  id: string
  data: string
  produto: string
  valor: number
  taxas: number
  impostos: number
  valorLiquido: number
  cliente: string
  formaPagamento: string
  itens: VendaItem[]
}

const VENDAS_KEY = 'pivas_vendas'

export function readVendasLocal(): Venda[] {
  return readLocal<Venda[]>(VENDAS_KEY, [])
}

export async function fetchVendas(): Promise<Venda[]> {
  const local = readLocal<Venda[]>(VENDAS_KEY, [])
  try {
    const { data, error } = await supabase
      .from('vendas')
      .select('*')
      .order('data', { ascending: false })
    if (!error && data) {
      const mapped: Venda[] = data.map((row: any) => ({
        id: row.id,
        data: row.data,
        produto: row.produto,
        valor: Number(row.valor) || 0,
        taxas: Number(row.taxas) || 0,
        impostos: Number(row.impostos) || 0,
        valorLiquido: Number(row.valor_liquido) || 0,
        cliente: row.cliente || '',
        formaPagamento: row.forma_pagamento || 'PIX',
        itens: Array.isArray(row.itens) ? row.itens : [],
      }))
      writeLocal(VENDAS_KEY, mapped)
      return mapped
    }
  } catch {
    // fallback
  }
  return local
}

export async function saveVenda(item: Venda): Promise<Venda> {
  const localList = readLocal<Venda[]>(VENDAS_KEY, [])
  const payload = {
    data: item.data,
    produto: item.produto,
    valor: Number(item.valor) || 0,
    taxas: Number(item.taxas) || 0,
    impostos: Number(item.impostos) || 0,
    valor_liquido: Number(item.valorLiquido) || 0,
    cliente: item.cliente,
    forma_pagamento: item.formaPagamento,
    itens: item.itens,
  }

  try {
    const { data, error } = await supabase
      .from('vendas')
      .insert([payload])
      .select()
      .single()
    if (!error && data) {
      const saved: Venda = {
        id: data.id,
        data: data.data,
        produto: data.produto,
        valor: Number(data.valor),
        taxas: Number(data.taxas),
        impostos: Number(data.impostos),
        valorLiquido: Number(data.valor_liquido),
        cliente: data.cliente || '',
        formaPagamento: data.forma_pagamento || 'PIX',
        itens: Array.isArray(data.itens) ? data.itens : [],
      }
      writeLocal(VENDAS_KEY, [saved, ...localList])
      return saved
    }
  } catch {
    // local fallback
  }

  writeLocal(VENDAS_KEY, [item, ...localList])
  return item
}

// ==================== ENCOMENDAS ====================
export type EncomendaStatus = 'pedidos' | 'em_producao' | 'concluidos' | 'entregues'
export type EncomendaTagColor = 'green' | 'blue' | 'red' | 'yellow' | ''

export interface EncomendaItem {
  produtoId: string
  produto: string
  quantidade: number
  valorUnitario: number
}

export interface Encomenda {
  id: string
  cliente: string
  dataEntrega: string
  observacoes: string
  frete: number
  itens: EncomendaItem[]
  total: number
  status: EncomendaStatus
  tagColor: EncomendaTagColor
  createdAt: string
}

const ENCOMENDAS_KEY = 'pivas_encomendas'

export function readEncomendasLocal(): Encomenda[] {
  return readLocal<Encomenda[]>(ENCOMENDAS_KEY, [])
}

export async function fetchEncomendas(): Promise<Encomenda[]> {
  const local = readLocal<Encomenda[]>(ENCOMENDAS_KEY, [])
  try {
    const { data, error } = await supabase
      .from('encomendas')
      .select('*')
      .order('created_at', { ascending: false })
    if (!error && data) {
      const mapped: Encomenda[] = data.map((row: any) => ({
        id: row.id,
        cliente: row.cliente,
        dataEntrega: row.data_entrega || '',
        observacoes: row.observacoes || '',
        frete: Number(row.frete) || 0,
        itens: Array.isArray(row.itens) ? row.itens : [],
        total: Number(row.total) || 0,
        status: row.status as EncomendaStatus,
        tagColor: (row.tag_color || '') as EncomendaTagColor,
        createdAt: row.created_at,
      }))
      writeLocal(ENCOMENDAS_KEY, mapped)
      return mapped
    }
  } catch {
    // fallback
  }
  return local
}

export async function saveEncomenda(item: Encomenda): Promise<Encomenda> {
  const localList = readLocal<Encomenda[]>(ENCOMENDAS_KEY, [])
  const isNew = !localList.some((e) => e.id === item.id)
  const payload = {
    cliente: item.cliente,
    data_entrega: item.dataEntrega || null,
    observacoes: item.observacoes,
    frete: Number(item.frete) || 0,
    itens: item.itens,
    total: Number(item.total) || 0,
    status: item.status,
    tag_color: item.tagColor || '',
  }

  try {
    if (!isNew && !item.id.startsWith('local-')) {
      const { data, error } = await supabase
        .from('encomendas')
        .update(payload)
        .eq('id', item.id)
        .select()
        .single()
      if (!error && data) {
        const saved = { ...item, ...mapEncomendaRow(data) }
        writeLocal(ENCOMENDAS_KEY, localList.map((e) => (e.id === saved.id ? saved : e)))
        return saved
      }
    } else if (isNew) {
      const { data, error } = await supabase
        .from('encomendas')
        .insert([{ ...payload, created_at: item.createdAt }])
        .select()
        .single()
      if (!error && data) {
        const saved = mapEncomendaRow(data)
        writeLocal(ENCOMENDAS_KEY, [saved, ...localList])
        return saved
      }
    }
  } catch {
    // local fallback
  }

  const next = isNew
    ? [item, ...localList]
    : localList.map((e) => (e.id === item.id ? item : e))
  writeLocal(ENCOMENDAS_KEY, next)
  return item
}

export async function removeEncomenda(id: string): Promise<void> {
  const localList = readLocal<Encomenda[]>(ENCOMENDAS_KEY, [])
  writeLocal(ENCOMENDAS_KEY, localList.filter((e) => e.id !== id))
  try {
    await supabase.from('encomendas').delete().eq('id', id)
  } catch {
    // ignore
  }
}

function mapEncomendaRow(row: any): Encomenda {
  return {
    id: row.id,
    cliente: row.cliente,
    dataEntrega: row.data_entrega || '',
    observacoes: row.observacoes || '',
    frete: Number(row.frete) || 0,
    itens: Array.isArray(row.itens) ? row.itens : [],
    total: Number(row.total) || 0,
    status: row.status as EncomendaStatus,
    tagColor: (row.tag_color || '') as EncomendaTagColor,
    createdAt: row.created_at,
  }
}

// ==================== REALTIME ====================
export function subscribeAtelierTables(onChange: () => void): () => void {
  const tables = ['custos_fixos', 'fornecedores', 'ingredientes', 'embalagens', 'receitas']
  const channel = supabase
    .channel(`atelier_sync_${Date.now()}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: tables[0] }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: tables[1] }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: tables[2] }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: tables[3] }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: tables[4] }, onChange)
    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}
