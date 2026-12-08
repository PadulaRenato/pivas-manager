import React from 'react'
import { 
  ArrowUpRight, 
  ArrowDownRight, 
  Download, 
  CheckCircle, 
  PieChart, 
  FileCheck2
} from 'lucide-react'


export const FechamentoPage: React.FC = () => {
  const transacoes = [
    { id: 'TRX-901', hora: '17:45', desc: 'Venda Caixa Balcão #4091', tipo: 'entrada', metodo: 'PIX', valor: '+ R$ 145,00' },
    { id: 'TRX-902', hora: '16:30', desc: 'Sinal Encomenda #4093 (Letícia)', tipo: 'entrada', metodo: 'Cartão de Crédito', valor: '+ R$ 925,00' },
    { id: 'TRX-903', hora: '14:20', desc: 'Compra Frutas Vermelhas (Ceasa)', tipo: 'saida', metodo: 'PIX', valor: '- R$ 180,00' },
    { id: 'TRX-904', hora: '12:10', desc: 'Venda Caixa 12 Trufas Finas', tipo: 'entrada', metodo: 'Dinheiro', valor: '+ R$ 96,00' },
    { id: 'TRX-905', hora: '10:00', desc: 'Pagamento Fornecedor Embalagens', tipo: 'saida', metodo: 'Transferência', valor: '- R$ 460,00' },
  ]

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-black text-stone-900 tracking-tight">
            Fechamento de Caixa Diário
          </h2>
          <p className="text-xs sm:text-sm text-stone-500">
            Conferência financeira diária, conciliação e demonstrativo de resultados
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-2 px-3.5 py-2 bg-white border border-amber-200 hover:bg-stone-50 text-stone-700 text-xs font-bold rounded-xl shadow-xs transition-colors">
            <Download className="w-4 h-4 text-stone-500" />
            <span>Exportar Relatório PDF</span>
          </button>
        </div>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Main Golden Card */}
        <div className="p-6 rounded-2xl bg-gradient-to-br from-yellow-500 via-amber-500 to-amber-600 text-white shadow-md shadow-amber-500/20 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-6 -bottom-6 w-32 h-32 bg-white/10 rounded-full blur-xl pointer-events-none" />
          
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-100 tracking-wider uppercase">
                Saldo Líquido do Dia
              </span>
              <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-xs text-white">
                06/09/2026
              </span>
            </div>
            <p className="text-3xl sm:text-4xl font-black mt-2 tracking-tight">R$ 2.480,50</p>
            <p className="text-xs text-amber-100 mt-1">Margem operacional estimada: 79.4%</p>
          </div>

          <div className="grid grid-cols-2 gap-3 mt-6 pt-4 border-t border-white/20">
            <div>
              <span className="text-xs text-amber-100 flex items-center gap-1">
                <ArrowUpRight className="w-3.5 h-3.5 text-emerald-200" /> Entradas Totais
              </span>
              <p className="text-base font-extrabold text-white mt-0.5">R$ 3.120,50</p>
            </div>
            <div>
              <span className="text-xs text-amber-100 flex items-center gap-1">
                <ArrowDownRight className="w-3.5 h-3.5 text-red-200" /> Saídas / Despesas
              </span>
              <p className="text-base font-extrabold text-white mt-0.5">R$ 640,00</p>
            </div>
          </div>
        </div>

        {/* Secondary KPI Cards */}
        <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-2 gap-3 sm:gap-4">
          <div className="p-4 sm:p-5 rounded-2xl bg-white border border-amber-100/90 shadow-xs flex flex-col justify-between">
            <span className="text-xs font-semibold text-stone-500">Ticket Médio por Venda</span>
            <p className="text-2xl font-black text-stone-900 mt-2">R$ 98,40</p>
            <span className="text-[11px] text-emerald-600 font-semibold mt-1">
              +12% vs média histórica
            </span>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-white border border-amber-100/90 shadow-xs flex flex-col justify-between">
            <span className="text-xs font-semibold text-stone-500">Total de Pedidos</span>
            <p className="text-2xl font-black text-stone-900 mt-2">32 Vendas</p>
            <span className="text-[11px] text-stone-400 font-medium mt-1">
              Balcão e Encomendas
            </span>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-white border border-amber-100/90 shadow-xs flex flex-col justify-between">
            <span className="text-xs font-semibold text-stone-500">Chocolates Vendidos</span>
            <p className="text-2xl font-black text-yellow-600 mt-2">385 un</p>
            <span className="text-[11px] text-stone-400 font-medium mt-1">
              Trufas, barras e doces finos
            </span>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-white border border-amber-100/90 shadow-xs flex flex-col justify-between">
            <span className="text-xs font-semibold text-stone-500">Status da Conferência</span>
            <p className="text-base sm:text-lg font-black text-emerald-600 mt-2 flex items-center gap-1.5">
              <FileCheck2 className="w-5 h-5" /> Conciliado
            </p>
            <span className="text-[11px] text-stone-400 font-medium mt-1">
              Nenhuma divergência
            </span>
          </div>
        </div>
      </div>

      {/* Payment Method Breakdown & Recent Transactions (2 columns on desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Payment Methods Breakdown */}
        <div className="bg-white rounded-2xl border border-amber-100/90 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-stone-400">
              Formas de Pagamento
            </h3>
            <PieChart className="w-4 h-4 text-yellow-600" />
          </div>

          <div className="space-y-3.5">
            <div>
              <div className="flex items-center justify-between text-xs font-bold mb-1">
                <span className="text-stone-700">PIX Instantâneo</span>
                <span className="text-stone-900">R$ 1.950,00 (62%)</span>
              </div>
              <div className="w-full bg-stone-100 rounded-full h-2 overflow-hidden">
                <div className="bg-yellow-500 h-full rounded-full" style={{ width: '62%' }}></div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-bold mb-1">
                <span className="text-stone-700">Cartão de Crédito</span>
                <span className="text-stone-900">R$ 890,50 (28%)</span>
              </div>
              <div className="w-full bg-stone-100 rounded-full h-2 overflow-hidden">
                <div className="bg-amber-600 h-full rounded-full" style={{ width: '28%' }}></div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-bold mb-1">
                <span className="text-stone-700">Dinheiro em Espécie</span>
                <span className="text-stone-900">R$ 280,00 (10%)</span>
              </div>
              <div className="w-full bg-stone-100 rounded-full h-2 overflow-hidden">
                <div className="bg-stone-400 h-full rounded-full" style={{ width: '10%' }}></div>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-stone-100">
            <button className="w-full py-3 bg-yellow-500 hover:bg-yellow-600 active:scale-98 text-stone-950 font-bold text-xs sm:text-sm rounded-xl shadow-xs shadow-yellow-500/25 flex items-center justify-center gap-2 transition-all">
              <CheckCircle className="w-4 h-4" />
              <span>Concluir e Fechar Caixa</span>
            </button>
          </div>
        </div>

        {/* Recent Transactions Table */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-amber-100/90 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-stone-400">
              Extrato de Movimentações Recentes
            </h3>
            <span className="text-xs text-amber-800 font-semibold cursor-pointer hover:underline">
              Ver todas (32) →
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-stone-100 text-stone-400 uppercase tracking-wider text-[11px] font-bold">
                  <th className="pb-2.5 font-bold">Horário</th>
                  <th className="pb-2.5 font-bold">Descrição</th>
                  <th className="pb-2.5 font-bold hidden sm:table-cell">Método</th>
                  <th className="pb-2.5 font-bold text-right">Valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {transacoes.map((t) => (
                  <tr key={t.id} className="hover:bg-amber-50/40 transition-colors">
                    <td className="py-2.5 pr-2 font-mono text-stone-500 text-xs">
                      {t.hora}
                    </td>
                    <td className="py-2.5 px-2">
                      <p className="font-bold text-stone-900">{t.desc}</p>
                      <span className="text-[10px] text-stone-400 font-mono sm:hidden">{t.metodo}</span>
                    </td>
                    <td className="py-2.5 px-2 text-stone-600 hidden sm:table-cell">
                      <span className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 text-xs font-medium">
                        {t.metodo}
                      </span>
                    </td>
                    <td className="py-2.5 pl-2 text-right">
                      <span className={`font-black ${t.tipo === 'entrada' ? 'text-emerald-600' : 'text-red-600'}`}>
                        {t.valor}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
