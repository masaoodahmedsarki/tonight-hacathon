import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { StatCard, Skeleton, Card } from '../../components/ui'
import { EmptyState } from '../../components/feedback'
import { listUsers, listAiLogs, listModeration } from '../../lib/data'
import { relativeTime } from '../../lib/utils'

export default function AdminDashboard() {
  const { profile } = useAuth()
  const [users, setUsers] = useState(null)
  const [aiLogs, setAiLogs] = useState([])
  const [moderation, setModeration] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([listUsers(), listAiLogs(7), listModeration()])
      .then(([u, a, m]) => {
        if (!active) return
        setUsers(u)
        setAiLogs(a)
        setModeration(m)
      })
      .catch((e) => active && setError(e.message))
    return () => {
      active = false
    }
  }, [])

  const now = Date.now()
  const activeToday = users ? users.filter((u) => u.lastLoginAt && u.lastLoginAt.toDate().getTime() > now - 86400000).length : 0
  const activeThisWeek = users ? users.filter((u) => u.lastLoginAt && u.lastLoginAt.toDate().getTime() > now - 7 * 86400000).length : 0
  const deactivated = users ? users.filter((u) => u.status !== 'active').length : 0
  const admins = users ? users.filter((u) => u.role === 'admin').length : 0
  const flagged = moderation.filter((m) => m.status === 'flagged' || m.status === 'reported').length
  const pending = moderation.filter((m) => m.status === 'pending').length

  const withPlans = users ? users.filter((u) => u.hasPlan).length : 0
  const planCompletionRate = users && users.length > 0 ? Math.round((withPlans / users.length) * 100) : 0
  const chatUsage = aiLogs.filter((l) => l.type === 'chat').length
  const failures = aiLogs.filter((l) => l.success === false).length
  const avgFitness = users && users.length > 0 ? Math.round(users.reduce((s, u) => s + (u.fitnessScore || 0), 0) / users.length) : 0

  if (!users) {
    return (
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
    )
  }

  if (error) return <EmptyState icon="⚠️" title="Could not load analytics" message={error} />

  return (
    <div>
      <h1 className="text-xl font-bold text-slate-800 mb-1">Admin dashboard</h1>
      <p className="text-sm text-slate-500 mb-5">Signed in as {profile?.email} — analytics reflect real stored data only.</p>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <StatCard label="Total users" value={users.length} sub={`${admins} admin · ${deactivated} inactive`} icon="👥" color="bg-slate-700" />
        <StatCard label="Active today" value={activeToday} sub={`${activeThisWeek} active this week`} icon="🟢" color="bg-emerald-600" />
        <StatCard label="Plan completion" value={`${planCompletionRate}%`} sub={`${withPlans} of ${users.length} users have a plan`} icon="📋" color="bg-brand-600" />
        <StatCard label="Avg fitness score" value={avgFitness} sub="across all users" icon="⭐" color="bg-amber-600" />
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <StatCard label="AI requests (7d)" value={aiLogs.length} sub={`${failures} failures`} icon="🤖" color="bg-violet-600" />
        <StatCard label="Chatbot usage" value={chatUsage} sub="assistant calls" icon="💬" color="bg-sky-600" />
        <StatCard label="Flagged content" value={flagged} sub="needs review" icon="🚩" color="bg-red-600" />
        <StatCard label="Pending moderation" value={pending} sub="awaiting admin review" icon="🖼️" color="bg-orange-600" />
      </div>

      <Card title="Recent signups" subtitle="Newest accounts first">
        {users.length === 0 ? (
          <EmptyState icon="👥" title="No users yet" message="New accounts will appear here." />
        ) : (
          <div className="space-y-2.5">
            {users.slice(0, 8).map((u) => (
              <div key={u.uid} className="flex items-center justify-between text-sm border-b border-slate-100 pb-2 last:border-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-bold shrink-0">
                    {u.name?.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase() || '?'}
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-slate-800 truncate">{u.name} {u.role === 'admin' && <span className="text-xs text-violet-600">(admin)</span>}</p>
                    <p className="text-xs text-slate-400 truncate">{u.email}</p>
                  </div>
                </div>
                <span className="text-xs text-slate-400">{relativeTime(u.lastLoginAt)}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
