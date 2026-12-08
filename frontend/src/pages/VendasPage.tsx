import React, { useEffect, useMemo, useState } from 'react'
import { Check, Grid2X2, LayoutList, Plus, Search, Trash2, TrendingUp, X } from 'lucide-react'
import { fetchClientes, Cliente as ClienteDB, fetchVendas, saveVenda, readVendasLocal, Venda, VendaItem } from '../services/atelierService'
import { fetchProdutos, ProdutoReceitaDB } from '../services/dbService'

const EMPTY_ITEMS: VendaItem[] = [{ produtoId: '', produto: '', quantidade: 1, valorUnitario: 0 }]

export const VendasPage: React.FC = () => {
  const [vendas, setVendas] = useState<Venda[]>(() => readVendasLocal())
  const [search, setSearch] = useState('')
  const [viewMode, setViewMode] = useState<'lista' | 'cards'>('lista')
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7))
  const [modalOpen, setModalOpen] = useState(false)
  const [dataVenda, setDataVenda] = useState(new Date().toISOString().slice(0, 10))
  const [cliente, setCliente] = useState('')
  const [itens, setItens] = useState<VendaItem[]>(EMPTY_ITEMS)
  const [taxasPercent, setTaxasPercent] = useState('0')
  const [formaPagamento, setFormaPagamento] = useState('PIX')
  const [clientes, setClientes] = useState<ClienteDB[]>([])
  const [produtos, setProdutos] = useState<ProdutoReceitaDB[]>([])

  useEffect(() => {
    void fetchVendas().then(setVendas)
    Promise.all([fetchClientes(), fetchProdutos()]).then(([clientesData, produtosData]) => {
      setClientes(clientesData)
      setProdutos(produtosData)
    }).catch(() => undefined)
  }, [])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return vendas.filter((venda) => {
      const matchesMonth = !selectedMonth || venda.data.startsWith(selectedMonth)
      if (!matchesMonth) return false
      if (!term) return true
      return (
        venda.produto.toLowerCase().includes(term) ||
      venda.cliente.toLowerCase().includes(term) ||
        venda.formaPagamento.toLowerCase().includes(term)
      )
    })
  }, [search, selectedMonth, vendas])

  const formatBRL = (value: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)

  const valorTotal = itens.reduce((sum, item) => sum + item.valorUnitario * item.quantidade, 0)
  const taxaPercent = Math.max(0, Number(taxasPercent) || 0)
  const taxas = valorTotal * (taxaPercent / 100)
  const valorLiquido = valorTotal - taxas

  const updateItem = (index: number, patch: Partial<VendaItem>) => {
    setItens((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item))
  }

  const handleProdutoChange = (index: number, name: string) => {
    const produto = produtos.find((item) => item.nome.toLowerCase() === name.trim().toLowerCase())
    updateItem(index, {
      produto: name,
      produtoId: produto?.id || '',
      quantidade: 1,
      valorUnitario: produto?.preco_venda || 0,
    })
  }

  const addItem = () => {
    setItens((current) => [...current, { produtoId: '', produto: '', quantidade: 1, valorUnitario: 0 }])
  }

  const removeItem = (index: number) => {
    setItens((current) => current.length === 1 ? current : current.filter((_, itemIndex) => itemIndex !== index))
  }

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault()
    const itensValidos = itens.filter((item) => item.produto.trim() && item.valorUnitario > 0)
    if (!cliente.trim() || itensValidos.length === 0) return

    const venda: Venda = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `venda-${Date.now()}`,
      data: dataVenda,
      produto: itensValidos.map((item) => `${item.quantidade}x ${item.produto}`).join(', '),
      valor: valorTotal,
      taxas,
      impostos: 0,
      valorLiquido,
      cliente: cliente.trim(),
      formaPagamento,
      itens: itensValidos,
    }

    void saveVenda(venda).then((saved) => {
      setVendas((prev) => [saved, ...prev])
    })
    setCliente('')
    setItens(EMPTY_ITEMS)
    setTaxasPercent('0')
    setFormaPagamento('PIX')
    setModalOpen(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-black text-stone-900 tracking-tight">Vendas</h2>
          <p className="text-xs sm:text-sm text-stone-500">Registre as vendas do período e acompanhe a entrada de caixa do ateliê.</p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" /> Nova Venda
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200/80 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-72">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Pesquisar venda..."
                className="w-full pl-9 pr-3 py-2.5 text-xs bg-white border border-stone-200 rounded-xl text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-brand-600"
              />
            </div>

            <div className="flex items-center border border-stone-200 rounded-xl p-1 shrink-0">
              <button type="button" onClick={() => setViewMode('lista')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold ${viewMode === 'lista' ? 'bg-brand-600 text-white' : 'text-stone-500 hover:bg-stone-100'}`}>
                <LayoutList className="w-4 h-4" /> Lista
              </button>
              <button type="button" onClick={() => setViewMode('cards')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold ${viewMode === 'cards' ? 'bg-brand-600 text-white' : 'text-stone-500 hover:bg-stone-100'}`}>
                <Grid2X2 className="w-4 h-4" /> Cards
              </button>
            </div>
          </div>

          <input
            type="month"
            value={selectedMonth}
            onChange={(event) => setSelectedMonth(event.target.value)}
            aria-label="Período"
            className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700 focus:outline-none focus:border-brand-600"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="min-h-72 rounded-xl border border-stone-100 flex flex-col items-center justify-center text-center px-6">
            <div className="w-14 h-14 rounded-full bg-stone-100 text-stone-500 flex items-center justify-center mb-3">
              <TrendingUp className="w-7 h-7" />
            </div>
            <p className="text-sm font-bold text-stone-800">Nenhuma venda no período</p>
            <p className="text-xs text-stone-500 mt-1 max-w-md">Registre as vendas do período para acompanhar a entrada de caixa do seu ateliê.</p>
            <button type="button" onClick={() => setModalOpen(true)} className="mt-4 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold">
              Nova Venda
            </button>
          </div>
        ) : viewMode === 'lista' ? (
          <div className="overflow-x-auto rounded-xl border border-stone-200">
            <table className="w-full min-w-[760px] text-left">
              <thead className="border-b border-stone-200 bg-stone-50/70">
                <tr className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                  <th className="px-4 py-3">Data</th>
                  <th className="px-4 py-3">Produto</th>
                  <th className="px-4 py-3">Valor</th>
                  <th className="px-4 py-3">Taxas/Impostos</th>
                  <th className="px-4 py-3">Valor Líquido</th>
                  <th className="px-4 py-3">Cliente</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((venda) => (
                  <tr key={venda.id} className="text-xs text-stone-700 hover:bg-stone-50/70">
                    <td className="px-4 py-3">{new Date(`${venda.data}T12:00:00`).toLocaleDateString('pt-BR')}</td>
                    <td className="px-4 py-3 font-bold text-stone-900">{venda.produto}</td>
                    <td className="px-4 py-3">{formatBRL(venda.valor)}</td>
                    <td className="px-4 py-3">{formatBRL(venda.taxas + venda.impostos)}</td>
                    <td className="px-4 py-3 font-bold text-brand-700">{formatBRL(venda.valorLiquido)}</td>
                    <td className="px-4 py-3">{venda.cliente || '-'}</td>
                    <td className="px-4 py-3 text-right"><button type="button" className="text-brand-700 font-bold hover:underline">Ver</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map((venda) => (
              <article key={venda.id} className="rounded-xl border border-stone-200 p-4 bg-white shadow-xs">
                <div className="flex items-start justify-between gap-3">
                  <div><p className="text-sm font-black text-stone-900">{venda.produto}</p><p className="text-[11px] text-stone-500 mt-0.5">{venda.cliente || 'Cliente não informado'}</p></div>
                  <span className="text-xs font-bold text-brand-700">{formatBRL(venda.valorLiquido)}</span>
                </div>
                <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between text-[11px] text-stone-500">
                  <span>{new Date(`${venda.data}T12:00:00`).toLocaleDateString('pt-BR')}</span><span>{venda.formaPagamento}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-stone-200 overflow-hidden">
            <div className="h-14 px-5 border-b border-stone-200 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-stone-900">Nova Venda</h3>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Fechar" className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100"><X className="w-5 h-5" /></button>
            </div>

            <form onSubmit={handleSave}>
              <div className="px-5 py-5 space-y-5 max-h-[70vh] overflow-y-auto">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">Data *</label>
                  <input type="date" required value={dataVenda} onChange={(event) => setDataVenda(event.target.value)} className="w-full px-3.5 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:border-brand-600" />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">Cliente *</label>
                  <p className="text-[11px] text-stone-500 mb-2">Selecione um cliente cadastrado, digite um nome livre ou cadastre na hora.</p>
                  <input type="text" required list="clientes-venda" value={cliente} onChange={(event) => setCliente(event.target.value)} placeholder="Busque um cliente ou digite um nome" className="w-full px-3.5 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:border-brand-600" />
                  <datalist id="clientes-venda">{clientes.map((item) => <option key={item.id} value={item.nome} />)}</datalist>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold text-stone-700">Produtos</label>
                    <button type="button" onClick={addItem} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-brand-700 bg-brand-50 hover:bg-brand-100 rounded-lg"><Plus className="w-3.5 h-3.5" /> Adicionar produto</button>
                  </div>

                  <div className="space-y-2">
                    {itens.map((item, index) => (
                      <div key={index} className="grid grid-cols-1 sm:grid-cols-[1fr_82px_112px_36px] gap-2 items-center">
                        <input type="text" list="produtos-venda" value={item.produto} onChange={(event) => handleProdutoChange(index, event.target.value)} placeholder="Busque uma receita ou digite um produto" className="w-full px-3 py-2.5 text-xs border border-stone-200 rounded-xl focus:outline-none focus:border-brand-600" />
                        <input type="number" min="1" step="1" value={item.quantidade} onChange={(event) => updateItem(index, { quantidade: Math.max(1, Number(event.target.value) || 1) })} aria-label="Quantidade" className="w-full px-2.5 py-2.5 text-xs border border-stone-200 rounded-xl focus:outline-none focus:border-brand-600 text-center" />
                        <div className="flex items-center border border-stone-200 rounded-xl px-2.5 py-2.5">
                          <span className="text-xs text-stone-400 mr-1">R$</span>
                          <input type="number" min="0" step="0.01" value={item.valorUnitario || ''} onChange={(event) => updateItem(index, { valorUnitario: Number(event.target.value) || 0 })} placeholder="0,00" className="w-full text-xs text-stone-800 bg-transparent focus:outline-none" />
                        </div>
                        <button type="button" onClick={() => removeItem(index)} disabled={itens.length === 1} aria-label={`Remover produto ${index + 1}`} className="p-2 text-stone-400 hover:text-red-600 disabled:opacity-30"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    ))}
                  </div>
                  <datalist id="produtos-venda">{produtos.map((item) => <option key={item.id} value={item.nome} />)}</datalist>

                  <div className="mt-3 px-3 py-3 rounded-xl bg-stone-50 border border-stone-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-stone-600">Valor Total</span>
                    <span className="text-sm font-black text-stone-900">{formatBRL(valorTotal)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1.5">Taxas/Impostos (%)</label>
                    <input type="number" min="0" step="0.01" value={taxasPercent} onChange={(event) => setTaxasPercent(event.target.value)} placeholder="0" className="w-full px-3.5 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:border-brand-600" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1.5">Forma de Pagamento</label>
                    <input type="text" list="formas-pagamento-venda" value={formaPagamento} onChange={(event) => setFormaPagamento(event.target.value)} placeholder="Ex.: Pix" className="w-full px-3.5 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:border-brand-600" />
                    <datalist id="formas-pagamento-venda"><option value="PIX" /><option value="Dinheiro" /><option value="Cartão de Crédito" /><option value="Cartão de Débito" /><option value="Transferência" /></datalist>
                  </div>
                </div>

                <div className="px-3 py-3 rounded-xl bg-brand-50/60 border border-brand-100 flex items-center justify-between">
                  <span className="text-xs font-bold text-brand-700">Valor Líquido</span>
                  <span className="text-lg font-black text-brand-800">{formatBRL(valorLiquido)}</span>
                </div>
              </div>

              <div className="h-16 px-5 flex items-center justify-end gap-2.5 border-t border-stone-200">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2.5 rounded-xl text-xs font-bold text-stone-600 hover:bg-stone-100">Cancelar</button>
                <button type="submit" className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-extrabold text-xs rounded-xl flex items-center gap-1.5"><Check className="w-4 h-4" /><span>Salvar</span></button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
