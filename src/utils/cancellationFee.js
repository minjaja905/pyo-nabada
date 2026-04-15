// KTX / SRT 공통 취소 수수료 기준 (코레일 약관 기준)
export function getCancellationFee(price, departureDateStr, departureTimeStr) {
  if (!departureDateStr || !departureTimeStr) return null

  const departure = new Date(`${departureDateStr}T${departureTimeStr}:00`)
  const now = new Date()
  const diffMs = departure - now
  const diffHours = diffMs / (1000 * 60 * 60)

  if (diffMs <= 0) {
    return { rate: null, label: '환불 불가', color: 'text-gray-400', urgent: true }
  }
  if (diffHours < 1) {
    const fee = price ? Math.round(price * 0.15) : null
    return {
      rate: 0.15,
      label: `15% 수수료 발생${fee ? ` (약 ${fee.toLocaleString()}원)` : ''}`,
      color: 'text-rail-red',
      urgent: true,
    }
  }
  if (diffHours < 3) {
    const fee = price ? Math.round(price * 0.1) : null
    return {
      rate: 0.1,
      label: `10% 수수료 발생${fee ? ` (약 ${fee.toLocaleString()}원)` : ''}`,
      color: 'text-orange-500',
      urgent: true,
    }
  }
  if (diffHours < 24) {
    const fee = price ? Math.round(price * 0.05) : null
    return {
      rate: 0.05,
      label: `5% 수수료 발생${fee ? ` (약 ${fee.toLocaleString()}원)` : ''}`,
      color: 'text-yellow-600',
      urgent: false,
    }
  }
  return {
    rate: 0,
    label: '수수료 없음 (출발 24시간 이상 전)',
    color: 'text-emerald-600',
    urgent: false,
  }
}

export const STATIONS = [
  '서울', '용산', '영등포', '수원', '광명',
  '수서', '동탄', '평택지제',
  '천안아산', '오송', '대전', '서대전', '김천구미',
  '동대구', '대구', '신경주', '울산', '부산',
  '익산', '정읍', '광주송정', '나주', '목포',
  '포항', '여수엑스포', '순천', '진주',
  '마산', '창원중앙', '창원', '구포', '밀양',
].sort((a, b) => a.localeCompare(b, 'ko'))
