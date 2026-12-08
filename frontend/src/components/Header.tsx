import React, { useState, useEffect, useRef } from 'react'
import {
  Search,
  Plus,
  ChevronDown,
  Wheat,
  Box,
  Users,
  CakeSlice,
  FlaskConical,
  Menu,
  LogOut,
  Settings,
  Camera,
  Loader2,
  KeyRound,
  CheckCircle2,
} from 'lucide-react'
import { AuthUser, TabType } from '../types'
import { resetPassword, updateProfile } from '../services/atelierService'

interface HeaderProps {
  activeTab: TabType
  user: AuthUser
  globalSearch: string
  onGlobalSearchChange: (val: string) => void
  onNavigate: (tab: TabType, openModal?: boolean) => void
  onLogout: () => void
  onToggleMobileMenu: () => void
}

export const Header: React.FC<HeaderProps> = ({
  user,
  globalSearch,
  onGlobalSearchChange,
  onNavigate,
  onLogout,
  onToggleMobileMenu,
}) => {
  const [novoMenuOpen, setNovoMenuOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [profileModal, setProfileModal] = useState(false)
  const [profileName, setProfileName] = useState(user.name)
  const [profileAvatar, setProfileAvatar] = useState(user.avatarUrl || '')
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileMsg, setProfileMsg] = useState('')
  const [resetSent, setResetSent] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const profileRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setNovoMenuOpen(false)
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setProfileAvatar(reader.result as string)
    reader.readAsDataURL(file)
  }

  const handleSaveProfile = async () => {
    setProfileLoading(true)
    setProfileMsg('')
    try {
      await updateProfile({ name: profileName, avatarUrl: profileAvatar })
      setProfileMsg('Perfil atualizado com sucesso!')
    } catch (err: any) {
      setProfileMsg(err?.message || 'Erro ao salvar.')
    } finally {
      setProfileLoading(false)
    }
  }

  const handleResetPassword = async () => {
    setProfileLoading(true)
    setProfileMsg('')
    try {
      await resetPassword(user.email)
      setResetSent(true)
      setProfileMsg('Link enviado para ' + user.email)
    } catch (err: any) {
      setProfileMsg(err?.message || 'Erro ao enviar.')
    } finally {
      setProfileLoading(false)
    }
  }

  const avatarContent = profileAvatar
    ? <img src={profileAvatar} alt="avatar" className="w-full h-full object-cover rounded-full" />
    : <span className="uppercase font-bold text-xs">{user.name.slice(0, 2)}</span>

  const quickItems: { tab: TabType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { tab: 'ingredientes', label: 'Novo Ingrediente', icon: Wheat },
    { tab: 'embalagens', label: 'Nova Embalagem', icon: Box },
    { tab: 'fornecedores', label: 'Novo Fornecedor', icon: Users },
    { tab: 'receitas', label: 'Nova Receita', icon: CakeSlice },
    { tab: 'receitas_base', label: 'Nova Receita Base', icon: FlaskConical },
  ]

  return (
    <>
    <header className="sticky top-0 z-20 h-16 bg-white border-b border-stone-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      {/* Left: Mobile menu button + logo */}
      <div className="flex items-center gap-3 flex-1 max-w-md">
        <button
          type="button"
          onClick={onToggleMobileMenu}
          className="md:hidden p-2 rounded-xl text-stone-600 hover:bg-stone-100"
          aria-label="Abrir menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="md:hidden flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 rounded-full bg-emerald-700 text-white font-black text-xs flex items-center justify-center">
            P
          </div>
          <span className="text-sm font-black tracking-tight">
            <span className="text-emerald-800">Pivas</span><span className="text-amber-500">Manager</span>
          </span>
        </div>

        <div className="hidden sm:flex items-center gap-2 bg-stone-50 border border-stone-200 rounded-xl px-3 py-1.5 w-full max-w-xs focus-within:border-emerald-600 focus-within:bg-white transition-all">
          <Search className="w-4 h-4 text-stone-400 shrink-0" />
          <input
            ref={searchInputRef}
            type="text"
            value={globalSearch}
            onChange={(e) => onGlobalSearchChange(e.target.value)}
            placeholder="Pesquisar... (Ctrl+K)"
            className="bg-transparent text-xs text-stone-800 placeholder:text-stone-400 focus:outline-none w-full"
          />
        </div>
      </div>

      {/* Right */}
      <div ref={menuRef} className="flex items-center gap-2.5">
        {/* + Novo dropdown — desktop only */}
        <div className="relative hidden md:block">
          <button
            type="button"
            onClick={() => setNovoMenuOpen(!novoMenuOpen)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 active:scale-95 text-white text-xs font-bold shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Novo</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-80" />
          </button>

          {novoMenuOpen && (
            <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl border border-stone-200 shadow-xl py-1.5 z-50">
              {quickItems.map((item) => {
                const Icon = item.icon
                return (
                  <button
                    key={item.tab}
                    type="button"
                    onClick={() => { setNovoMenuOpen(false); onNavigate(item.tab, true) }}
                    className="w-full px-3.5 py-2 text-left text-xs font-medium text-stone-700 hover:bg-emerald-50 hover:text-emerald-700 flex items-center gap-2.5 transition-colors"
                  >
                    <Icon className="w-4 h-4 text-stone-400" />
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* + button — mobile only, beside avatar */}
        <button
          type="button"
          onClick={() => { setNovoMenuOpen(!novoMenuOpen) }}
          className="md:hidden w-8 h-8 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white flex items-center justify-center shadow-sm transition-all"
          aria-label="Novo"
        >
          <Plus className="w-4 h-4" />
        </button>

        {/* Mobile + dropdown */}
        {novoMenuOpen && (
          <div className="md:hidden absolute right-4 top-16 mt-1 w-52 bg-white rounded-2xl border border-stone-200 shadow-xl py-1.5 z-50">
            {quickItems.map((item) => {
              const Icon = item.icon
              return (
                <button
                  key={item.tab}
                  type="button"
                  onClick={() => { setNovoMenuOpen(false); onNavigate(item.tab, true) }}
                  className="w-full px-3.5 py-2 text-left text-xs font-medium text-stone-700 hover:bg-emerald-50 hover:text-emerald-700 flex items-center gap-2.5 transition-colors"
                >
                  <Icon className="w-4 h-4 text-stone-400" />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </div>
        )}

        {/* User Avatar dropdown */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen(!profileOpen)}
            title={user.name}
            className="w-8 h-8 rounded-full bg-amber-100 border border-amber-300 text-amber-900 flex items-center justify-center hover:ring-2 hover:ring-emerald-500/30 transition-all overflow-hidden"
          >
            {user.avatarUrl
              ? <img src={user.avatarUrl} alt="avatar" className="w-full h-full object-cover" />
              : <span className="uppercase font-bold text-xs">{user.name.slice(0, 2)}</span>
            }
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-44 bg-white rounded-2xl border border-stone-200 shadow-xl py-1.5 z-50">
              <div className="px-3.5 py-2 border-b border-stone-100 mb-1">
                <p className="text-xs font-bold text-stone-800 truncate">{user.name}</p>
                <p className="text-[11px] text-stone-400 truncate">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={() => { setProfileOpen(false); setProfileModal(true); setProfileMsg(''); setResetSent(false) }}
                className="w-full px-3.5 py-2 text-left text-xs font-medium text-stone-700 hover:bg-stone-50 flex items-center gap-2.5 transition-colors"
              >
                <Settings className="w-4 h-4 text-stone-400" />
                Personalizar
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="w-full px-3.5 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-50 flex items-center gap-2.5 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Sair
              </button>
            </div>
          )}
        </div>
      </div>
    </header>

    {/* Profile Modal */}
    {profileModal && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/40 px-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-5">
          <h2 className="text-base font-extrabold text-stone-900">Personalizar perfil</h2>

          {/* Avatar */}
          <div className="flex flex-col items-center gap-3">
            <div className="relative w-20 h-20">
              <div className="w-20 h-20 rounded-full bg-amber-100 border-2 border-amber-300 text-amber-900 flex items-center justify-center overflow-hidden">
                {avatarContent}
              </div>
              <label className="absolute bottom-0 right-0 w-6 h-6 bg-emerald-700 rounded-full flex items-center justify-center cursor-pointer hover:bg-emerald-800 transition-colors">
                <Camera className="w-3.5 h-3.5 text-white" />
                <input type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
              </label>
            </div>
            <p className="text-[11px] text-stone-400">Clique no ícone para trocar a foto</p>
          </div>

          {/* Name */}
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">Nome de exibição</label>
            <input
              type="text"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15 transition-all"
            />
          </div>

          {/* Reset password */}
          <div className="pt-1 border-t border-stone-100">
            <button
              type="button"
              disabled={profileLoading || resetSent}
              onClick={handleResetPassword}
              className="flex items-center gap-2 text-xs font-semibold text-brand-700 hover:underline disabled:opacity-50"
            >
              <KeyRound className="w-3.5 h-3.5" />
              {resetSent ? 'Link enviado! Verifique seu e-mail.' : 'Redefinir senha por e-mail'}
            </button>
          </div>

          {/* Feedback */}
          {profileMsg && (
            <div className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 ${
              profileMsg.includes('sucesso') || profileMsg.includes('enviado')
                ? 'bg-brand-50 border border-brand-200 text-brand-800'
                : 'bg-red-50 border border-red-200 text-red-700'
            }`}>
              {(profileMsg.includes('sucesso') || profileMsg.includes('enviado')) && <CheckCircle2 className="w-4 h-4 shrink-0" />}
              {profileMsg}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => setProfileModal(false)}
              className="flex-1 py-2.5 rounded-xl border border-stone-200 text-xs font-bold text-stone-600 hover:bg-stone-50 transition-colors"
            >
              Fechar
            </button>
            <button
              type="button"
              disabled={profileLoading}
              onClick={handleSaveProfile}
              className="flex-1 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition-colors disabled:opacity-60 flex items-center justify-center gap-1.5"
            >
              {profileLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Salvar
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  )
}
