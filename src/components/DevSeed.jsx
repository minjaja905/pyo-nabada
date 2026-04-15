import { collection, addDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../lib/firebase'

if (!import.meta.env.DEV) {
  throw new Error('DevSeed는 개발 환경에서만 사용 가능합니다.')
}

function daysFromNow(n) {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return d.toISOString().split('T')[0]
}

const SEED_TICKETS = [
  // 서울 출발 KTX
  { from_station: '서울', to_station: '부산', date: daysFromNow(1), time: '06:30', arrival_time: '09:03', train_type: 'KTX', train_no: '101', car_no: '3', seat_no: '14A', contact_type: 'kakao', contact_value: 'train_mj' },
  { from_station: '서울', to_station: '부산', date: daysFromNow(2), time: '14:00', arrival_time: '16:33', train_type: 'KTX', train_no: '109', car_no: '5', seat_no: '8C', contact_type: 'sms', contact_value: '010-1234-5678' },
  { from_station: '서울', to_station: '대전', date: daysFromNow(2), time: '17:00', arrival_time: '17:53', train_type: 'KTX', train_no: '203', car_no: '7', seat_no: '33A', contact_type: 'sms', contact_value: '010-9876-5432' },
  { from_station: '서울', to_station: '포항', date: daysFromNow(3), time: '10:00', arrival_time: '12:58', train_type: 'KTX', train_no: '115', car_no: '6', seat_no: '19B', contact_type: 'kakao', contact_value: 'ktx_pohang' },
  { from_station: '서울', to_station: '광주송정', date: daysFromNow(4), time: '08:30', arrival_time: '10:56', train_type: 'KTX', train_no: '521', car_no: '2', seat_no: '11C', contact_type: 'kakao', contact_value: 'gwangju_ktx' },
  // 수서 출발 SRT
  { from_station: '수서', to_station: '부산', date: daysFromNow(1), time: '09:00', arrival_time: '11:26', train_type: 'SRT', train_no: '311', car_no: '2', seat_no: '21B', contact_type: 'kakao', contact_value: 'srt_go' },
  { from_station: '수서', to_station: '광주송정', date: daysFromNow(3), time: '11:30', arrival_time: '13:42', train_type: 'SRT', train_no: '405', car_no: '4', seat_no: '5D', contact_type: 'kakao', contact_value: 'gwangju_pass' },
  { from_station: '수서', to_station: '동대구', date: daysFromNow(4), time: '08:00', arrival_time: '09:47', train_type: 'SRT', train_no: '307', car_no: '1', seat_no: '12C', contact_type: 'app', contact_value: '' },
  { from_station: '수서', to_station: '목포', date: daysFromNow(5), time: '15:30', arrival_time: '17:57', train_type: 'SRT', train_no: '419', car_no: '3', seat_no: '7A', contact_type: 'sms', contact_value: '010-5555-7777' },
  { from_station: '수서', to_station: '부산', date: daysFromNow(3), time: '19:00', arrival_time: '21:21', train_type: 'SRT', train_no: '353', car_no: '5', seat_no: '3A', contact_type: 'kakao', contact_value: 'srt_night' },
  // 부산 출발
  { from_station: '부산', to_station: '서울', date: daysFromNow(1), time: '07:00', arrival_time: '09:33', train_type: 'KTX', train_no: '102', car_no: '4', seat_no: '22D', contact_type: 'sms', contact_value: '010-2222-3333' },
  { from_station: '부산', to_station: '서울', date: daysFromNow(2), time: '16:30', arrival_time: '19:03', train_type: 'KTX', train_no: '118', car_no: '2', seat_no: '7B', contact_type: 'kakao', contact_value: 'busan_back' },
  { from_station: '부산', to_station: '수서', date: daysFromNow(1), time: '10:30', arrival_time: '12:51', train_type: 'SRT', train_no: '312', car_no: '3', seat_no: '15C', contact_type: 'kakao', contact_value: 'srt_busan' },
  { from_station: '부산', to_station: '수서', date: daysFromNow(3), time: '18:00', arrival_time: '20:21', train_type: 'SRT', train_no: '360', car_no: '1', seat_no: '9A', contact_type: 'sms', contact_value: '010-8888-1234' },
  { from_station: '부산', to_station: '동대구', date: daysFromNow(2), time: '09:15', arrival_time: '09:54', train_type: 'KTX', train_no: '104', car_no: '6', seat_no: '18A', contact_type: 'app', contact_value: '' },
]

export default function DevSeed() {
  async function handleSeed() {
    if (!confirm(`테스트 티켓 ${SEED_TICKETS.length}개를 Firestore에 추가할까요?`)) return
    try {
      await Promise.all(
        SEED_TICKETS.map((t) =>
          addDoc(collection(db, 'tickets'), {
            ...t,
            user_id: 'seed-test-user-001',
            status: 'open',
            createdAt: serverTimestamp(),
          })
        )
      )
      alert('시드 데이터 추가 완료! 페이지 새로고침 해주세요.')
    } catch (e) {
      alert('오류: ' + e.message)
    }
  }

  return (
    <div className="mx-4 mb-3">
      <button
        onClick={handleSeed}
        className="w-full py-2 rounded-xl border-2 border-dashed border-orange-300 text-orange-500 text-xs font-semibold bg-orange-50"
      >
        🧪 개발용 테스트 데이터 추가
      </button>
    </div>
  )
}
