import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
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

  // 필터
  const [fromFilter, setFromFilter] = useState('')
  const [toFilter, setToFilter] = useState('')
  const [dateFilter, setDateFilter] = useState('')

  useEffect(() => {
    fetchTickets()
  }, [fromFilter, toFilter, dateFilter])

  async function fetchTickets() {
    setLoading(true)
    let query = supabase
      .from('tickets')
      .select('*')
      .eq('status', 'open')
      .order('date', { ascending: true })
      .order('time', { ascending: true })

    // 내 티켓은 제외
    if (user) query = query.neq('user_id', user.id)
    if (fromFilter) query = query.eq('from_station', fromFilter)
    if (toFilter) query = query.eq('to_station', toFilter)
    if (dateFilter) query = query.eq('date', dateFilter)

    const { data } = await query
    setTickets(data ?? [])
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
      // 트랜잭션 처리 (RPC 호출)
      const { error } = await supabase.rpc('claim_ticket', {
        p_ticket_id: ticket.id,
        p_taker_id: user.id,
      })

      if (error) throw error

      await refreshProfile()
      await fetchTickets()
      showToast(`수령 완료! ${ticket.contact_type === 'kakao' ? '카카오' : ticket.contact_type === 'sms' ? '문자' : '앱'}로 연락해주세요.`)
    } catch {
      showToast('오류가 발생했어요. 다시 시도해주세요.')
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
      {/* Banner */}
      <div className="bg-gradient-to-r from-navy to-navy-light rounded-2xl p-4 mb-5 text-white">
        <p className="text-xs text-white/60 mb-0.5">기차 티켓을 바통 터치!</p>
        <p className="font-bold text-base">양도 티켓을 패스 1개로 수령해요</p>
      </div>

      {/* Filter */}
      <div className="bg-white rounded-2xl p-4 mb-5 shadow-sm border border-gray-100">
        <p className="text-xs font-semibold text-muted mb-3">구간·날짜 필터</p>
        <div className="flex gap-2 mb-2">
          <StationSelect
            value={fromFilter}
            onChange={setFromFilter}
            placeholder="출발역"
          />
          <StationSelect
            value={toFilter}
            onChange={setToFilter}
            placeholder="도착역"
          />
        </div>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-navy focus:ring-2 focus:ring-navy/10 transition-all"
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

      {/* Ticket list */}
      <p className="text-xs font-semibold text-muted mb-3">
        양도 가능한 티켓 {loading ? '' : `${tickets.length}개`}
      </p>

      {loading ? (
        <div className="flex flex-col gap-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-36 bg-white rounded-2xl animate-pulse" />
          ))}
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
              canClaim={user && (profile?.pass_count ?? 0) >= 1}
              loading={claimingId === t.id}
            />
          ))}
        </div>
      )}

      {/* Toast */}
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
      className="flex-1 px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-navy focus:ring-2 focus:ring-navy/10 transition-all bg-white appearance-none"
    >
      <option value="">{placeholder}</option>
      {STATIONS.map((s) => (
        <option key={s} value={s}>{s}</option>
      ))}
    </select>
  )
}
