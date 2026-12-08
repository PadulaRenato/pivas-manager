import React, { useState } from 'react'
import { Eye, EyeOff, Loader2, Sparkles, ShieldCheck, User as UserIcon, CheckCircle2 } from 'lucide-react'
import { AuthUser } from '../types'
import { resetPassword, signInLocalDemo, signInWithEmail, signUpWithEmail } from '../services/atelierService'

interface LoginPageProps {
  onLoginSuccess: (user: AuthUser) => void
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')
    setLoading(true)

    try {
      if (mode === 'login') {
        const user = await signInWithEmail(email, password)
        onLoginSuccess(user)
      } else if (mode === 'forgot') {
        await resetPassword(email)
        setSuccessMsg('E-mail enviado! Verifique sua caixa de entrada e clique no link para redefinir sua senha.')
        setMode('login')
      } else {
        if (!name.trim()) throw new Error('Informe seu nome.')
        const res = await signUpWithEmail({ name, email, password, role: 'admin' })
        if (res.user) {
          onLoginSuccess(res.user)
        } else if (res.needsEmailConfirmation) {
          setSuccessMsg('Conta criada! Verifique seu e-mail para confirmar o cadastro ou entre usando o acesso rápido abaixo.')
          setMode('login')
        }
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Não foi possível entrar. Verifique seus dados.')
    } finally {
      setLoading(false)
    }
  }

  const handleQuickDemo = (role: 'admin' | 'usuario') => {
    const user = signInLocalDemo(role)
    onLoginSuccess(user)
  }

  return (
    <div className="min-h-screen flex bg-white text-stone-900">
      {/* Left Side — Confectionery Editorial Visual Panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gradient-to-br from-[#0B3721] via-[#115833] to-[#1D824E] text-white flex-col justify-between p-12">
        {/* Decorative ambient circles */}
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-emerald-400/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-20 w-[28rem] h-[28rem] rounded-full bg-amber-400/15 blur-3xl pointer-events-none" />

        {/* Decorative SVG Chocolates Pattern */}
        <svg
          className="absolute inset-0 w-full h-full opacity-[0.07] pointer-events-none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="chocolate-grid" width="80" height="80" patternUnits="userSpaceOnUse">
              <circle cx="20" cy="20" r="10" fill="currentColor" />
              <rect x="48" y="44" width="22" height="22" rx="6" fill="currentColor" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#chocolate-grid)" />
        </svg>

        {/* Top Badge */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center font-black text-xl text-amber-300 shadow-lg">
            P
          </div>
          <div>
            <span className="font-extrabold text-xl tracking-tight">Pivas Manager</span>
            <span className="block text-xs text-emerald-100/80 font-medium">
              Chocolatier &amp; Confeitaria Profissional
            </span>
          </div>
        </div>

        {/* Center Illustration Card */}
        <div className="relative z-10 my-auto max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-xs font-semibold text-amber-200">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Gestão Inteligente de Receitas &amp; Custos</span>
          </div>

          <h2 className="text-4xl font-black leading-tight tracking-tight">
            Precifique com confiança.
            <span className="block text-amber-300">Lucre com clareza.</span>
          </h2>

          <p className="text-sm text-emerald-100/90 leading-relaxed">
            Controle os custos fixos do seu ateliê, insumos com cálculo automático por grama ou unidade, embalagens, fornecedores e fichas técnicas completas.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15">
              <p className="text-xs font-semibold text-emerald-200">Custo Unitário</p>
              <p className="text-lg font-extrabold mt-0.5">Automático</p>
              <p className="text-[11px] text-emerald-100/75 mt-0.5">Conversão g, kg, ml, L e un</p>
            </div>
            <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15">
              <p className="text-xs font-semibold text-emerald-200">Receitas Base</p>
              <p className="text-lg font-extrabold mt-0.5">Reutilizáveis</p>
              <p className="text-[11px] text-emerald-100/75 mt-0.5">Recheios e massas integrados</p>
            </div>
          </div>
        </div>

        {/* Footer Quote */}
        <div className="relative z-10 text-xs text-emerald-100/70 flex items-center justify-between border-t border-white/15 pt-5">
          <span>Pivas Chocolate Manager • PWA Multi-dispositivos</span>
          <span>Sincronizado em nuvem</span>
        </div>
      </div>

      {/* Right Side — Login / Register Form */}
      <div className="flex-1 flex flex-col justify-center px-6 sm:px-12 lg:px-20 py-10 bg-white">
        <div className="w-full max-w-md mx-auto space-y-7">
          {/* Brand Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center text-white font-black text-xl shadow-sm">
              P
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xl font-black tracking-tight text-brand-700">Pivas</span>
                <span className="text-xl font-black tracking-tight text-amber-500">Manager</span>
              </div>
              <p className="text-[11px] text-stone-500 font-medium">
                Precifique com confiança. Lucre com clareza.
              </p>
            </div>
          </div>

          {/* Heading */}
          <div>
            <h1 className="text-2xl font-extrabold text-stone-900 tracking-tight">
              {mode === 'login' ? 'Entrar' : mode === 'forgot' ? 'Redefinir senha' : 'Criar conta'}
            </h1>
            <p className="text-sm text-stone-500 mt-1">
              {mode === 'login'
                ? 'Use seu e-mail e senha para acessar o sistema.'
                : mode === 'forgot'
                ? 'Informe seu e-mail e enviaremos um link para redefinir sua senha.'
                : 'Cadastre seu acesso para gerenciar sua confeitaria.'}
            </p>
          </div>

          {/* Feedback Alerts */}
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 rounded-xl bg-brand-50 border border-brand-200 text-xs font-medium text-brand-800 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-brand-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Nome completo <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex.: Juliana Piva"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15 transition-all"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                E-mail <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15 transition-all"
              />
            </div>

            {(mode === 'login' || mode === 'forgot') && !showPassword || mode === 'register' ? null : null}

            {mode !== 'forgot' && (
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Senha <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-3.5 pr-11 py-2.5 text-sm bg-white border border-stone-300 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Mostrar senha"
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-700 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-brand-600 hover:bg-brand-700 active:scale-[0.99] disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-sm transition-all flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{mode === 'login' ? 'Entrar' : mode === 'forgot' ? 'Enviar link de redefinição' : 'Criar minha conta'}</span>
            </button>

            {mode === 'login' && (
              <button
                type="button"
                onClick={() => { setMode('forgot'); setErrorMsg(''); setSuccessMsg('') }}
                className="w-full text-center text-xs text-brand-700 hover:underline font-medium"
              >
                Esqueci minha senha
              </button>
            )}
          </form>

          {/* Mode Toggle */}
          {import.meta.env.DEV && <div className="text-center text-xs text-stone-500">
            {mode === 'forgot' ? (
              <p>
                <button type="button" onClick={() => { setMode('login'); setErrorMsg('') }} className="font-bold text-brand-700 hover:underline">
                  Voltar para o login
                </button>
              </p>
            ) : mode === 'login' ? (
              <p>
                Ainda não tem conta?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register')
                    setErrorMsg('')
                  }}
                  className="font-bold text-brand-700 hover:underline"
                >
                  Criar acesso agora
                </button>
              </p>
            ) : (
              <p>
                Já possui cadastro?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('login')
                    setErrorMsg('')
                  }}
                  className="font-bold text-brand-700 hover:underline"
                >
                  Voltar para o login
                </button>
              </p>
            )}
          </div>}

          {/* Quick Access Divider */}
          {import.meta.env.DEV && <div className="pt-4 border-t border-stone-200 space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400 text-center">
              Acesso Rápido da Equipe
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleQuickDemo('admin')}
                className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-brand-200 bg-brand-50/70 hover:bg-brand-100/70 text-brand-800 text-xs font-bold transition-colors"
              >
                <ShieldCheck className="w-4 h-4 text-brand-600" />
                <span>Entrar como Admin</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemo('usuario')}
                className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 text-xs font-bold transition-colors"
              >
                <UserIcon className="w-4 h-4 text-stone-500" />
                <span>Entrar como Usuário</span>
              </button>
            </div>
          </div>}
        </div>
      </div>
    </div>
  )
}
