const TRAIN_COLORS = {
  KTX:        { border: '#144999', chip: '#E8EEF8', chipText: '#144999', btn: '#144999' },
  SRT:        { border: '#4C2F48', chip: '#F2ECF1', chipText: '#4C2F48', btn: '#4C2F48' },
  'KTX-산천': { border: '#144999', chip: '#E8EEF8', chipText: '#144999', btn: '#144999' },
}

function getColor(trainType) {
  if (!trainType) return { border: '#CBD5E1', chip: '#F1F5F9', chipText: '#64748B', btn: '#64748B' }
  const key = Object.keys(TRAIN_COLORS).find((k) => trainType.startsWith(k))
  return TRAIN_COLORS[key] ?? { border: '#CBD5E1', chip: '#F1F5F9', chipText: '#64748B', btn: '#64748B' }
}

export default function TicketCard({ ticket, onClaim, canClaim, loading }) {
  const dateObj = new Date(`${ticket.date}T${ticket.time}:00`)
  const dateStr = dateObj.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' })
  const depTime = ticket.time?.slice(0, 5)
  const arrTime = ticket.arrival_time?.slice(0, 5)
  const c = getColor(ticket.train_type)

  return (
    <div
      className="bg-white rounded-3xl overflow-hidden"
      style={{
        boxShadow: '0 2px 12px rgba(0,0,0,0.07)',
        borderLeft: `5px solid ${c.border}`,
      }}
    >
      <div className="p-4 pb-3.5">
        {/* Top row: train badge */}
        <div className="flex items-center justify-between mb-3.5">
          <span
            className="text-xs font-bold px-3 py-1 rounded-full"
            style={{ background: c.chip, color: c.chipText }}
          >
            {ticket.train_type}{ticket.train_no ? ` ${ticket.train_no}` : ''}
          </span>
          <span className="text-[11px] text-muted">{dateStr}</span>
        </div>

        {/* Route + time */}
        <div className="flex items-center justify-between mb-3">
          <div className="text-center">
            <p className="text-[22px] font-extrabold text-gray-900 leading-tight">{ticket.from_station}</p>
            <p className="text-base font-bold mt-0.5" style={{ color: c.chipText }}>{depTime}</p>
            <p className="text-[10px] text-muted">출발</p>
          </div>

          <div className="flex flex-col items-center flex-1 px-3">
            <div className="flex items-center w-full gap-1">
              <div className="flex-1 h-px bg-gray-200" />
              <span className="text-base">🚄</span>
              <div className="flex-1 h-px bg-gray-200" />
            </div>
          </div>

          <div className="text-center">
            <p className="text-[22px] font-extrabold text-gray-900 leading-tight">{ticket.to_station}</p>
            <p className="text-base font-bold mt-0.5" style={{ color: c.chipText }}>{arrTime || '-'}</p>
            <p className="text-[10px] text-muted">도착</p>
          </div>
        </div>

        {/* Chips */}
        <div className="flex flex-wrap gap-1.5 mb-3.5">
          {ticket.car_no && <Chip label={`${ticket.car_no}호차`} />}
          {ticket.seat_no && <Chip label={`💺 ${ticket.seat_no}번`} />}
        </div>

        {/* Divider */}
        <div className="border-t border-dashed border-gray-200 mb-3.5" />

        {/* Claim */}
        <button
          onClick={() => onClaim(ticket)}
          disabled={!canClaim || loading}
          className="w-full py-3 rounded-2xl text-sm font-bold transition-all active:scale-95"
          style={
            canClaim && !loading
              ? { background: c.btn, color: '#fff' }
              : { background: '#F3F4F6', color: '#B0B8C5', cursor: 'not-allowed' }
          }
        >
          {loading ? '처리 중...' : canClaim ? '패스 1개로 수령하기 →' : '패스 부족'}
        </button>
      </div>
    </div>
  )
}

function Chip({ label }) {
  return (
    <span className="text-xs px-2.5 py-1 rounded-full font-medium bg-gray-100 text-gray-500">
      {label}
    </span>
  )
}
