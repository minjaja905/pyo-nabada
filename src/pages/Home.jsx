import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  collection, query, where, getDocs,
  doc, runTransaction, serverTimestamp, addDoc,
} from 'firebase/firestore'
import { db } from '../lib/firebase'
import { useAuth } from '../context/AuthContext'
import { STATIONS } from '../utils/cancellationFee'
import TicketCard from '../components/TicketCard'
import { lazy, Suspense } from 'react'
const DevSeed = import.meta.env.DEV ? lazy(() => import('../components/DevSeed')) : null

export default function Home() {
  const { user, profile, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [claimingId, setClaimingId] = useState(null)
  const [toast, setToast] = useState('')
  const [fromFilter, setFromFilter] = useState('')
  const [toFilter, setToFilter] = useState('')
  const [dateFilter, setDateFilter] = useState('')
  const [timeFilter, setTimeFilter] = useState('')
  const [bannerOpen, setBannerOpen] = useState(() => localStorage.getItem('banner_closed') !== '1')

  useEffect(() => { fetchTickets() }, [fromFilter, toFilter, dateFilter, timeFilter, user])

  async function fetchTickets() {
    setLoading(true)
    try {
      // orderBy 제거 → 복합 인덱스 불필요, 클라이언트에서 정렬
      const constraints = [where('status', '==', 'open')]
      if (fromFilter) constraints.push(where('from_station', '==', fromFilter))
      if (toFilter) constraints.push(where('to_station', '==', toFilter))
      if (dateFilter) constraints.push(where('date', '==', dateFilter))

      const snap = await getDocs(query(collection(db, 'tickets'), ...constraints))
      let all = snap.docs.map((d) => ({ id: d.id, ...d.data() }))

      // 날짜·시간 오름차순 클라이언트 정렬
      all.sort((a, b) => {
        const da = `${a.date}${a.time}`
        const db_ = `${b.date}${b.time}`
        return da < db_ ? -1 : da > db_ ? 1 : 0
      })

      // 시간 필터 (클라이언트)
      if (timeFilter) {
        all = all.filter((t) => t.time >= timeFilter + ':00')
      }

      // dev: 시드 데이터 포함 / prod: 내 티켓 제외
      const filtered = import.meta.env.DEV
        ? all.filter((t) => t.user_id !== user?.uid || t.user_id === 'seed-test-user-001')
        : user ? all.filter((t) => t.user_id !== user.uid) : all

      setTickets(filtered)
    } catch (e) {
      console.error('티켓 로드 오류:', e)
    } finally {
      setLoading(false)
    }
  }

  async function handleClaim(ticket) {
    if (!user) { navigate('/auth'); return }
    if ((profile?.pass_count ?? 0) < 1) {
      showToast('패스가 부족해요. 티켓을 먼저 양도해보세요!')
      return
    }

    setClaimingId(ticket.id)
    try {
      await runTransaction(db, async (tx) => {
        const ticketRef = doc(db, 'tickets', ticket.id)
        const takerRef = doc(db, 'profiles', user.uid)
        const giverRef = doc(db, 'profiles', ticket.user_id)

        const [ticketSnap, takerSnap, giverSnap] = await Promise.all([
          tx.get(ticketRef), tx.get(takerRef), tx.get(giverRef),
        ])

        if (ticketSnap.data()?.status !== 'open') throw new Error('already_claimed')
        if (takerSnap.data()?.pass_count < 1) throw new Error('no_pass')

        tx.update(ticketRef, { status: 'claimed' })
        tx.update(takerRef, { pass_count: takerSnap.data().pass_count - 1 })
        tx.update(giverRef, { pass_count: giverSnap.data().pass_count + 1 })
      })

      await addDoc(collection(db, 'transactions'), {
        ticket_id: ticket.id,
        giver_id: ticket.user_id,
        taker_id: user.uid,
        createdAt: serverTimestamp(),
        ticket_snapshot: ticket,
      })

      await refreshProfile()
      await fetchTickets()
      const contactLabel = ticket.contact_type === 'kakao' ? '카카오' : ticket.contact_type === 'sms' ? '문자' : '앱'
      showToast(`수령 완료! ${contactLabel}로 연락해주세요.`)
    } catch (err) {
      if (err.message === 'already_claimed') showToast('이미 수령된 티켓이에요.')
      else showToast('오류가 발생했어요. 다시 시도해주세요.')
    } finally {
      setClaimingId(null)
    }
  }

  function showToast(msg) {
    setToast(msg)
    setTimeout(() => setToast(''), 3500)
  }

  const hasFilter = fromFilter || toFilter || dateFilter || timeFilter

  return (
    <div className="px-4 pt-4">
      {DevSeed && (
        <Suspense fallback={null}>
          <DevSeed />
        </Suspense>
      )}

      {/* Banner */}
      <div
        className="rounded-3xl mb-4 text-white relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #0B2A6B 0%, #1A3D8A 55%, #3D2440 100%)' }}
      >
        {/* Banner header — always visible */}
        <button
          onClick={() => {
            const next = !bannerOpen
            setBannerOpen(next)
            localStorage.setItem('banner_closed', next ? '0' : '1')
          }}
          className="w-full flex items-center justify-between px-5 py-4"
        >
          <span className="text-xs font-semibold text-white/70">이렇게 사용해요</span>
          <span className="text-white/50 text-sm">{bannerOpen ? '∧' : '∨'}</span>
        </button>

        {/* Collapsible body */}
        {bannerOpen && (
          <div className="px-5 pb-5">
            <div className="absolute -right-4 -top-4 text-[90px] opacity-10 leading-none select-none">🚄</div>
            <div className="flex items-center gap-2">
              <Step icon="🎫" text="내가 취소할 표 서버에 등록" />
              <Arrow />
              <Step icon="✨" text="등록하면, 패스 1개 적립" />
              <Arrow />
              <Step icon="🙌" text="내가 기차 타야할 때, 원하는 표 수령" />
            </div>
            <div className="mt-4 pt-3.5 border-t border-white/10">
              <p className="text-xs text-white/60 leading-relaxed">
                취소표를 양도하면 <span className="text-white font-bold">패스 1개</span>가 쌓여요.<br />
                패스로 다른 사람의 표를 <span className="text-white font-bold">수수료 없이</span> 수령할 수 있어요.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Filter */}
      <div className="bg-white rounded-3xl p-4 mb-4" style={{ boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
        <p className="text-[11px] font-bold text-muted mb-2.5 uppercase tracking-wide">구간·날짜 필터</p>
        <div className="flex gap-2 mb-2">
          <StationSelect value={fromFilter} onChange={setFromFilter} placeholder="출발역" />
          <StationSelect value={toFilter} onChange={setToFilter} placeholder="도착역" />
        </div>
        <div className="flex gap-2">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="flex-1 px-3.5 py-2.5 rounded-2xl border border-gray-200 text-sm focus:outline-none focus:border-navy transition-all bg-gray-50"
          />
          <select
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value)}
            className="flex-1 px-3 py-2.5 rounded-2xl border border-gray-200 text-sm focus:outline-none focus:border-navy transition-all bg-gray-50 appearance-none"
          >
            <option value="">출발 시간대</option>
            {['05','06','07','08','09','10','11','12','13','14','15','16','17','18','19','20','21','22'].map((h) => (
              <option key={h} value={h}>{h}시 이후</option>
            ))}
          </select>
        </div>
        {hasFilter && (
          <button
            onClick={() => { setFromFilter(''); setToFilter(''); setDateFilter(''); setTimeFilter('') }}
            className="mt-2.5 text-xs text-muted font-medium underline"
          >
            필터 초기화
          </button>
        )}
      </div>

      <p className="text-[11px] font-bold text-muted mb-3 uppercase            
  tracking-wide px-1">                        
    양도받을 수 있는 패스 목록 {loading ? '' : `· ${tickets.length}건`}
      </p>                                        
       <p className="text-[10px] text-muted mb-1 px-1">                             
    역과 날짜를 선택하면, 자동으로 필터가 적용돼요.
      </p>                         
      

      {loading ? (
        <div className="flex flex-col gap-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 bg-white rounded-3xl animate-pulse opacity-60" />
          ))}
        </div>
      ) : tickets.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="text-6xl mb-4">🚂</div>
          <p className="text-base font-extrabold text-gray-800 mb-1">
            {hasFilter ? '조건에 맞는 티켓이 없어요' : '아직 등록된 티켓이 없어요'}
          </p>
          <p className="text-sm text-muted">취소된 기차표, 등록 탭에서 올려보세요!</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3 pb-4">
          {tickets.map((t) => (
            <TicketCard
              key={t.id}
              ticket={t}
              onClaim={handleClaim}
              canClaim={!!user && (profile?.pass_count ?? 0) >= 1}
              loading={claimingId === t.id}
            />
          ))}
        </div>
      )}

      {toast && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-[390px] bg-gray-900 text-white text-sm rounded-2xl px-4 py-3 shadow-lg z-50 text-center font-medium">
          {toast}
        </div>
      )}
    </div>
  )
}

function Step({ icon, text }) {
  return (
    <div className="flex-1 flex flex-col items-center gap-1.5">
      {/* 아이콘 크기: text-2xl → text-xl / text-3xl 등으로 변경 */}
      <span className="text-2xl">{icon}</span>
      {/* 글자 크기: text-[10px] 숫자 변경 / letterSpacing 추가 가능 */}
      <span
        className="text-[10px] font-semibold text-white/80 text-center leading-tight"
        style={{ letterSpacing: '0px' /* 간격 조절: '0.5px', '1px' 등 */ }}
      >
        {text}
      </span>
    </div>
  )
}

function Arrow() {
  return <span className="text-white/30 text-sm mb-4">›</span>
}

function StationSelect({ value, onChange, placeholder }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="flex-1 px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-navy transition-all bg-white appearance-none"
    >
      <option value="">{placeholder}</option>
      {STATIONS.map((s) => <option key={s} value={s}>{s}</option>)}
    </select>
  )
}
