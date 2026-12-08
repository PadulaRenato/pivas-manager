import React, { useState } from 'react'
import { 
  Plus, 
  User, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  Search,
  MessageSquare
} from 'lucide-react'


interface Encomenda {
  id: string
  cliente: string
  telefone: string
  itens: string[]
  valorTotal: string
  dataEntrega: string
  horarioEntrega: string
  statusEntrega: 'urgente' | 'em_preparo' | 'pronto' | 'entregue'
  statusPagamento: 'pago' | 'sinal_pago' | 'pendente'
}

export const EncomendasPage: React.FC = () => {
  const [filter, setFilter] = useState<'hoje' | 'semana' | 'todos'>('hoje')
  const [search, setSearch] = useState('')

  const encomendas: Encomenda[] = [
    {
      id: 'ENC-4092',
      cliente: 'Juliana Mendonça',
      telefone: '(11) 98765-4321',
      itens: [
        '1x Caixa Degustação 24 Chocolates Finos',
        '2x Barras Ouro Branco com Frutas Vermelhas'
      ],
      valorTotal: 'R$ 290,00',
      dataEntrega: 'Hoje (06/09)',
      horarioEntrega: '18:00',
      statusEntrega: 'urgente',
      statusPagamento: 'pago'
    },
    {
      id: 'ENC-4093',
      cliente: 'Casamento Letícia & Gabriel',
      telefone: '(11) 97123-8899',
      itens: [
        '300x Doces Finos Variados (Pistache, Caramelo, Framboesa)',
        '50x Caixinhas Lembrancinha com Fita Dourada'
      ],
      valorTotal: 'R$ 1.850,00',
      dataEntrega: '12/09/2026',
      horarioEntrega: '15:00',
      statusEntrega: 'em_preparo',
      statusPagamento: 'sinal_pago'
    },
    {
      id: 'ENC-4094',
      cliente: 'Empresa Nexus Tech (Presentes Corporativos)',
      telefone: '(11) 94455-6677',
      itens: [
        '15x Kits Executivos com Trufas Nobres e Vinho do Porto'
      ],
      valorTotal: 'R$ 2.250,00',
      dataEntrega: 'Hoje (06/09)',
      horarioEntrega: '19:30',
      statusEntrega: 'pronto',
      statusPagamento: 'pago'
    },
    {
      id: 'ENC-4095',
      cliente: 'Beatriz Vasconcelos',
      telefone: '(11) 93322-1100',
      itens: [
        '1x Coração Lapidado Recheado com Ninho e Nutella 500g'
      ],
      valorTotal: 'R$ 145,00',
      dataEntrega: 'Hoje (06/09)',
      horarioEntrega: '17:30',
      statusEntrega: 'urgente',
      statusPagamento: 'pendente'
    }
  ]

  const filtered = encomendas.filter(e => {
    const matchesSearch = e.cliente.toLowerCase().includes(search.toLowerCase()) || e.id.toLowerCase().includes(search.toLowerCase())
    if (filter === 'hoje') return matchesSearch && e.dataEntrega.includes('Hoje')
    return matchesSearch
  })

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-black text-stone-900 tracking-tight">
            Encomendas &amp; Pedidos Personalizados
          </h2>
          <p className="text-xs sm:text-sm text-stone-500">
            Controle de entregas, eventos, clientes e status de pagamento
          </p>
        </div>
        <button className="flex items-center justify-center gap-2 px-4 py-2.5 bg-yellow-500 hover:bg-yellow-600 active:scale-95 text-stone-950 font-bold text-xs sm:text-sm rounded-xl shadow-sm shadow-yellow-500/25 transition-all">
          <Plus className="w-4 h-4" />
          <span>Criar Nova Encomenda</span>
        </button>
      </div>

      {/* Filter and Search controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-amber-100/90 shadow-xs">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por cliente ou código #ENC..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-[#FAF7EE] border border-amber-200/80 rounded-xl text-stone-800 placeholder:text-stone-400 focus:outline-hidden focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 font-medium"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilter('hoje')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              filter === 'hoje'
                ? 'bg-yellow-500 text-stone-950 shadow-xs'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200/70'
            }`}
          >
            Para Hoje (3)
          </button>
          <button
            onClick={() => setFilter('semana')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              filter === 'semana'
                ? 'bg-yellow-500 text-stone-950 shadow-xs'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200/70'
            }`}
          >
            Esta Semana (12)
          </button>
          <button
            onClick={() => setFilter('todos')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              filter === 'todos'
                ? 'bg-yellow-500 text-stone-950 shadow-xs'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200/70'
            }`}
          >
            Todas
          </button>
        </div>
      </div>

      {/* Responsive Orders Grid (1 col mobile, 2 cols on tablet/desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((item) => {
          const isUrg = item.statusEntrega === 'urgente'
          return (
            <div 
              key={item.id} 
              className={`p-5 rounded-2xl bg-white border shadow-xs hover:shadow-md transition-all flex flex-col justify-between ${
                isUrg 
                  ? 'border-l-4 border-l-red-500 border-amber-100/90' 
                  : 'border-amber-100/90'
              }`}
            >
              <div>
                {/* Header: ID + Status + Value */}
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-stone-100">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold text-stone-900 tracking-wider">
                        {item.id}
                      </span>
                      {isUrg && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-red-100 text-red-700 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" /> Entrega Hoje às {item.horarioEntrega}
                        </span>
                      )}
                      {item.statusEntrega === 'pronto' && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Pronto p/ Retirada
                        </span>
                      )}
                      {item.statusEntrega === 'em_preparo' && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-900">
                          Em Preparo
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-extrabold text-stone-900 mt-1 flex items-center gap-1.5">
                      <User className="w-4 h-4 text-stone-400" /> {item.cliente}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-base font-black text-yellow-600 block">
                      {item.valorTotal}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md inline-block mt-0.5 ${
                      item.statusPagamento === 'pago'
                        ? 'bg-emerald-50 text-emerald-700'
                        : item.statusPagamento === 'sinal_pago'
                        ? 'bg-blue-50 text-blue-700'
                        : 'bg-red-50 text-red-600'
                    }`}>
                      {item.statusPagamento === 'pago' ? 'Pago 100%' : item.statusPagamento === 'sinal_pago' ? '50% Sinal Pago' : 'Pendente'}
                    </span>
                  </div>
                </div>

                {/* Items Box */}
                <div className="my-3 p-3 rounded-xl bg-[#FAF7EE] border border-amber-100/60 text-xs text-stone-700 space-y-1">
                  {item.itens.map((sub, idx) => (
                    <p key={idx} className="font-semibold text-stone-800">
                      • {sub}
                    </p>
                  ))}
                </div>
              </div>

              {/* Footer Meta & Quick Contact */}
              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-stone-500">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-stone-400" /> {item.dataEntrega} às {item.horarioEntrega}
                  </span>
                  <a 
                    href={`https://wa.me/55${item.telefone.replace(/\D/g, '')}`} 
                    target="_blank" 
                    rel="noreferrer"
                    className="flex items-center gap-1 text-emerald-700 font-semibold hover:underline"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> WhatsApp
                  </a>
                </div>

                <div className="flex items-center gap-2">
                  <button className="px-3 py-1.5 rounded-xl bg-yellow-500 hover:bg-yellow-600 active:scale-95 text-stone-950 font-bold text-xs shadow-xs transition-all">
                    Atualizar Status
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
