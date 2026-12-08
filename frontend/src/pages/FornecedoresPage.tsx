import React, { useState, useEffect, useMemo } from 'react'
import { Plus, Search, Users, Pencil, Archive, RotateCcw, Trash2 } from 'lucide-react'
import { Embalagem, Fornecedor, Ingrediente } from '../types'
import { EmptyStateCard, ModalShell } from '../components/SharedModalParts'
import { removeFornecedor, saveFornecedor } from '../services/atelierService'

interface FornecedoresPageProps {
  fornecedores: Fornecedor[]
  ingredientes: Ingrediente[]
  embalagens: Embalagem[]
  globalSearch: string
  openCreateTrigger?: number
  onChangeFornecedores: (next: Fornecedor[]) => void
}

interface FornecedorForm {
  id?: string
  nome: string
  contato: string
  telefone: string
  email: string
  endereco: string
  observacoes: string
  ativo: boolean
}

const EMPTY_FORM: FornecedorForm = {
  nome: '',
  contato: '',
  telefone: '',
  email: '',
  endereco: '',
  observacoes: '',
  ativo: true,
}

export const FornecedoresPage: React.FC<FornecedoresPageProps> = ({
  fornecedores,
  ingredientes,
  embalagens,
  globalSearch,
  openCreateTrigger,
  onChangeFornecedores,
}) => {
  const [tab, setTab] = useState<'ativos' | 'desativados'>('ativos')
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<FornecedorForm>(EMPTY_FORM)

  useEffect(() => {
    if (openCreateTrigger && openCreateTrigger > 0) {
      setForm(EMPTY_FORM)
      setModalOpen(true)
    }
  }, [openCreateTrigger])

  const effectiveSearch = (search || globalSearch).trim().toLowerCase()

  const itemCountBySupplier = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const ing of ingredientes) {
      if (ing.fornecedorId) counts[ing.fornecedorId] = (counts[ing.fornecedorId] || 0) + 1
    }
    for (const emb of embalagens) {
      if (emb.fornecedorId) counts[emb.fornecedorId] = (counts[emb.fornecedorId] || 0) + 1
    }
    return counts
  }, [ingredientes, embalagens])

  const filtered = useMemo(() => {
    return fornecedores.filter((f) => {
      const matchesTab = tab === 'ativos' ? f.ativo : !f.ativo
      const matchesSearch =
        !effectiveSearch ||
        f.nome.toLowerCase().includes(effectiveSearch) ||
        f.telefone.toLowerCase().includes(effectiveSearch) ||
        f.email.toLowerCase().includes(effectiveSearch) ||
        f.contato.toLowerCase().includes(effectiveSearch)
      return matchesTab && matchesSearch
    })
  }, [fornecedores, tab, effectiveSearch])

  const openEdit = (item: Fornecedor) => {
    setForm({
      id: item.id,
      nome: item.nome,
      contato: item.contato,
      telefone: item.telefone,
      email: item.email,
      endereco: item.endereco || '',
      observacoes: item.observacoes,
      ativo: item.ativo,
    })
    setModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.nome.trim()) return

    setSaving(true)
    try {
      const saved = await saveFornecedor({
        id: form.id,
        nome: form.nome,
        contato: form.contato,
        telefone: form.telefone,
        email: form.email,
        endereco: form.endereco,
        observacoes: form.observacoes,
        ativo: form.ativo,
      })

      if (form.id) {
        onChangeFornecedores(fornecedores.map((f) => (f.id === saved.id ? saved : f)))
      } else {
        onChangeFornecedores([saved, ...fornecedores])
      }
      setModalOpen(false)
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (item: Fornecedor) => {
    const updated = await saveFornecedor({ ...item, ativo: !item.ativo })
    onChangeFornecedores(fornecedores.map((f) => (f.id === updated.id ? updated : f)))
  }

  const handleDelete = async (id: string) => {
    onChangeFornecedores(fornecedores.filter((f) => f.id !== id))
    await removeFornecedor(id)
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900 tracking-tight">Fornecedores</h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
            Cadastro de fornecedores vinculados a ingredientes e embalagens.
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
          <span>Novo Fornecedor</span>
        </button>
      </div>

      {/* Tabs Ativos / Desativados */}
      <div className="inline-flex items-center rounded-xl bg-stone-200/70 p-1">
        <button
          type="button"
          onClick={() => setTab('ativos')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
            tab === 'ativos'
              ? 'bg-white text-stone-900 shadow-xs'
              : 'text-stone-500 hover:text-stone-800'
          }`}
        >
          Ativos
        </button>
        <button
          type="button"
          onClick={() => setTab('desativados')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
            tab === 'desativados'
              ? 'bg-white text-stone-900 shadow-xs'
              : 'text-stone-500 hover:text-stone-800'
          }`}
        >
          Desativados
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar fornecedor..."
          className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-sm bg-white border border-stone-200 rounded-xl text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-brand-600"
        />
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <EmptyStateCard
          icon={<Users className="w-5 h-5" />}
          title={
            tab === 'ativos' ? 'Nenhum fornecedor cadastrado' : 'Nenhum fornecedor desativado'
          }
          description="Cadastre fornecedores para vinculá-los aos seus ingredientes e embalagens."
          ctaLabel={tab === 'ativos' ? 'Novo Fornecedor' : undefined}
          onCta={
            tab === 'ativos'
              ? () => {
                  setForm(EMPTY_FORM)
                  setModalOpen(true)
                }
              : undefined
          }
        />
      ) : (
        <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-stone-100 bg-[#FAFAFA] text-[11px] font-bold uppercase tracking-wider text-stone-400">
                  <th className="py-3 pl-5 pr-3">Nome</th>
                  <th className="py-3 px-3">Telefone</th>
                  <th className="py-3 px-3">Email</th>
                  <th className="py-3 px-3">Quantidade de itens</th>
                  <th className="py-3 pl-3 pr-5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-stone-50/80 transition-colors">
                    <td className="py-3.5 pl-5 pr-3">
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="font-bold text-stone-900 hover:text-brand-700 text-left block"
                      >
                        {item.nome}
                      </button>
                      {item.contato && (
                        <span className="text-[11px] text-stone-400">{item.contato}</span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-stone-600">{item.telefone || '-'}</td>
                    <td className="py-3.5 px-3 text-stone-600">{item.email || '-'}</td>
                    <td className="py-3.5 px-3 font-semibold text-stone-800">
                      {itemCountBySupplier[item.id] || 0}
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          title="Editar"
                          className="p-1.5 rounded-lg text-stone-400 hover:text-brand-700 hover:bg-brand-50"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleActive(item)}
                          title={item.ativo ? 'Desativar' : 'Reativar'}
                          className="p-1.5 rounded-lg text-stone-400 hover:text-amber-700 hover:bg-amber-50"
                        >
                          {item.ativo ? (
                            <Archive className="w-4 h-4" />
                          ) : (
                            <RotateCcw className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          title="Excluir"
                          className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50"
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
      )}

      {/* Modal: Novo / Editar Fornecedor */}
      <ModalShell
        open={modalOpen}
        title={form.id ? 'Editar Fornecedor' : 'Novo Fornecedor'}
        onClose={() => setModalOpen(false)}
        maxWidthClass="max-w-xl"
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
              form="fornecedor-form"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-xs"
            >
              {saving ? 'Salvando...' : 'Salvar'}
            </button>
          </>
        }
      >
        <form id="fornecedor-form" onSubmit={handleSave} className="space-y-4">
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
                placeholder="Ex.: Distribuidora Doce Sabor"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Contato</label>
              <input
                type="text"
                value={form.contato}
                onChange={(e) => setForm({ ...form, contato: e.target.value })}
                placeholder="Ex.: Ana Paula"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200/80 p-4 sm:p-5 space-y-3.5">
            <h3 className="text-xs font-bold text-stone-900">Contato</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Telefone
                </label>
                <input
                  type="text"
                  value={form.telefone}
                  onChange={(e) => setForm({ ...form, telefone: e.target.value })}
                  placeholder="Ex.: (11) 98888-0000"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="Ex.: contato@fornecedor.com.br"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Endereço</label>
              <input
                type="text"
                value={form.endereco}
                onChange={(e) => setForm({ ...form, endereco: e.target.value })}
                placeholder="Ex.: Rua das Flores, 123 - São Paulo/SP"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200/80 p-4 sm:p-5 space-y-3">
            <h3 className="text-xs font-bold text-stone-900">Observações</h3>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Observações
              </label>
              <textarea
                rows={2}
                value={form.observacoes}
                onChange={(e) => setForm({ ...form, observacoes: e.target.value })}
                placeholder="Informações adicionais sobre o fornecedor"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600"
              />
            </div>
          </div>
        </form>
      </ModalShell>
    </div>
  )
}
