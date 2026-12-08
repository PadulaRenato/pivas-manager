import React, { useState } from 'react'
import { Ingrediente, UnitSymbol } from '../types'
import { ModalShell } from './SharedModalParts'
import { saveIngrediente } from '../services/atelierService'
import { INGREDIENT_CATEGORIES, PURCHASE_UNITS, calculateUnitCost, formatBRL } from '../utils/pricing'

interface IngredienteModalProps {
  open: boolean
  fornecedores?: { id: string; nome: string }[]
  onClose: () => void
  onSaved: (ingrediente: Ingrediente) => void
}

interface Form {
  nome: string
  marca: string
  categoria: string
  fornecedorId: string
  quantidade: string
  unidade: UnitSymbol | ''
  valorCompra: string
}

const EMPTY: Form = { nome: '', marca: '', categoria: 'Sem categoria', fornecedorId: '', quantidade: '', unidade: '', valorCompra: '' }

export const IngredienteModal: React.FC<IngredienteModalProps> = ({ open, fornecedores = [], onClose, onSaved }) => {
  const [form, setForm] = useState<Form>(EMPTY)
  const [saving, setSaving] = useState(false)

  const unitCost = form.quantidade && form.valorCompra
    ? calculateUnitCost(Number(form.valorCompra), Number(form.quantidade))
    : null

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.nome.trim() || !form.unidade || Number(form.quantidade) <= 0) return
    setSaving(true)
    try {
      const saved = await saveIngrediente({
        nome: form.nome, marca: form.marca, categoria: form.categoria,
        fornecedorId: form.fornecedorId,
        quantidade: Number(form.quantidade),
        unidade: form.unidade as UnitSymbol,
        valorCompra: Number(form.valorCompra) || 0,
        custoUnitario: unitCost ?? 0,
        observacoes: '', imagemUrl: '', revisar: false,
      })
      onSaved(saved)
      setForm(EMPTY)
    } finally {
      setSaving(false)
    }
  }

  const f = (field: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }))

  return (
    <ModalShell
      open={open}
      title="Novo Ingrediente"
      onClose={onClose}
      maxWidthClass="max-w-xl"
      footer={
        <>
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-bold text-stone-700">
            Cancelar
          </button>
          <button type="submit" form="ingrediente-quick-form" disabled={saving} className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-xs">
            {saving ? 'Salvando...' : 'Salvar'}
          </button>
        </>
      }
    >
      <form id="ingrediente-quick-form" onSubmit={handleSave} className="space-y-4">
        <div className="bg-white rounded-2xl border border-stone-200/80 p-4 sm:p-5 space-y-3.5">
          <h3 className="text-xs font-bold text-stone-900">Identificação</h3>
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Nome <span className="text-red-500">*</span></label>
            <input type="text" required value={form.nome} onChange={f('nome')} placeholder="Ex.: Chocolate meio amargo 50%"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Marca</label>
              <input type="text" value={form.marca} onChange={f('marca')} placeholder="Ex.: Callebaut"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Categoria</label>
              <select required value={form.categoria} onChange={f('categoria')}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600">
                {INGREDIENT_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.emoji} {c.label}</option>)}
              </select>
            </div>
          </div>
          {fornecedores.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Fornecedor</label>
              <select value={form.fornecedorId} onChange={f('fornecedorId')}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600">
                <option value="">Sem fornecedor</option>
                {fornecedores.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
              </select>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-stone-200/80 p-4 sm:p-5 space-y-3.5">
          <h3 className="text-xs font-bold text-stone-900">Compra</h3>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Quantidade <span className="text-red-500">*</span></label>
              <input type="number" required min="0.0001" step="any" value={form.quantidade} onChange={f('quantidade')} placeholder="Ex.: 1"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Unidade <span className="text-red-500">*</span></label>
              <select required value={form.unidade} onChange={f('unidade')}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600">
                <option value="">Selecione</option>
                {PURCHASE_UNITS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Valor (R$)</label>
              <input type="number" min="0" step="0.01" value={form.valorCompra} onChange={f('valorCompra')} placeholder="0,00"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600" />
            </div>
          </div>
          {unitCost !== null && (
            <p className="text-xs text-stone-500">
              Custo unitário: <span className="font-bold text-brand-700">{formatBRL(unitCost)} / {form.unidade}</span>
            </p>
          )}
        </div>
      </form>
    </ModalShell>
  )
}
