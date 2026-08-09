import { useEffect, useMemo, useState } from 'react'
import { PageHeader, EmptyState } from '../../components/feedback'
import { Badge, Card, StatCard } from '../../components/ui'
import { listAuthEvents, listAdminLogs, listAiLogs } from '../../lib/data'
import { formatDateTime } from '../../lib/utils'

const eventColor = (e) => (e === 'login' ? 'green' : e === 'logout' ? 'slate' : 'blue')

export default function AdminLogs() {
  const [tab, setTab] = useState('auth')
  const [authEvents, setAuthEvents] = useState(null)
  const [adminLogs, setAdminLogs] = useState(null)
  const [aiLogs, setAiLogs] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([listAuthEvents(14), listAdminLogs(14), listAiLogs(14)])
      .then(([a, ad, ai]) => {
        setAuthEvents(a)
        setAdminLogs(ad)
        setAiLogs(ai)
      })
      .catch((e) => setError(e.message))
  }, [])

  if (error) return <EmptyState icon="⚠️" title="Could not load logs" message={error} />

  const showJson = (v) => {
    if (v == null) return ''
    if (typeof v === 'string') return v
    return JSON.stringify(v)
  }

  return (
    <div>
      <PageHeader title="System logs" subtitle="Authentication, AI and admin action logs — last 14 days" />

      <div className="grid grid-cols-3 gap-4 mb-5">
        <StatCard label="Auth events" value={authEvents?.length ?? '…'} icon="🔐" color="bg-slate-700" />
        <StatCard label="Admin actions" value={adminLogs?.length ?? '…'} icon="🛡️" color="bg-violet-600" />
        <StatCard label="AI requests" value={aiLogs?.length ?? '…'} icon="🤖" color="bg-sky-600" />
      </div>

      <div className="flex gap-2 mb-4">
        {[
          ['auth', 'Authentication'],
          ['admin', 'Admin actions'],
          ['ai', 'AI requests'],
        ].map(([v, label]) => (
          <button
            key={v}
            onClick={() => setTab(v)}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === v ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'auth' && (
        <>
          {!authEvents ? (
            <div className="text-sm text-slate-500 py-8 text-center">Loading…</div>
          ) : authEvents.length === 0 ? (
            <EmptyState icon="🔐" title="No auth events" message="Login, signup and logout events will appear here." />
          ) : (
            <Card padded={false}>
              <div className="divide-y divide-slate-100">
                {authEvents.map((e) => (
                  <div key={e.id} className="px-5 py-3 flex items-center gap-3">
                    <Badge color={eventColor(e.event)}>{e.event}</Badge>
                    <span className="text-sm text-slate-600 font-medium">{e.uid}</span>
                    <span className="text-xs text-slate-400">{e.meta?.firstAdmin ? '· first admin' : ''}</span>
                    <span className="text-xs text-slate-400 ml-auto whitespace-nowrap">{formatDateTime(e.timestamp)}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}

      {tab === 'admin' && (
        <>
          {!adminLogs ? (
            <div className="text-sm text-slate-500 py-8 text-center">Loading…</div>
          ) : adminLogs.length === 0 ? (
            <EmptyState icon="🛡️" title="No admin actions" message="Admin actions are logged here." />
          ) : (
            <Card padded={false}>
              <div className="divide-y divide-slate-100">
                {adminLogs.map((l) => (
                  <div key={l.id} className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <Badge color="purple">{l.action || 'app_error'}</Badge>
                      <span className="text-xs text-slate-400">admin: {l.adminUid || 'system'}</span>
                      <span className="text-xs text-slate-400 ml-auto whitespace-nowrap">{formatDateTime(l.timestamp)}</span>
                    </div>
                    {l.meta && Object.keys(l.meta).length > 0 && (
                      <p className="text-xs text-slate-500 mt-1.5 break-all">
                        {Object.entries(l.meta)
                          .map(([k, v]) => `${k}=${showJson(v)}`)
                          .join(' · ')}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}

      {tab === 'ai' && (
        <>
          {!aiLogs ? (
            <div className="text-sm text-slate-500 py-8 text-center">Loading…</div>
          ) : aiLogs.length === 0 ? (
            <EmptyState icon="🤖" title="No AI requests" message="AI usage will appear here." />
          ) : (
            <Card padded={false}>
              <div className="divide-y divide-slate-100">
                {aiLogs.map((l) => (
                  <div key={l.id} className="px-5 py-3 flex items-center gap-3">
                    <Badge color={l.success ? 'green' : 'red'}>{l.success ? 'ok' : 'fail'}</Badge>
                    <Badge color="slate">{l.type}</Badge>
                    <span className="text-xs text-slate-500">{l.provider} · {l.model || '—'}</span>
                    <span className="text-xs text-slate-400 truncate flex-1 ml-2 text-right">{l.error}</span>
                    <span className="text-xs text-slate-400 whitespace-nowrap">{formatDateTime(l.timestamp)}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  )
}
