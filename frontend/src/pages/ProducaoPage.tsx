import React, { useState, useEffect } from 'react'
import { 
  Plus, 
  MoreHorizontal, 
  Clock, 
  CheckCircle2, 
  Search, 
  DollarSign, 
  ArrowRight, 
  ArrowLeft,
  X,
  Edit2,
  Trash2,
  RefreshCw
} from 'lucide-react'
import { 
  fetchKanbanCards, 
  insertKanbanCard, 
  updateKanbanCardColumn, 
  removeKanbanCard,
  subscribeToTable 
} from '../services/dbService'

export type KanbanColumnId = 'pedidos' | 'em_producao' | 'concluidos' | 'entregues'

export interface KanbanCard {
  id: string
  cliente: string
  descricao: string
  data: string
  urgenteData?: boolean
  iniciais: string
  corIniciais?: string
  valor?: number
  coluna: KanbanColumnId
}

export const ProducaoPage: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('')
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [loading, setLoading] = useState(true)

  // Form State
  const [newCardData, setNewCardData] = useState({
    cliente: '',
    descricao: '',
    data: 'Hoje',
    valor: '',
    coluna: 'pedidos' as KanbanColumnId
  })

  // Initial cards populated from state/Supabase
  const [cards, setCards] = useState<KanbanCard[]>([])

  const carregarCards = async () => {
    try {
      setLoading(true)
      const data = await fetchKanbanCards()
      if (data && data.length > 0) {
        setCards(data)
      } else {
        // Fallback inicial
        setCards([
          { id: 'K-1', cliente: 'Fechamento Encomenda', descricao: 'Caixa de presentes 24 Trufas Finas Sortidas', data: '08 de set.', iniciais: 'AD', corIniciais: 'bg-amber-600', valor: 145.00, coluna: 'pedidos' },
          { id: 'K-2', cliente: 'Buffet Cristal', descricao: 'Totais de 150 mini trufas ao leite + 80 bombons de cereja ao marasquino', data: '07 de set.', iniciais: 'BC', corIniciais: 'bg-purple-600', valor: 580.00, coluna: 'em_producao' },
          { id: 'K-3', cliente: 'Erika PQ Clube', descricao: '50 docinhos de uva + 40 bicho de pé + 40 brigadeiro nobre', data: '11 de abr.', iniciais: 'PC', corIniciais: 'bg-blue-600', valor: 320.00, coluna: 'concluidos' },
          { id: 'K-4', cliente: 'Daiane', descricao: '1 ovo trufado ao leite Nutella + 1 ovo 250 Gr tradicional ao leite', data: '06 de set.', iniciais: 'DA', corIniciais: 'bg-blue-600', valor: 165.00, coluna: 'entregues' },
          { id: 'K-5', cliente: 'Daiane Itaú', descricao: '2 ovos trufados prestígio entrega : Avenida Tomé de souza 68', data: '05 de set.', iniciais: 'PC', corIniciais: 'bg-blue-600', valor: 210.00, coluna: 'entregues' },
          { id: 'K-6', cliente: 'Mary síndica', descricao: '2 ovos 250 Gr ao leite embalagem rosa endereço de entrega: Rua Amazonas, 140 ap 151 vila galvao- Guarulhos Aos cuidados Lara e Maitê', data: '05 de set.', urgenteData: true, iniciais: 'PC', corIniciais: 'bg-blue-600', valor: 180.00, coluna: 'entregues' },
          { id: 'K-7', cliente: 'Sandra aliança', descricao: '1 ovo de colher 2U sabores pistache e ninho com Nutella', data: '04 de set.', iniciais: 'SA', corIniciais: 'bg-emerald-600', valor: 145.00, coluna: 'entregues' },
          { id: 'K-8', cliente: 'Micheli Aliança', descricao: '1 trufado tradicional 500g com caixa decorada laço dourado', data: '04 de set.', iniciais: 'MA', corIniciais: 'bg-amber-700', valor: 95.00, coluna: 'entregues' }
        ])
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    carregarCards()

    // Sincronização em Tempo Real (Realtime)
    const unsubscribe = subscribeToTable('pedidos_kanban', () => {
      carregarCards()
    })

    return () => {
      unsubscribe()
    }
  }, [])

  const columns: { id: KanbanColumnId; label: string }[] = [
    { id: 'pedidos', label: 'Pedidos' },
    { id: 'em_producao', label: 'Em Produção' },
    { id: 'concluidos', label: 'Concluídos' },
    { id: 'entregues', label: 'Entregues' },
  ]

  const moveCard = async (cardId: string, direction: 'next' | 'prev') => {
    const order: KanbanColumnId[] = ['pedidos', 'em_producao', 'concluidos', 'entregues']
    const card = cards.find(c => c.id === cardId)
    if (!card) return

    const currentIndex = order.indexOf(card.coluna)
    const targetIndex = direction === 'next' ? currentIndex + 1 : currentIndex - 1
    
    if (targetIndex >= 0 && targetIndex < order.length) {
      const novaColuna = order[targetIndex]
      // Atualização otimista local
      setCards(prev => prev.map(c => c.id === cardId ? { ...c, coluna: novaColuna } : c))
      
      try {
        await updateKanbanCardColumn(cardId, novaColuna)
      } catch (err) {
        console.error('Erro ao mover cartão no banco:', err)
      }
    }
  }

  const handleDeleteCard = async (cardId: string) => {
    setCards(prev => prev.filter(c => c.id !== cardId))
    try {
      await removeKanbanCard(cardId)
    } catch (err) {
      console.error('Erro ao excluir cartão:', err)
    }
  }

  const handleCreateCard = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCardData.cliente || !newCardData.descricao) return

    const iniciais = newCardData.cliente
      .split(' ')
      .slice(0, 2)
      .map(w => w[0]?.toUpperCase() || '')
      .join('') || 'PC'

    const novoCard: Omit<KanbanCard, 'id'> = {
      cliente: newCardData.cliente,
      descricao: newCardData.descricao,
      data: newCardData.data || 'Hoje',
      iniciais: iniciais,
      corIniciais: 'bg-blue-600',
      valor: newCardData.valor ? parseFloat(newCardData.valor.replace(',', '.')) : 0,
      coluna: newCardData.coluna
    }

    try {
      const saved = await insertKanbanCard(novoCard)
      if (saved) {
        setCards(prev => [saved, ...prev])
      } else {
        setCards(prev => [{ ...novoCard, id: `K-${Date.now().toString().slice(-4)}` }, ...prev])
      }
    } catch (err) {
      console.error('Erro ao salvar no banco:', err)
      setCards(prev => [{ ...novoCard, id: `K-${Date.now().toString().slice(-4)}` }, ...prev])
    }

    setIsAddModalOpen(false)
    setNewCardData({
      cliente: '',
      descricao: '',
      data: 'Hoje',
      valor: '',
      coluna: 'pedidos'
    })
  }

  const openAddModal = (col: KanbanColumnId) => {
    setNewCardData(prev => ({ ...prev, coluna: col }))
    setIsAddModalOpen(true)
  }

  const filteredCards = cards.filter(c => 
    c.cliente.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.descricao.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const totalEntreguesValor = cards
    .filter(c => c.coluna === 'entregues')
    .reduce((acc, curr) => acc + (curr.valor || 0), 0)

  return (
    <div className="space-y-5">
      {/* Top Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl md:text-2xl font-black text-stone-900 tracking-tight">
              Linha de Produção &amp; Pedidos (Kanban)
            </h2>
            {loading && (
              <RefreshCw className="w-4 h-4 text-amber-600 animate-spin" />
            )}
          </div>
          <p className="text-xs sm:text-sm text-stone-500">
            Acompanhamento em tempo real sincronizado entre notebooks e celulares
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filtrar cartões..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-amber-200/80 rounded-xl text-stone-800 placeholder:text-stone-400 focus:outline-hidden focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 font-medium shadow-xs"
            />
          </div>

          <button 
            onClick={() => openAddModal('pedidos')}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-yellow-500 hover:bg-yellow-600 active:scale-95 text-stone-950 font-bold text-xs rounded-xl shadow-xs transition-all shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Novo Cartão</span>
          </button>
        </div>
      </div>

      {/* Kanban Board Grid: 4 Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
        {columns.map((col) => {
          const colCards = filteredCards.filter(c => c.coluna === col.id)
          const isEntregues = col.id === 'entregues'
          const isEmProducao = col.id === 'em_producao'

          return (
            <div 
              key={col.id}
              className="bg-[#F4EFE6]/90 border border-stone-200/80 rounded-2xl p-3 flex flex-col max-h-[80vh] shadow-xs"
            >
              {/* Column Header */}
              <div className="flex items-center justify-between px-1 py-1.5 mb-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-black text-stone-900">
                    {col.label}
                  </h3>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-stone-200/90 text-stone-700">
                    {colCards.length}
                  </span>
                </div>
                <button 
                  onClick={() => openAddModal(col.id)}
                  title="Adicionar cartão nesta coluna"
                  className="p-1 text-stone-500 hover:text-stone-900 rounded-lg hover:bg-stone-200/60"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>
              </div>

              {/* Special Totals Card on 'Em Produção' or 'Entregues' */}
              {isEmProducao && (
                <div className="p-3 bg-white rounded-xl border-2 border-blue-400/80 shadow-xs mb-2.5 flex items-center justify-between">
                  <span className="text-xs font-bold text-stone-800">Totais da Produção</span>
                  <Edit2 className="w-3.5 h-3.5 text-stone-400 cursor-pointer hover:text-stone-700" />
                </div>
              )}

              {isEntregues && (
                <div className="p-3 bg-white rounded-xl border border-stone-200 shadow-xs mb-2.5 space-y-1">
                  <span className="text-xs font-bold text-stone-700 block">Totais</span>
                  <div className="flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 border border-blue-200/80 inline-flex">
                    <DollarSign className="w-3.5 h-3.5" />
                    <span>R$ {totalEntreguesValor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>
              )}

              {/* Cards List with Scroll */}
              <div className="space-y-2.5 overflow-y-auto pr-1 flex-1">
                {colCards.map((card) => {
                  const isDone = card.coluna === 'concluidos' || card.coluna === 'entregues'

                  return (
                    <div
                      key={card.id}
                      className="bg-white rounded-xl p-3.5 shadow-xs border border-stone-200/70 hover:shadow-md transition-all space-y-2 relative group"
                    >
                      {/* Top Green Accent Bar */}
                      <div className="w-8 h-1 bg-emerald-500 rounded-full" />

                      {/* Title & Description */}
                      <div className="space-y-1">
                        <div className="flex items-start gap-1.5">
                          {isDone && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5 fill-emerald-100" />
                          )}
                          <p className="text-xs font-semibold text-stone-900 leading-snug">
                            <span className="font-bold text-stone-950">{card.cliente}</span>
                            {card.descricao ? ` - ${card.descricao}` : ''}
                          </p>
                        </div>
                      </div>

                      {/* Card Footer: Date Badge + Initials Avatar + Navigation Controls */}
                      <div className="flex items-center justify-between pt-1 border-t border-stone-100 text-xs">
                        <div className="flex items-center gap-2">
                          {/* Date Pill */}
                          <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md ${
                            card.urgenteData
                              ? 'bg-red-100 text-red-700'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}>
                            <Clock className="w-3 h-3" />
                            {card.data}
                          </span>

                          {/* Client Initials Badge */}
                          <div className={`w-5 h-5 rounded-full ${card.corIniciais || 'bg-blue-600'} text-white text-[9px] font-black flex items-center justify-center`}>
                            {card.iniciais}
                          </div>
                        </div>

                        {/* Move Card Controls */}
                        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                          {col.id !== 'pedidos' && (
                            <button
                              onClick={() => moveCard(card.id, 'prev')}
                              title="Voltar etapa"
                              className="p-1 rounded-md text-stone-400 hover:text-stone-700 hover:bg-stone-100"
                            >
                              <ArrowLeft className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {col.id !== 'entregues' && (
                            <button
                              onClick={() => moveCard(card.id, 'next')}
                              title="Avançar etapa"
                              className="p-1 rounded-md text-stone-400 hover:text-stone-700 hover:bg-stone-100"
                            >
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteCard(card.id)}
                            title="Excluir cartão"
                            className="p-1 rounded-md text-stone-300 hover:text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}

                {colCards.length === 0 && (
                  <div className="p-4 text-center text-xs text-stone-400 italic">
                    Nenhum cartão nesta coluna
                  </div>
                )}
              </div>

              {/* Add Card Button at Bottom of Column */}
              <button
                onClick={() => openAddModal(col.id)}
                className="w-full mt-2 py-2 px-3 rounded-xl border border-dashed border-stone-300 hover:border-stone-400 hover:bg-white/80 text-stone-600 text-xs font-bold flex items-center justify-start gap-1.5 transition-colors"
              >
                <Plus className="w-4 h-4 text-stone-500" />
                <span>Adicionar um cartão</span>
              </button>
            </div>
          )
        })}
      </div>

      {/* Modal: Adicionar Cartão */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-amber-100 overflow-hidden animate-in fade-in duration-200">
            <div className="p-4 bg-[#FAF7EE] border-b border-amber-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-stone-900">Novo Cartão de Produção</h3>
                <p className="text-xs text-stone-500">Adicione à coluna selecionada</p>
              </div>
              <button 
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-xl hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCard} className="p-4 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Cliente / Pedido *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Erika PQ Clube ou Daiane Itaú"
                  value={newCardData.cliente}
                  onChange={(e) => setNewCardData({ ...newCardData, cliente: e.target.value })}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-[#FAF7EE] border border-amber-200 rounded-xl text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Descrição dos Itens / Doces *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Ex: 50 docinhos de uva + 40 bicho de pé + 40 brigadeiro"
                  value={newCardData.descricao}
                  onChange={(e) => setNewCardData({ ...newCardData, descricao: e.target.value })}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-[#FAF7EE] border border-amber-200 rounded-xl text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Coluna Inicial
                  </label>
                  <select
                    value={newCardData.coluna}
                    onChange={(e) => setNewCardData({ ...newCardData, coluna: e.target.value as KanbanColumnId })}
                    className="w-full px-2.5 py-2 text-xs bg-[#FAF7EE] border border-amber-200 rounded-xl text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 font-medium"
                  >
                    <option value="pedidos">Pedidos</option>
                    <option value="em_producao">Em Produção</option>
                    <option value="concluidos">Concluídos</option>
                    <option value="entregues">Entregues</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Prazo / Data
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: 11 de abr. ou Hoje"
                    value={newCardData.data}
                    onChange={(e) => setNewCardData({ ...newCardData, data: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-[#FAF7EE] border border-amber-200 rounded-xl text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Valor Total Estimado (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0,00"
                  value={newCardData.valor}
                  onChange={(e) => setNewCardData({ ...newCardData, valor: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#FAF7EE] border border-amber-200 rounded-xl text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 font-bold"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-3 py-2 rounded-xl text-xs font-bold text-stone-600 hover:bg-stone-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-yellow-500 hover:bg-yellow-600 active:scale-95 text-stone-950 font-bold text-xs rounded-xl shadow-xs"
                >
                  Criar Cartão
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
