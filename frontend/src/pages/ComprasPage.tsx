import React, { useState, useEffect } from 'react'
import {
  Plus,
  Search,
  Package,
  DollarSign,
  Trash2,
  Check,
  X,
  RefreshCw,
  Pencil
} from 'lucide-react'
import {
  fetchInsumos,
  insertInsumo,
  updateInsumo,
  removeInsumo,
  subscribeToTable,
  InsumoDB,
  fetchInsumoCategorias,
  insertInsumoCategoria
} from '../services/dbService'

type CategoriaType = string

const categoriasPadrao: CategoriaType[] = ['Chocolates', 'Laticínios', 'Embalagens', 'Recheios']

interface FormState {
  id?: string
  nome: string
  categoria: CategoriaType
  quantidade: string
  unidadeMedida: string
  valorTotal: string
}

export const ComprasPage: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [categorias, setCategorias] = useState<CategoriaType[]>(categoriasPadrao)
  const [isCategoryInputOpen, setIsCategoryInputOpen] = useState(false)
  const [novaCategoria, setNovaCategoria] = useState('')

  const [formData, setFormData] = useState<FormState>({
    nome: '',
    categoria: categoriasPadrao[0],
    quantidade: '',
    unidadeMedida: 'kg',
    valorTotal: ''
  })

  const [insumos, setInsumos] = useState<InsumoDB[]>([])
  const [toast, setToast] = useState<{ message: string; type?: 'success' | 'error' } | null>(null)

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type })
    window.setTimeout(() => setToast(null), 3500)
  }

  const carregarDados = async () => {
    try {
      setLoading(true)
      const [insumosData, categoriasData] = await Promise.all([
        fetchInsumos(),
        fetchInsumoCategorias()
      ])

      const categoriasAtuais = [
        ...categoriasPadrao,
        ...(categoriasData || []).map((categoria) => categoria.nome),
        ...(insumosData || []).map((insumo) => insumo.categoria)
      ]

      const categoriasUnicas = Array.from(new Set(categoriasAtuais.filter(Boolean))).sort((a, b) => a.localeCompare(b))
      setCategorias(categoriasUnicas)
      setInsumos(insumosData || [])

      if (!categoriasUnicas.includes(formData.categoria)) {
        setFormData((prev) => ({ ...prev, categoria: categoriasUnicas[0] || categoriasPadrao[0] }))
      }
    } catch (err) {
      console.error(err)
      setInsumos([])
      setCategorias(categoriasPadrao)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    carregarDados()

    const unsubInsumos = subscribeToTable('insumos', () => carregarDados())
    const unsubCategorias = subscribeToTable('insumo_categorias', () => carregarDados())

    return () => {
      unsubInsumos()
      unsubCategorias()
    }
  }, [])

  const totalItensCadastrados = insumos.reduce((acc, curr) => acc + Number(curr.estoque_atual || 0), 0)

  const handleAdicionarCategoria = async () => {
    const nomeCategoria = novaCategoria.trim()
    if (!nomeCategoria) return

    const jaExiste = categorias.some(
      categoria => categoria.toLowerCase() === nomeCategoria.toLowerCase()
    )

    if (jaExiste) {
      setFormData((prev) => ({ ...prev, categoria: nomeCategoria }))
      setNovaCategoria('')
      setIsCategoryInputOpen(false)
      return
    }

    try {
      const categoriaSalva = await insertInsumoCategoria({ nome: nomeCategoria })
      const nomeFinal = categoriaSalva?.nome || nomeCategoria
      setCategorias((prev) => Array.from(new Set([...prev, nomeFinal])).sort((a, b) => a.localeCompare(b)))
      setFormData((prev) => ({ ...prev, categoria: nomeFinal }))
      showToast('Categoria adicionada', 'success')
    } catch (err: any) {
        console.error('Erro ao salvar categoria:', err)
        // Inform the user if the server returned a schema/cache error
        try {
        const msg = err?.message || err?.hint || err?.code || String(err)
        showToast('Erro ao salvar categoria: ' + msg, 'error')
        } catch (e) {
          // ignore window alert errors in non-browser contexts
        }
        setCategorias((prev) => Array.from(new Set([...prev, nomeCategoria])).sort((a, b) => a.localeCompare(b)))
        setFormData((prev) => ({ ...prev, categoria: nomeCategoria }))
    }

    setNovaCategoria('')
    setIsCategoryInputOpen(false)
  }

  const handleSalvarInsumo = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.nome || !formData.valorTotal || !formData.quantidade) return

    const payload = {
      nome: formData.nome.trim(),
      categoria: formData.categoria,
      estoque_atual: Number(formData.quantidade || 0),
      estoque_minimo: 0,
      unidade_medida: formData.unidadeMedida || 'kg',
      preco_estimado: Number(formData.valorTotal || 0)
    }

    try {
      if (formData.id) {
        const saved = await updateInsumo(formData.id, payload)
        if (saved) {
          setInsumos(prev => prev.map(item => item.id === formData.id ? { ...item, ...saved } : item))
        }
      } else {
        const saved = await insertInsumo(payload)
        if (saved) {
          setInsumos(prev => [saved, ...prev])
        }
      }
    } catch (err) {
      console.error('Erro ao salvar insumo no Supabase:', err)
    }

    setIsModalOpen(false)
    setIsCategoryInputOpen(false)
    setNovaCategoria('')
    setFormData({
      nome: '',
      categoria: categorias[0] || categoriasPadrao[0],
      quantidade: '',
      unidadeMedida: 'kg',
      valorTotal: ''
    })
  }

  const handleExcluirInsumo = async (id: string) => {
    setInsumos(prev => prev.filter(item => item.id !== id))
    try {
      await removeInsumo(id)
    } catch (err) {
      console.error('Erro ao excluir insumo:', err)
    }
  }

  const abrirEdicao = (item: InsumoDB) => {
    setFormData({
      id: item.id,
      nome: item.nome,
      categoria: item.categoria,
      quantidade: String(item.estoque_atual || 0),
      unidadeMedida: item.unidade_medida || 'kg',
      valorTotal: String(item.preco_estimado || 0)
    })
    setIsModalOpen(true)
  }

  const filteredInsumos = insumos.filter(item =>
    item.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.categoria.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.id.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="space-y-6">
      {toast && (
        <div className={`fixed top-6 right-6 z-50 max-w-xs px-4 py-2 rounded-lg shadow-lg text-sm font-semibold ${toast.type === 'error' ? 'bg-red-600 text-white' : 'bg-emerald-600 text-white'}`}>
          {toast.message}
        </div>
      )}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl md:text-2xl font-black text-stone-900 tracking-tight">
              Insumos
            </h2>
            {loading && <RefreshCw className="w-4 h-4 text-amber-600 animate-spin" />}
          </div>
          <p className="text-xs sm:text-sm text-stone-500">
            Cadastro de insumos e controle de estoque
          </p>
        </div>

        <button
          onClick={() => {
            setFormData({
              nome: '',
              categoria: categorias[0] || categoriasPadrao[0],
              quantidade: '',
              unidadeMedida: 'kg',
              valorTotal: ''
            })
            setIsModalOpen(true)
          }}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-yellow-500 hover:bg-yellow-600 active:scale-95 text-stone-950 font-bold text-xs sm:text-sm rounded-xl shadow-sm shadow-yellow-500/25 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Cadastrar Insumo</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-amber-100/90 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between">
          <div className="flex items-center justify-between text-stone-400 mb-2">
            <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">Itens Cadastrados</span>
            <div className="p-2.5 rounded-xl bg-amber-50 text-yellow-600">
              <Package className="w-5 h-5" />
            </div>
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-black text-stone-900">
              {insumos.length}
            </p>
            <span className="text-xs text-amber-800/80 font-semibold mt-1 block">
              {totalItensCadastrados} unidades no total
            </span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-amber-100/90 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between">
          <div className="flex items-center justify-between text-stone-400 mb-2">
            <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">Categorias</span>
            <div className="p-2.5 rounded-xl bg-amber-50 text-yellow-600">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-black text-stone-900">
              {categorias.length}
            </p>
            <span className="text-xs text-stone-400 font-semibold mt-1 block">
              Ativas no cadastro
            </span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-amber-100/90 shadow-xs p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-stone-600 uppercase tracking-wider">Itens Cadastrados</span>
            <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold">
              {insumos.length}
            </span>
          </div>

          <div className="relative flex-1 sm:max-w-xs">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar insumo ou categoria..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#FAF7EE] border border-amber-200/80 rounded-xl text-stone-800 placeholder:text-stone-400 focus:outline-hidden focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 font-medium"
            />
          </div>
        </div>

        {!loading && filteredInsumos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-200 bg-stone-50 p-8 text-center">
            <p className="text-sm font-bold text-stone-700">Nenhum insumo cadastrado</p>
            <p className="text-xs text-stone-500 mt-1">Cadastre o primeiro item para começar a base de insumos.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-stone-100 text-stone-400 uppercase tracking-wider text-[11px] font-bold">
                  <th className="pb-3 font-bold">ID</th>
                  <th className="pb-3 font-bold">Insumo</th>
                  <th className="pb-3 font-bold hidden sm:table-cell">Categoria</th>
                  <th className="pb-3 font-bold">Estoque</th>
                  <th className="pb-3 font-bold hidden md:table-cell">Unidade</th>
                  <th className="pb-3 font-bold text-right">Preço Estimado</th>
                  <th className="pb-3 font-bold text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredInsumos.map((insumo) => (
                  <tr key={insumo.id} className="hover:bg-amber-50/40 transition-colors">
                    <td className="py-3.5 pr-2 font-mono text-[10px] text-stone-500 whitespace-nowrap">
                      {String(insumo.id).slice(0, 8)}
                    </td>
                    <td className="py-3.5 px-2">
                      <div className="flex items-center gap-2">
                        <div className="p-2 rounded-xl bg-amber-100/60 text-yellow-800">
                          <Package className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-bold text-stone-900">{insumo.nome}</p>
                          <span className="text-[11px] text-stone-400 sm:hidden block">
                            {insumo.categoria}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-2 hidden sm:table-cell">
                      <span className="px-2.5 py-1 rounded-lg bg-stone-100 text-stone-700 text-xs font-semibold">
                        {insumo.categoria}
                      </span>
                    </td>
                    <td className="py-3.5 px-2 font-semibold text-stone-800">
                      {insumo.estoque_atual}
                    </td>
                    <td className="py-3.5 px-2 text-stone-600 hidden md:table-cell text-xs">
                      {insumo.unidade_medida}
                    </td>
                    <td className="py-3.5 px-2 text-right font-black text-stone-900 whitespace-nowrap">
                      R$ {Number(insumo.preco_estimado).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 pl-2 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => abrirEdicao(insumo)}
                          title="Atualizar insumo"
                          className="p-1.5 text-stone-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleExcluirInsumo(insumo.id)}
                          title="Excluir insumo"
                          className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-amber-100 overflow-hidden animate-in fade-in duration-200">
            <div className="p-5 bg-gradient-to-r from-amber-500/10 via-yellow-500/10 to-transparent border-b border-amber-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-stone-900">
                  {formData.id ? 'Atualizar Insumo' : 'Cadastrar Insumo'}
                </h3>
                <p className="text-xs text-stone-500">
                  {formData.id ? 'Atualize os dados do insumo sem perder o vínculo do registro.' : 'Cadastre um novo item para a base de insumos.'}
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-xl hover:bg-stone-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSalvarInsumo} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Nome do insumo *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Chocolate Callebaut 70% Gotas 2.5kg"
                  value={formData.nome}
                  onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF7EE] border border-amber-200 rounded-xl text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Categoria
                  </label>

                  <div className="flex items-center gap-2">
                    <select
                      value={formData.categoria}
                      onChange={(e) => setFormData({ ...formData, categoria: e.target.value as CategoriaType })}
                      className="flex-1 px-3 py-2.5 text-xs sm:text-sm bg-[#FAF7EE] border border-amber-200 rounded-xl text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 font-medium"
                    >
                      {categorias.map((categoria) => (
                        <option key={categoria} value={categoria}>
                          {categoria}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => setIsCategoryInputOpen((prev) => !prev)}
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 transition-colors"
                      title="Adicionar categoria"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  {isCategoryInputOpen && (
                    <div className="mt-2 flex gap-2">
                      <input
                        type="text"
                        value={novaCategoria}
                        onChange={(e) => setNovaCategoria(e.target.value)}
                        placeholder="Nova categoria"
                        className="flex-1 px-3 py-2 text-xs bg-[#FAF7EE] border border-amber-200 rounded-xl text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 font-medium"
                      />
                      <button
                        type="button"
                        onClick={handleAdicionarCategoria}
                        className="px-3 py-2 rounded-xl bg-yellow-500 hover:bg-yellow-600 text-stone-950 font-bold text-[11px] transition-colors"
                      >
                        Salvar
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Quantidade / Estoque *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    placeholder="Ex: 5"
                    value={formData.quantidade}
                    onChange={(e) => setFormData({ ...formData, quantidade: e.target.value })}
                    className="w-full px-3 py-2.5 text-xs sm:text-sm bg-[#FAF7EE] border border-amber-200 rounded-xl text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Unidade de medida
                  </label>
                  <select
                    value={formData.unidadeMedida}
                    onChange={(e) => setFormData({ ...formData, unidadeMedida: e.target.value })}
                    className="w-full px-3 py-2.5 text-xs sm:text-sm bg-[#FAF7EE] border border-amber-200 rounded-xl text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 font-medium"
                  >
                    <option value="kg">kg</option>
                    <option value="g">g</option>
                    <option value="un">un</option>
                    <option value="latas">latas</option>
                    <option value="potes">potes</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Último valor de compra (R$) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0,00"
                    value={formData.valorTotal}
                    onChange={(e) => setFormData({ ...formData, valorTotal: e.target.value })}
                    className="w-full px-3 py-2.5 text-xs sm:text-sm bg-[#FAF7EE] border border-amber-200 rounded-xl text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 font-bold"
                  />
                </div>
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
                  <span>{formData.id ? 'Salvar Alterações' : 'Salvar Insumo'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

