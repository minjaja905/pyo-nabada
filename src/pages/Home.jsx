import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  collection, query, where, orderBy, getDocs,
  doc, runTransaction, serverTimestamp, addDoc,
} from 'firebase/firestore'
import { db } from '../lib/firebase'
import { useAuth } from '../context/AuthContext'
import { STATIONS } from '../utils/cancellationFee'
import TicketCard from '../components/TicketCard'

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

  useEffect(() => { fetchTickets() }, [fromFilter, toFilter, dateFilter, user])

  async function fetchTickets() {
    setLoading(true)
    const constraints = [where('status', '==', 'open'), orderBy('date'), orderBy('time')]
    if (fromFilter) constraints.push(where('from_station', '==', fromFilter))
    if (toFilter) constraints.push(where('to_station', '==', toFilter))
    if (dateFilter) constraints.push(where('date', '==', dateFilter))

    const snap = await getDocs(query(collection(db, 'tickets'), ...constraints))
    const all = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
    setTickets(user ? all.filter((t) => t.user_id !== user.uid) : all)
    setLoading(false)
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

  const hasFilter = fromFilter || toFilter || dateFilter

  return (
    <div className="px-4 pt-5">
      <div className="bg-gradient-to-r from-navy to-navy-light rounded-2xl p-4 mb-5 text-white">
        <p className="text-xs text-white/60 mb-0.5">기차 티켓을 바통 터치!</p>
        <p className="font-bold text-base">양도 티켓을 패스 1개로 수령해요</p>
      </div>

      <div className="bg-white rounded-2xl p-4 mb-5 shadow-sm border border-gray-100">
        <p className="text-xs font-semibold text-muted mb-3">구간·날짜 필터</p>
        <div className="flex gap-2 mb-2">
          <StationSelect value={fromFilter} onChange={setFromFilter} placeholder="출발역" />
          <StationSelect value={toFilter} onChange={setToFilter} placeholder="도착역" />
        </div>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-navy transition-all"
        />
        {hasFilter && (
          <button
            onClick={() => { setFromFilter(''); setToFilter(''); setDateFilter('') }}
            className="mt-2 text-xs text-muted underline"
          >
            필터 초기화
          </button>
        )}
      </div>

      <p className="text-xs font-semibold text-muted mb-3">
        양도 가능한 티켓 {loading ? '' : `${tickets.length}개`}
      </p>

      {loading ? (
        <div className="flex flex-col gap-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-36 bg-white rounded-2xl animate-pulse" />)}
        </div>
      ) : tickets.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <span className="text-4xl mb-3">🚂</span>
          <p className="text-sm font-semibold text-gray-700 mb-1">
            {hasFilter ? '조건에 맞는 티켓이 없어요' : '등록된 티켓이 없어요'}
          </p>
          <p className="text-xs text-muted">내 티켓을 먼저 양도해보세요!</p>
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
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-[390px] bg-gray-900 text-white text-sm rounded-xl px-4 py-3 shadow-lg z-50 text-center">
          {toast}
        </div>
      )}
    </div>
  )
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
