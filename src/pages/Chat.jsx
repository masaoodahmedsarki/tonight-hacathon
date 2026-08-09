import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { PageHeader, ConfirmDialog } from '../components/feedback'
import { Badge } from '../components/ui'
import { watchChatMessages, saveChatMessage, clearChat } from '../lib/data'
import { chatWithCoach, aiEnabled } from '../lib/ai'
import { formatTime } from '../lib/utils'
import { Spinner } from '../components/ui'

export default function Chat() {
  const { user } = useAuth()
  const { toast, toastError } = useToast()
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    const unsub = watchChatMessages(user.uid, (msgs) => {
      setMessages(msgs)
      setLoaded(true)
    }, (e) => toastError(e.message))
    return () => unsub()
  }, [user.uid])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, sending])

  const send = async (e) => {
    e?.preventDefault()
    const text = input.trim()
    if (!text || sending) return
    setInput('')
    setSending(true)
    try {
      await saveChatMessage(user.uid, { role: 'user', content: text })
      const history = [...messages, { role: 'user', content: text }].map((m) => ({
        role: m.role,
        content: m.content,
      }))
      const { reply, isDemo } = await chatWithCoach({ uid: user.uid, history })
      await saveChatMessage(user.uid, { role: 'assistant', content: reply, isDemo })
    } catch (err) {
      toastError('Could not get a reply. ' + err.message)
    } finally {
      setSending(false)
    }
  }

  const handleClear = async () => {
    try {
      await clearChat(user.uid)
      setMessages([])
      setConfirmClear(false)
      toast('Conversation cleared.')
    } catch (e) {
      toastError(e.message)
    }
  }

  return (
    <div className="flex flex-col" style={{ height: 'calc(100vh - 8rem)' }}>
      <PageHeader
        title="AI Coach Chat"
        subtitle="Your coach knows your goals, plans and habits"
        actions={
          <button onClick={() => setConfirmClear(true)} className="text-xs font-medium text-slate-500 hover:text-red-600">
            Clear conversation
          </button>
        }
      />

      {!aiEnabled() && (
        <div className="mb-4 rounded-lg bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-700">
          Demo mode: replies come from a built-in responder because no <code>VITE_GEMINI_API_KEY</code> is set. They are
          labelled as demo in the conversation.
        </div>
      )}

      <div className="flex-1 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/60">
          {!loaded && <div className="text-center text-sm text-slate-400 py-8">Loading conversation…</div>}
          {loaded && messages.length === 0 && (
            <div className="text-center py-10">
              <div className="text-4xl mb-2">💬</div>
              <p className="text-sm text-slate-500">
                Ask anything — meal ideas, workout questions, recovery tips.
                <br />
                Example: “What should I eat for breakfast for weight loss?”
              </p>
            </div>
          )}
          {messages.map((m) => (
            <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${
                  m.role === 'user'
                    ? 'bg-brand-600 text-white rounded-br-sm'
                    : 'bg-white border border-slate-200 text-slate-700 rounded-bl-sm'
                }`}
              >
                <p className="whitespace-pre-wrap">{m.content}</p>
                <div className={`mt-1.5 flex items-center gap-2 text-[10px] ${m.role === 'user' ? 'text-brand-100' : 'text-slate-400'}`}>
                  <span>{formatTime(m.createdAt)}</span>
                  {m.isDemo && <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 font-medium">Demo reply</span>}
                  {m.role === 'assistant' && !m.isDemo && <span>AI coach</span>}
                </div>
              </div>
            </div>
          ))}
          {sending && (
            <div className="flex justify-start">
              <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-2 text-sm text-slate-400">
                <Spinner className="w-4 h-4 text-brand-600" /> Coach is thinking…
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
        <form onSubmit={send} className="border-t border-slate-200 p-3 flex gap-2 bg-white">
          <input
            className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:border-brand-500 focus:ring-brand-100"
            placeholder="Ask your AI coach…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={sending}
            maxLength={2000}
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="px-5 py-2.5 rounded-xl bg-brand-600 text-white font-semibold text-sm hover:bg-brand-700 disabled:opacity-40"
          >
            Send
          </button>
        </form>
      </div>

      <p className="text-[11px] text-slate-400 mt-2">
        FitPilot AI is informational only and is not a doctor — for medical concerns please consult a qualified
        professional.
      </p>

      <ConfirmDialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={handleClear}
        title="Clear conversation?"
        message="All messages in this conversation will be permanently deleted."
        confirmLabel="Clear"
      />
    </div>
  )
}
