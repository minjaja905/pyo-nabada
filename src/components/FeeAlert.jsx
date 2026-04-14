export default function FeeAlert({ feeInfo }) {
  if (!feeInfo) return null

  const bgMap = {
    'text-rail-red': 'bg-rail-red-bg border-rail-red/20',
    'text-orange-500': 'bg-orange-50 border-orange-200',
    'text-yellow-600': 'bg-yellow-50 border-yellow-200',
    'text-emerald-600': 'bg-emerald-50 border-emerald-200',
    'text-gray-400': 'bg-gray-50 border-gray-200',
  }

  const bg = bgMap[feeInfo.color] ?? 'bg-gray-50 border-gray-200'

  return (
    <div className={`flex items-start gap-2.5 p-3.5 rounded-xl border ${bg}`}>
      <span className="text-base mt-0.5">
        {feeInfo.urgent ? '⚠️' : '✅'}
      </span>
      <div>
        <p className={`text-sm font-semibold ${feeInfo.color}`}>
          {feeInfo.label}
        </p>
        {feeInfo.urgent && feeInfo.rate !== null && (
          <p className="text-xs text-gray-500 mt-0.5">
            지금 양도받을 분이 없으면 수수료가 발생합니다.
          </p>
        )}
        {feeInfo.rate === null && (
          <p className="text-xs text-gray-500 mt-0.5">
            출발 후라 환불이 불가합니다.
          </p>
        )}
      </div>
    </div>
  )
}
