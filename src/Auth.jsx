import React, { useState } from 'react'
import { supabase } from './supabaseClient'
import { MessageSquare } from 'lucide-react'

export default function Auth() {
  const [isRegister, setIsRegister] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleAuth = async (e) => {
    e.preventDefault()
    setAuthError('')
    const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '')

    if (cleanUsername.length < 3) {
      setAuthError('Kullanıcı adı en az 3 karakter (harf, rakam veya _) olmalıdır.')
      return
    }
    if (password.length < 6) {
      setAuthError('Şifre en az 6 karakter olmalıdır.')
      return
    }

    setLoading(true)
    const fakeEmail = `${cleanUsername}@blink.app`

    if (isRegister) {
      const { data: existing } = await supabase
        .from('profiles')
        .select('username')
        .eq('username', cleanUsername)
        .maybeSingle()

      if (existing) {
        setAuthError('Bu kullanıcı adı zaten alınmış, başka bir tane dene.')
        setLoading(false)
        return
      }

      const { error } = await supabase.auth.signUp({
        email: fakeEmail,
        password: password,
      })
      if (error) setAuthError(error.message)
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: fakeEmail,
        password: password,
      })
      if (error) setAuthError('Kullanıcı adı veya şifre hatalı.')
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-600 to-teal-800 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8">
        <div className="flex items-center justify-center gap-2 mb-6">
          <div className="bg-emerald-500 p-3 rounded-xl text-white">
            <MessageSquare size={28} />
          </div>
          <h1 className="text-3xl font-bold text-gray-800 tracking-tight">Blink</h1>
        </div>

        <p className="text-center text-gray-500 text-sm mb-6">
          {isRegister
            ? 'Benzersiz kullanıcı adını seç ve saniyeler içinde katıl.'
            : 'Kullanıcı adın ve şifrenle sohbete devam et.'}
        </p>

        <form onSubmit={handleAuth} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Kullanıcı Adı</label>
            <input
              type="text"
              required
              placeholder="örnek: ahmet_34"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Şifre</label>
            <input
              type="password"
              required
              placeholder="En az 6 karakter"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition"
            />
          </div>

          {authError && (
            <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg border border-red-200">
              {authError}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 rounded-xl transition shadow-md disabled:opacity-50"
          >
            {loading ? 'İşleniyor...' : isRegister ? 'Kayıt Ol' : 'Giriş Yap'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={() => {
              setIsRegister(!isRegister)
              setAuthError('')
            }}
            className="text-sm text-emerald-600 hover:underline font-medium"
          >
            {isRegister ? 'Zaten hesabın var mı? Giriş yap' : 'Hesabın yok mu? Hemen kayıt ol'}
          </button>
        </div>
      </div>
    </div>
  )
}
