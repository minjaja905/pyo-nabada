import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const tabs = [
  {
    to: '/',
    label: '홈',
    icon: (active) => (
      <svg width="20" height="20" fill="none" viewBox="0 0 24 24">
        <path
          d="M3 9.5L12 3l9 6.5V20a1 1 0 01-1 1H5a1 1 0 01-1-1V9.5z"
          stroke={active ? '#fff' : '#8B95A8'}
          strokeWidth="2"
          strokeLinejoin="round"
          fill={active ? '#fff' : 'none'}
          fillOpacity={active ? 0.2 : 0}
        />
        <path
          d="M9 21V12h6v9"
          stroke={active ? '#fff' : '#8B95A8'}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    to: '/upload',
    label: '등록',
    icon: (active) => (
      <svg width="20" height="20" fill="none" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="9"
          stroke={active ? '#fff' : '#8B95A8'}
          strokeWidth="2"
          fill={active ? '#fff' : 'none'}
          fillOpacity={active ? 0.2 : 0}
        />
        <path d="M12 8v8M8 12h8"
          stroke={active ? '#fff' : '#8B95A8'}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    to: '/mypage',
    label: '마이',
    icon: (active) => (
      <svg width="20" height="20" fill="none" viewBox="0 0 24 24">
        <circle cx="12" cy="8" r="4"
          stroke={active ? '#fff' : '#8B95A8'}
          strokeWidth="2"
          fill={active ? '#fff' : 'none'}
          fillOpacity={active ? 0.2 : 0}
        />
        <path d="M4 20c0-3.314 3.582-6 8-6s8 2.686 8 6"
          stroke={active ? '#fff' : '#8B95A8'}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
]

export default function Layout({ children }) {
  const location = useLocation()
  const { profile } = useAuth()

  return (
    <div className="app-shell">
      {/* Header */}
      <header className="sticky top-0 z-10 px-5 pt-5 pb-4" style={{ background: 'linear-gradient(135deg, #0B2A6B 0%, #1A3D8A 70%, #4C2F48 100%)' }}>
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-baseline gap-2">
              <span
                className="text-white text-[22px] tracking-tight leading-none"
                style={{ fontWeight: 800, fontFamily: 'Pretendard, sans-serif' }}
              >
                표나바다
              </span>
              <span className="text-white/40 text-[10px] font-medium">기차 티켓, 바통 터치!</span>
            </div>
            <span className="text-white/25 text-[9px]">by. MJ </span>
          </div>

          {profile !== null && (
            <div className="flex items-center gap-1.5 bg-white/15 rounded-2xl px-3.5 py-2">
              <span className="text-[10px] text-white/60 font-medium">패스</span>
              <span className="text-base font-extrabold text-white leading-none">{profile?.pass_count ?? 0}</span>
            </div>
          )}
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 pb-28">
        {children}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-10">
        <div className="mx-4 mb-4 bg-white rounded-3xl shadow-lg flex overflow-hidden">
          {tabs.map((tab) => {
            const active = location.pathname === tab.to
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className="flex-1 flex flex-col items-center justify-center gap-1.5 py-3.5 relative"
              >
                {active && (
                  <div
                    className="absolute inset-2 rounded-2xl"
                    style={{ background: '#0B2A6B' }}
                  />
                )}
                <span className="relative z-10">{tab.icon(active)}</span>
                <span
                  className={`relative z-10 text-[10px] font-semibold ${
                    active ? 'text-white' : 'text-muted'
                  }`}
                >
                  {tab.label}
                </span>
              </Link>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
