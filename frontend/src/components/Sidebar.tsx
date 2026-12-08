import React, { useState } from 'react'
import {
  Home,
  Settings,
  Wheat,
  Box,
  Users,
  CakeSlice,
  FlaskConical,
  ChevronLeft,
  ChevronRight,
  LogOut,
  WalletCards,
  TrendingUp,
  ClipboardList,
  ShoppingBasket,
  UtensilsCrossed,
  ChevronsUpDown,
} from 'lucide-react'
import { AuthUser, TabType } from '../types'

interface SidebarProps {
  activeTab: TabType
  onTabChange: (tab: TabType) => void
  user: AuthUser
  onLogout: () => void
  forceVisible?: boolean
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange,
  user,
  onLogout,
  forceVisible = false,
}) => {
  const [collapsed, setCollapsed] = useState(false)

  const cadastrosItems: {
    id: TabType
    label: string
    icon: React.ComponentType<{ className?: string }>
    hasAlert?: boolean
  }[] = [
    { id: 'custos_fixos', label: 'Custos Fixos', icon: Settings },
    { id: 'ingredientes', label: 'Ingredientes', icon: Wheat },
    { id: 'embalagens', label: 'Embalagens', icon: Box },
    { id: 'fornecedores', label: 'Fornecedores', icon: Users },
  ]

  const financeiroItems: {
    id: TabType
    label: string
    icon: React.ComponentType<{ className?: string }>
  }[] = [
    { id: 'clientes', label: 'Clientes', icon: Users },
    { id: 'vendas', label: 'Vendas', icon: TrendingUp },
    { id: 'encomendas', label: 'Encomendas', icon: ClipboardList },
  ]

  const receitasItems: {
    id: TabType
    label: string
    icon: React.ComponentType<{ className?: string }>
  }[] = [
    { id: 'receitas', label: 'Receitas', icon: CakeSlice },
    { id: 'receitas_base', label: 'Receitas Base', icon: FlaskConical },
  ]

  const renderItem = (item: {
    id: TabType
    label: string
    icon: React.ComponentType<{ className?: string }>
    hasAlert?: boolean
  }) => {
    const Icon = item.icon
    const isActive = activeTab === item.id

    return (
      <li key={item.id}>
        <button
          type="button"
          onClick={() => onTabChange(item.id)}
          title={collapsed ? item.label : undefined}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-[13px] transition-all ${
            isActive
              ? 'bg-brand-50 text-brand-700 font-semibold'
              : 'text-stone-600 hover:bg-stone-100/80 hover:text-stone-900 font-medium'
          }`}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-brand-700' : 'text-stone-500'}`} />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </span>
          {!collapsed && item.hasAlert && (
            <span
              title="Custos Fixos pendentes"
              className="w-2 h-2 rounded-full bg-red-500 shrink-0"
            />
          )}
        </button>
      </li>
    )
  }

  return (
    <aside
      className={`${forceVisible ? 'flex' : 'hidden md:flex'} flex-col bg-white border-r border-stone-200/80 h-screen sticky top-0 shrink-0 transition-all duration-200 z-30 ${
        collapsed ? 'w-[74px]' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-stone-100">
        <button
          type="button"
          onClick={() => onTabChange('dashboard')}
          className="flex items-center gap-2.5 min-w-0 text-left"
        >
          <div className="w-8 h-8 rounded-full bg-brand-600 flex items-center justify-center text-white font-black text-sm shrink-0 shadow-xs">
            P
          </div>
          {!collapsed && (
            <span className="text-base font-black tracking-tight truncate">
              <span className="text-brand-700">Pivas</span>
              <span className="text-amber-500">Manager</span>
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'}
          className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
        {/* Dashboard Link */}
        <ul className="space-y-1">
          <li>
            <button
              type="button"
              onClick={() => onTabChange('dashboard')}
              title={collapsed ? 'Dashboard' : undefined}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] transition-all ${
                activeTab === 'dashboard'
                  ? 'bg-brand-50 text-brand-700 font-semibold'
                  : 'text-stone-600 hover:bg-stone-100/80 hover:text-stone-900 font-medium'
              }`}
            >
              <Home
                className={`w-4 h-4 shrink-0 ${
                  activeTab === 'dashboard' ? 'text-brand-700' : 'text-stone-500'
                }`}
              />
              {!collapsed && <span>Dashboard</span>}
            </button>
          </li>
        </ul>

        {/* CADASTROS */}
        <div className="space-y-1.5">
          {!collapsed && (
            <div className="px-3 flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-wider text-stone-500">
              <ShoppingBasket className="w-3.5 h-3.5" />
              <span>Cadastros</span>
            </div>
          )}
          <ul className="space-y-0.5 pl-1">{cadastrosItems.map(renderItem)}</ul>
        </div>

        {/* FINANCEIRO */}
        <div className="space-y-1.5">
          {!collapsed && (
            <div className="px-3 flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-wider text-stone-500">
              <WalletCards className="w-3.5 h-3.5" />
              <span>Financeiro</span>
            </div>
          )}
          <ul className="space-y-0.5 pl-1">{financeiroItems.map(renderItem)}</ul>
        </div>

        {/* RECEITAS */}
        <div className="space-y-1.5">
          {!collapsed && (
            <div className="px-3 flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-wider text-stone-500">
              <UtensilsCrossed className="w-3.5 h-3.5" />
              <span>Receitas</span>
            </div>
          )}
          <ul className="space-y-0.5 pl-1">{receitasItems.map(renderItem)}</ul>
        </div>
      </nav>

      {/* Account Footer */}
      <div className="p-3 border-t border-stone-200/80 bg-white">
        <div className="flex items-center justify-between gap-2 p-2 rounded-xl hover:bg-stone-50 transition-colors">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-gold-100 border border-gold-300 text-gold-900 flex items-center justify-center font-bold text-xs shrink-0 uppercase">
              {user.name.slice(0, 2)}
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-xs font-bold text-stone-800 truncate">{user.name}</p>
                <p className="text-[11px] text-stone-500 truncate">{user.email}</p>
              </div>
            )}
          </div>
          {!collapsed && (
            <button
              type="button"
              onClick={onLogout}
              title="Sair da conta"
              className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
        {collapsed && (
          <button
            type="button"
            onClick={onLogout}
            title="Sair"
            className="w-full mt-1 p-2 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center"
          >
            <ChevronsUpDown className="w-4 h-4" />
          </button>
        )}
      </div>
    </aside>
  )
}
