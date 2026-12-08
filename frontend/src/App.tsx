import { useEffect, useState } from 'react'
import { Header } from './components/Header'
import { Sidebar } from './components/Sidebar'
import { BottomNav } from './components/BottomNav'
import { LoginPage } from './pages/LoginPage'
import { ResetPasswordPage } from './pages/ResetPasswordPage'
import { DashboardPage } from './pages/DashboardPage'
import { CustosFixosPage } from './pages/CustosFixosPage'
import { IngredientesPage } from './pages/IngredientesPage'
import { EmbalagensPage } from './pages/EmbalagensPage'
import { FornecedoresPage } from './pages/FornecedoresPage'
import { ClientesPage } from './pages/ClientesPage'
import { VendasPage } from './pages/VendasPage'
import { EncomendasKanbanPage } from './pages/EncomendasKanbanPage'
import { ReceitasPage } from './pages/ReceitasPage'
import {
  AuthUser,
  CustosFixosConfig,
  Embalagem,
  Fornecedor,
  Ingrediente,
  Receita,
  TabType,
} from './types'
import {
  DEFAULT_CUSTOS_FIXOS,
  fetchCustosFixos,
  fetchEmbalagens,
  fetchFornecedores,
  fetchIngredientes,
  fetchReceitas,
  getActiveSession,
  signOutUser,
} from './services/atelierService'
import { supabase } from './lib/supabase'
import { calculateFixedCostsSummary } from './utils/pricing'

export function App() {
  const [activeTab, setActiveTab] = useState<TabType>('dashboard')
  const [user, setUser] = useState<AuthUser | null>(null)
  const [checkingSession, setCheckingSession] = useState(true)
  const [isResetFlow, setIsResetFlow] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [globalSearch, setGlobalSearch] = useState('')
  const [openCreateTrigger, setOpenCreateTrigger] = useState(0)

  const [custosFixos, setCustosFixos] = useState<CustosFixosConfig>(DEFAULT_CUSTOS_FIXOS)
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([])
  const [ingredientes, setIngredientes] = useState<Ingrediente[]>([])
  const [embalagens, setEmbalagens] = useState<Embalagem[]>([])
  const [receitas, setReceitas] = useState<Receita[]>([])

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsResetFlow(true)
        setCheckingSession(false)
        return
      }
      if (session?.user) {
        setUser({
          id: session.user.id,
          name: (session.user.user_metadata?.name as string) || session.user.email?.split('@')[0] || 'Usuário',
          email: session.user.email || '',
          role: (session.user.user_metadata?.role as 'admin' | 'usuario') || 'admin',
          avatarUrl: (session.user.user_metadata?.avatar_url as string) || undefined,
          mode: 'supabase',
        })
      } else if (event === 'SIGNED_OUT') {
        setUser(null)
      }
      setCheckingSession(false)
    })

    getActiveSession().then((session) => {
      if (session) setUser(session)
      setCheckingSession(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!user) return

    Promise.all([
      fetchCustosFixos(),
      fetchFornecedores(),
      fetchIngredientes(),
      fetchEmbalagens(),
      fetchReceitas(),
    ]).then(([custos, fornecedoresData, ingredientesData, embalagensData, receitasData]) => {
      setCustosFixos(custos)
      setFornecedores(fornecedoresData)
      setIngredientes(ingredientesData)
      setEmbalagens(embalagensData)
      setReceitas(receitasData)
    })
  }, [user])

  const handleNavigate = (tab: TabType, openModal = false) => {
    setActiveTab(tab)
    setMobileMenuOpen(false)
    if (openModal) setOpenCreateTrigger((value) => value + 1)
  }

  const handleLogout = async () => {
    await signOutUser()
    setUser(null)
  }

  if (checkingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FDFBF7]">
        <div className="w-10 h-10 rounded-full border-4 border-emerald-100 border-t-emerald-700 animate-spin" />
      </div>
    )
  }

  if (isResetFlow) {
    return <ResetPasswordPage onDone={() => { setIsResetFlow(false); setUser(null) }} />
  }

  if (!user && isResetFlow) {
    return <ResetPasswordPage onDone={() => { setIsResetFlow(false); window.location.hash = '' }} />
  }

  if (!user) return <LoginPage onLoginSuccess={setUser} />

  const fixedSummary = calculateFixedCostsSummary(custosFixos)
  const custosFixosPendentes = !fixedSummary.configurado

const renderActivePage = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <DashboardPage
            user={user}
            custosFixosPendentes={custosFixosPendentes}
            custoHora={fixedSummary.custoHora}
            horasTrabalhadas={custosFixos.horasTrabalhadas}
            ingredientes={ingredientes}
            receitas={receitas}
            onNavigate={handleNavigate}
          />
        )
      case 'custos_fixos':
        return <CustosFixosPage config={custosFixos} onUpdateConfig={setCustosFixos} />
      case 'ingredientes':
        return (
          <IngredientesPage
            ingredientes={ingredientes}
            fornecedores={fornecedores}
            globalSearch={globalSearch}
            openCreateTrigger={openCreateTrigger}
            onChangeIngredientes={setIngredientes}
            onChangeFornecedores={setFornecedores}
          />
        )
      case 'embalagens':
        return (
          <EmbalagensPage
            embalagens={embalagens}
            fornecedores={fornecedores}
            globalSearch={globalSearch}
            openCreateTrigger={openCreateTrigger}
            onChangeEmbalagens={setEmbalagens}
            onChangeFornecedores={setFornecedores}
          />
        )
      case 'clientes':
        return <ClientesPage />
      case 'vendas':
        return <VendasPage />
      case 'encomendas':
        return <EncomendasKanbanPage />
      case 'fornecedores':
        return (
          <FornecedoresPage
            fornecedores={fornecedores}
            ingredientes={ingredientes}
            embalagens={embalagens}
            globalSearch={globalSearch}
            openCreateTrigger={openCreateTrigger}
            onChangeFornecedores={setFornecedores}
          />
        )
      case 'receitas':
        return (
          <ReceitasPage
            tipo="final"
            receitas={receitas}
            ingredientes={ingredientes}
            embalagens={embalagens}
            custoHora={fixedSummary.custoHora}
            openCreateTrigger={openCreateTrigger}
            onChangeReceitas={setReceitas}
            onChangeIngredientes={setIngredientes}
          />
        )
      case 'receitas_base':
        return (
          <ReceitasPage
            tipo="base"
            receitas={receitas}
            ingredientes={ingredientes}
            embalagens={embalagens}
            custoHora={fixedSummary.custoHora}
            openCreateTrigger={openCreateTrigger}
            onChangeReceitas={setReceitas}
            onChangeIngredientes={setIngredientes}
          />
        )
      default:
        return (
          <DashboardPage
            user={user}
            custosFixosPendentes={custosFixosPendentes}
            custoHora={fixedSummary.custoHora}
            horasTrabalhadas={custosFixos.horasTrabalhadas}
            ingredientes={ingredientes}
            receitas={receitas}
            onNavigate={handleNavigate}
          />
        )
    }
  }

  return (
    <div className="min-h-screen bg-[#FDFBF7] text-stone-900 flex md:flex-row">
      <Sidebar
        activeTab={activeTab}
        onTabChange={handleNavigate}
        user={user}
        onLogout={handleLogout}
      />

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button type="button" aria-label="Fechar menu" className="absolute inset-0 bg-stone-950/30" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-64 h-full">
            <Sidebar activeTab={activeTab} onTabChange={handleNavigate} user={user} onLogout={handleLogout} forceVisible />
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          activeTab={activeTab}
          user={user}
          globalSearch={globalSearch}
          onGlobalSearchChange={setGlobalSearch}
          onNavigate={handleNavigate}
          onLogout={handleLogout}
          onToggleMobileMenu={() => setMobileMenuOpen(true)}
        />
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 md:py-7 pb-24 md:pb-10">
          {renderActivePage()}
        </main>
      </div>

      <BottomNav activeTab={activeTab} onTabChange={handleNavigate} />
    </div>
  )
}

export default App
