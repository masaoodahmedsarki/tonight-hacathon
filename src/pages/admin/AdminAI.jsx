import { useEffect, useMemo, useState } from 'react'
import { PageHeader, EmptyState, ConfirmDialog } from '../../components/feedback'
import { Badge, Card, StatCard } from '../../components/ui'
import { listAiLogs, listUsers } from '../../lib/data'
import { formatDateTime } from '../../lib/utils'

export default function AdminAI() {
  const [logs, setLogs] = useState(null)
  const [users, setUsers] = useState([])
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')
  const [openError, setOpenError] = useState(null)

  useEffect(() => {
    Promise.all([listAiLogs(30), listUsers()])
      .then(([l, u]) => {
        setLogs(l)
        setUsers(u)
      })
      .catch((e) => setError(e.message))
  }, [])

  const emailOf = (uid) => users.find((u) => u.uid === uid)?.email || uid?.slice(0, 8)

  const filtered = useMemo(() => {
    if (!logs) return []
    if (filter === 'all') return logs
    if (filter === 'failures') return logs.filter((l) => !l.success)
    return logs.filter((l) => l.type === filter)
  }, [logs, filter])

  const stats = useMemo(() => {
    if (!logs) return { total: 0, diet: 0, workout: 0, chat: 0, failures: 0 }
    return {
      total: logs.length,
      diet: logs.filter((l) => l.type === 'diet').length,
      workout: logs.filter((l) => l.type === 'workout').length,
      chat: logs.filter((l) => l.type === 'chat').length,
      failures: logs.filter((l) => !l.success).length,
    }
  }, [logs])

  if (error) return <EmptyState icon="⚠️" title="Could not load AI logs" message={error} />

  return (
    <div>
      <PageHeader title="AI output monitoring" subtitle="Every AI request, success or failure — last 30 days" />

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mb-5">
        <StatCard label="Total" value={stats.total} icon="🤖" color="bg-violet-600" />
        <StatCard label="Diet" value={stats.diet} icon="🥗" color="bg-emerald-600" />
        <StatCard label="Workout" value={stats.workout} icon="🏋️" color="bg-blue-600" />
        <StatCard label="Chat" value={stats.chat} icon="💬" color="bg-sky-600" />
        <StatCard label="Failures" value={stats.failures} icon="⚠️" color="bg-red-600" />
      </div>

      <div className="flex gap-2 mb-4 overflow-x-auto">
        {[
          ['all', 'All'],
          ['diet', 'Diet'],
          ['workout', 'Workout'],
          ['chat', 'Chat'],
          ['failures', 'Failures only'],
        ].map(([v, label]) => (
          <button
            key={v}
            onClick={() => setFilter(v)}
            className={`whitespace-nowrap px-3.5 py-2 rounded-lg text-sm font-medium ${
              filter === v ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {!logs ? (
        <div className="text-sm text-slate-500 py-8 text-center">Loading logs…</div>
      ) : filtered.length === 0 ? (
        <EmptyState icon="🤖" title="No AI activity" message="Logs appear when users generate plans or chat." />
      ) : (
        <Card padded={false}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500 border-b border-slate-200">
                  <th className="px-5 py-3 font-medium">Time</th>
                  <th className="px-3 py-3 font-medium">User</th>
                  <th className="px-3 py-3 font-medium">Type</th>
                  <th className="px-3 py-3 font-medium">Provider</th>
                  <th className="px-3 py-3 font-medium">Model</th>
                  <th className="px-3 py-3 font-medium">Duration</th>
                  <th className="px-5 py-3 font-medium">Result</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((l) => (
                  <tr key={l.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                    <td className="px-5 py-3 text-slate-500 whitespace-nowrap">{l.timestamp ? formatDateTime(l.timestamp) : '—'}</td>
                    <td className="px-3 py-3 text-slate-600">{emailOf(l.uid)}</td>
                    <td className="px-3 py-3">
                      <Badge color={l.type === 'diet' ? 'green' : l.type === 'workout' ? 'blue' : 'sky'}>{l.type}</Badge>
                    </td>
                    <td className="px-3 py-3 text-slate-600">{l.provider}</td>
                    <td className="px-3 py-3 text-slate-600">{l.model || '—'}</td>
                    <td className="px-3 py-3 text-slate-500">{l.durationMs != null ? `${l.durationMs} ms` : '—'}</td>
                    <td className="px-5 py-3">
                      {l.success ? (
                        <Badge color="green">Success</Badge>
                      ) : (
                        <button onClick={() => setOpenError(l)} className="text-xs font-medium text-red-600 hover:underline">
                          Failed — view error
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={!!openError}
        onClose={() => setOpenError(null)}
        onConfirm={() => setOpenError(null)}
        title="AI request error"
        message={openError?.error || 'Unknown error'}
        confirmLabel="Close"
        danger={false}
      />
    </div>
  )
}
