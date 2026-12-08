import React, { useEffect, useMemo, useState } from 'react'
import {
  Plus,
  Search,
  ChefHat,
  Pencil,
  Trash2,
  X,
  Check,
  RefreshCw,
  BookOpen,
  DollarSign,
  Percent,
  ArrowRight
} from 'lucide-react'
import {
  fetchInsumos,
  fetchInsumoCategorias,
  fetchProdutos,
  insertProdutoReceita,
  updateProdutoReceita,
  removeProdutoReceita,
  subscribeToTable,
  InsumoDB,
  InsumoCategoriaDB,
  ProdutoReceitaDB
} from '../services/dbService'

interface ProdutoIngredienteForm {
  id?: string
  categoria: string
  insumoId: string
  insumoNome: string
  quantidade: string
  unidade: string
  custoEstimado: number
}

interface ProdutoFormState {
  id?: string
  nome: string
  rendimento: string
  precoVenda: string
  passoAPasso: string
  ingredientes: ProdutoIngredienteForm[]
}

  const criarIngredienteVazio = (insumos: InsumoDB[], categorias: string[]): ProdutoIngredienteForm => {
  const categoriaPadrao = categorias[0] || insumos[0]?.categoria || ''
  const insumoPadrao = insumos.find((insumo) => insumo.categoria === categoriaPadrao) || insumos[0]

  return {
    categoria: categoriaPadrao,
    insumoId: insumoPadrao?.id || '',
    insumoNome: insumoPadrao?.nome || '',
      quantidade: '1',
      unidade: insumoPadrao?.unidade_medida || 'un',
      custoEstimado: insumoPadrao ? calcularCustoIngrediente('1', Number(insumoPadrao.preco_estimado || 0), insumoPadrao.unidade_medida) : 0
  }
}

const formatarMoeda = (valor: number) =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(Number(valor || 0))

const calcularCustoIngrediente = (quantidade: string, precoUnitario: number, unidade: string = 'un') => {
  const valor = Number(quantidade || 0)
  let fator = 1

  // interpretações comuns:
  // - se precoUnitario está por kg e unidade é 'g', converte g -> kg (valor / 1000)
  // - se precoUnitario está por kg e unidade é 'kg', usa direto
  // - se unidade é 'un' assume precoUnitario por unidade
  const u = String(unidade || '').toLowerCase()
  if (u === 'g') {
    fator = 1 / 1000 // quantidade em gramas -> converter para kg
    return Number((valor * fator * precoUnitario).toFixed(2))
  }

  if (u === 'kg') {
    return Number((valor * precoUnitario).toFixed(2))
  }

  // unidades por peça/lata/pote - assume precoUnitario por unidade
  return Number((valor * precoUnitario).toFixed(2))
}

export const ProdutosPage: React.FC = () => {
  const [produtos, setProdutos] = useState<ProdutoReceitaDB[]>([])
  const [insumos, setInsumos] = useState<InsumoDB[]>([])
  const [categorias, setCategorias] = useState<InsumoCategoriaDB[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [produtoSelecionado, setProdutoSelecionado] = useState<ProdutoReceitaDB | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)

  const [formData, setFormData] = useState<ProdutoFormState>({
    nome: '',
    rendimento: '',
    precoVenda: '',
    passoAPasso: '',
    ingredientes: []
  })

  const categoriasDisponiveis = useMemo(
    () =>
      Array.from(
        new Set([
          ...insumos.map((insumo) => insumo.categoria),
          ...categorias.map((categoria) => categoria.nome)
        ].filter(Boolean))
      ).sort((a, b) => a.localeCompare(b)),
    [insumos, categorias]
  )

  const carregarDados = async () => {
    try {
      setLoading(true)
      const [insumosData, categoriasData, produtosData] = await Promise.all([
        fetchInsumos(),
        fetchInsumoCategorias(),
        fetchProdutos()
      ])

      setInsumos(insumosData || [])
      setCategorias(categoriasData || [])
      setProdutos(produtosData || [])
    } catch (error) {
      console.error('Erro ao carregar receitas:', error)
      setInsumos([])
      setCategorias([])
      setProdutos([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    carregarDados()

    const unsubscribeInsumos = subscribeToTable('insumos', () => carregarDados())
    const unsubscribeCategorias = subscribeToTable('insumo_categorias', () => carregarDados())

    return () => {
      unsubscribeInsumos()
      unsubscribeCategorias()
    }
  }, [])

  const custoTotalReceita = useMemo(() => {
    if (!formData.ingredientes.length) return 0
    return formData.ingredientes.reduce((acc, item) => acc + Number(item.custoEstimado || 0), 0)
  }, [formData.ingredientes])

  const margemReceita = useMemo(() => {
    const valorVenda = Number(formData.precoVenda || 0)
    if (!valorVenda || !custoTotalReceita) return 0
    return Number((((valorVenda - custoTotalReceita) / custoTotalReceita) * 100).toFixed(2))
  }, [custoTotalReceita, formData.precoVenda])

  const filteredProdutos = produtos.filter((produto) =>
    produto.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
    produto.ingredientes.some((item) => item.insumo_nome.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  const abrirModalNovo = () => {
    setEditingId(null)
    setProdutoSelecionado(null)
    setFormData({
      nome: '',
      rendimento: '',
      precoVenda: '',
      passoAPasso: '',
      ingredientes: [criarIngredienteVazio(insumos, categoriasDisponiveis)]
    })
    setIsModalOpen(true)
  }

  const abrirModalEdicao = (produto: ProdutoReceitaDB) => {
    setEditingId(produto.id)
    setProdutoSelecionado(produto)
    setFormData({
      id: produto.id,
      nome: produto.nome,
      rendimento: String(produto.rendimento || ''),
      precoVenda: String(produto.preco_venda || ''),
      passoAPasso: produto.passo_a_passo.join('\n'),
      ingredientes: produto.ingredientes.map((item) => ({
        id: item.id,
        categoria: insumos.find((insumo) => insumo.id === item.insumo_id)?.categoria || '',
        insumoId: item.insumo_id,
        insumoNome: item.insumo_nome,
        quantidade: String(item.quantidade || 0),
        unidade: item.unidade_medida,
        custoEstimado: Number(item.custo_estimado || 0)
      }))
    })
    setIsModalOpen(true)
  }

  const adicionarIngrediente = () => {
    setFormData((prev) => ({
      ...prev,
      ingredientes: [...prev.ingredientes, criarIngredienteVazio(insumos, categoriasDisponiveis)]
    }))
  }

  const removerIngrediente = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      ingredientes: prev.ingredientes.filter((_, idx) => idx !== index)
    }))
  }

  const atualizarIngrediente = (index: number, campo: keyof ProdutoIngredienteForm, valor: string | number) => {
    setFormData((prev) => {
      const novoIngredientes = [...prev.ingredientes]
      const item = novoIngredientes[index]

      if (!item) return prev

      if (campo === 'categoria') {
        const categoriaSelecionada = String(valor)
        const insumosDaCategoria = insumos.filter((opt) => opt.categoria === categoriaSelecionada)
        const primeiroInsumo = insumosDaCategoria[0]

        novoIngredientes[index] = {
          ...item,
          categoria: categoriaSelecionada,
          insumoId: primeiroInsumo?.id || '',
          insumoNome: primeiroInsumo?.nome || '',
          unidade: primeiroInsumo?.unidade_medida || 'un',
          custoEstimado: calcularCustoIngrediente(item.quantidade || '0', Number(primeiroInsumo?.preco_estimado || 0), primeiroInsumo?.unidade_medida || 'un')
        }
      } else if (campo === 'insumoId') {
        const insumo = insumos.find((opt) => opt.id === valor)
        novoIngredientes[index] = {
          ...item,
          insumoId: String(valor),
          insumoNome: insumo?.nome || '',
          categoria: insumo?.categoria || item.categoria,
          unidade: insumo?.unidade_medida || item.unidade || 'un',
          custoEstimado: calcularCustoIngrediente(item.quantidade || '0', Number(insumo?.preco_estimado || 0), insumo?.unidade_medida || item.unidade || 'un')
        }
      } else if (campo === 'quantidade') {
        const insumo = insumos.find((opt) => opt.id === item.insumoId)
        novoIngredientes[index] = {
          ...item,
          quantidade: String(valor),
          custoEstimado: calcularCustoIngrediente(String(valor), Number(insumo?.preco_estimado || 0), insumo?.unidade_medida || item.unidade || 'un')
        }
      } else {
        novoIngredientes[index] = {
          ...item,
          [campo]: valor
        } as ProdutoIngredienteForm
      }

      return {
        ...prev,
        ingredientes: novoIngredientes
      }
    })
  }

  const salvarProduto = async (event: React.FormEvent) => {
    event.preventDefault()

    const nome = formData.nome.trim()
    const rendimento = Number(formData.rendimento || 0)
    const precoVenda = Number(formData.precoVenda || 0)
    const passos = formData.passoAPasso
      .split('\n')
      .map((step) => step.trim())
      .filter(Boolean)

    const ingredientes = formData.ingredientes
      .filter((item) => item.insumoId && Number(item.quantidade || 0) > 0)
      .map((item, index) => {
        const insumo = insumos.find((opt) => opt.id === item.insumoId)
        const quantidade = Number(item.quantidade || 0)
        const custoEstimado = calcularCustoIngrediente(String(quantidade), Number(insumo?.preco_estimado || 0), insumo?.unidade_medida || item.unidade || 'un')

        return {
          insumo_id: item.insumoId,
          insumo_nome: insumo?.nome || item.insumoNome,
          quantidade,
          unidade_medida: insumo?.unidade_medida || item.unidade || 'un',
          custo_estimado: custoEstimado,
          ordem: index + 1
        }
      })

    if (!nome || !ingredientes.length) return

    const custoTotal = ingredientes.reduce((acc, item) => acc + Number(item.custo_estimado || 0), 0)
    const margemPercentual = precoVenda > 0 && custoTotal > 0
      ? Number((((precoVenda - custoTotal) / custoTotal) * 100).toFixed(2))
      : 0

    const payload = {
      nome,
      rendimento,
      preco_venda: precoVenda,
      custo_total: Number(custoTotal.toFixed(2)),
      margem_percentual: margemPercentual,
      passo_a_passo: passos,
      ingredientes
    }

    try {
      if (editingId) {
        const saved = await updateProdutoReceita(editingId, payload)
        if (saved) {
          setProdutos((prev) => prev.map((produto) => produto.id === editingId ? saved : produto))
        }
      } else {
        const saved = await insertProdutoReceita(payload)
        if (saved) {
          setProdutos((prev) => [saved, ...prev])
        }
      }
    } catch (error) {
      console.error('Erro ao salvar receita:', error)
    }

    setIsModalOpen(false)
    setEditingId(null)
    setProdutoSelecionado(null)
    setFormData({
      nome: '',
      rendimento: '',
      precoVenda: '',
      passoAPasso: '',
      ingredientes: [criarIngredienteVazio(insumos, categoriasDisponiveis)]
    })
  }

  const excluirProduto = async (id: string) => {
    try {
      await removeProdutoReceita(id)
      setProdutos((prev) => prev.filter((produto) => produto.id !== id))
      if (produtoSelecionado?.id === id) {
        setProdutoSelecionado(null)
      }
    } catch (error) {
      console.error('Erro ao excluir receita:', error)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl md:text-2xl font-black text-stone-900 tracking-tight">
              Produtos &amp; Receitas
            </h2>
            {loading && <RefreshCw className="w-4 h-4 text-amber-600 animate-spin" />}
          </div>
          <p className="text-xs sm:text-sm text-stone-500">
            Cadastro de receitas, cálculo de custo e passo a passo de produção
          </p>
        </div>

        <button
          onClick={abrirModalNovo}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-yellow-500 hover:bg-yellow-600 active:scale-95 text-stone-950 font-bold text-xs sm:text-sm rounded-xl shadow-sm shadow-yellow-500/25 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Cadastrar Nova Receita</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-amber-100/90 shadow-xs">
          <div className="flex items-center justify-between text-stone-400 mb-2">
            <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">Receitas</span>
            <div className="p-2.5 rounded-xl bg-amber-50 text-yellow-600">
              <ChefHat className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-stone-900">{produtos.length}</p>
          <span className="text-xs text-stone-400 font-semibold mt-1 block">Produtos cadastrados</span>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-amber-100/90 shadow-xs">
          <div className="flex items-center justify-between text-stone-400 mb-2">
            <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">Custo Médio</span>
            <div className="p-2.5 rounded-xl bg-amber-50 text-yellow-600">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-stone-900">
            {produtos.length ? formatarMoeda(produtos.reduce((sum, item) => sum + Number(item.custo_total || 0), 0) / produtos.length) : 'R$ 0,00'}
          </p>
          <span className="text-xs text-stone-400 font-semibold mt-1 block">Base por receita</span>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-amber-100/90 shadow-xs">
          <div className="flex items-center justify-between text-stone-400 mb-2">
            <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">Margem Média</span>
            <div className="p-2.5 rounded-xl bg-amber-50 text-yellow-600">
              <Percent className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-stone-900">
            {produtos.length ? `${(produtos.reduce((sum, item) => sum + Number(item.margem_percentual || 0), 0) / produtos.length).toFixed(1)}%` : '0%'}
          </p>
          <span className="text-xs text-stone-400 font-semibold mt-1 block">Com base no custo e preço</span>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-amber-100/90 shadow-xs p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-stone-600 uppercase tracking-wider">Receitas Cadastradas</span>
            <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold">
              {produtos.length}
            </span>
          </div>

          <div className="relative flex-1 sm:max-w-xs">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar receita ou insumo..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#FAF7EE] border border-amber-200/80 rounded-xl text-stone-800 placeholder:text-stone-400 focus:outline-hidden focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 font-medium"
            />
          </div>
        </div>

        {!loading && filteredProdutos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-200 bg-stone-50 p-8 text-center">
            <p className="text-sm font-bold text-stone-700">Nenhuma receita cadastrada</p>
            <p className="text-xs text-stone-500 mt-1">Cadastre sua primeira receita para começar a controlar custos e produção.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {filteredProdutos.map((produto) => (
              <div key={produto.id} className="p-4 rounded-2xl border border-amber-100/90 bg-[#FFFCF7] shadow-xs hover:shadow-md transition-all">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-base font-black text-stone-900">{produto.nome}</p>
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-stone-500">
                      <span>Rendimento: {produto.rendimento}</span>
                      <span>•</span>
                      <span>{produto.ingredientes.length} ingredientes</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => abrirModalEdicao(produto)}
                      className="p-2 rounded-lg text-stone-500 hover:text-stone-800 hover:bg-stone-100 transition-colors"
                      title="Editar receita"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => excluirProduto(produto.id)}
                      className="p-2 rounded-lg text-stone-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                      title="Excluir receita"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-white border border-stone-100">
                    <span className="text-stone-500 block">Custo total</span>
                    <strong className="text-stone-900 text-sm mt-1 block">{formatarMoeda(produto.custo_total)}</strong>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-stone-100">
                    <span className="text-stone-500 block">Preço de venda</span>
                    <strong className="text-stone-900 text-sm mt-1 block">{formatarMoeda(produto.preco_venda)}</strong>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between p-3 rounded-xl bg-emerald-50 border border-emerald-100">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Margem</span>
                  <span className="text-sm font-black text-emerald-700">{produto.margem_percentual.toFixed(1)}%</span>
                </div>

                <button
                  onClick={() => setProdutoSelecionado(produto)}
                  className="mt-4 w-full flex items-center justify-center gap-2 px-3 py-2.5 bg-stone-900 hover:bg-stone-700 active:scale-95 text-white font-bold text-xs rounded-xl transition-all"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Ver Receita</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {produtoSelecionado && (
        <div className="bg-white rounded-2xl border border-amber-100/90 shadow-xs p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-stone-400">Detalhes da receita</p>
              <h3 className="text-xl font-black text-stone-900 mt-1">{produtoSelecionado.nome}</h3>
            </div>
            <button
              onClick={() => setProdutoSelecionado(null)}
              className="p-2 rounded-xl text-stone-500 hover:text-stone-800 hover:bg-stone-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-amber-50 border border-amber-100 p-4">
              <span className="text-[11px] uppercase tracking-wider text-stone-500">Rendimento</span>
              <p className="text-xl font-black text-stone-900 mt-1">{produtoSelecionado.rendimento}</p>
            </div>
            <div className="rounded-2xl bg-amber-50 border border-amber-100 p-4">
              <span className="text-[11px] uppercase tracking-wider text-stone-500">Custo total</span>
              <p className="text-xl font-black text-stone-900 mt-1">{formatarMoeda(produtoSelecionado.custo_total)}</p>
            </div>
            <div className="rounded-2xl bg-amber-50 border border-amber-100 p-4">
              <span className="text-[11px] uppercase tracking-wider text-stone-500">Preço de venda</span>
              <p className="text-xl font-black text-stone-900 mt-1">{formatarMoeda(produtoSelecionado.preco_venda)}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div>
              <h4 className="text-sm font-black text-stone-900 mb-3">Ingredientes</h4>
              <div className="space-y-2">
                {produtoSelecionado.ingredientes.map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-3 rounded-xl bg-stone-50 border border-stone-100 text-sm">
                    <div>
                      <p className="font-bold text-stone-900">{item.insumo_nome}</p>
                      <span className="text-[11px] text-stone-500">{item.quantidade} {item.unidade_medida}</span>
                    </div>
                    <span className="font-bold text-stone-800">{formatarMoeda(item.custo_estimado)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-sm font-black text-stone-900 mb-3">Passo a passo</h4>
              <ol className="space-y-2">
                {produtoSelecionado.passo_a_passo.map((passo, index) => (
                  <li key={`${passo}-${index}`} className="flex gap-3 p-3 rounded-xl bg-stone-50 border border-stone-100">
                    <span className="flex-shrink-0 w-6 h-6 rounded-full bg-yellow-500 text-stone-950 text-[11px] font-black flex items-center justify-center">
                      {index + 1}
                    </span>
                    <p className="text-sm text-stone-700">{passo}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-3xl rounded-3xl shadow-2xl border border-amber-100 overflow-hidden max-h-[90vh] overflow-y-auto">
            <div className="p-5 bg-gradient-to-r from-amber-500/10 via-yellow-500/10 to-transparent border-b border-amber-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-stone-900">
                  {editingId ? 'Editar Receita' : 'Cadastrar Nova Receita'}
                </h3>
                <p className="text-xs text-stone-500">Monte o produto, os ingredientes e o passo a passo da produção.</p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-xl hover:bg-stone-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={salvarProduto} className="p-5 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Nome do item / receita *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.nome}
                    onChange={(e) => setFormData((prev) => ({ ...prev, nome: e.target.value }))}
                    placeholder="Ex: Brigadeiro de festa"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF7EE] border border-amber-200 rounded-xl text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Rendimento
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.rendimento}
                    onChange={(e) => setFormData((prev) => ({ ...prev, rendimento: e.target.value }))}
                    placeholder="50"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF7EE] border border-amber-200 rounded-xl text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Custo total
                  </label>
                  <div className="px-3.5 py-2.5 text-xs sm:text-sm bg-stone-100 border border-stone-200 rounded-xl text-stone-900 font-bold">
                    {formatarMoeda(custoTotalReceita)}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Preço de venda
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.precoVenda}
                    onChange={(e) => setFormData((prev) => ({ ...prev, precoVenda: e.target.value }))}
                    placeholder="0,00"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF7EE] border border-amber-200 rounded-xl text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Margem %
                  </label>
                  <div className="px-3.5 py-2.5 text-xs sm:text-sm bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 font-black">
                    {margemReceita.toFixed(1)}%
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Ingredientes da receita
                  </label>
                  <button
                    type="button"
                    onClick={adicionarIngrediente}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 bg-stone-900 hover:bg-stone-700 active:scale-95 text-white font-bold text-[11px] rounded-lg transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Adicionar
                  </button>
                </div>

                {formData.ingredientes.map((ingrediente, index) => (
                  <div key={`${ingrediente.insumoId || 'new'}-${index}`} className="grid grid-cols-1 md:grid-cols-[1.2fr_1.2fr_0.8fr_0.9fr_auto] gap-2 p-3 rounded-2xl border border-stone-200 bg-stone-50">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                        Categoria
                      </label>
                      <select
                        value={ingrediente.categoria}
                        onChange={(e) => atualizarIngrediente(index, 'categoria', e.target.value)}
                        className="w-full px-3 py-2.5 text-xs bg-white border border-amber-200 rounded-xl text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 font-medium"
                      >
                        {categoriasDisponiveis.map((categoria) => (
                          <option key={categoria} value={categoria}>
                            {categoria}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                        Insumo
                      </label>
                      <select
                        value={ingrediente.insumoId}
                        onChange={(e) => atualizarIngrediente(index, 'insumoId', e.target.value)}
                        className="w-full px-3 py-2.5 text-xs bg-white border border-amber-200 rounded-xl text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 font-medium"
                      >
                        {(insumos.filter((insumo) => insumo.categoria === ingrediente.categoria) || []).map((insumo) => (
                          <option key={insumo.id} value={insumo.id}>
                            {insumo.nome}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                        Quantidade
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={ingrediente.quantidade}
                        onChange={(e) => atualizarIngrediente(index, 'quantidade', e.target.value)}
                        className="w-full px-3 py-2.5 text-xs bg-white border border-amber-200 rounded-xl text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 font-medium"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                        Unidade
                      </label>
                      <div className="px-3 py-2.5 text-xs bg-white border border-amber-200 rounded-xl text-stone-900 font-medium">
                        {ingrediente.unidade || 'un'}
                      </div>
                    </div>

                    <div className="flex items-end">
                      <button
                        type="button"
                        onClick={() => removerIngrediente(index)}
                        className="p-2.5 rounded-xl text-stone-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                        title="Remover ingrediente"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Passo a passo da produção
                </label>
                <textarea
                  value={formData.passoAPasso}
                  onChange={(e) => setFormData((prev) => ({ ...prev, passoAPasso: e.target.value }))}
                  placeholder="1. Derreta o chocolate...&#10;2. Misture com o leite condensado..."
                  rows={6}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF7EE] border border-amber-200 rounded-xl text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 font-medium"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-stone-600 hover:bg-stone-100 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-yellow-500 hover:bg-yellow-600 active:scale-95 text-stone-950 font-extrabold text-xs sm:text-sm rounded-xl shadow-xs shadow-yellow-500/25 transition-all flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingId ? 'Salvar Alterações' : 'Salvar Receita'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
