import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { PageHeader, EmptyState, ConfirmDialog } from '../../components/feedback'
import { Badge, Input, Card } from '../../components/ui'
import { listUsers, updateUserStatus, setUserRole, adminGetUserPlans, adminGetUserProgress, adminGetUserChat } from '../../lib/data'
import { logAdminEvent } from '../../lib/logging'
import { formatDateTime } from '../../lib/utils'

const statusColor = (s) =>
  s === 'active' ? 'green' : s === 'deactivated' ? 'amber' : 'red'

export default function AdminUsers() {
  const { profile } = useAuth()
  const { toast, toastError } = useToast()
  const [users, setUsers] = useState(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [roleFilter, setRoleFilter] = useState('all')
  const [selected, setSelected] = useState(null)
  const [detail, setDetail] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [confirm, setConfirm] = useState(null)
  const [error, setError] = useState('')

  const load = () => {
    setUsers(null)
    listUsers()
      .then(setUsers)
      .catch((e) => setError(e.message))
  }

  useEffect(load, [])

  const filtered = useMemo(() => {
    if (!users) return []
    const q = search.trim().toLowerCase()
    return users.filter((u) => {
      if (statusFilter !== 'all' && u.status !== statusFilter) return false
      if (roleFilter !== 'all' && u.role !== roleFilter) return false
      if (q && !(u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q))) return false
      return true
    })
  }, [users, search, statusFilter, roleFilter])

  const openDetail = async (u) => {
    setSelected(u)
    setDetail(null)
    setLoadingDetail(true)
    try {
      const [plans, progress, chat] = await Promise.all([
        adminGetUserPlans(u.uid),
        adminGetUserProgress(u.uid),
        adminGetUserChat(u.uid),
      ])
      setDetail({ plans, progress, chat })
    } catch (e) {
      setDetail({ plans: [], progress: [], chat: [], error: e.message })
    } finally {
      setLoadingDetail(false)
    }
  }

  const confirmAction = (user, type) => {
    setConfirm({ user, type })
  }

  const execute = async () => {
    if (!confirm) return
    const { user, type } = confirm
    try {
      if (type === 'deactivate' || type === 'reactivate' || type === 'ban') {
        const status = type === 'deactivate' ? 'deactivated' : type === 'ban' ? 'banned' : 'active'
        await updateUserStatus(user.uid, status)
        logAdminEvent(profile.uid, `user_${type}`, { targetUid: user.uid, targetEmail: user.email })
        toast(`User ${type}d.`)
      } else if (type === 'promote' || type === 'demote') {
        const role = type === 'promote' ? 'admin' : 'user'
        await setUserRole(user.uid, role)
        logAdminEvent(profile.uid, `user_${type}`, { targetUid: user.uid, targetEmail: user.email })
        toast(`User ${type}d.`)
      }
      setConfirm(null)
      load()
      if (selected?.uid === user.uid) openDetail(user)
    } catch (e) {
      toastError(e.message)
    }
  }

  const count = (s) => (users ? users.filter((u) => u.status === s).length : 0)

  if (error) return <EmptyState icon="⚠️" title="Could not load users" message={error} />

  return (
    <div>
      <PageHeader title="User management" subtitle="Search, inspect and moderate user accounts" />

      <div className="flex flex-wrap gap-3 mb-4">
        <div className="flex-1 min-w-[200px]">
          <Input id="search" placeholder="Search by name or email…" value={search} onChange={(e) => setSearch(e.target.value)} className="mb-0" />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm bg-white"
        >
          <option value="all">All statuses</option>
          <option value="active">Active ({count('active')})</option>
          <option value="deactivated">Deactivated ({count('deactivated')})</option>
          <option value="banned">Banned ({count('banned')})</option>
        </select>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm bg-white"
        >
          <option value="all">All roles</option>
          <option value="user">Users</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      {!users ? (
        <div className="text-sm text-slate-500 py-8 text-center">Loading users…</div>
      ) : filtered.length === 0 ? (
        <EmptyState icon="🔍" title="No users match" message="Try adjusting your search or filters." />
      ) : (
        <Card padded={false}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500 border-b border-slate-200">
                  <th className="px-5 py-3 font-medium">User</th>
                  <th className="px-3 py-3 font-medium">Role</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 font-medium">Last login</th>
                  <th className="px-3 py-3 font-medium">Plan</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr key={u.uid} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-bold shrink-0">
                          {u.name?.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase() || '?'}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800 truncate">{u.name}</p>
                          <p className="text-xs text-slate-400 truncate">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3"><Badge color={u.role === 'admin' ? 'purple' : 'slate'}>{u.role}</Badge></td>
                    <td className="px-3 py-3"><Badge color={statusColor(u.status)}>{u.status}</Badge></td>
                    <td className="px-3 py-3 text-slate-500 whitespace-nowrap">{u.lastLoginAt ? formatDateTime(u.lastLoginAt) : '—'}</td>
                    <td className="px-3 py-3">
                      {u.hasPlan ? <Badge color="green">Yes</Badge> : <span className="text-slate-300">—</span>}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <button onClick={() => openDetail(u)} className="text-xs font-medium text-brand-600 hover:text-brand-700 mr-3">
                        View
                      </button>
                      {u.status === 'active' && (
                        <button onClick={() => confirmAction(u, 'deactivate')} className="text-xs font-medium text-amber-600 hover:text-amber-700 mr-3">
                          Deactivate
                        </button>
                      )}
                      {u.status === 'deactivated' && (
                        <button onClick={() => confirmAction(u, 'reactivate')} className="text-xs font-medium text-emerald-600 hover:text-emerald-700 mr-3">
                          Reactivate
                        </button>
                      )}
                      {u.role === 'user' ? (
                        <button onClick={() => confirmAction(u, 'promote')} className="text-xs font-medium text-violet-600 hover:text-violet-700 mr-3">
                          Promote
                        </button>
                      ) : (
                        <button onClick={() => confirmAction(u, 'demote')} className="text-xs font-medium text-slate-500 hover:text-slate-700 mr-3">
                          Demote
                        </button>
                      )}
                      <button onClick={() => confirmAction(u, 'ban')} className="text-xs font-medium text-red-600 hover:text-red-700">
                        Ban
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Detail drawer */}
      {selected && (
        <div className="fixed inset-0 z-[85] bg-slate-900/50 flex justify-end" onClick={() => setSelected(null)}>
          <div
            className="bg-white w-full max-w-lg h-full overflow-y-auto p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="font-semibold text-slate-800">{selected.name}</h3>
                <p className="text-sm text-slate-500">{selected.email}</p>
              </div>
              <button onClick={() => setSelected(null)} className="w-8 h-8 rounded-lg text-slate-500 hover:bg-slate-100">✕</button>
            </div>

            <div className="grid grid-cols-3 gap-3 mb-5">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-center">
                <p className="text-lg font-bold text-slate-800">{selected.fitnessScore ?? '—'}</p>
                <p className="text-[10px] text-slate-500">Fitness score</p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-center">
                <p className="text-lg font-bold text-slate-800">{detail?.plans?.length ?? '—'}</p>
                <p className="text-[10px] text-slate-500">Plans</p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-center">
                <p className="text-lg font-bold text-slate-800">{detail?.progress?.length ?? '—'}</p>
                <p className="text-[10px] text-slate-500">Progress entries</p>
              </div>
            </div>

            {loadingDetail ? (
              <p className="text-sm text-slate-400 text-center py-6">Loading activity…</p>
            ) : detail?.error ? (
              <p className="text-sm text-red-600 py-4">{detail.error}</p>
            ) : (
              <>
                <div className="mb-5">
                  <p className="text-xs font-semibold uppercase text-slate-500 mb-2">Last login</p>
                  <p className="text-sm text-slate-700">{selected.lastLoginAt ? formatDateTime(selected.lastLoginAt) : 'Never'}</p>
                  <p className="text-xs text-slate-400 mt-0.5">Member since {selected.createdAt ? formatDateTime(selected.createdAt) : '—'}</p>
                </div>

                <div className="mb-5">
                  <p className="text-xs font-semibold uppercase text-slate-500 mb-2">Plans ({detail?.plans?.length || 0})</p>
                  {detail?.plans?.length ? (
                    <div className="space-y-1.5">
                      {detail.plans.map((p) => (
                        <div key={p.id} className="flex items-center justify-between text-sm rounded-lg bg-slate-50 px-3 py-2">
                          <span className="truncate">{p.type}: {p.title}</span>
                          <span className="text-xs text-slate-400 ml-2 whitespace-nowrap">{formatDateTime(p.createdAt)}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">No plans generated.</p>
                  )}
                </div>

                <div className="mb-5">
                  <p className="text-xs font-semibold uppercase text-slate-500 mb-2">Progress ({detail?.progress?.length || 0})</p>
                  {detail?.progress?.length ? (
                    <div className="space-y-1.5">
                      {detail.progress.slice(0, 6).map((p) => (
                        <div key={p.id} className="flex items-center justify-between text-sm rounded-lg bg-slate-50 px-3 py-2">
                          <span>{p.weightKg} kg</span>
                          <span className="text-xs text-slate-400">{formatDateTime(p.createdAt)}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">No progress entries.</p>
                  )}
                </div>

                <div className="mb-5">
                  <p className="text-xs font-semibold uppercase text-slate-500 mb-2">Recent chat ({detail?.chat?.length || 0} messages)</p>
                  {detail?.chat?.length ? (
                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {detail.chat.slice(-8).map((m) => (
                        <div key={m.id} className="rounded-lg bg-slate-50 px-3 py-2">
                          <p className="text-[10px] text-slate-400 uppercase">{m.role} · {formatDateTime(m.createdAt)}</p>
                          <p className="text-sm text-slate-700 truncate">{m.content}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">No chat messages.</p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={execute}
        title={confirm ? `Confirm ${confirm.type}` : ''}
        message={
          confirm
            ? `This will ${confirm.type} ${confirm.user.name} (${confirm.user.email}). ${
                confirm.type === 'ban' ? 'Banned users cannot use the app.' : 'This action is logged.'
              }`
            : ''
        }
        confirmLabel={confirm ? capitalize(confirm.type) : ''}
        danger={confirm?.type === 'ban' || confirm?.type === 'deactivate'}
      />
    </div>
  )
}

const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1)
