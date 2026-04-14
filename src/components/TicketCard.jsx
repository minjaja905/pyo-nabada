export default function TicketCard({ ticket, onClaim, canClaim, loading }) {
  const dateObj = new Date(`${ticket.date}T${ticket.time}:00`)
  const dateStr = dateObj.toLocaleDateString('ko-KR', {
    month: 'long',
    day: 'numeric',
    weekday: 'short',
  })
  const timeStr = ticket.time?.slice(0, 5)

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      {/* Top strip */}
      <div className="h-1 bg-gradient-to-r from-navy to-rail-red" />

      <div className="p-4">
        {/* Route */}
        <div className="flex items-center justify-between mb-3">
          <span className="text-lg font-bold text-gray-900">{ticket.from_station}</span>
          <div className="flex items-center gap-1.5 text-muted">
            <div className="h-px w-8 bg-gray-200" />
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <path d="M5 12h14M13 6l6 6-6 6" stroke="#8B95A8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="h-px w-8 bg-gray-200" />
          </div>
          <span className="text-lg font-bold text-gray-900">{ticket.to_station}</span>
        </div>

        {/* Info chips */}
        <div className="flex flex-wrap gap-2 mb-4">
          <Chip label={dateStr} />
          <Chip label={timeStr} accent />
          {ticket.train_type && <Chip label={ticket.train_type} />}
          {ticket.train_no && <Chip label={`${ticket.train_no}호`} />}
          {ticket.car_no && <Chip label={`${ticket.car_no}호차`} />}
          {ticket.seat_no && <Chip label={`${ticket.seat_no}번`} />}
        </div>

        {/* Claim button */}
        <button
          onClick={() => onClaim(ticket)}
          disabled={!canClaim || loading}
          className={`w-full py-2.5 rounded-xl text-sm font-semibold transition-all ${
            canClaim && !loading
              ? 'bg-navy text-white active:scale-95'
              : 'bg-gray-100 text-muted cursor-not-allowed'
          }`}
        >
          {loading ? '처리 중...' : canClaim ? '패스 1개로 수령하기' : '패스 부족'}
        </button>
      </div>
    </div>
  )
}

function Chip({ label, accent }) {
  return (
    <span
      className={`text-xs px-2.5 py-1 rounded-full font-medium ${
        accent
          ? 'bg-navy/10 text-navy'
          : 'bg-gray-100 text-gray-600'
      }`}
    >
      {label}
    </span>
  )
}
