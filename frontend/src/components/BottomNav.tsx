import React from 'react'
import { Home, CakeSlice, Users, TrendingUp, ClipboardList } from 'lucide-react'
import { TabType } from '../types'

interface BottomNavProps {
  activeTab: TabType
  onTabChange: (tab: TabType) => void
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onTabChange }) => {
  const navItems: { id: TabType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Início', icon: Home },
    { id: 'encomendas', label: 'Encomendas', icon: ClipboardList },
    { id: 'vendas', label: 'Vendas', icon: TrendingUp },
    { id: 'clientes', label: 'Clientes', icon: Users },
    { id: 'receitas', label: 'Receitas', icon: CakeSlice },
  ]

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-stone-200 shadow-[0_-4px_16px_rgba(0,0,0,0.05)]">
      <div className="flex px-2 py-1.5 pb-safe">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = activeTab === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`flex-1 flex flex-col items-center justify-center py-1 rounded-xl transition-all ${
                isActive ? 'text-brand-700 font-semibold' : 'text-stone-400 hover:text-stone-600'
              }`}
            >
              <div className={`p-1.5 rounded-xl transition-all ${isActive ? 'bg-brand-50 text-brand-700' : 'text-stone-400'}`}>
                <Icon className="w-4 h-4" />
              </div>
              <span className="text-[10px] mt-0.5">{item.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
