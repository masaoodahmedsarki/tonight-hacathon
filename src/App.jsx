import { Routes, Route, Navigate } from 'react-router-dom'
import { ProtectedRoute, PublicOnlyRoute, OnboardingGuard, AdminRoute } from './components/routes'
import { UserLayout } from './components/UserLayout'
import { AdminLayout } from './components/AdminLayout'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Signup from './pages/Signup'
import Onboarding from './pages/Onboarding'
import Dashboard from './pages/Dashboard'
import Plans from './pages/Plans'
import DietPlan from './pages/DietPlan'
import WorkoutPlan from './pages/WorkoutPlan'
import Habits from './pages/Habits'
import Progress from './pages/Progress'
import Chat from './pages/Chat'
import Profile from './pages/Profile'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminUsers from './pages/admin/AdminUsers'
import AdminPlans from './pages/admin/AdminPlans'
import AdminAI from './pages/admin/AdminAI'
import AdminModeration from './pages/admin/AdminModeration'
import AdminChats from './pages/admin/AdminChats'
import AdminLogs from './pages/admin/AdminLogs'
import AdminSettings from './pages/admin/AdminSettings'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route
        path="/login"
        element={
          <PublicOnlyRoute>
            <Login />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/signup"
        element={
          <PublicOnlyRoute>
            <Signup />
          </PublicOnlyRoute>
        }
      />
      <Route
        element={
          <ProtectedRoute>
            <UserLayout />
          </ProtectedRoute>
        }
      >
        <Route
          path="/onboarding"
          element={
            <OnboardingGuard>
              <Onboarding />
            </OnboardingGuard>
          }
        />
        <Route
          path="/dashboard"
          element={
            <OnboardingGuard>
              <Dashboard />
            </OnboardingGuard>
          }
        />
        <Route
          path="/plans"
          element={
            <OnboardingGuard>
              <Plans />
            </OnboardingGuard>
          }
        />
        <Route
          path="/diet"
          element={
            <OnboardingGuard>
              <DietPlan />
            </OnboardingGuard>
          }
        />
        <Route
          path="/workout"
          element={
            <OnboardingGuard>
              <WorkoutPlan />
            </OnboardingGuard>
          }
        />
        <Route
          path="/habits"
          element={
            <OnboardingGuard>
              <Habits />
            </OnboardingGuard>
          }
        />
        <Route
          path="/progress"
          element={
            <OnboardingGuard>
              <Progress />
            </OnboardingGuard>
          }
        />
        <Route
          path="/chat"
          element={
            <OnboardingGuard>
              <Chat />
            </OnboardingGuard>
          }
        />
        <Route
          path="/profile"
          element={
            <OnboardingGuard>
              <Profile />
            </OnboardingGuard>
          }
        />
      </Route>
      <Route
        path="/admin"
        element={
          <AdminRoute>
            <AdminLayout />
          </AdminRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="plans" element={<AdminPlans />} />
        <Route path="ai" element={<AdminAI />} />
        <Route path="moderation" element={<AdminModeration />} />
        <Route path="chats" element={<AdminChats />} />
        <Route path="logs" element={<AdminLogs />} />
        <Route path="settings" element={<AdminSettings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
