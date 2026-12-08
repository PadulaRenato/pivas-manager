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
  RefreshCw, 
  Gift, 
  Sparkles, 
  Package 
} from 'lucide-react'

import { 
  fetchCampanhas, 
  fetchEventosCards, 
  insertEventoCard, 
  updateEventoCardColumn, 
  removeEventoCard,
  insertCampanha,
  subscribeToTable,
  CampanhaDB
} from '../services/dbService'
import { KanbanCard, KanbanColumnId } from './ProducaoPage'

export const EventosPage: React.FC = () => {
  const [campanhas, setCampanhas] = useState<CampanhaDB[]>([
    { id: '1', nome: 'Campanha de Páscoa', descricao: 'Ovos de colher, ovos trufados e caixas especiais de Páscoa', data_evento: '05/04/2026', meta_faturamento: 15000, ativa: true },
    { id: '2', nome: 'Dia das Mães', descricao: 'Cestas de presentes, corações lapidados e caixas de bombons', data_evento: '10/05/2026', meta_faturamento: 10000, ativa: true },
    { id: '3', nome: 'Natal Encantado', descricao: 'Panetones trufados e guirlandas de chocolate', data_evento: '24/12/2026', meta_faturamento: 20000, ativa: false }
  ])

  const [selectedCampanha, setSelectedCampanha] = useState<string>('Campanha de Páscoa')
  const [searchTerm, setSearchTerm] = useState('')
  const [isAddCardOpen, setIsAddCardOpen] = useState(false)
  const [isNewCampanhaOpen, setIsNewCampanhaOpen] = useState(false)
  const [loading, setLoading] = useState(true)

  // Form State para novo card
  const [newCardData, setNewCardData] = useState({
    cliente: '',
    descricao: '',
    data: '04 de abr.',
    valor: '',
    coluna: 'pedidos' as KanbanColumnId
  })

  // Form State para nova campanha
  const [newCampanhaData, setNewCampanhaData] = useState({
    nome: '',
    descricao: '',
    data_evento: '',
    meta_faturamento: ''
  })

  const [cards, setCards] = useState<KanbanCard[]>([])

  const carregarDados = async () => {
    try {
      setLoading(true)
      const [campanhasData, cardsData] = await Promise.all([
        fetchCampanhas(),
        fetchEventosCards(selectedCampanha)
      ])

      if (campanhasData && campanhasData.length > 0) {
        setCampanhas(campanhasData)
      }

      if (cardsData && cardsData.length > 0) {
        setCards(cardsData)
      } else {
        // Fallback inicial para Campanha de Páscoa se banco estiver zerado
        if (selectedCampanha === 'Campanha de Páscoa') {
          setCards([
            { id: 'EV-1', cliente: 'Mariana Duarte', descricao: '2x Ovos de Colher 350g Pistache + 1x Ovo Tradicional 500g', data: '03 de abr.', iniciais: 'MD', corIniciais: 'bg-purple-600', valor: 280.00, coluna: 'pedidos' },
            { id: 'EV-2', cliente: 'Colégio Dante', descricao: '40x Mini Ovos Trufados ao Leite (Lembrancinhas de Páscoa)', data: '04 de abr.', iniciais: 'CD', corIniciais: 'bg-purple-600', valor: 640.00, coluna: 'em_producao' },
            { id: 'EV-3', cliente: 'Renata Camargo', descricao: '1x Ovo Crocante de Caramelo Flor de Sal 500g Embalagem Dourada', data: '04 de abr.', iniciais: 'RC', corIniciais: 'bg-emerald-600', valor: 145.00, coluna: 'concluidos' },
            { id: 'EV-4', cliente: 'Fábio & Família', descricao: '3x Ovos Ninho com Nutella 500g + 2x Caixas Bombons', data: '02 de abr.', iniciais: 'FF', corIniciais: 'bg-blue-600', valor: 420.00, coluna: 'entregues' }
          ])
        } else {
          setCards([])
        }
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    carregarDados()

    const unsubCampanhas = subscribeToTable('campanhas_eventos', () => carregarDados())
    const unsubPedidos = subscribeToTable('pedidos_eventos', () => carregarDados())

    return () => {
      unsubCampanhas()
      unsubPedidos()
    }
  }, [selectedCampanha])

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
      setCards(prev => prev.map(c => c.id === cardId ? { ...c, coluna: novaColuna } : c))
      
      try {
        await updateEventoCardColumn(cardId, novaColuna)
      } catch (err) {
        console.error('Erro ao mover cartão no banco:', err)
      }
    }
  }

  const handleDeleteCard = async (cardId: string) => {
    setCards(prev => prev.filter(c => c.id !== cardId))
    try {
      await removeEventoCard(cardId)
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
      .join('') || 'EV'

    const novoCard: Omit<KanbanCard, 'id'> = {
      cliente: newCardData.cliente,
      descricao: newCardData.descricao,
      data: newCardData.data || 'Hoje',
      iniciais: iniciais,
      corIniciais: 'bg-purple-600',
      valor: newCardData.valor ? parseFloat(newCardData.valor.replace(',', '.')) : 0,
      coluna: newCardData.coluna
    }

    try {
      const saved = await insertEventoCard({ ...novoCard, campanhaNome: selectedCampanha })
      if (saved) {
        setCards(prev => [saved, ...prev])
      } else {
        setCards(prev => [{ ...novoCard, id: `EV-${Date.now().toString().slice(-4)}` }, ...prev])
      }
    } catch (err) {
      console.error('Erro ao salvar no banco:', err)
      setCards(prev => [{ ...novoCard, id: `EV-${Date.now().toString().slice(-4)}` }, ...prev])
    }

    setIsAddCardOpen(false)
    setNewCardData({
      cliente: '',
      descricao: '',
      data: 'Hoje',
      valor: '',
      coluna: 'pedidos'
    })
  }

  const handleCreateCampanha = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCampanhaData.nome) return

    const nova: Omit<CampanhaDB, 'id'> = {
      nome: newCampanhaData.nome,
      descricao: newCampanhaData.descricao,
      data_evento: newCampanhaData.data_evento,
      meta_faturamento: newCampanhaData.meta_faturamento ? parseFloat(newCampanhaData.meta_faturamento) : 0,
      ativa: true
    }

    try {
      const saved = await insertCampanha(nova)
      if (saved) {
        setCampanhas(prev => [saved, ...prev])
      } else {
        setCampanhas(prev => [{ ...nova, id: String(Date.now()) }, ...prev])
      }
      setSelectedCampanha(newCampanhaData.nome)
    } catch (err) {
      console.error('Erro ao criar campanha:', err)
      setCampanhas(prev => [{ ...nova, id: String(Date.now()) }, ...prev])
      setSelectedCampanha(newCampanhaData.nome)
    }

    setIsNewCampanhaOpen(false)
    setNewCampanhaData({ nome: '', descricao: '', data_evento: '', meta_faturamento: '' })
  }

  const openAddModal = (col: KanbanColumnId) => {
    setNewCardData(prev => ({ ...prev, coluna: col }))
    setIsAddCardOpen(true)
  }

  const filteredCards = cards.filter(c => 
    c.cliente.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.descricao.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const campanhaAtual = campanhas.find(c => c.nome === selectedCampanha) || campanhas[0]
  const totalFaturamentoCampanha = cards.reduce((acc, curr) => acc + (curr.valor || 0), 0)
  const totalEntreguesValor = cards
    .filter(c => c.coluna === 'entregues')
    .reduce((acc, curr) => acc + (curr.valor || 0), 0)

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl md:text-2xl font-black text-stone-900 tracking-tight">
              Eventos &amp; Campanhas Sazonais
            </h2>
            {loading && <RefreshCw className="w-4 h-4 text-amber-600 animate-spin" />}
          </div>
          <p className="text-xs sm:text-sm text-stone-500">
            Kanban apartado para gestão de encomendas sazonais (Páscoa, Dia das Mães, Natal)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={() => setIsNewCampanhaOpen(true)}
            className="flex items-center justify-center gap-2 px-3.5 py-2.5 bg-white border border-amber-200 hover:bg-stone-50 text-stone-800 font-bold text-xs rounded-xl shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4 text-yellow-600" />
            <span>Nova Campanha</span>
          </button>
          <button 
            onClick={() => openAddModal('pedidos')}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-yellow-500 hover:bg-yellow-600 active:scale-95 text-stone-950 font-bold text-xs rounded-xl shadow-xs shadow-yellow-500/25 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Novo Pedido do Evento</span>
          </button>
        </div>
      </div>

      {/* Campaign Selector Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {campanhas.map((camp) => (
          <button
            key={camp.id}
            onClick={() => setSelectedCampanha(camp.nome)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all shrink-0 border ${
              selectedCampanha === camp.nome
                ? 'bg-gradient-to-r from-purple-900 to-indigo-900 text-white border-purple-700 shadow-md'
                : 'bg-white text-stone-600 hover:bg-stone-50 border-amber-100/80 shadow-xs'
            }`}
          >
            <Gift className={`w-4 h-4 ${selectedCampanha === camp.nome ? 'text-amber-300' : 'text-purple-600'}`} />
            <span>{camp.nome}</span>
            {camp.data_evento && (
              <span className={`text-[10px] px-2 py-0.5 rounded-full ${
                selectedCampanha === camp.nome ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-500'
              }`}>
                {camp.data_evento}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Campaign Highlights Banner */}
      <div className="p-5 rounded-3xl bg-gradient-to-br from-purple-950 via-[#2A1538] to-[#1E0F2B] text-white shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-10 -translate-y-6 w-48 h-48 bg-purple-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="space-y-1 z-10">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-purple-400/20 text-purple-200 border border-purple-300/30 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-300" /> Campanha Ativa
            </span>
            <span className="text-xs text-purple-200 font-medium">
              Data do Evento: {campanhaAtual?.data_evento || 'Em breve'}
            </span>
          </div>
          <h3 className="text-lg md:text-xl font-black text-white tracking-tight">
            {campanhaAtual?.nome}
          </h3>
          <p className="text-xs text-purple-200/80 max-w-xl">
            {campanhaAtual?.descricao || 'Produção e pedidos sazonais vinculados ao estoque geral de insumos.'}
          </p>
        </div>

        {/* Campaign Metrics */}
        <div className="flex items-center gap-4 sm:gap-6 bg-white/10 backdrop-blur-md px-5 py-3 rounded-2xl border border-white/10 z-10 w-full md:w-auto justify-between">
          <div>
            <span className="text-[10px] font-bold text-purple-200 uppercase tracking-wider block">
              Total Encomendado
            </span>
            <p className="text-xl font-black text-amber-300">
              R$ {totalFaturamentoCampanha.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className="h-8 w-px bg-white/20" />
          <div>
            <span className="text-[10px] font-bold text-purple-200 uppercase tracking-wider block">
              Pedidos Ativos
            </span>
            <p className="text-xl font-black text-white">
              {cards.length} pedidos
            </p>
          </div>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-amber-100/90 shadow-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={`Buscar pedidos na ${selectedCampanha}...`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#FAF7EE] border border-amber-200/80 rounded-xl text-stone-800 placeholder:text-stone-400 focus:outline-hidden focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 font-medium"
          />
        </div>

        <div className="flex items-center gap-2 text-xs font-bold text-stone-500">
          <Package className="w-4 h-4 text-yellow-600" />
          <span>Insumos compartilhados com a confeitaria</span>
        </div>
      </div>

      {/* Seasonal Kanban Board Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
        {columns.map((col) => {
          const colCards = filteredCards.filter(c => c.coluna === col.id)
          const isEntregues = col.id === 'entregues'
          const isEmProducao = col.id === 'em_producao'

          return (
            <div 
              key={col.id}
              className="bg-[#F6F2EC] border border-stone-200/80 rounded-2xl p-3 flex flex-col max-h-[80vh] shadow-xs"
            >
              {/* Column Header */}
              <div className="flex items-center justify-between px-1 py-1.5 mb-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-black text-stone-900">
                    {col.label}
                  </h3>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-900">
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

              {/* Special Totals Card */}
              {isEmProducao && (
                <div className="p-3 bg-white rounded-xl border-2 border-purple-400 shadow-xs mb-2.5 flex items-center justify-between">
                  <span className="text-xs font-bold text-purple-950">Lotes em Produção Sazonal</span>
                  <Edit2 className="w-3.5 h-3.5 text-stone-400 cursor-pointer hover:text-stone-700" />
                </div>
              )}

              {isEntregues && (
                <div className="p-3 bg-white rounded-xl border border-stone-200 shadow-xs mb-2.5 space-y-1">
                  <span className="text-xs font-bold text-stone-700 block">Totais Entregues</span>
                  <div className="flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 inline-flex">
                    <DollarSign className="w-3.5 h-3.5" />
                    <span>R$ {totalEntreguesValor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>
              )}

              {/* Cards List */}
              <div className="space-y-2.5 overflow-y-auto pr-1 flex-1">
                {colCards.map((card) => {
                  const isDone = card.coluna === 'concluidos' || card.coluna === 'entregues'

                  return (
                    <div
                      key={card.id}
                      className="bg-white rounded-xl p-3.5 shadow-xs border border-purple-100 hover:shadow-md transition-all space-y-2 relative group"
                    >
                      {/* Top Accent Bar */}
                      <div className="w-8 h-1 bg-purple-600 rounded-full" />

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

                      {/* Card Footer */}
                      <div className="flex items-center justify-between pt-1 border-t border-stone-100 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-50 text-purple-800 border border-purple-100">
                            <Clock className="w-3 h-3" />
                            {card.data}
                          </span>

                          <div className="w-5 h-5 rounded-full bg-purple-700 text-white text-[9px] font-black flex items-center justify-center">
                            {card.iniciais}
                          </div>
                        </div>

                        {/* Move Controls */}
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
                            title="Excluir pedido"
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
                    Nenhum pedido nesta coluna
                  </div>
                )}
              </div>

              {/* Add Card Button */}
              <button
                onClick={() => openAddModal(col.id)}
                className="w-full mt-2 py-2 px-3 rounded-xl border border-dashed border-purple-200 hover:border-purple-400 hover:bg-white/80 text-purple-900 text-xs font-bold flex items-center justify-start gap-1.5 transition-colors"
              >
                <Plus className="w-4 h-4 text-purple-600" />
                <span>Adicionar pedido</span>
              </button>
            </div>
          )
        })}
      </div>

      {/* Modal: Adicionar Pedido do Evento */}
      {isAddCardOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-purple-100 overflow-hidden animate-in fade-in duration-200">
            <div className="p-4 bg-purple-50 border-b border-purple-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-purple-950">Novo Pedido: {selectedCampanha}</h3>
                <p className="text-xs text-purple-700">Adicione um pedido específico desta campanha</p>
              </div>
              <button 
                onClick={() => setIsAddCardOpen(false)}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-xl hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCard} className="p-4 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Cliente *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Mariana Duarte ou Colégio Dante"
                  value={newCardData.cliente}
                  onChange={(e) => setNewCardData({ ...newCardData, cliente: e.target.value })}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-[#FAF7EE] border border-amber-200 rounded-xl text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Descrição dos Itens da Campanha *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Ex: 2x Ovos de Colher 350g Pistache + 1x Ovo Tradicional 500g"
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
                    Data de Entrega
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: 04 de abr. ou 05/04 às 14h"
                    value={newCardData.data}
                    onChange={(e) => setNewCardData({ ...newCardData, data: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-[#FAF7EE] border border-amber-200 rounded-xl text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Valor Total do Pedido (R$)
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
                  onClick={() => setIsAddCardOpen(false)}
                  className="px-3 py-2 rounded-xl text-xs font-bold text-stone-600 hover:bg-stone-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-purple-700 hover:bg-purple-800 active:scale-95 text-white font-bold text-xs rounded-xl shadow-xs"
                >
                  Salvar Pedido
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Criar Nova Campanha */}
      {isNewCampanhaOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-purple-100 overflow-hidden animate-in fade-in duration-200">
            <div className="p-4 bg-purple-50 border-b border-purple-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-purple-950">Criar Nova Campanha Sazonal</h3>
                <p className="text-xs text-purple-700">Adicione um novo evento com Kanban próprio</p>
              </div>
              <button 
                onClick={() => setIsNewCampanhaOpen(false)}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-xl hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCampanha} className="p-4 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Nome da Campanha *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Dia dos Namorados 2026 ou Festa Junina"
                  value={newCampanhaData.nome}
                  onChange={(e) => setNewCampanhaData({ ...newCampanhaData, nome: e.target.value })}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-[#FAF7EE] border border-amber-200 rounded-xl text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Descrição dos Produtos
                </label>
                <textarea
                  rows={2}
                  placeholder="Ex: Caixas especiais com bombons em formato de coração"
                  value={newCampanhaData.descricao}
                  onChange={(e) => setNewCampanhaData({ ...newCampanhaData, descricao: e.target.value })}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-[#FAF7EE] border border-amber-200 rounded-xl text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Data do Evento
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: 12/06/2026"
                    value={newCampanhaData.data_evento}
                    onChange={(e) => setNewCampanhaData({ ...newCampanhaData, data_evento: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-[#FAF7EE] border border-amber-200 rounded-xl text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Meta de Faturamento (R$)
                  </label>
                  <input
                    type="number"
                    placeholder="Ex: 15000"
                    value={newCampanhaData.meta_faturamento}
                    onChange={(e) => setNewCampanhaData({ ...newCampanhaData, meta_faturamento: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-[#FAF7EE] border border-amber-200 rounded-xl text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 font-bold"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsNewCampanhaOpen(false)}
                  className="px-3 py-2 rounded-xl text-xs font-bold text-stone-600 hover:bg-stone-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-purple-700 hover:bg-purple-800 active:scale-95 text-white font-bold text-xs rounded-xl shadow-xs"
                >
                  Criar Campanha
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
