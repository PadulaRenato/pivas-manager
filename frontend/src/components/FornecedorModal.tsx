import React, { useState } from 'react'
import { Fornecedor } from '../types'
import { ModalShell } from './SharedModalParts'
import { saveFornecedor } from '../services/atelierService'

interface FornecedorModalProps {
  open: boolean
  onClose: () => void
  onSaved: (fornecedor: Fornecedor) => void
}

interface FornecedorForm {
  nome: string
  contato: string
  telefone: string
  email: string
  endereco: string
  observacoes: string
}

const EMPTY: FornecedorForm = { nome: '', contato: '', telefone: '', email: '', endereco: '', observacoes: '' }

export const FornecedorModal: React.FC<FornecedorModalProps> = ({ open, onClose, onSaved }) => {
  const [form, setForm] = useState<FornecedorForm>(EMPTY)
  const [saving, setSaving] = useState(false)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.nome.trim()) return
    setSaving(true)
    try {
      const saved = await saveFornecedor({ ...form, ativo: true })
      onSaved(saved)
      setForm(EMPTY)
    } finally {
      setSaving(false)
    }
  }

  const f = (field: keyof FornecedorForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }))

  return (
    <ModalShell
      open={open}
      title="Novo Fornecedor"
      onClose={onClose}
      maxWidthClass="max-w-xl"
      footer={
        <>
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-bold text-stone-700">
            Cancelar
          </button>
          <button type="submit" form="fornecedor-quick-form" disabled={saving} className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-xs">
            {saving ? 'Salvando...' : 'Salvar'}
          </button>
        </>
      }
    >
      <form id="fornecedor-quick-form" onSubmit={handleSave} className="space-y-4">
        <div className="bg-white rounded-2xl border border-stone-200/80 p-4 sm:p-5 space-y-3.5">
          <h3 className="text-xs font-bold text-stone-900">Identificação</h3>
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Nome <span className="text-red-500">*</span></label>
            <input type="text" required value={form.nome} onChange={f('nome')} placeholder="Ex.: Distribuidora Doce Sabor" className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Contato</label>
            <input type="text" value={form.contato} onChange={f('contato')} placeholder="Ex.: Ana Paula" className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200/80 p-4 sm:p-5 space-y-3.5">
          <h3 className="text-xs font-bold text-stone-900">Contato</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Telefone</label>
              <input type="text" value={form.telefone} onChange={f('telefone')} placeholder="Ex.: (11) 98888-0000" className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Email</label>
              <input type="email" value={form.email} onChange={f('email')} placeholder="Ex.: contato@fornecedor.com.br" className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Endereço</label>
            <input type="text" value={form.endereco} onChange={f('endereco')} placeholder="Ex.: Rua das Flores, 123 - São Paulo/SP" className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200/80 p-4 sm:p-5">
          <label className="block text-xs font-semibold text-stone-700 mb-1">Observações</label>
          <textarea rows={2} value={form.observacoes} onChange={f('observacoes')} placeholder="Informações adicionais" className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600" />
        </div>
      </form>
    </ModalShell>
  )
}
