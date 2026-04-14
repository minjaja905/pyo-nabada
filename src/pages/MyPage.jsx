import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export default function MyPage() {
  const { user, profile, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [myTickets, setMyTickets] = useState([])
  const [claimed, setClaimed] = useState([])
  const [tab, setTab] = useState('give') // 'give' | 'take'
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user) fetchHistory()
  }, [user])

  async function fetchHistory() {
    setLoading(true)
    const [{ data: given }, { data: taken }] = await Promise.all([
      supabase
        .from('tickets')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('transactions')
        .select('*, tickets(*)')
        .eq('taker_id', user.id)
        .order('created_at', { ascending: false }),
    ])
    setMyTickets(given ?? [])
    setClaimed(taken ?? [])
    setLoading(false)
  }

  async function handleDelete(ticketId) {
    if (!confirm('등록을 취소할까요?')) return
    await supabase.from('tickets').update({ status: 'expired' }).eq('id', ticketId)
    await fetchHistory()
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    navigate('/auth')
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
        <span className="text-4xl mb-3">👤</span>
        <p className="text-sm font-semibold text-gray-700 mb-4">로그인이 필요해요</p>
        <button
          onClick={() => navigate('/auth')}
          className="px-6 py-2.5 bg-navy text-white text-sm font-semibold rounded-xl"
        >
          로그인하기
        </button>
      </div>
    )
  }

  const statusLabel = { open: '대기 중', claimed: '수령 완료', expired: '취소됨' }
  const statusColor = {
    open: 'text-emerald-600 bg-emerald-50',
    claimed: 'text-navy bg-indigo-50',
    expired: 'text-muted bg-gray-100',
  }

  return (
    <div className="px-4 pt-5">
      {/* Pass card */}
      <div className="bg-gradient-to-br from-navy to-navy-light rounded-2xl p-5 mb-5 text-white relative overflow-hidden">
        <div className="absolute right-4 top-4 opacity-10 text-[80px] leading-none">🎫</div>
        <p className="text-xs text-white/60 mb-1">{user.email}</p>
        <div className="flex items-end gap-2">
          <span className="text-4xl font-bold">{profile?.pass_count ?? 0}</span>
          <span className="text-white/70 text-sm mb-1">패스 보유 중</span>
        </div>
        <p className="text-xs text-white/50 mt-2">
          티켓을 양도하면 패스가 쌓여요
        </p>
      </div>

      {/* Tab */}
      <div className="flex bg-gray-100 rounded-xl p-1 mb-4">
        <TabBtn active={tab === 'give'} onClick={() => setTab('give')} label={`내가 올린 티켓 ${myTickets.length}`} />
        <TabBtn active={tab === 'take'} onClick={() => setTab('take')} label={`내가 받은 티켓 ${claimed.length}`} />
      </div>

      {loading ? (
        <div className="flex flex-col gap-3">
          {[1, 2].map((i) => <div key={i} className="h-24 bg-white rounded-2xl animate-pulse" />)}
        </div>
      ) : tab === 'give' ? (
        myTickets.length === 0 ? (
          <Empty label="아직 올린 티켓이 없어요" sub="취소된 티켓이 생기면 등록해보세요!" />
        ) : (
          <div className="flex flex-col gap-3">
            {myTickets.map((t) => (
              <div key={t.id} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="font-bold text-gray-900 text-sm">
                      {t.from_station} → {t.to_station}
                    </p>
                    <p className="text-xs text-muted mt-0.5">
                      {t.date} {t.time?.slice(0, 5)} · {t.train_type} {t.train_no}
                    </p>
                  </div>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${statusColor[t.status]}`}>
                    {statusLabel[t.status]}
                  </span>
                </div>
                {t.status === 'open' && (
                  <button
                    onClick={() => handleDelete(t.id)}
                    className="text-xs text-muted underline"
                  >
                    등록 취소
                  </button>
                )}
              </div>
            ))}
          </div>
        )
      ) : (
        claimed.length === 0 ? (
          <Empty label="아직 받은 티켓이 없어요" sub="홈에서 원하는 구간을 찾아보세요!" />
        ) : (
          <div className="flex flex-col gap-3">
            {claimed.map((tx) => {
              const t = tx.tickets
              if (!t) return null
              return (
                <div key={tx.id} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                  <p className="font-bold text-gray-900 text-sm mb-0.5">
                    {t.from_station} → {t.to_station}
                  </p>
                  <p className="text-xs text-muted mb-3">
                    {t.date} {t.time?.slice(0, 5)} · {t.train_type} {t.train_no}호 · {t.car_no}호차 {t.seat_no}번
                  </p>
                  <div className="bg-navy/5 rounded-xl px-3 py-2.5">
                    <p className="text-xs text-muted">연락처</p>
                    <p className="text-sm font-semibold text-navy mt-0.5">
                      {t.contact_type === 'kakao' ? '카카오톡: ' : t.contact_type === 'sms' ? '문자: ' : '앱 내 메시지'}
                      {t.contact_value}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        )
      )}

      <button
        onClick={handleLogout}
        className="w-full mt-8 py-3 rounded-xl border border-gray-200 text-sm text-muted font-medium"
      >
        로그아웃
      </button>
    </div>
  )
}

function TabBtn({ active, onClick, label }) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-all ${
        active ? 'bg-white text-navy shadow-sm' : 'text-muted'
      }`}
    >
      {label}
    </button>
  )
}

function Empty({ label, sub }) {
  return (
    <div className="flex flex-col items-center py-12 text-center">
      <span className="text-3xl mb-2">🎫</span>
      <p className="text-sm font-semibold text-gray-700 mb-1">{label}</p>
      <p className="text-xs text-muted">{sub}</p>
    </div>
  )
}
