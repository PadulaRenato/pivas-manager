import React, { useState, useEffect, useMemo } from 'react'
import {
  Plus,
  Search,
  Wheat,
  Pencil,
  Trash2,
  AlertCircle,
  HelpCircle,
} from 'lucide-react'
import { Fornecedor, Ingrediente, UnitSymbol } from '../types'
import {
  INGREDIENT_CATEGORIES,
  PURCHASE_UNITS,
  calculateUnitCost,
  formatBRL,
  formatDateBR,
  formatNumberBR,
  getCategoryEmoji,
} from '../utils/pricing'
import {
  EmptyStateCard,
  ImageDropzone,
  ModalShell,
  ViewModeToggle,
} from '../components/SharedModalParts'
import { removeIngrediente, saveIngrediente } from '../services/atelierService'
import { FornecedorModal } from '../components/FornecedorModal'

interface IngredientesPageProps {
  ingredientes: Ingrediente[]
  fornecedores: Fornecedor[]
  globalSearch: string
  openCreateTrigger?: number
  onChangeIngredientes: (next: Ingrediente[]) => void
  onChangeFornecedores: (next: Fornecedor[]) => void
}

interface IngredienteForm {
  id?: string
  nome: string
  marca: string
  categoria: string
  fornecedorId: string
  quantidade: string
  unidade: UnitSymbol | ''
  valorCompra: string
  observacoes: string
  imagemUrl: string
  revisar: boolean
}

const EMPTY_FORM: IngredienteForm = {
  nome: '',
  marca: '',
  categoria: 'Sem categoria',
  fornecedorId: '',
  quantidade: '',
  unidade: '',
  valorCompra: '',
  observacoes: '',
  imagemUrl: '',
  revisar: false,
}

export const IngredientesPage: React.FC<IngredientesPageProps> = ({
  ingredientes,
  fornecedores,
  globalSearch,
  openCreateTrigger,
  onChangeIngredientes,
  onChangeFornecedores,
}) => {
  const [search, setSearch] = useState('')
  const [onlyRevisar, setOnlyRevisar] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [viewMode, setViewMode] = useState<'lista' | 'cards'>('lista')
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<IngredienteForm>(EMPTY_FORM)
  const [fornecedorModalOpen, setFornecedorModalOpen] = useState(false)

  useEffect(() => {
    if (openCreateTrigger && openCreateTrigger > 0) {
      setForm(EMPTY_FORM)
      setModalOpen(true)
    }
  }, [openCreateTrigger])

  const effectiveSearch = (search || globalSearch).trim().toLowerCase()

  const filtered = useMemo(() => {
    return ingredientes.filter((item) => {
      const matchesText =
        !effectiveSearch ||
        item.nome.toLowerCase().includes(effectiveSearch) ||
        item.marca.toLowerCase().includes(effectiveSearch) ||
        item.categoria.toLowerCase().includes(effectiveSearch)
      const matchesCat =
        selectedCategory === 'all' || item.categoria === selectedCategory
      const matchesRevisar =
        !onlyRevisar || item.revisar || item.valorCompra <= 0 || item.quantidade <= 0
      return matchesText && matchesCat && matchesRevisar
    })
  }, [ingredientes, effectiveSearch, selectedCategory, onlyRevisar])

  const unitCostPreview = useMemo(() => {
    const qty = Number(form.quantidade) || 0
    const val = Number(form.valorCompra) || 0
    if (qty <= 0 || val <= 0) return null
    return calculateUnitCost(val, qty)
  }, [form.quantidade, form.valorCompra])

  const openEdit = (item: Ingrediente) => {
    setForm({
      id: item.id,
      nome: item.nome,
      marca: item.marca,
      categoria: item.categoria,
      fornecedorId: item.fornecedorId,
      quantidade: String(item.quantidade),
      unidade: item.unidade,
      valorCompra: String(item.valorCompra),
      observacoes: item.observacoes,
      imagemUrl: item.imagemUrl,
      revisar: item.revisar,
    })
    setModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.nome.trim() || !form.unidade || Number(form.quantidade) <= 0) return

    setSaving(true)
    try {
      const saved = await saveIngrediente({
        id: form.id,
        nome: form.nome,
        marca: form.marca,
        categoria: form.categoria || 'Sem categoria',
        fornecedorId: form.fornecedorId,
        quantidade: Number(form.quantidade) || 0,
        unidade: form.unidade as UnitSymbol,
        valorCompra: Number(form.valorCompra) || 0,
        custoUnitario: calculateUnitCost(
          Number(form.valorCompra) || 0,
          Number(form.quantidade) || 0
        ),
        observacoes: form.observacoes,
        imagemUrl: form.imagemUrl,
        revisar: form.revisar || Number(form.valorCompra) <= 0,
      })

      if (form.id) {
        onChangeIngredientes(ingredientes.map((i) => (i.id === saved.id ? saved : i)))
      } else {
        onChangeIngredientes([saved, ...ingredientes])
      }
      setModalOpen(false)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    onChangeIngredientes(ingredientes.filter((i) => i.id !== id))
    await removeIngrediente(id)
  }

  const activeFornecedores = fornecedores.filter((f) => f.ativo)

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900 tracking-tight">Ingredientes</h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
            Insumos utilizados nas suas receitas, com custo unitário calculado.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm(EMPTY_FORM)
            setModalOpen(true)
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs sm:text-sm font-bold shadow-xs transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Novo Ingrediente</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar ingrediente..."
              className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-sm bg-white border border-stone-200 rounded-xl text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-brand-600"
            />
          </div>

          <button
            type="button"
            onClick={() => setOnlyRevisar(!onlyRevisar)}
            className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors ${
              onlyRevisar
                ? 'bg-amber-50 border-amber-300 text-amber-800'
                : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
            }`}
          >
            Somente REVISAR
          </button>

          <select
            aria-label="Filtrar por categoria"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700 focus:outline-none focus:border-brand-600"
          >
            <option value="all">Todas as categorias</option>
            {INGREDIENT_CATEGORIES.filter((c) => c.value !== 'Sem categoria').map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.emoji} {cat.label}
              </option>
            ))}
          </select>
        </div>

        <ViewModeToggle mode={viewMode} onChange={setViewMode} />
      </div>

      {/* Empty or Data View */}
      {filtered.length === 0 ? (
        <EmptyStateCard
          icon={<Wheat className="w-5 h-5" />}
          title="Nenhum ingrediente cadastrado"
          description="Cadastre seu primeiro ingrediente para calcular o custo unitário das suas receitas."
          ctaLabel="Novo Ingrediente"
          onCta={() => {
            setForm(EMPTY_FORM)
            setModalOpen(true)
          }}
        />
      ) : viewMode === 'lista' ? (
        <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-stone-100 bg-[#FAFAFA] text-[11px] font-bold uppercase tracking-wider text-stone-400">
                  <th className="py-3 pl-4 pr-2 w-14"></th>
                  <th className="py-3 px-3">Nome</th>
                  <th className="py-3 px-3">Quantidade</th>
                  <th className="py-3 px-3">Unidade</th>
                  <th className="py-3 px-3">Valor Compra</th>
                  <th className="py-3 px-3">Custo Unitário</th>
                  <th className="py-3 px-3 hidden sm:table-cell">Data</th>
                  <th className="py-3 pl-3 pr-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-stone-50/80 transition-colors">
                    <td className="py-3 pl-4 pr-2">
                      {item.imagemUrl ? (
                        <img
                          src={item.imagemUrl}
                          alt={item.nome}
                          className="w-10 h-10 rounded-xl object-cover border border-stone-200"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center">
                          <Wheat className="w-4 h-4" />
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="font-bold text-stone-900 hover:text-brand-700 text-left block"
                      >
                        {item.nome}
                      </button>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 text-[10px] font-semibold">
                          {getCategoryEmoji(item.categoria)} {item.categoria}
                        </span>
                        {(item.revisar || item.valorCompra <= 0) && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold">
                            <AlertCircle className="w-2.5 h-2.5" /> REVISAR
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-stone-700 font-medium">
                      {formatNumberBR(item.quantidade)}
                    </td>
                    <td className="py-3 px-3 text-stone-700">{item.unidade}</td>
                    <td className="py-3 px-3 text-stone-800 font-semibold">
                      {formatBRL(item.valorCompra)}
                    </td>
                    <td className="py-3 px-3 font-bold text-stone-900">
                      {formatBRL(item.custoUnitario)}
                    </td>
                    <td className="py-3 px-3 text-stone-500 hidden sm:table-cell text-xs">
                      {formatDateBR(item.updatedAt)}
                    </td>
                    <td className="py-3 pl-3 pr-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          title="Editar"
                          className="p-1.5 rounded-lg text-stone-400 hover:text-brand-700 hover:bg-brand-50 transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          title="Excluir"
                          className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors"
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
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                {item.imagemUrl ? (
                  <img
                    src={item.imagemUrl}
                    alt={item.nome}
                    className="w-12 h-12 rounded-xl object-cover border border-stone-200 shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
                    <Wheat className="w-5 h-5" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-stone-900 truncate">{item.nome}</h3>
                  {item.marca && <p className="text-[11px] text-stone-500">{item.marca}</p>}
                  <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 text-[10px] font-semibold">
                    {getCategoryEmoji(item.categoria)} {item.categoria}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-stone-50 border border-stone-100 text-xs">
                <div>
                  <span className="text-stone-400 block text-[10px] font-semibold">Compra</span>
                  <span className="font-bold text-stone-800">
                    {formatNumberBR(item.quantidade)} {item.unidade} • {formatBRL(item.valorCompra)}
                  </span>
                </div>
                <div>
                  <span className="text-stone-400 block text-[10px] font-semibold">
                    Custo Unitário
                  </span>
                  <span className="font-extrabold text-brand-700">
                    {formatBRL(item.custoUnitario)} / {item.unidade}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-stone-100 text-xs">
                <span className="text-[11px] text-stone-400">{formatDateBR(item.updatedAt)}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-brand-50 text-stone-700 hover:text-brand-700 font-semibold"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal: Novo / Editar Ingrediente */}
      <ModalShell
        open={modalOpen}
        title={form.id ? 'Editar Ingrediente' : 'Novo Ingrediente'}
        onClose={() => setModalOpen(false)}
        maxWidthClass="max-w-2xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-bold text-stone-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="ingrediente-form"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-xs"
            >
              {saving ? 'Salvando...' : 'Salvar'}
            </button>
          </>
        }
      >
        <form id="ingrediente-form" onSubmit={handleSave} className="space-y-4">
          {/* Card 1: Identificação */}
          <div className="bg-white rounded-2xl border border-stone-200/80 p-4 sm:p-5 space-y-3.5">
            <h3 className="text-xs font-bold text-stone-900">Identificação</h3>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Nome <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.nome}
                onChange={(e) => setForm({ ...form, nome: e.target.value })}
                placeholder="Ex.: Chocolate meio amargo 50%"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Marca</label>
              <input
                type="text"
                value={form.marca}
                onChange={(e) => setForm({ ...form, marca: e.target.value })}
                placeholder="Ex.: Callebaut"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Categoria <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={form.categoria}
                  onChange={(e) => setForm({ ...form, categoria: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600"
                >
                  {INGREDIENT_CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.emoji} {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Fornecedor
                </label>
                <select
                  value={form.fornecedorId}
                  onChange={(e) => {
                    if (e.target.value === '__add__') {
                      setFornecedorModalOpen(true)
                    } else {
                      setForm({ ...form, fornecedorId: e.target.value })
                    }
                  }}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600"
                >
                  <option value="">Sem fornecedor</option>
                  {activeFornecedores.map((f) => (
                    <option key={f.id} value={f.id}>{f.nome}</option>
                  ))}
                  <option value="__add__">＋ Adicionar fornecedor</option>
                </select>
              </div>
            </div>
          </div>

          {/* Card 2: Compra */}
          <div className="bg-white rounded-2xl border border-stone-200/80 p-4 sm:p-5 space-y-3.5">
            <div>
              <h3 className="text-xs font-bold text-stone-900">Compra</h3>
              <p className="text-[11px] text-stone-500">Base do custo unitário.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="flex items-center gap-1 text-xs font-semibold text-stone-700 mb-1">
                  <span>
                    Quantidade <span className="text-red-500">*</span>
                  </span>
                  <HelpCircle className="w-3.5 h-3.5 text-stone-400" />
                </label>
                <input
                  type="number"
                  min="0.0001"
                  step="any"
                  required
                  value={form.quantidade}
                  onChange={(e) => setForm({ ...form, quantidade: e.target.value })}
                  placeholder="Ex.: 1"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600"
                />
              </div>

              <div>
                <label className="flex items-center gap-1 text-xs font-semibold text-stone-700 mb-1">
                  <span>
                    Unidade de compra <span className="text-red-500">*</span>
                  </span>
                  <HelpCircle className="w-3.5 h-3.5 text-stone-400" />
                </label>
                <select
                  required
                  value={form.unidade}
                  onChange={(e) => setForm({ ...form, unidade: e.target.value as UnitSymbol })}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600"
                >
                  <option value="">Selecione</option>
                  {PURCHASE_UNITS.map((u) => (
                    <option key={u.value} value={u.value}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="flex items-center gap-1 text-xs font-semibold text-stone-700 mb-1">
                  <span>
                    Valor de compra <span className="text-red-500">*</span>
                  </span>
                  <HelpCircle className="w-3.5 h-3.5 text-stone-400" />
                </label>
                <div className="flex items-center bg-white border border-stone-200 rounded-xl px-3 py-2.5 focus-within:border-brand-600">
                  <span className="text-xs font-semibold text-stone-400 mr-1.5">R$</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.valorCompra}
                    onChange={(e) => setForm({ ...form, valorCompra: e.target.value })}
                    placeholder="Ex.: 48,90"
                    className="w-full text-sm text-stone-900 bg-transparent focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">Custo unitário</label>
              <p className="text-[11px] text-stone-500 mb-1.5">
                Calculado automaticamente: valor de compra ÷ quantidade de compra.
              </p>
              <input
                type="text"
                disabled
                value={
                  unitCostPreview !== null
                    ? `${formatBRL(unitCostPreview)}${form.unidade ? ` / ${form.unidade}` : ''}`
                    : '-'
                }
                className="w-full px-3.5 py-2.5 text-sm bg-stone-100 border border-stone-200 rounded-xl text-stone-700 font-bold"
              />
            </div>
          </div>

          {/* Card 3: Observações e imagem */}
          <div className="bg-white rounded-2xl border border-stone-200/80 p-4 sm:p-5 space-y-3.5">
            <h3 className="text-xs font-bold text-stone-900">Observações e imagem</h3>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Observações
              </label>
              <textarea
                rows={2}
                value={form.observacoes}
                onChange={(e) => setForm({ ...form, observacoes: e.target.value })}
                placeholder="Informações adicionais sobre o ingrediente"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600"
              />
            </div>

            <ImageDropzone
              value={form.imagemUrl}
              onChange={(url) => setForm({ ...form, imagemUrl: url })}
            />
          </div>
        </form>
      </ModalShell>

      <FornecedorModal
        open={fornecedorModalOpen}
        onClose={() => setFornecedorModalOpen(false)}
        onSaved={(novoFornecedor) => {
          onChangeFornecedores([novoFornecedor, ...fornecedores])
          setForm((prev) => ({ ...prev, fornecedorId: novoFornecedor.id }))
          setFornecedorModalOpen(false)
        }}
      />
    </div>
  )
}
