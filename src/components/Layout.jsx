import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const tabs = [
  {
    to: '/',
    label: '홈',
    icon: (active) => (
      <svg width="22" height="22" fill="none" viewBox="0 0 24 24">
        <path
          d="M3 9.5L12 3l9 6.5V20a1 1 0 01-1 1H5a1 1 0 01-1-1V9.5z"
          stroke={active ? '#0B2A6B' : '#8B95A8'}
          strokeWidth="2"
          strokeLinejoin="round"
          fill={active ? '#EEF2FF' : 'none'}
        />
        <path
          d="M9 21V12h6v9"
          stroke={active ? '#0B2A6B' : '#8B95A8'}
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
      <svg width="22" height="22" fill="none" viewBox="0 0 24 24">
        <circle
          cx="12"
          cy="12"
          r="9"
          stroke={active ? '#0B2A6B' : '#8B95A8'}
          strokeWidth="2"
          fill={active ? '#EEF2FF' : 'none'}
        />
        <path
          d="M12 8v8M8 12h8"
          stroke={active ? '#0B2A6B' : '#8B95A8'}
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
      <svg width="22" height="22" fill="none" viewBox="0 0 24 24">
        <circle
          cx="12"
          cy="8"
          r="4"
          stroke={active ? '#0B2A6B' : '#8B95A8'}
          strokeWidth="2"
          fill={active ? '#EEF2FF' : 'none'}
        />
        <path
          d="M4 20c0-3.314 3.582-6 8-6s8 2.686 8 6"
          stroke={active ? '#0B2A6B' : '#8B95A8'}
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
      <header className="bg-navy sticky top-0 z-10 flex items-center justify-between px-5 py-4">
        <span className="text-white font-bold text-lg tracking-tight">표나바다</span>
        {profile !== null && (
          <div className="flex items-center gap-1.5 bg-white/10 rounded-full px-3 py-1.5">
            <span className="text-xs text-white/70">패스</span>
            <span className="text-sm font-bold text-white">{profile?.pass_count ?? 0}</span>
          </div>
        )}
      </header>

      {/* Content */}
      <main className="flex-1 overflow-y-auto pb-24">
        {children}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] bg-white border-t border-gray-100 flex z-10">
        {tabs.map((tab) => {
          const active = location.pathname === tab.to
          return (
            <Link
              key={tab.to}
              to={tab.to}
              className="flex-1 flex flex-col items-center justify-center gap-1 py-3"
            >
              {tab.icon(active)}
              <span
                className={`text-[11px] font-medium ${
                  active ? 'text-navy' : 'text-muted'
                }`}
              >
                {tab.label}
              </span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
