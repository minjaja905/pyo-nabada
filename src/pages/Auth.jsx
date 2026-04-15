import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from 'firebase/auth'
import { doc, setDoc, serverTimestamp } from 'firebase/firestore'
import { auth, db } from '../lib/firebase'

export default function Auth() {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      if (mode === 'signup') {
        const { user } = await createUserWithEmailAndPassword(auth, email, password)
        await setDoc(doc(db, 'profiles', user.uid), {
          email: user.email,
          pass_count: 3,
          createdAt: serverTimestamp(),
        })
        navigate('/')
      } else {
        await signInWithEmailAndPassword(auth, email, password)
        navigate('/')
      }
    } catch (err) {
      const msg = {
        'auth/email-already-in-use': '이미 사용 중인 이메일이에요.',
        'auth/invalid-credential': '이메일 또는 비밀번호를 확인해주세요.',
        'auth/weak-password': '비밀번호는 6자 이상이어야 해요.',
      }
      setError(msg[err.code] ?? '오류가 발생했어요. 다시 시도해주세요.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="app-shell">
      <div className="flex-1 flex flex-col justify-center px-6 py-10">

        {/* Logo area */}
        <div className="mb-10 text-center">
          <div
            className="inline-flex items-center justify-center w-20 h-20 rounded-3xl mb-4 text-4xl"
            style={{ background: 'linear-gradient(135deg, #0B2A6B, #1A3D8A)' }}
          >
            🚄
          </div>
          <h1
            className="text-3xl text-gray-900 tracking-tight mb-1"
            style={{ fontWeight: 800, fontFamily: 'Pretendard, sans-serif' }}
          >
            표나바다
          </h1>
          <p className="text-sm text-muted">기차 티켓을 바통 터치!</p>
        </div>

        {/* Mode tab */}
        <div className="flex bg-gray-100 rounded-2xl p-1 mb-5">
          {['login', 'signup'].map((m) => (
            <button
              key={m}
              onClick={() => { setMode(m); setError('') }}
              className="flex-1 py-2.5 rounded-xl text-sm font-bold transition-all"
              style={mode === m ? { background: '#fff', color: '#0B2A6B', boxShadow: '0 1px 4px rgba(0,0,0,0.1)' } : { color: '#8B95A8' }}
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
            className="w-full px-4 py-4 rounded-2xl border border-gray-200 text-sm bg-white focus:outline-none focus:border-navy focus:ring-2 focus:ring-navy/10 transition-all"
          />
          <input
            type="password"
            placeholder="비밀번호 (6자 이상)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            className="w-full px-4 py-4 rounded-2xl border border-gray-200 text-sm bg-white focus:outline-none focus:border-navy focus:ring-2 focus:ring-navy/10 transition-all"
          />

          {error && (
            <div className="bg-red-50 border border-red-100 rounded-2xl px-4 py-3">
              <p className="text-sm text-red-500 text-center font-medium">{error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 rounded-2xl text-white font-bold text-sm mt-1 active:scale-95 transition-all disabled:opacity-60"
            style={{ background: '#0B2A6B' }}
          >
            {loading ? '처리 중...' : mode === 'login' ? '로그인 →' : '회원가입 →'}
          </button>
        </form>

        {mode === 'signup' && (
          <div className="mt-5 bg-indigo-50 rounded-2xl p-4 text-center">
            <p className="text-sm font-bold text-navy mb-0.5">🎁 패스 3개 즉시 지급!</p>
            <p className="text-xs text-muted">가입하면 바로 티켓을 수령할 수 있어요.</p>
          </div>
        )}
      </div>
    </div>
  )
}
