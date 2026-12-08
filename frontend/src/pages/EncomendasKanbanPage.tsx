import React, { useEffect, useMemo, useState } from 'react'
import {
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  GripVertical,
  MessageSquareText,
  MoreHorizontal,
  Plus,
  Search,
  Trash2,
  Truck,
  X,
} from 'lucide-react'
import {
  fetchClientes,
  Cliente as ClienteDB,
  fetchEncomendas,
  saveEncomenda,
  removeEncomenda,
  readEncomendasLocal,
  Encomenda,
  EncomendaItem,
  EncomendaStatus,
  EncomendaTagColor,
} from '../services/atelierService'
import { fetchProdutos, ProdutoReceitaDB } from '../services/dbService'
const STATUSES: { id: EncomendaStatus; label: string }[] = [
  { id: 'pedidos', label: 'Pedidos' },
  { id: 'em_producao', label: 'Em produção' },
  { id: 'concluidos', label: 'Concluídos' },
  { id: 'entregues', label: 'Entregues' },
]
const EMPTY_ITEM: EncomendaItem = { produtoId: '', produto: '', quantidade: 1, valorUnitario: 0 }
const TAG_OPTIONS: { value: EncomendaTagColor; label: string; swatch: string; border: string }[] = [
  { value: 'green', label: 'Verde', swatch: 'bg-green-500', border: 'border-l-green-500' },
  { value: 'blue', label: 'Azul', swatch: 'bg-blue-500', border: 'border-l-blue-500' },
  { value: 'red', label: 'Vermelho', swatch: 'bg-red-500', border: 'border-l-red-500' },
  { value: 'yellow', label: 'Amarelo', swatch: 'bg-yellow-400', border: 'border-l-yellow-400' },
]

function escapeCsv(value: string): string {
  return `"${value.replace(/"/g, '""')}"`
}

function readEncomendas(): Encomenda[] {
  return readEncomendasLocal()
}

function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

function formatDate(value: string): string {
  if (!value) return ''
  return new Date(`${value}T12:00:00`).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export const EncomendasKanbanPage: React.FC = () => {
  const [encomendas, setEncomendas] = useState<Encomenda[]>(() => readEncomendas())
  const [clientes, setClientes] = useState<ClienteDB[]>([])
  const [produtos, setProdutos] = useState<ProdutoReceitaDB[]>([])
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [reportOrders, setReportOrders] = useState<Encomenda[] | null>(null)
  const [cliente, setCliente] = useState('')
  const [dataEntrega, setDataEntrega] = useState('')
  const [observacoes, setObservacoes] = useState('')
  const [tagColor, setTagColor] = useState<EncomendaTagColor>('')
  const [freteAtivo, setFreteAtivo] = useState(false)
  const [frete, setFrete] = useState('0')
  const [itens, setItens] = useState<EncomendaItem[]>([{ ...EMPTY_ITEM }])
  const [draggedId, setDraggedId] = useState<string | null>(null)

  useEffect(() => {
    void fetchEncomendas().then(setEncomendas)
    Promise.all([fetchClientes(), fetchProdutos()])
      .then(([clientesData, produtosData]) => {
        setClientes(clientesData)
        setProdutos(produtosData)
      })
      .catch(() => undefined)
  }, [])

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('pt-BR')
    if (!term) return encomendas
    return encomendas.filter((order) =>
      order.cliente.toLocaleLowerCase('pt-BR').includes(term) ||
      order.itens.some((item) => item.produto.toLocaleLowerCase('pt-BR').includes(term)) ||
      order.observacoes.toLocaleLowerCase('pt-BR').includes(term)
    )
  }, [encomendas, search])


  const updateItem = (index: number, patch: Partial<EncomendaItem>) => {
    setItens((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item))
  }

  const totalProdutos = itens.reduce((total, item) => total + item.quantidade * item.valorUnitario, 0)
  const valorFrete = freteAtivo ? Math.max(0, Number(frete) || 0) : 0
  const totalGeral = totalProdutos + valorFrete

  const resetForm = () => {
    setEditingId(null)
    setCliente('')
    setDataEntrega('')
    setObservacoes('')
    setTagColor('')
    setFreteAtivo(false)
    setFrete('0')
    setItens([{ ...EMPTY_ITEM }])
  }

  const openEdit = (order: Encomenda) => {
    setEditingId(order.id)
    setCliente(order.cliente)
    setDataEntrega(order.dataEntrega)
    setObservacoes(order.observacoes)
    setTagColor(order.tagColor || '')
    setFreteAtivo(order.frete > 0)
    setFrete(String(order.frete || 0))
    setItens(order.itens.map((item) => ({ ...item })))
    setModalOpen(true)
  }

  const saveOrder = (event: React.FormEvent) => {
    event.preventDefault()
    const orderItems = itens.filter((item) => item.produto.trim() && item.valorUnitario > 0 && item.quantidade > 0)
    if (!cliente.trim() || orderItems.length === 0) return

    const order: Encomenda = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `encomenda-${Date.now()}`,
      cliente: cliente.trim(),
      dataEntrega,
      observacoes: observacoes.trim(),
      frete: valorFrete,
      itens: orderItems,
      total: totalGeral,
      status: editingId ? encomendas.find((item) => item.id === editingId)?.status || 'pedidos' : 'pedidos',
      tagColor: tagColor || '',
      createdAt: editingId ? encomendas.find((item) => item.id === editingId)?.createdAt || new Date().toISOString() : new Date().toISOString(),
    }

    if (editingId) {
      const updated = encomendas.map((item) => item.id === editingId ? order : item)
      setEncomendas(updated)
      void saveEncomenda(order)
    } else {
      setEncomendas((prev) => [order, ...prev])
      void saveEncomenda(order)
    }
    resetForm()
    setModalOpen(false)
  }

  const openMonthReport = () => {
    setReportOrders(encomendas.filter((order) => order.status === 'entregues'))
  }

  const downloadReportAndClearDelivered = () => {
    if (!reportOrders) return

    const reportTotal = reportOrders.reduce((sum, order) => sum + order.total, 0)
    const rows = [
      ['Cliente', 'Produtos', 'Frete', 'Valor Total'],
      ...reportOrders.map((order) => [
        order.cliente,
        order.itens.map((item) => `${item.quantidade}x ${item.produto}`).join(' | '),
        order.frete.toFixed(2),
        order.total.toFixed(2),
      ]),
      ['TOTAL', '', '', reportTotal.toFixed(2)],
    ]
    const csv = `\uFEFF${rows.map((row) => row.map(escapeCsv).join(';')).join('\r\n')}`
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `relatorio-encomendas-entregues-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)

    const reportedIds = new Set(reportOrders.map((order) => order.id))
    const remaining = encomendas.filter((order) => !reportedIds.has(order.id))
    setEncomendas(remaining)
    reportOrders.forEach((order) => { void removeEncomenda(order.id) })
    setReportOrders(null)
  }

  const moveOrder = (id: string, status: EncomendaStatus) => {
    const updated = encomendas.map((order) => order.id === id ? { ...order, status } : order)
    setEncomendas(updated)
    const moved = updated.find((o) => o.id === id)
    if (moved) void saveEncomenda(moved)
    setDraggedId(null)
  }

  const deleteOrder = (id: string) => {
    setEncomendas((prev) => prev.filter((order) => order.id !== id))
    void removeEncomenda(id)
  }

  const handleDrop = (event: React.DragEvent, status: EncomendaStatus) => {
    event.preventDefault()
    const id = event.dataTransfer.getData('text/encomenda') || draggedId
    if (id) moveOrder(id, status)
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-black text-stone-900">Encomendas</h1>
          <p className="text-xs sm:text-sm text-stone-500">Acompanhe cada pedido da entrada até a entrega.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <label className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar encomendas..."
              className="w-full pl-9 pr-3 py-2.5 text-xs bg-white border border-stone-200 rounded-xl focus:outline-none focus:border-brand-600"
            />
          </label>
          <button
            type="button"
            onClick={openMonthReport}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-bold"
          >
            <Download className="w-4 h-4" /> Fechar mês
          </button>
          <button
            type="button"
            onClick={() => { resetForm(); setModalOpen(true) }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-sm"
          >
            <Plus className="w-4 h-4" /> Nova encomenda
          </button>
        </div>
      </header>

      <div className="flex gap-4 overflow-x-auto pb-3 snap-x">
        {STATUSES.map((status, statusIndex) => {
          const orders = filtered.filter((order) => order.status === status.id)
          return (
            <section
              key={status.id}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => handleDrop(event, status.id)}
              className={`w-[280px] min-w-[280px] max-h-[calc(100vh-210px)] flex flex-col rounded-xl border p-2.5 snap-start transition-colors ${draggedId ? 'border-brand-300 bg-brand-50/60' : 'border-stone-200 bg-stone-100/80'}`}
            >
              <div className="flex items-center justify-between px-1.5 py-1.5 mb-2">
                <div className="flex items-center gap-2 min-w-0">
                  <h2 className="text-sm font-bold text-stone-800 truncate">{status.label}</h2>
                  <span className="text-xs text-stone-500">{orders.length}</span>
                </div>
                <button type="button" title={`Opções de ${status.label}`} className="p-1 text-stone-500 hover:bg-stone-200 rounded-md">
                  <MoreHorizontal className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2 overflow-y-auto min-h-24 flex-1 pr-0.5">
                {orders.map((order) => (
                  <article
                    key={order.id}
                    draggable
                    onDragStart={(event) => {
                      setDraggedId(order.id)
                      event.dataTransfer.setData('text/encomenda', order.id)
                      event.dataTransfer.effectAllowed = 'move'
                    }}
                    onDragEnd={() => setDraggedId(null)}
                    className={`group rounded-lg border border-stone-200 border-l-4 ${TAG_OPTIONS.find((tag) => tag.value === order.tagColor)?.border || 'border-l-transparent'} bg-white p-3 shadow-sm hover:shadow-md cursor-grab active:cursor-grabbing ${draggedId === order.id ? 'opacity-50' : ''}`}
                  >
                    <div className="flex items-start gap-2">
                      <GripVertical className="w-3.5 h-3.5 mt-0.5 text-stone-300 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <h3 className="text-xs font-bold leading-snug break-words">
                          <button type="button" onClick={() => openEdit(order)} className="text-left text-stone-800 hover:text-brand-700 hover:underline cursor-pointer">
                            {order.cliente}
                          </button>
                        </h3>
                        <ul className="mt-1.5 space-y-0.5">
                          {order.itens.map((item, index) => (
                            <li key={`${order.id}-${index}`} className="text-xs text-stone-600 leading-snug break-words">
                              {item.quantidade}x {item.produto}
                            </li>
                          ))}
                        </ul>
                      </div>
                      {statusIndex >= 2 && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                    </div>

                    {(order.observacoes || order.frete > 0) && (
                      <div className="mt-2 flex items-center gap-2 text-[10px] text-stone-500">
                        {order.observacoes && <span title={order.observacoes}><MessageSquareText className="w-3 h-3" /></span>}
                        {order.frete > 0 && <span className="inline-flex items-center gap-1"><Truck className="w-3 h-3" /> Frete {formatBRL(order.frete)}</span>}
                      </div>
                    )}

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {order.dataEntrega && (
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-700 px-1.5 py-1 text-[10px] font-semibold text-white">
                            <CalendarDays className="w-3 h-3" /> {formatDate(order.dataEntrega)}
                          </span>
                        )}
                        <span className="rounded bg-stone-200 px-1.5 py-1 text-[10px] font-semibold text-stone-700">{formatBRL(order.total)}</span>
                      </div>
                      <div className="flex items-center opacity-100 sm:opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                        {statusIndex > 0 && (
                          <button type="button" onClick={() => moveOrder(order.id, STATUSES[statusIndex - 1].id)} aria-label="Voltar etapa" className="p-1 text-stone-400 hover:text-stone-800"><ChevronLeft className="w-4 h-4" /></button>
                        )}
                        {statusIndex < STATUSES.length - 1 && (
                          <button type="button" onClick={() => moveOrder(order.id, STATUSES[statusIndex + 1].id)} aria-label="Avançar etapa" className="p-1 text-stone-400 hover:text-brand-700"><ChevronRight className="w-4 h-4" /></button>
                        )}
                        <button type="button" onClick={() => deleteOrder(order.id)} aria-label="Excluir encomenda" className="p-1 text-stone-300 hover:text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                  </article>
                ))}

                {orders.length === 0 && (
                  <div className="min-h-20 flex items-center justify-center rounded-lg border border-dashed border-stone-300 text-[11px] text-stone-400">
                    {status.id === 'pedidos' ? 'Nenhuma encomenda ainda' : 'Arraste uma encomenda para cá'}
                  </div>
                )}
              </div>
              {status.id === 'pedidos' && (
                <button
                  type="button"
                  onClick={() => { resetForm(); setModalOpen(true) }}
                  className="mt-2 w-full flex items-center gap-1.5 rounded-lg px-2 py-2 text-left text-xs font-medium text-stone-600 hover:bg-white hover:shadow-sm"
                >
                  <Plus className="w-4 h-4" /> Adicionar encomenda
                </button>
              )}
            </section>
          )
        })}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-stone-200 overflow-hidden">
            <div className="h-14 px-5 border-b border-stone-200 flex items-center justify-between">
              <h2 className="text-base font-extrabold text-stone-900">{editingId ? 'Editar encomenda' : 'Nova encomenda'}</h2>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Fechar" className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100"><X className="w-5 h-5" /></button>
            </div>

            <form onSubmit={saveOrder}>
              <div className="px-5 py-4 space-y-4 max-h-[72vh] overflow-y-auto">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">Data de entrega</label>
                  <input type="date" value={dataEntrega} onChange={(event) => setDataEntrega(event.target.value)} className="w-full px-3.5 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:border-brand-600" />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">Cliente *</label>
                  <p className="text-[11px] text-stone-500 mb-2">Selecione um cliente cadastrado ou digite um nome livre.</p>
                  <input type="text" required list="clientes-encomenda" value={cliente} onChange={(event) => setCliente(event.target.value)} placeholder="Busque um cliente ou digite um nome" className="w-full px-3.5 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:border-brand-600" />
                  <datalist id="clientes-encomenda">{clientes.map((item) => <option key={item.id} value={item.nome} />)}</datalist>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold text-stone-700">Produtos</label>
                    <button type="button" onClick={() => setItens((current) => [...current, { ...EMPTY_ITEM }])} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-brand-700 bg-brand-50 hover:bg-brand-100 rounded-lg"><Plus className="w-3.5 h-3.5" /> Adicionar produto</button>
                  </div>
                  <div className="space-y-2">
                    {itens.map((item, index) => (
                      <div key={index} className="grid grid-cols-1 sm:grid-cols-[1fr_72px_106px_32px] gap-2 items-center rounded-xl border border-stone-200 bg-stone-50/60 p-2">
                        <input type="text" list="produtos-encomenda" value={item.produto} onChange={(event) => {
                          const name = event.target.value
                          const product = produtos.find((entry) => entry.nome.toLocaleLowerCase('pt-BR') === name.trim().toLocaleLowerCase('pt-BR'))
                          updateItem(index, { produto: name, produtoId: product?.id || '', quantidade: 1, valorUnitario: product?.preco_venda || 0 })
                        }} placeholder="Busque uma receita ou digite um produto" className="w-full px-3 py-2.5 text-xs border border-stone-200 rounded-xl bg-white focus:outline-none focus:border-brand-600" />
                        <input type="number" min="1" step="1" value={item.quantidade} onChange={(event) => updateItem(index, { quantidade: Math.max(1, Number(event.target.value) || 1) })} aria-label={`Quantidade do produto ${index + 1}`} className="w-full px-2 py-2.5 text-xs text-center border border-stone-200 rounded-xl bg-white focus:outline-none focus:border-brand-600" />
                        <div className="flex items-center border border-stone-200 rounded-xl px-2.5 py-2.5 bg-white"><span className="text-xs text-stone-400 mr-1">R$</span><input type="number" min="0" step="0.01" value={item.valorUnitario || ''} onChange={(event) => updateItem(index, { valorUnitario: Number(event.target.value) || 0 })} placeholder="0,00" aria-label={`Valor do produto ${index + 1}`} className="w-full text-xs bg-transparent focus:outline-none" /></div>
                        <button type="button" onClick={() => setItens((current) => current.length === 1 ? current : current.filter((_, itemIndex) => itemIndex !== index))} disabled={itens.length === 1} aria-label={`Remover produto ${index + 1}`} className="p-1.5 text-stone-400 hover:text-red-600 disabled:opacity-30"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    ))}
                  </div>
                  <datalist id="produtos-encomenda">{produtos.map((item) => <option key={item.id} value={item.nome} />)}</datalist>
                </div>

                <div className="space-y-3">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-stone-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={freteAtivo}
                      onChange={(event) => setFreteAtivo(event.target.checked)}
                      className="w-4 h-4 rounded border-stone-300 text-brand-600 focus:ring-brand-500"
                    />
                    Incluir frete
                  </label>
                  {freteAtivo && (
                    <div>
                      <label className="block text-xs font-bold text-stone-700 mb-1.5">Valor do frete (R$)</label>
                      <div className="flex items-center border border-stone-200 rounded-xl px-3 py-2.5">
                        <span className="text-xs text-stone-400 mr-2">R$</span>
                        <input type="number" min="0" step="0.01" value={frete} onChange={(event) => setFrete(event.target.value)} placeholder="0,00" aria-label="Frete" className="w-full text-sm bg-transparent focus:outline-none" />
                      </div>
                    </div>
                  )}
                  <div className="px-3.5 py-3 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between">
                    <span className="text-xs font-bold text-stone-600">Valor Total</span>
                    <span className="text-sm font-black text-stone-900">{formatBRL(totalGeral)}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">Observações</label>
                  <textarea rows={3} value={observacoes} onChange={(event) => setObservacoes(event.target.value)} placeholder="Detalhes, preferências ou instruções da encomenda..." className="w-full resize-y px-3.5 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:border-brand-600" />
                </div>

                <fieldset>
                  <legend className="block text-xs font-bold text-stone-700 mb-2">Tag colorida do cartão</legend>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => setTagColor('')} aria-label="Sem tag" aria-pressed={!tagColor} className={`px-3 py-2 rounded-lg border text-xs font-semibold ${!tagColor ? 'border-stone-500 bg-stone-100 text-stone-800' : 'border-stone-200 text-stone-500 hover:bg-stone-50'}`}>
                      Sem tag
                    </button>
                    {TAG_OPTIONS.map((tag) => (
                      <button key={tag.value} type="button" onClick={() => setTagColor(tag.value)} aria-label={tag.label} aria-pressed={tagColor === tag.value} className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-semibold ${tagColor === tag.value ? 'border-stone-500 bg-stone-50 text-stone-800' : 'border-stone-200 text-stone-600 hover:bg-stone-50'}`}>
                        <span className={`w-3 h-3 rounded-full ${tag.swatch}`} /> {tag.label}
                      </button>
                    ))}
                  </div>
                </fieldset>
              </div>

              <div className="h-16 px-5 flex items-center justify-end gap-2.5 border-t border-stone-200">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2.5 rounded-xl text-xs font-bold text-stone-600 hover:bg-stone-100">Cancelar</button>
                <button type="submit" className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-extrabold text-xs rounded-xl flex items-center gap-1.5"><Check className="w-4 h-4" /> {editingId ? 'Salvar alterações' : 'Salvar encomenda'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {reportOrders !== null && (
        <div className="fixed inset-0 z-[60] bg-stone-900/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <section role="dialog" aria-modal="true" aria-labelledby="month-report-title" className="bg-white w-full max-w-3xl max-h-[90vh] rounded-2xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col">
            <div className="h-14 px-5 border-b border-stone-200 flex items-center justify-between shrink-0">
              <div>
                <h2 id="month-report-title" className="text-base font-extrabold text-stone-900">Relatório de encomendas entregues</h2>
                <p className="text-[11px] text-stone-500">{reportOrders.length} encomenda(s) incluída(s)</p>
              </div>
              <button type="button" onClick={() => setReportOrders(null)} aria-label="Fechar relatório" className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100"><X className="w-5 h-5" /></button>
            </div>

            <div className="p-5 overflow-auto">
              {reportOrders.length === 0 ? (
                <p className="py-12 text-center text-sm text-stone-500">Não há encomendas na raia Entregues para incluir neste fechamento.</p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-stone-200">
                  <table className="w-full min-w-[560px] text-left">
                    <thead className="bg-stone-50 border-b border-stone-200">
                      <tr className="text-[10px] uppercase tracking-wide text-stone-500">
                        <th className="px-4 py-3">Cliente</th>
                        <th className="px-4 py-3">Produtos</th>
                        <th className="px-4 py-3 text-right">Valor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {reportOrders.map((order) => (
                        <tr key={order.id} className="text-xs text-stone-700 align-top">
                          <td className="px-4 py-3 font-bold text-stone-900">{order.cliente}</td>
                          <td className="px-4 py-3">{order.itens.map((item) => `${item.quantidade}x ${item.produto}`).join(', ')}</td>
                          <td className="px-4 py-3 text-right font-semibold">{formatBRL(order.total)}</td>
                        </tr>
                      ))}
                      <tr className="bg-stone-50 text-sm font-black text-stone-900">
                        <td className="px-4 py-3" colSpan={2}>Somatório</td>
                        <td className="px-4 py-3 text-right">{formatBRL(reportOrders.reduce((sum, order) => sum + order.total, 0))}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="px-5 py-4 border-t border-stone-200 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 shrink-0">
              <button type="button" onClick={() => setReportOrders(null)} className="px-4 py-2.5 rounded-xl text-xs font-bold text-stone-600 hover:bg-stone-100">Voltar ao quadro</button>
              <button type="button" onClick={downloadReportAndClearDelivered} disabled={reportOrders.length === 0} className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:bg-stone-300 disabled:cursor-not-allowed text-white text-xs font-bold">
                <Download className="w-4 h-4" /> Baixar relatório e limpar Entregues
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
