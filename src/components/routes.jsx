import { useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Spinner } from '../components/ui'
import { DeactivatedScreen } from '../components/feedback'

export const FullScreenLoader = ({ label = 'Loading…' }) => (
  <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-slate-50">
    <Spinner className="w-8 h-8 text-brand-600" />
    <p className="text-sm text-slate-500">{label}</p>
  </div>
)

export const ProtectedRoute = ({ children }) => {
  const { user, loading, isDeactivated, logout } = useAuth()
  const location = useLocation()
  if (loading) return <FullScreenLoader label="Checking your session…" />
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />
  if (isDeactivated) return <DeactivatedScreen onLogout={logout} />
  return children
}

export const PublicOnlyRoute = ({ children }) => {
  const { user, loading, profile } = useAuth()
  if (loading) return <FullScreenLoader />
  if (user) {
    if (profile && profile.onboardingComplete) return <Navigate to="/dashboard" replace />
    return <Navigate to="/onboarding" replace />
  }
  return children
}

export const OnboardingGuard = ({ children }) => {
  const { user, profile, loading } = useAuth()
  const location = useLocation()
  if (loading) return <FullScreenLoader />
  if (!user) return <Navigate to="/login" replace />
  if (profile && !profile.onboardingComplete && location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />
  }
  if (profile && profile.onboardingComplete && location.pathname === '/onboarding') {
    return <Navigate to="/dashboard" replace />
  }
  return children
}

export const AdminRoute = ({ children }) => {
  const { user, profile, loading, isAdmin, isDeactivated, logout } = useAuth()
  const location = useLocation()
  if (loading) return <FullScreenLoader />
  if (!user) return <Navigate to="/login" replace />
  if (isDeactivated) return <DeactivatedScreen onLogout={logout} />
  if (!profile) return <FullScreenLoader label="Loading profile…" />
  if (!isAdmin) return <Navigate to="/dashboard" replace />
  return <AdminLocationGuard location={location}>{children}</AdminLocationGuard>
}

// Internal: keep /admin/* under the admin area
const AdminLocationGuard = ({ children }) => children
