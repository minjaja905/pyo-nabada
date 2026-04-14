import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function Auth() {
  const [mode, setMode] = useState('login') // 'login' | 'signup'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    if (mode === 'signup') {
      const { data, error: signUpError } = await supabase.auth.signUp({ email, password })
      if (signUpError) { setError(signUpError.message); setLoading(false); return }

      // 프로필 생성 (패스 3개)
      if (data.user) {
        await supabase.from('profiles').upsert({
          id: data.user.id,
          pass_count: 3,
        })
      }
      setDone(true)
    } else {
      const { error: loginError } = await supabase.auth.signInWithPassword({ email, password })
      if (loginError) { setError('이메일 또는 비밀번호가 올바르지 않습니다.'); setLoading(false); return }
      navigate('/')
    }
    setLoading(false)
  }

  if (done) {
    return (
      <div className="app-shell">
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
          <div className="text-5xl mb-4">📬</div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">확인 메일을 보냈어요</h2>
          <p className="text-sm text-muted mb-6">
            {email}로 전송된 링크를 클릭하면<br />패스 3개와 함께 시작됩니다.
          </p>
          <button
            onClick={() => { setMode('login'); setDone(false) }}
            className="text-sm text-navy font-semibold"
          >
            로그인하러 가기
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <div className="flex-1 flex flex-col justify-center px-6 py-12">
        {/* Logo */}
        <div className="mb-10 text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-navy mb-3">
            <span className="text-2xl">🎫</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">표나바다</h1>
          <p className="text-sm text-muted mt-1">기차 티켓을 바통 터치!</p>
        </div>

        {/* Tab */}
        <div className="flex bg-gray-100 rounded-xl p-1 mb-6">
          {['login', 'signup'].map((m) => (
            <button
              key={m}
              onClick={() => { setMode(m); setError('') }}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
                mode === m ? 'bg-white text-navy shadow-sm' : 'text-muted'
              }`}
            >
              {m === 'login' ? '로그인' : '회원가입'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            type="email"
            placeholder="이메일"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full px-4 py-3.5 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none focus:border-navy focus:ring-2 focus:ring-navy/10 transition-all"
          />
          <input
            type="password"
            placeholder="비밀번호 (6자 이상)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            className="w-full px-4 py-3.5 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none focus:border-navy focus:ring-2 focus:ring-navy/10 transition-all"
          />

          {error && (
            <p className="text-sm text-rail-red text-center">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-navy text-white font-semibold text-sm mt-1 active:scale-95 transition-all disabled:opacity-60"
          >
            {loading ? '처리 중...' : mode === 'login' ? '로그인' : '회원가입'}
          </button>
        </form>

        {mode === 'signup' && (
          <p className="text-xs text-muted text-center mt-4">
            가입 시 패스 3개가 자동으로 지급됩니다 🎉
          </p>
        )}
      </div>
    </div>
  )
}
