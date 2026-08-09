import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { PageHeader, EmptyState, Modal } from '../../components/feedback'
import { Badge, Input, Card } from '../../components/ui'
import { listUsers, adminGetUserChat, updateUserStatus } from '../../lib/data'
import { logAdminEvent } from '../../lib/logging'
import { formatDateTime, formatTime } from '../../lib/utils'

export default function AdminChats() {
  const { profile } = useAuth()
  const { toast, toastError } = useToast()
  const [users, setUsers] = useState(null)
  const [chatByUser, setChatByUser] = useState({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [openUser, setOpenUser] = useState(null)

  useEffect(() => {
    listUsers()
      .then(setUsers)
      .catch((e) => setError(e.message))
  }, [])

  useEffect(() => {
    if (!users) return
    setLoading(true)
    const map = {}
    const jobs = users.map(async (u) => {
      try {
        map[u.uid] = await adminGetUserChat(u.uid)
      } catch {
        map[u.uid] = []
      }
    })
    Promise.all(jobs).then(() => {
      setChatByUser(map)
      setLoading(false)
    })
  }, [users])

  const q = search.trim().toLowerCase()
  const conversations = useMemo(() => {
    if (!users) return []
    return users
      .filter((u) => {
        if (!q) return true
        const hay = `${u.name} ${u.email}`.toLowerCase()
        const msgs = chatByUser[u.uid] || []
        return hay.includes(q) || msgs.some((m) => m.content?.toLowerCase().includes(q))
      })
      .map((u) => ({ user: u, messages: chatByUser[u.uid] || [] }))
      .filter((c) => c.messages.length > 0)
      .sort(
        (a, b) =>
          (b.messages[b.messages.length - 1]?.createdAt?.toDate?.() || 0) -
          (a.messages[a.messages.length - 1]?.createdAt?.toDate?.() || 0)
      )
  }, [users, chatByUser, q])

  const totalMessages = useMemo(
    () => Object.values(chatByUser).reduce((s, arr) => s + arr.length, 0),
    [chatByUser]
  )

  const deactivate = async (u) => {
    try {
      await updateUserStatus(u.uid, 'deactivated')
      logAdminEvent(profile.uid, 'user_deactivated_chat', { targetUid: u.uid })
      toast(`${u.name} deactivated.`)
      setOpenUser(null)
    } catch (e) {
      toastError(e.message)
    }
  }

  if (error) return <EmptyState icon="⚠️" title="Could not load chats" message={error} />

  return (
    <div>
      <PageHeader title="Chat moderation" subtitle="Review private coach conversations (admin only)" />

      <Card className="mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-slate-600">
            <strong>{conversations.length}</strong> conversations · <strong>{totalMessages}</strong> messages across{' '}
            <strong>{users?.length || 0}</strong> users
          </p>
          <div className="ml-auto w-full sm:w-72">
            <Input id="search" placeholder="Search user, email or message content…" value={search} onChange={(e) => setSearch(e.target.value)} className="mb-0" />
          </div>
        </div>
      </Card>

      {loading ? (
        <div className="text-sm text-slate-500 py-8 text-center">Loading conversations…</div>
      ) : conversations.length === 0 ? (
        <EmptyState icon="💬" title="No conversations found" message="Chats appear once users talk to the AI coach." />
      ) : (
        <div className="space-y-3">
          {conversations.map(({ user: u, messages }) => (
            <Card key={u.uid} className="hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-bold">
                  {u.name?.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase() || '?'}
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-slate-800">{u.name}</p>
                  <p className="text-xs text-slate-400">{u.email}</p>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  <Badge color="slate">{messages.length} msgs</Badge>
                  <span className="text-xs text-slate-400">
                    last {formatDateTime(messages[messages.length - 1]?.createdAt)}
                  </span>
                  <button
                    onClick={() => setOpenUser(u)}
                    className="text-xs font-medium text-brand-600 hover:text-brand-700 bg-brand-50 px-3 py-1.5 rounded-lg"
                  >
                    Open conversation
                  </button>
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 max-h-24 overflow-hidden">
                <p className="text-xs text-slate-400 uppercase mb-1">Preview</p>
                <p className="text-sm text-slate-600 truncate">
                  <strong>{messages[messages.length - 1]?.role}:</strong> {messages[messages.length - 1]?.content}
                </p>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={!!openUser} onClose={() => setOpenUser(null)} title={openUser?.name || 'Conversation'} maxWidth="max-w-3xl">
        {openUser && (
          <div>
            <p className="text-sm text-slate-500 mb-4">
              {openUser.email} · {formatDateTime(openUser.lastLoginAt)}
            </p>
            <div className="space-y-2.5 max-h-[50vh] overflow-y-auto pr-1">
              {(chatByUser[openUser.uid] || []).map((m) => (
                <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                      m.role === 'user' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{m.content}</p>
                    <p className={`text-[10px] mt-1 ${m.role === 'user' ? 'text-brand-100' : 'text-slate-400'}`}>
                      {m.role} · {m.createdAt ? formatTime(m.createdAt) : ''} {m.isDemo ? '· demo' : ''}
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex gap-2 mt-4 justify-end">
              <button
                onClick={() => setOpenUser(null)}
                className="px-4 py-2 text-sm font-medium text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Close
              </button>
              <button
                onClick={() => deactivate(openUser)}
                className="px-4 py-2 text-sm font-semibold text-white bg-amber-600 rounded-lg hover:bg-amber-700"
              >
                Deactivate user
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
