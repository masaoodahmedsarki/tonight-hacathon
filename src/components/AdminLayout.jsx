import { NavLink, Outlet, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { cx } from './ui'

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/users', label: 'Users' },
  { to: '/admin/plans', label: 'Plans' },
  { to: '/admin/ai', label: 'AI Monitoring' },
  { to: '/admin/moderation', label: 'Moderation' },
  { to: '/admin/chats', label: 'Chats' },
  { to: '/admin/logs', label: 'Logs' },
  { to: '/admin/settings', label: 'Prompt Settings' },
]

export const AdminLayout = () => {
  const { profile } = useAuth()
  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-amber-500 text-slate-900 flex items-center justify-center font-bold text-sm">
              A
            </span>
            <span className="font-semibold">FitPilot Admin</span>
            <span className="text-xs text-slate-400 hidden sm:inline">· {profile?.name}</span>
          </div>
          <Link to="/dashboard" className="text-xs text-slate-300 hover:text-white px-2 py-1 rounded hover:bg-slate-800">
            ← Back to app
          </Link>
        </div>
      </header>
      <div className="max-w-7xl mx-auto px-4 py-5">
        <nav className="flex gap-2 overflow-x-auto pb-1 mb-5">
          {ADMIN_NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                cx(
                  'whitespace-nowrap px-3.5 py-2 rounded-lg text-sm font-medium transition-colors',
                  isActive ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-200'
                )
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
        <Outlet />
      </div>
    </div>
  )
}
