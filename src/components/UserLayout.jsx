import { useState } from 'react'
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { initials } from '../lib/utils'
import { cx } from './ui'
import { ConfirmDialog } from './feedback'

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: '📊' },
  { to: '/onboarding', label: 'Onboarding', icon: '🛠️' },
  { to: '/plans', label: 'Plans', icon: '📋' },
  { to: '/diet', label: 'Diet', icon: '🥗' },
  { to: '/workout', label: 'Workout', icon: '🏋️' },
  { to: '/habits', label: 'Habits', icon: '✅' },
  { to: '/progress', label: 'Progress', icon: '📈' },
  { to: '/chat', label: 'AI Coach Chat', icon: '💬' },
  { to: '/profile', label: 'Profile', icon: '👤' },
]

export const UserLayout = () => {
  const { user, profile, logout, isAdmin } = useAuth()
  const { toast } = useToast()
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmLogout, setConfirmLogout] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const navigate = useNavigate()

  const handleLogout = async () => {
    setLoggingOut(true)
    try {
      await logout()
      toast('You have been logged out')
      navigate('/login')
    } catch (e) {
      setLoggingOut(false)
    }
  }

  const nav = NAV.filter((n) => {
    if (n.to === '/onboarding' && profile?.onboardingComplete) return false
    return true
  })

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 hover:bg-slate-100"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Toggle menu"
            >
              ☰
            </button>
            <Link to="/dashboard" className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-brand-600 text-white flex items-center justify-center font-bold">
                F
              </span>
              <span className="font-bold text-slate-800 hidden sm:block">FitPilot AI</span>
            </Link>
          </div>
          <div className="flex items-center gap-3">
            {isAdmin && (
              <Link
                to="/admin"
                className="text-sm font-medium text-brand-600 hover:text-brand-700 bg-brand-50 px-3 py-1.5 rounded-lg"
              >
                Admin panel
              </Link>
            )}
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-bold">
                {initials(profile?.name || user?.email || '?')}
              </div>
              <div className="hidden md:block text-left">
                <p className="text-sm font-medium text-slate-800 leading-tight">{profile?.name || 'User'}</p>
                <p className="text-xs text-slate-500 leading-tight">{profile?.role}</p>
              </div>
              <button
                onClick={() => setConfirmLogout(true)}
                className="ml-1 text-xs font-medium text-slate-500 hover:text-red-600 px-2 py-1 rounded-lg hover:bg-red-50"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
        {menuOpen && (
          <nav className="lg:hidden border-t border-slate-100 bg-white">
            {nav.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  cx(
                    'flex items-center gap-3 px-4 py-3 text-sm font-medium border-l-4',
                    isActive ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-transparent text-slate-600'
                  )
                }
              >
                <span>{n.icon}</span> {n.label}
              </NavLink>
            ))}
          </nav>
        )}
      </header>
      <div className="max-w-7xl mx-auto flex">
        <aside className="hidden lg:block w-56 shrink-0 py-6 pr-4">
          <nav className="sticky top-20 space-y-1">
            {nav.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                className={({ isActive }) =>
                  cx(
                    'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-white hover:shadow-sm'
                  )
                }
              >
                <span>{n.icon}</span> {n.label}
              </NavLink>
            ))}
          </nav>
        </aside>
        <main className="flex-1 min-w-0 py-6 px-4 sm:px-6">
          <Outlet />
        </main>
      </div>
      <ConfirmDialog
        open={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        onConfirm={handleLogout}
        title="Log out?"
        message="You will need to sign in again to access your account."
        confirmLabel="Log out"
        loading={loggingOut}
        danger={false}
      />
    </div>
  )
}
