import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { collection, addDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { useAuth } from '../context/AuthContext'
import { getCancellationFee, STATIONS } from '../utils/cancellationFee'
import FeeAlert from '../components/FeeAlert'

const CONTACT_TYPES = [
  { value: 'kakao', label: '카카오톡' },
  { value: 'sms', label: '문자' },
  { value: 'app', label: '앱 메시지' },
]
const TRAIN_TYPES = ['KTX', 'SRT', 'KTX-산천', 'ITX-새마을', '기타']

export default function Upload() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const today = new Date().toISOString().split('T')[0]
  const [form, setForm] = useState({
    from_station: '', to_station: '', date: today, time: '', arrival_time: '',
    train_type: 'KTX', train_no: '', car_no: '', seat_no: '',
    contact_type: 'kakao', contact_value: '',
  })
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [feeInfo, setFeeInfo] = useState(null)

  useEffect(() => {
    if (form.date && form.time) setFeeInfo(getCancellationFee(null, form.date, form.time))
    else setFeeInfo(null)
  }, [form.date, form.time])

  function set(key, val) { setForm((f) => ({ ...f, [key]: val })) }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!user) { navigate('/auth'); return }
    if (form.from_station === form.to_station) { alert('출발역과 도착역이 같습니다.'); return }

    setLoading(true)
    try {
      await addDoc(collection(db, 'tickets'), {
        ...form,
        user_id: user.uid,
        status: 'open',
        createdAt: serverTimestamp(),
      })
      setSuccess(true)
    } catch {
      alert('등록 중 오류가 발생했어요.')
    } finally {
      setLoading(false)
    }
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
        <span className="text-4xl mb-3">🔐</span>
        <p className="text-sm font-semibold text-gray-700 mb-4">로그인이 필요해요</p>
        <button onClick={() => navigate('/auth')} className="px-6 py-2.5 bg-navy text-white text-sm font-semibold rounded-xl">
          로그인하기
        </button>
      </div>
    )
  }

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
        <span className="text-5xl mb-4">🎉</span>
        <h2 className="text-xl font-bold text-gray-900 mb-2">등록 완료!</h2>
        <p className="text-sm text-muted mb-6">누군가 수령하면 패스 1개가 적립돼요.</p>
        <div className="flex gap-3">
          <button
            onClick={() => { setSuccess(false); setForm({ from_station: '', to_station: '', date: '', time: '', train_type: 'KTX', train_no: '', car_no: '', seat_no: '', contact_type: 'kakao', contact_value: '' }) }}
            className="px-5 py-2.5 border border-gray-200 text-sm font-semibold rounded-xl text-gray-700"
          >
            또 등록하기
          </button>
          <button onClick={() => navigate('/')} className="px-5 py-2.5 bg-navy text-white text-sm font-semibold rounded-xl">
            홈으로
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="px-4 pt-5 pb-8">
      <h2 className="text-xl font-extrabold text-gray-900 mb-1">티켓 양도 등록</h2>
      <p className="text-sm text-muted mb-5">수령자가 생기면 패스 1개가 적립돼요 🎫</p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Section title="구간">
          <div className="flex items-center gap-2">
            <StationSelect value={form.from_station} onChange={(v) => set('from_station', v)} placeholder="출발역" />
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="flex-shrink-0">
              <path d="M5 12h14M13 6l6 6-6 6" stroke="#8B95A8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <StationSelect value={form.to_station} onChange={(v) => set('to_station', v)} placeholder="도착역" />
          </div>
        </Section>

        <Section title="날짜 및 시간">
          <div className="flex gap-2">
            <input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} required min={new Date().toISOString().split('T')[0]} className={inputClass} />
          </div>
          <div className="flex gap-2 items-center">
            <div className="flex-1">
              <p className="text-[10px] text-muted mb-1 pl-1">출발 시간</p>
              <input type="time" value={form.time} onChange={(e) => set('time', e.target.value)} required className={inputClass} />
            </div>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="flex-shrink-0 mt-5">
              <path d="M5 12h14M13 6l6 6-6 6" stroke="#8B95A8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="flex-1">
              <p className="text-[10px] text-muted mb-1 pl-1">도착 시간</p>
              <input type="time" value={form.arrival_time} onChange={(e) => set('arrival_time', e.target.value)} className={inputClass} />
            </div>
          </div>
          {feeInfo && <FeeAlert feeInfo={feeInfo} />}
        </Section>

        <Section title="열차 정보">
          <div className="flex gap-2 mb-2">
            <select value={form.train_type} onChange={(e) => set('train_type', e.target.value)} className={`${inputClass} flex-shrink-0 w-28`}>
              {TRAIN_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
            <input type="text" placeholder="열차번호 (예: 101)" value={form.train_no} onChange={(e) => set('train_no', e.target.value)} className={inputClass} />
          </div>
          <div className="flex gap-2">
            <input type="text" placeholder="호차 (예: 3)" value={form.car_no} onChange={(e) => set('car_no', e.target.value)} className={inputClass} />
            <input type="text" placeholder="좌석번호 (예: 14A)" value={form.seat_no} onChange={(e) => set('seat_no', e.target.value)} className={inputClass} />
          </div>
        </Section>

        <Section title="연락 방법">
          <div className="flex gap-2 mb-2">
            {CONTACT_TYPES.map((c) => (
              <button key={c.value} type="button" onClick={() => set('contact_type', c.value)}
                className={`flex-1 py-2 rounded-xl text-xs font-semibold transition-all border ${form.contact_type === c.value ? 'bg-navy text-white border-navy' : 'bg-white text-muted border-gray-200'}`}>
                {c.label}
              </button>
            ))}
          </div>
          <input
            type={form.contact_type === 'sms' ? 'tel' : 'text'}
            placeholder={form.contact_type === 'kakao' ? '카카오톡 ID' : form.contact_type === 'sms' ? '010-0000-0000' : '앱 내 메시지로 전달'}
            value={form.contact_value}
            onChange={(e) => set('contact_value', e.target.value)}
            required={form.contact_type !== 'app'}
            disabled={form.contact_type === 'app'}
            className={`${inputClass} ${form.contact_type === 'app' ? 'bg-gray-50 text-muted' : ''}`}
          />
        </Section>

        <button type="submit" disabled={loading || !form.from_station || !form.to_station}
          className="w-full py-4 rounded-2xl bg-navy text-white font-bold text-sm active:scale-95 transition-all disabled:opacity-50 mt-2">
          {loading ? '등록 중...' : '양도 등록하기'}
        </button>
      </form>
    </div>
  )
}

const inputClass = 'flex-1 px-3.5 py-3 rounded-2xl border border-gray-200 text-sm focus:outline-none focus:border-navy focus:ring-2 focus:ring-navy/10 transition-all bg-gray-50 w-full'

function Section({ title, children }) {
  return (
    <div className="bg-white rounded-3xl p-4" style={{ boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
      <p className="text-[11px] font-bold text-muted uppercase tracking-wide mb-3">{title}</p>
      <div className="flex flex-col gap-2">{children}</div>
    </div>
  )
}

function StationSelect({ value, onChange, placeholder }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} required className={`${inputClass} appearance-none`}>
      <option value="">{placeholder}</option>
      {STATIONS.map((s) => <option key={s} value={s}>{s}</option>)}
    </select>
  )
}
