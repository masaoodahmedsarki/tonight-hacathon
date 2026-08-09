import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { PageHeader, EmptyState } from '../../components/feedback'
import { Badge, Card, Input } from '../../components/ui'
import { listUsers, adminGetUserPlans } from '../../lib/data'
import { formatDateTime } from '../../lib/utils'

export default function AdminPlans() {
  const { profile } = useAuth()
  const [users, setUsers] = useState(null)
  const [plansByUser, setPlansByUser] = useState({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    listUsers()
      .then(setUsers)
      .catch((e) => setError(e.message))
  }, [])

  const loadPlans = async () => {
    if (!users) return
    setLoading(true)
    setError('')
    const map = {}
    for (const u of users) {
      try {
        map[u.uid] = await adminGetUserPlans(u.uid)
      } catch (e) {
        map[u.uid] = []
      }
    }
    setPlansByUser(map)
    setLoading(false)
  }

  useEffect(() => {
    if (users) loadPlans()
  }, [users])

  const q = search.trim().toLowerCase()
  const rows = useMemo(() => {
    if (!users) return []
    const rows = []
    for (const u of users) {
      const plans = plansByUser[u.uid] || []
      for (const p of plans) {
        const hay = `${u.name} ${u.email} ${p.title} ${p.type}`.toLowerCase()
        if (q && !hay.includes(q)) continue
        rows.push({ user: u, plan: p })
      }
    }
    return rows.sort((a, b) => (b.plan.createdAt?.toDate?.() || 0) - (a.plan.createdAt?.toDate?.() || 0))
  }, [users, plansByUser, q])

  const totals = useMemo(() => {
    let diet = 0
    let workout = 0
    let demo = 0
    for (const u of users || []) {
      for (const p of plansByUser[u.uid] || []) {
        if (p.type === 'diet') diet++
        else workout++
        if (p.isDemo) demo++
      }
    }
    return { diet, workout, demo }
  }, [users, plansByUser])

  if (error) return <EmptyState icon="⚠️" title="Could not load plans" message={error} />

  return (
    <div>
      <PageHeader title="Plan management" subtitle="All AI-generated plans across users" />

      <div className="grid grid-cols-3 gap-4 mb-5">
        <Card className="text-center">
          <p className="text-2xl font-bold text-brand-700">{totals.diet}</p>
          <p className="text-xs text-slate-500">Diet plans</p>
        </Card>
        <Card className="text-center">
          <p className="text-2xl font-bold text-brand-700">{totals.workout}</p>
          <p className="text-xs text-slate-500">Workout plans</p>
        </Card>
        <Card className="text-center">
          <p className="text-2xl font-bold text-amber-600">{totals.demo}</p>
          <p className="text-xs text-slate-500">Demo (fallback) plans</p>
        </Card>
      </div>

      <div className="mb-4">
        <Input id="search" placeholder="Search by user, email, plan title or type…" value={search} onChange={(e) => setSearch(e.target.value)} className="mb-0" />
      </div>

      {loading ? (
        <div className="text-sm text-slate-500 py-8 text-center">Loading plans…</div>
      ) : rows.length === 0 ? (
        <EmptyState icon="📋" title="No plans found" message="Users generate plans from their accounts." />
      ) : (
        <Card padded={false}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500 border-b border-slate-200">
                  <th className="px-5 py-3 font-medium">User</th>
                  <th className="px-3 py-3 font-medium">Type</th>
                  <th className="px-3 py-3 font-medium">Title</th>
                  <th className="px-3 py-3 font-medium">Source</th>
                  <th className="px-3 py-3 font-medium">Calories / name</th>
                  <th className="px-5 py-3 font-medium">Created</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ user: u, plan: p }, i) => (
                  <tr key={`${u.uid}-${p.id}`} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-800">{u.name}</p>
                      <p className="text-xs text-slate-400">{u.email}</p>
                    </td>
                    <td className="px-3 py-3">
                      <Badge color={p.type === 'diet' ? 'green' : 'blue'}>{p.type}</Badge>
                    </td>
                    <td className="px-3 py-3 text-slate-600 max-w-[220px] truncate">{p.title}</td>
                    <td className="px-3 py-3">
                      {p.isDemo ? <Badge color="amber">demo</Badge> : <Badge color="green">{p.provider}</Badge>}
                    </td>
                    <td className="px-3 py-3 text-slate-600">
                      {p.type === 'diet' ? `${p.data?.calories ?? '—'} kcal` : (p.data?.name || '—')}
                    </td>
                    <td className="px-5 py-3 text-slate-500 whitespace-nowrap">{p.createdAt ? formatDateTime(p.createdAt) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  )
}
