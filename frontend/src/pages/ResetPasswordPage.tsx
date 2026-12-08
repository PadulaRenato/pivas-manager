import React, { useState } from 'react'
import { Eye, EyeOff, Loader2, CheckCircle2 } from 'lucide-react'
import { updatePassword } from '../services/atelierService'

interface ResetPasswordPageProps {
  onDone: () => void
}

export const ResetPasswordPage: React.FC<ResetPasswordPageProps> = ({ onDone }) => {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [done, setDone] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    if (password.length < 6) return setErrorMsg('A senha deve ter pelo menos 6 caracteres.')
    if (password !== confirm) return setErrorMsg('As senhas não coincidem.')
    setLoading(true)
    try {
      await updatePassword(password)
      setDone(true)
      setTimeout(onDone, 2500)
    } catch (err: any) {
      setErrorMsg(err?.message || 'Não foi possível redefinir a senha.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FDFBF7] px-4">
      <div className="w-full max-w-sm space-y-6">
        <div>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center text-white font-black text-xl shadow-sm">P</div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xl font-black tracking-tight text-brand-700">Pivas</span>
                <span className="text-xl font-black tracking-tight text-amber-500">Manager</span>
              </div>
            </div>
          </div>
          <h1 className="text-2xl font-extrabold text-stone-900 tracking-tight">Nova senha</h1>
          <p className="text-sm text-stone-500 mt-1">Escolha uma senha segura para sua conta.</p>
        </div>

        {done ? (
          <div className="p-4 rounded-xl bg-brand-50 border border-brand-200 text-sm font-medium text-brand-800 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-brand-600 shrink-0" />
            <span>Senha redefinida com sucesso! Redirecionando...</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">{errorMsg}</div>
            )}

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">Nova senha <span className="text-red-500">*</span></label>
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
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-700">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">Confirmar senha <span className="text-red-500">*</span></label>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15 transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-brand-600 hover:bg-brand-700 active:scale-[0.99] disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-sm transition-all flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Salvar nova senha</span>
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
