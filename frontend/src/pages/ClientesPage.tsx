import React, { useEffect, useMemo, useState } from 'react'
import {
  Search,
  UserPlus,
  Phone,
  MapPin,
  Users,
  X,
  Check,
  LayoutList,
  Grid2X2
} from 'lucide-react'
import { fetchClientes, saveCliente, readClientesLocal, Cliente as ClienteDB } from '../services/atelierService'

interface ClienteFormState {
  nome: string
  telefone: string
  endereco: string
  categoria: string
}

const PREDEFINED_CLIENT_CATEGORIES = ['Familia', 'Amigos', 'Instagram']
const CLIENT_CATEGORIES_STORAGE_KEY = 'pivas_cliente_categorias'

export const ClientesPage: React.FC = () => {
  const [clientes, setClientes] = useState<ClienteDB[]>(() => readClientesLocal())
  const [searchTerm, setSearchTerm] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<'ativos' | 'desativados'>('ativos')
  const [viewMode, setViewMode] = useState<'lista' | 'cards'>('lista')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [customCategories, setCustomCategories] = useState<string[]>([])
  const [newCategory, setNewCategory] = useState('')
  const [addingCategory, setAddingCategory] = useState(false)
  const [formData, setFormData] = useState<ClienteFormState>({
    nome: '',
    telefone: '',
    endereco: '',
    categoria: 'Familia'
  })

  const carregarDados = async () => {
    setClientes(readClientesLocal())

    void fetchClientes().then((clientesData) => {
      setClientes(clientesData || [])
    }).catch((error) => {
      console.warn('Não foi possível sincronizar clientes:', error)
    })


  }

  useEffect(() => {
    carregarDados()
    try {
      const stored = JSON.parse(localStorage.getItem(CLIENT_CATEGORIES_STORAGE_KEY) || '[]')
      if (Array.isArray(stored)) setCustomCategories(stored.filter((item) => typeof item === 'string'))
    } catch {
      setCustomCategories([])
    }
  }, [])

  const clientesOrdenados = useMemo(
    () => [...clientes].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    [clientes]
  )

  const clientesFiltrados = useMemo(
    () => clientesOrdenados.filter((cliente) => {
      const termo = searchTerm.toLowerCase()
      return (
        cliente.nome.toLowerCase().includes(termo) ||
        cliente.telefone.toLowerCase().includes(termo) ||
        cliente.endereco.toLowerCase().includes(termo) ||
        cliente.categoria.toLowerCase().includes(termo)
      )
    }),
    [clientesOrdenados, searchTerm]
  )

  const clientesPorCategoria = useMemo(
    () => selectedCategory === 'all'
      ? clientesFiltrados
      : clientesFiltrados.filter((cliente) => cliente.categoria === selectedCategory),
    [clientesFiltrados, selectedCategory]
  )

  const clientesVisiveis = activeTab === 'ativos' ? clientesPorCategoria : []
  const allCategories = useMemo(() => {
    const categories = [...PREDEFINED_CLIENT_CATEGORIES, ...customCategories]
    return Array.from(new Set(categories)).sort((a, b) => a.localeCompare(b, 'pt-BR'))
  }, [customCategories])

  const handleAddCategory = () => {
    const category = newCategory.trim()
    if (!category) return

    const alreadyExists = allCategories.some((item) => item.toLowerCase() === category.toLowerCase())
    if (!alreadyExists) {
      const next = [...customCategories, category]
      setCustomCategories(next)
      localStorage.setItem(CLIENT_CATEGORIES_STORAGE_KEY, JSON.stringify(next))
    }

    const existingName = allCategories.find((item) => item.toLowerCase() === category.toLowerCase()) || category
    setFormData((prev) => ({ ...prev, categoria: existingName }))
    setNewCategory('')
    setAddingCategory(false)
  }

  const handleSalvarCliente = async (event: React.FormEvent) => {
    event.preventDefault()

    const nome = formData.nome.trim()
    const telefone = formData.telefone.trim()
    const endereco = formData.endereco.trim()
    const categoria = formData.categoria.trim() || 'Sem categoria'

    if (!nome) return

    try {
      const clienteSalvo = await saveCliente({
        nome,
        telefone,
        endereco,
        categoria
      })

      if (clienteSalvo) {
        setClientes((prev) => [...prev, clienteSalvo].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')))
      }
    } catch (error) {
      console.error('Erro ao salvar cliente:', error)
    }

    setFormData({ nome: '', telefone: '', endereco: '', categoria: 'Familia' })
    setAddingCategory(false)
    setNewCategory('')
    setIsModalOpen(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl md:text-2xl font-black text-stone-900 tracking-tight">
              Clientes
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-stone-500">
            Cadastro de clientes do seu ateliê.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 active:scale-95 text-white font-bold text-xs sm:text-sm rounded-xl shadow-sm transition-all"
        >
          <UserPlus className="w-4 h-4" />
          <span>Novo Cliente</span>
        </button>
      </div>



      <div className="border-b border-stone-200 flex items-center gap-6">
        <button
          type="button"
          onClick={() => setActiveTab('ativos')}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === 'ativos'
              ? 'border-brand-600 text-brand-700'
              : 'border-transparent text-stone-500 hover:text-stone-800'
          }`}
        >
          Ativos
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('desativados')}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === 'desativados'
              ? 'border-brand-600 text-brand-700'
              : 'border-transparent text-stone-500 hover:text-stone-800'
          }`}
        >
          Desativados
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar cliente..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 text-xs bg-white border border-stone-200 rounded-xl text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-500/10 focus:border-brand-500 font-medium"
            />
          </div>

          <select
            aria-label="Filtrar por categoria"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700 focus:outline-none focus:border-brand-600"
          >
            <option value="all">Todas as categorias</option>
            {allCategories.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>

          <div className="flex items-center border border-stone-200 rounded-xl p-1 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('lista')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${viewMode === 'lista' ? 'bg-brand-600 text-white' : 'text-stone-500 hover:bg-stone-100'}`}
            >
              <LayoutList className="w-4 h-4" /> Lista
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${viewMode === 'cards' ? 'bg-brand-600 text-white' : 'text-stone-500 hover:bg-stone-100'}`}
            >
              <Grid2X2 className="w-4 h-4" /> Cards
            </button>
          </div>
        </div>

        {clientesVisiveis.length === 0 ? (
          <div className="min-h-64 rounded-xl border border-stone-100 flex flex-col items-center justify-center text-center px-6">
            <div className="w-14 h-14 rounded-full bg-stone-100 text-stone-500 flex items-center justify-center mb-3">
              <Users className="w-7 h-7" />
            </div>
            <p className="text-sm font-bold text-stone-800">Nenhum cliente cadastrado</p>
            <p className="text-xs text-stone-500 mt-1">Cadastre o primeiro cliente para registrar as vendas do seu ateliê.</p>
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="mt-4 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition-colors"
            >
              Novo Cliente
            </button>
          </div>
        ) : viewMode === 'lista' ? (
          <div className="overflow-x-auto rounded-xl border border-stone-200">
            <table className="w-full min-w-[720px] text-left">
              <thead className="border-b border-stone-200 bg-stone-50/70">
                <tr className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                  <th className="px-4 py-3">Nome</th>
                  <th className="px-4 py-3">Categoria</th>
                  <th className="px-4 py-3">Telefone</th>
                  <th className="px-4 py-3">Endereço</th>
                  <th className="px-4 py-3">Último pedido</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {clientesVisiveis.map((cliente) => {
                  return (
                    <tr key={cliente.id} className="text-xs text-stone-700 hover:bg-stone-50/70">
                      <td className="px-4 py-3 font-bold text-stone-900">{cliente.nome}</td>
                      <td className="px-4 py-3"><span className="inline-flex px-2 py-1 rounded-full bg-brand-50 text-brand-700 text-[10px] font-bold">{cliente.categoria || 'Sem categoria'}</span></td>
                      <td className="px-4 py-3">{cliente.telefone || '-'}</td>
                      <td className="px-4 py-3 text-stone-500">{cliente.endereco || '-'}</td>
                      <td className="px-4 py-3">-</td>
                      <td className="px-4 py-3 text-right"></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {clientesVisiveis.map((cliente) => {
              return (
                <div key={cliente.id} className="p-4 rounded-xl border border-stone-200 bg-white shadow-xs hover:shadow-md transition-all">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-brand-50 text-brand-700 flex items-center justify-center font-black text-sm">
                      {cliente.nome.split(' ').slice(0, 2).map((parte) => parte[0]?.toUpperCase() || '').join('') || 'CL'}
                    </div>
                    <div>
                      <p className="text-sm font-black text-stone-900">{cliente.nome}</p>
                      <p className="text-[11px] text-stone-500">{cliente.categoria || 'Sem categoria'}</p>
                    </div>
                  </div>
                  <div className="mt-4 space-y-2 text-xs text-stone-700">
                    <div className="flex items-center gap-2"><Phone className="w-4 h-4 text-stone-400" /><span>{cliente.telefone || 'Telefone não informado'}</span></div>
                    <div className="flex items-start gap-2"><MapPin className="w-4 h-4 text-stone-400 mt-0.5" /><span>{cliente.endereco || 'Endereço não informado'}</span></div>
                  </div>

                </div>
              )
            })}
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-stone-200 overflow-hidden">
            <div className="h-14 px-5 border-b border-stone-200 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-stone-900">Novo Cliente</h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Fechar"
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSalvarCliente}>
              <div className="px-5 py-4 space-y-5">
                <section className="space-y-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">Identificação</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-stone-700 mb-1.5">Nome *</label>
                      <input
                        type="text"
                        required
                        value={formData.nome}
                        onChange={(e) => setFormData((prev) => ({ ...prev, nome: e.target.value }))}
                        placeholder="Ex.: Maria da Silva"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-500/15 focus:border-brand-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-stone-700 mb-1.5">Telefone</label>
                      <input
                        type="tel"
                        value={formData.telefone}
                        onChange={(e) => setFormData((prev) => ({ ...prev, telefone: e.target.value }))}
                        placeholder="Ex.: (11) 99999-0000"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-500/15 focus:border-brand-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1.5">Categoria *</label>
                    <select
                      required
                      value={addingCategory ? '__nova__' : formData.categoria}
                      onChange={(e) => {
                        if (e.target.value === '__nova__') {
                          setAddingCategory(true)
                        } else {
                          setAddingCategory(false)
                          setFormData((prev) => ({ ...prev, categoria: e.target.value }))
                        }
                      }}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:ring-2 focus:ring-brand-500/15 focus:border-brand-600"
                    >
                      {allCategories.map((category) => (
                        <option key={category} value={category}>{category}</option>
                      ))}
                      <option value="__nova__">+ Adicionar categoria</option>
                    </select>
                  </div>

                  {addingCategory && (
                    <div className="grid grid-cols-[1fr_auto] gap-2 items-end">
                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1.5">Nova categoria</label>
                        <input
                          type="text"
                          value={newCategory}
                          onChange={(e) => setNewCategory(e.target.value)}
                          placeholder="Ex.: Clientes corporativos"
                          className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-500/15 focus:border-brand-600"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleAddCategory}
                        className="h-[42px] px-4 rounded-xl bg-brand-50 text-brand-700 text-xs font-bold border border-brand-100 hover:bg-brand-100"
                      >
                        Adicionar
                      </button>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1.5">Endereço</label>
                    <input
                      type="text"
                      value={formData.endereco}
                      onChange={(e) => setFormData((prev) => ({ ...prev, endereco: e.target.value }))}
                      placeholder="Ex.: Rua das Flores, 120 - São Paulo/SP"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-500/15 focus:border-brand-600"
                    />
                  </div>
                </section>

                <section className="space-y-3 pt-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">Observações</p>
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1.5">Observações</label>
                    <textarea
                      rows={4}
                      placeholder="Preferências, restrições, datas importantes..."
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 placeholder:text-stone-400 resize-none focus:outline-none focus:ring-2 focus:ring-brand-500/15 focus:border-brand-600"
                    />
                  </div>
                </section>
              </div>

              <div className="h-16 px-5 flex items-center justify-end gap-2.5 border-t border-stone-200 bg-white">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-stone-600 hover:bg-stone-100 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 active:scale-95 text-white font-extrabold text-xs sm:text-sm rounded-xl shadow-xs transition-all flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Salvar Cliente</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
