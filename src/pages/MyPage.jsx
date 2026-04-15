import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { collection, query, where, getDocs, doc, updateDoc } from 'firebase/firestore'
import { signOut } from 'firebase/auth'
import { auth, db } from '../lib/firebase'
import { useAuth } from '../context/AuthContext'

export default function MyPage() {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const [myTickets, setMyTickets] = useState([])
  const [claimed, setClaimed] = useState([])
  const [tab, setTab] = useState('give')
  const [loading, setLoading] = useState(true)

  useEffect(() => { if (user) fetchHistory() }, [user])

  async function fetchHistory() {
    setLoading(true)
    try {
      const [givenSnap, takenSnap] = await Promise.all([
        getDocs(query(collection(db, 'tickets'), where('user_id', '==', user.uid))),
        getDocs(query(collection(db, 'transactions'), where('taker_id', '==', user.uid))),
      ])
      const given = givenSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
      const taken = takenSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
      given.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0))
      taken.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0))
      setMyTickets(given)
      setClaimed(taken)
    } catch (e) {
      console.error('히스토리 로드 오류:', e)
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(ticketId) {
    if (!confirm('등록을 취소할까요?')) return
    await updateDoc(doc(db, 'tickets', ticketId), { status: 'expired' })
    await fetchHistory()
  }

  async function handleLogout() {
    await signOut(auth)
    navigate('/auth')
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
        <span className="text-4xl mb-3">👤</span>
        <p className="text-sm font-semibold text-gray-700 mb-4">로그인이 필요해요</p>
        <button onClick={() => navigate('/auth')} className="px-6 py-2.5 bg-navy text-white text-sm font-semibold rounded-xl">
          로그인하기
        </button>
      </div>
    )
  }

  const statusLabel = { open: '대기 중', claimed: '수령 완료', expired: '취소됨' }
  const statusColor = { open: 'text-emerald-600 bg-emerald-50', claimed: 'text-navy bg-indigo-50', expired: 'text-muted bg-gray-100' }

  return (
    <div className="px-4 pt-5">
      {/* Pass card */}
      <div
        className="rounded-3xl p-5 mb-5 text-white relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #0B2A6B 0%, #1A3D8A 60%, #144999 100%)' }}
      >
        <div className="absolute -right-3 -top-3 text-[90px] opacity-10 leading-none select-none">🚄</div>
        <p className="text-[11px] text-white/50 mb-3 truncate">{user.email}</p>
        <div className="flex items-end gap-2 mb-1">
          <span className="text-5xl font-extrabold leading-none">{profile?.pass_count ?? 0}</span>
          <span className="text-white/60 text-sm mb-1 font-medium">패스 보유 중</span>
        </div>
        <p className="text-xs text-white/40 mt-3">티켓을 양도하면 패스가 쌓여요 ✨</p>
      </div>

      {/* Tabs */}
      <div className="flex bg-white rounded-2xl p-1 mb-4" style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
        <TabBtn active={tab === 'give'} onClick={() => setTab('give')} label={`내가 올린 ${myTickets.length}`} />
        <TabBtn active={tab === 'take'} onClick={() => setTab('take')} label={`내가 받은 ${claimed.length}`} />
      </div>

      {loading ? (
        <div className="flex flex-col gap-3">
          {[1, 2].map((i) => <div key={i} className="h-24 bg-white rounded-3xl animate-pulse opacity-60" />)}
        </div>
      ) : tab === 'give' ? (
        myTickets.length === 0
          ? <Empty label="아직 올린 티켓이 없어요" sub="취소된 티켓이 생기면 등록해보세요!" />
          : (
            <div className="flex flex-col gap-3">
              {myTickets.map((t) => (
                <div key={t.id} className="bg-white rounded-3xl p-4" style={{ boxShadow: '0 2px 10px rgba(0,0,0,0.06)' }}>
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <p className="font-bold text-gray-900 text-sm">{t.from_station} → {t.to_station}</p>
                      <p className="text-xs text-muted mt-0.5">{t.date} {t.time?.slice(0, 5)} · {t.train_type} {t.train_no}</p>
                    </div>
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${statusColor[t.status]}`}>
                      {statusLabel[t.status]}
                    </span>
                  </div>
                  {t.status === 'open' && (
                    <button onClick={() => handleDelete(t.id)} className="text-xs text-muted underline">등록 취소</button>
                  )}
                </div>
              ))}
            </div>
          )
      ) : (
        claimed.length === 0
          ? <Empty label="아직 받은 티켓이 없어요" sub="홈에서 원하는 구간을 찾아보세요!" />
          : (
            <div className="flex flex-col gap-3">
              {claimed.map((tx) => {
                const t = tx.ticket_snapshot
                if (!t) return null
                return (
                  <div key={tx.id} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                    <p className="font-bold text-gray-900 text-sm mb-0.5">{t.from_station} → {t.to_station}</p>
                    <p className="text-xs text-muted mb-3">{t.date} {t.time?.slice(0, 5)} · {t.train_type} {t.train_no}호 · {t.car_no}호차 {t.seat_no}번</p>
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

      <button onClick={handleLogout} className="w-full mt-8 py-3.5 rounded-2xl border border-gray-200 text-sm text-muted font-semibold bg-white">
        로그아웃
      </button>
    </div>
  )
}

function TabBtn({ active, onClick, label }) {
  return (
    <button
      onClick={onClick}
      className="flex-1 py-2.5 rounded-xl text-xs font-bold transition-all"
      style={active ? { background: '#0B2A6B', color: '#fff' } : { color: '#8B95A8' }}
    >
      {label}
    </button>
  )
}

function Empty({ label, sub }) {
  return (
    <div className="flex flex-col items-center py-16 text-center">
      <span className="text-5xl mb-3">🚄</span>
      <p className="text-base font-extrabold text-gray-800 mb-1">{label}</p>
      <p className="text-sm text-muted">{sub}</p>
    </div>
  )
}
