import React, { useState, useEffect, useMemo, useRef } from 'react'
import { Plus, Search, Pencil, Trash2, X } from 'lucide-react'
import { Ingrediente, Embalagem, Receita, UnitSymbol } from '../types'
import { ModalShell, EmptyStateCard, ViewModeToggle } from '../components/SharedModalParts'
import { saveReceita, removeReceita } from '../services/atelierService'
import { IngredienteModal } from '../components/IngredienteModal'
import { formatBRL, calculateRecipePricing } from '../utils/pricing'

export interface ReceitasPageProps {
  tipo: 'final' | 'base'
  receitas: Receita[]
  ingredientes: Ingrediente[]
  embalagens: Embalagem[]
  custoHora: number
  openCreateTrigger?: number
  onChangeReceitas: (next: Receita[]) => void
  onChangeIngredientes: (next: Ingrediente[]) => void
}

interface IngItem {
  id: string
  tipo: 'ingrediente' | 'receita_base'
  referenciaId: string
  nome: string
  quantidade: number
  unidade: UnitSymbol
}

interface EmbItem {
  embalagemId: string
  nome: string
  quantidade: number
}

const WEIGHT_UNITS: { value: UnitSymbol; label: string }[] = [
  { value: 'mg', label: 'mg — Miligrama' },
  { value: 'g', label: 'g — Grama' },
  { value: 'kg', label: 'kg — Quilograma' },
]

function genId() {
  return typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}`
}

export const ReceitasPage: React.FC<ReceitasPageProps> = ({
  tipo, receitas, ingredientes, embalagens, custoHora,
  openCreateTrigger, onChangeReceitas, onChangeIngredientes,
}) => {
  const title = tipo === 'base' ? 'Receitas Base' : 'Receitas'
  const receitasFiltradas = useMemo(() => receitas.filter((r) => r.tipo === tipo), [receitas, tipo])
  const receitasBase = useMemo(() => receitas.filter((r) => r.tipo === 'base'), [receitas])

  const [search, setSearch] = useState('')
  const [viewMode, setViewMode] = useState<'lista' | 'cards'>('lista')
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  const [nome, setNome] = useState('')
  const [rendimentoPeso, setRendimentoPeso] = useState('')
  const [unidadePeso, setUnidadePeso] = useState<UnitSymbol>('g')
  const [rendimentoUnidade, setRendimentoUnidade] = useState('')
  const [tempoPreparo, setTempoPreparo] = useState('')
  const [ingItems, setIngItems] = useState<IngItem[]>([])
  const [embItems, setEmbItems] = useState<EmbItem[]>([])

  const [ingSearch, setIngSearch] = useState('')
  const [baseSearch, setBaseSearch] = useState('')
  const [embSearch, setEmbSearch] = useState('')
  const [showIngPicker, setShowIngPicker] = useState(false)
  const [showBasePicker, setShowBasePicker] = useState(false)
  const [showEmbPicker, setShowEmbPicker] = useState(false)
  const [showNewIng, setShowNewIng] = useState(false)
  const ingPickerRef = useRef<HTMLDivElement>(null)
  const basePickerRef = useRef<HTMLDivElement>(null)
  const [embPickerId, setEmbPickerId] = useState('')
  const [embPickerQty, setEmbPickerQty] = useState('1')

  useEffect(() => {
    if (openCreateTrigger && openCreateTrigger > 0) openNew()
  }, [openCreateTrigger])

  const pricing = useMemo(() => calculateRecipePricing({
    tipo,
    tempoPreparoMin: Number(tempoPreparo) || 0,
    rendimentoUnidade: Number(rendimentoUnidade) || 1,
    margemLucro: 0, taxaCartao: 0, taxaApp: 0,
    itemsIngredientes: ingItems,
    itemsEmbalagens: embItems.map((e) => ({ id: genId(), embalagemId: e.embalagemId, nome: e.nome, quantidade: e.quantidade })),
    allIngredientes: ingredientes,
    allEmbalagens: embalagens,
    allReceitasBase: receitasBase,
    custoHora,
  }), [ingItems, embItems, ingredientes, embalagens, receitasBase, custoHora, tipo, tempoPreparo, rendimentoUnidade])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return receitasFiltradas.filter((r) => !term || r.nome.toLowerCase().includes(term))
  }, [receitasFiltradas, search])

  function openNew() {
    setEditingId(null); setNome(''); setRendimentoPeso(''); setUnidadePeso('g')
    setRendimentoUnidade(''); setTempoPreparo(''); setIngItems([]); setEmbItems([])
    setModalOpen(true)
  }

  function openEdit(r: Receita) {
    setEditingId(r.id); setNome(r.nome)
    setRendimentoPeso(String(r.rendimentoPeso)); setUnidadePeso(r.unidadePeso)
    setRendimentoUnidade(String(r.rendimentoUnidade)); setTempoPreparo(String(r.tempoPreparoMin))
    setIngItems(r.ingredientes.map((i) => ({ id: i.id, tipo: i.tipo, referenciaId: i.referenciaId, nome: i.nome, quantidade: i.quantidade, unidade: i.unidade })))
    setEmbItems(r.embalagens.map((e) => ({ embalagemId: e.embalagemId, nome: e.nome, quantidade: e.quantidade })))
    setModalOpen(true)
  }

  async function handleSave(ev: React.FormEvent) {
    ev.preventDefault()
    if (!nome.trim()) return
    setSaving(true)
    try {
      const saved = await saveReceita({
        id: editingId || undefined,
        tipo, nome: nome.trim(),
        rendimentoPeso: Number(rendimentoPeso) || 0,
        unidadePeso, rendimentoUnidade: Number(rendimentoUnidade) || 1,
        tempoPreparoMin: Number(tempoPreparo) || 0,
        descricao: '', modoPreparo: '',
        ingredientes: ingItems,
        embalagens: embItems.map((e) => ({ id: genId(), embalagemId: e.embalagemId, nome: e.nome, quantidade: e.quantidade })),
        margemLucro: 0, taxaCartao: 0, taxaApp: 0,
        imagemUrl: '', favorita: false, ativa: true,
        ...pricing,
      })
      onChangeReceitas(editingId ? receitas.map((r) => r.id === saved.id ? saved : r) : [saved, ...receitas])
      setModalOpen(false)
    } finally { setSaving(false) }
  }

  async function handleDelete(id: string) {
    onChangeReceitas(receitas.filter((r) => r.id !== id))
    await removeReceita(id)
  }

  function addIngrediente(ing: Ingrediente) {
    if (ingItems.some((i) => i.referenciaId === ing.id && i.tipo === 'ingrediente')) { setShowIngPicker(false); return }
    setIngItems((p) => [...p, { id: genId(), tipo: 'ingrediente', referenciaId: ing.id, nome: ing.nome, quantidade: 0, unidade: ing.unidade }])
    setShowIngPicker(false); setIngSearch('')
  }

  function addReceitaBase(r: Receita) {
    if (ingItems.some((i) => i.referenciaId === r.id && i.tipo === 'receita_base')) { setShowBasePicker(false); return }
    setIngItems((p) => [...p, { id: genId(), tipo: 'receita_base', referenciaId: r.id, nome: r.nome, quantidade: 0, unidade: r.unidadePeso }])
    setShowBasePicker(false); setBaseSearch('')
  }

  function updateIngItem(idx: number, patch: Partial<IngItem>) {
    setIngItems((p) => p.map((item, i) => i === idx ? { ...item, ...patch } : item))
  }

  function addEmbalagem() {
    const emb = embalagens.find((e) => e.id === embPickerId)
    if (!emb) return
    setEmbItems((p) => [...p, { embalagemId: emb.id, nome: emb.nome, quantidade: Number(embPickerQty) || 1 }])
    setEmbPickerId(''); setEmbPickerQty('1'); setShowEmbPicker(false); setEmbSearch('')
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900 tracking-tight">{title}</h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
            {tipo === 'base' ? 'Receitas reutilizáveis como base para outras preparações.' : 'Receitas finais com precificação completa.'}
          </p>
        </div>
        <button type="button" onClick={openNew}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs sm:text-sm font-bold shadow-xs transition-colors">
          <Plus className="w-4 h-4" /><span>Nova {tipo === 'base' ? 'Receita Base' : 'Receita'}</span>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder={`Buscar ${title.toLowerCase()}...`}
            className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-sm bg-white border border-stone-200 rounded-xl text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-brand-600" />
        </div>
        <ViewModeToggle mode={viewMode} onChange={setViewMode} />
      </div>

      {filtered.length === 0 ? (
        <EmptyStateCard
          icon={tipo === 'base' ? <span className="text-xl">🧪</span> : <span className="text-xl">🍫</span>}
          title={`Nenhuma ${title.toLowerCase()} cadastrada`}
          description={`Cadastre a primeira ${tipo === 'base' ? 'receita base' : 'receita'} para começar a calcular custos.`}
          ctaLabel={`Nova ${tipo === 'base' ? 'Receita Base' : 'Receita'}`}
          onCta={openNew}
        />
      ) : viewMode === 'lista' ? (
        <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-stone-100 bg-[#FAFAFA] text-[11px] font-bold uppercase tracking-wider text-stone-400">
                  <th className="py-3 px-4">Nome</th>
                  <th className="py-3 px-3">Rendimento</th>
                  <th className="py-3 px-3">Ingredientes</th>
                  <th className="py-3 px-3">Custo Total</th>
                  <th className="py-3 pl-3 pr-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-stone-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <button type="button" onClick={() => openEdit(r)} className="font-bold text-stone-900 hover:text-brand-700 text-left">{r.nome}</button>
                    </td>
                    <td className="py-3 px-3 text-stone-600">{r.rendimentoPeso > 0 ? `${r.rendimentoPeso}${r.unidadePeso}` : '-'}{r.rendimentoUnidade > 0 ? ` / ${r.rendimentoUnidade}un` : ''}</td>
                    <td className="py-3 px-3 text-stone-600">{r.ingredientes.length}</td>
                    <td className="py-3 px-3 font-bold text-stone-900">{formatBRL(r.custoTotal)}</td>
                    <td className="py-3 pl-3 pr-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => openEdit(r)} className="p-1.5 rounded-lg text-stone-400 hover:text-brand-700 hover:bg-brand-50"><Pencil className="w-4 h-4" /></button>
                        <button type="button" onClick={() => handleDelete(r.id)} className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50"><Trash2 className="w-4 h-4" /></button>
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
          {filtered.map((r) => (
            <div key={r.id} className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs hover:shadow-md transition-all flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-stone-900">{r.nome}</h3>
                  <p className="text-[11px] text-stone-500 mt-0.5">{r.ingredientes.length} ingrediente(s)</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button type="button" onClick={() => openEdit(r)} className="p-1.5 rounded-lg text-stone-400 hover:text-brand-700 hover:bg-brand-50"><Pencil className="w-4 h-4" /></button>
                  <button type="button" onClick={() => handleDelete(r.id)} className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-stone-50 border border-stone-100 text-xs">
                <div><span className="text-stone-400 block text-[10px] font-semibold">Rendimento</span><span className="font-bold text-stone-800">{r.rendimentoPeso > 0 ? `${r.rendimentoPeso}${r.unidadePeso}` : '-'}</span></div>
                <div><span className="text-stone-400 block text-[10px] font-semibold">Custo Total</span><span className="font-extrabold text-brand-700">{formatBRL(r.custoTotal)}</span></div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ModalShell open={modalOpen} title={editingId ? `Editar ${tipo === 'base' ? 'Receita Base' : 'Receita'}` : `Nova ${tipo === 'base' ? 'Receita Base' : 'Receita'}`}
        onClose={() => setModalOpen(false)} maxWidthClass="max-w-2xl"
        footer={<>
          <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-bold text-stone-700">Cancelar</button>
          <button type="submit" form="receita-form" disabled={saving} className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-xs">{saving ? 'Salvando...' : `Salvar ${tipo === 'base' ? 'Receita Base' : 'Receita'}`}</button>
        </>}>
        <form id="receita-form" onSubmit={handleSave} className="space-y-4">

          {/* Identificação */}
          <div className="bg-white rounded-2xl border border-stone-200/80 p-4 sm:p-5 space-y-3.5">
            <h3 className="text-xs font-bold text-stone-900">Identificação</h3>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Nome <span className="text-red-500">*</span></label>
              <input type="text" required value={nome} onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: Brigadeiro Gourmet Tradicional"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Rendimento em Peso</label>
                <input type="number" min="0" step="0.001" value={rendimentoPeso} onChange={(e) => setRendimentoPeso(e.target.value)}
                  placeholder="0,000"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Unidade de Peso</label>
                <select value={unidadePeso} onChange={(e) => setUnidadePeso(e.target.value as UnitSymbol)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600">
                  {WEIGHT_UNITS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Rendimento em Unidade</label>
                <input type="number" min="0" step="1" value={rendimentoUnidade} onChange={(e) => setRendimentoUnidade(e.target.value)}
                  placeholder="Ex.: 50 unidades"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Tempo de Preparo</label>
                <input type="number" min="0" step="1" value={tempoPreparo} onChange={(e) => setTempoPreparo(e.target.value)}
                  placeholder="Ex.: 30 (minutos)"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600" />
              </div>
            </div>
          </div>

          {/* Ingredientes */}
          <div className="bg-white rounded-2xl border border-stone-200/80 p-4 sm:p-5 space-y-3">
            <h3 className="text-xs font-bold text-stone-900">Ingredientes</h3>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => { setShowIngPicker(true); setShowBasePicker(false); setShowNewIng(false) }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-bold border border-brand-200">
                <Plus className="w-3.5 h-3.5" /> Adicionar Ingrediente
              </button>
              <button type="button" onClick={() => { setShowBasePicker(true); setShowIngPicker(false); setShowNewIng(false) }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-bold border border-amber-200">
                <Plus className="w-3.5 h-3.5" /> Adicionar Receita Base
              </button>
              <button type="button" onClick={() => { setShowNewIng(true); setShowIngPicker(false); setShowBasePicker(false) }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold border border-stone-200">
                <Plus className="w-3.5 h-3.5" /> Novo Ingrediente
              </button>
            </div>

            {showIngPicker && (
              <div ref={ingPickerRef} className="rounded-xl border border-brand-200 bg-brand-50 p-3 space-y-2">
                <input type="text" value={ingSearch} onChange={(e) => setIngSearch(e.target.value)} placeholder="Buscar ingrediente..."
                  className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg focus:outline-none focus:border-brand-600 bg-white" autoFocus
                  ref={(el) => { if (el) { el.focus(); ingPickerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) } }} />
                <div className="max-h-40 overflow-y-auto space-y-1">
                  {ingredientes.filter((i) => !ingSearch || i.nome.toLowerCase().includes(ingSearch.toLowerCase())).map((i) => (
                    <button key={i.id} type="button" onClick={() => addIngrediente(i)}
                      className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-stone-700 hover:bg-brand-100 hover:text-brand-700">
                      {i.nome} <span className="text-stone-400">— {i.unidade}</span>
                    </button>
                  ))}
                  {ingredientes.filter((i) => !ingSearch || i.nome.toLowerCase().includes(ingSearch.toLowerCase())).length === 0 && (
                    <p className="text-xs text-stone-400 px-3 py-2">Nenhum ingrediente encontrado.</p>
                  )}
                </div>
              </div>
            )}

            {showBasePicker && (
              <div ref={basePickerRef} className="rounded-xl border border-amber-200 bg-amber-50 p-3 space-y-2">
                <input type="text" value={baseSearch} onChange={(e) => setBaseSearch(e.target.value)} placeholder="Buscar receita base..."
                  className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg focus:outline-none focus:border-brand-600 bg-white" autoFocus
                  ref={(el) => { if (el) { el.focus(); basePickerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) } }} />
                <div className="max-h-40 overflow-y-auto space-y-1">
                  {receitasBase.filter((r) => !baseSearch || r.nome.toLowerCase().includes(baseSearch.toLowerCase())).map((r) => (
                    <button key={r.id} type="button" onClick={() => addReceitaBase(r)}
                      className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-stone-700 hover:bg-amber-100 hover:text-amber-700">
                      {r.nome}
                    </button>
                  ))}
                  {receitasBase.filter((r) => !baseSearch || r.nome.toLowerCase().includes(baseSearch.toLowerCase())).length === 0 && (
                    <p className="text-xs text-stone-400 px-3 py-2">Nenhuma receita base encontrada.</p>
                  )}
                </div>
              </div>
            )}



            {ingItems.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-stone-200">
                <table className="w-full text-xs">
                  <thead><tr className="bg-stone-50 border-b border-stone-200 text-[10px] uppercase tracking-wider text-stone-400">
                    <th className="px-3 py-2 text-left">Item</th>
                    <th className="px-3 py-2 text-left">Quantidade</th>
                    <th className="px-3 py-2 text-left">Unidade</th>
                    <th className="px-3 py-2"></th>
                  </tr></thead>
                  <tbody className="divide-y divide-stone-100">
                    {ingItems.map((item, idx) => (
                      <tr key={item.id}>
                        <td className="px-3 py-2 font-medium text-stone-800">
                          {item.nome}
                          {item.tipo === 'receita_base' && <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 font-bold">base</span>}
                        </td>
                        <td className="px-3 py-2">
                          <input type="number" min="0" step="0.001" value={item.quantidade || ''} onChange={(e) => updateIngItem(idx, { quantidade: Number(e.target.value) || 0 })}
                            placeholder="0,000" className="w-24 px-2 py-1 border border-stone-200 rounded-lg text-xs focus:outline-none focus:border-brand-600" />
                        </td>
                        <td className="px-3 py-2 text-stone-500">{item.unidade}</td>
                        <td className="px-3 py-2 text-right">
                          <button type="button" onClick={() => setIngItems((p) => p.filter((_, i) => i !== idx))} className="p-1 text-stone-400 hover:text-red-600"><X className="w-3.5 h-3.5" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Embalagens */}
          <div className="bg-white rounded-2xl border border-stone-200/80 p-4 sm:p-5 space-y-3">
            <h3 className="text-xs font-bold text-stone-900">Embalagens <span className="text-stone-400 font-normal">(Opcional)</span></h3>
            <button type="button" onClick={() => setShowEmbPicker(!showEmbPicker)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold border border-stone-200">
              <Plus className="w-3.5 h-3.5" /> Adicionar Embalagem
            </button>

            {showEmbPicker && (
              <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 space-y-2">
                <input type="text" value={embSearch} onChange={(e) => setEmbSearch(e.target.value)} placeholder="Buscar embalagem..."
                  className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg focus:outline-none focus:border-brand-600" />
                <div className="grid grid-cols-[1fr_80px_auto] gap-2 items-end">
                  <select value={embPickerId} onChange={(e) => setEmbPickerId(e.target.value)}
                    className="px-3 py-2 text-xs border border-stone-200 rounded-lg focus:outline-none focus:border-brand-600">
                    <option value="">Selecione uma embalagem</option>
                    {embalagens.filter((e) => !embSearch || e.nome.toLowerCase().includes(embSearch.toLowerCase())).map((e) => (
                      <option key={e.id} value={e.id}>{e.nome}</option>
                    ))}
                  </select>
                  <input type="number" min="1" step="1" value={embPickerQty} onChange={(e) => setEmbPickerQty(e.target.value)} placeholder="1"
                    className="px-3 py-2 text-xs border border-stone-200 rounded-lg focus:outline-none focus:border-brand-600" />
                  <button type="button" onClick={addEmbalagem} disabled={!embPickerId}
                    className="px-3 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white text-xs font-bold">Adicionar</button>
                </div>
              </div>
            )}

            {embItems.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-stone-200">
                <table className="w-full text-xs">
                  <thead><tr className="bg-stone-50 border-b border-stone-200 text-[10px] uppercase tracking-wider text-stone-400">
                    <th className="px-3 py-2 text-left">Embalagem</th>
                    <th className="px-3 py-2 text-left">Quantidade</th>
                    <th className="px-3 py-2"></th>
                  </tr></thead>
                  <tbody className="divide-y divide-stone-100">
                    {embItems.map((item, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2 font-medium text-stone-800">{item.nome}</td>
                        <td className="px-3 py-2 text-stone-600">{item.quantidade}</td>
                        <td className="px-3 py-2 text-right">
                          <button type="button" onClick={() => setEmbItems((p) => p.filter((_, i) => i !== idx))} className="p-1 text-stone-400 hover:text-red-600"><X className="w-3.5 h-3.5" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Custo calculado */}
          <div className="bg-brand-50 rounded-2xl border border-brand-100 p-4 flex items-center justify-between">
            <span className="text-xs font-bold text-brand-700">Custo Total Calculado</span>
            <span className="text-lg font-black text-brand-800">{formatBRL(pricing.custoTotal)}</span>
          </div>

        </form>
      </ModalShell>

      <IngredienteModal
        open={showNewIng}
        onClose={() => setShowNewIng(false)}
        onSaved={(saved) => {
          onChangeIngredientes([saved, ...ingredientes])
          setIngItems((p) => [...p, { id: genId(), tipo: 'ingrediente', referenciaId: saved.id, nome: saved.nome, quantidade: 0, unidade: saved.unidade }])
          setShowNewIng(false)
        }}
      />
    </div>
  )
}
