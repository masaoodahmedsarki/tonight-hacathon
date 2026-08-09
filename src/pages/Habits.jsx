import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { PageHeader, EmptyState, ProgressBar } from '../components/feedback'
import { Card, Badge } from '../components/ui'
import { getHabits, saveHabitDay } from '../lib/data'
import { HABIT_DEFINITIONS } from '../lib/constants'
import {
  todayKey,
  dateKey,
  daysAgo,
  lastNDaysKeys,
  isCompleteDay,
  dayCompletionPct,
  computeStreak,
  clamp,
} from '../lib/utils'

export default function Habits() {
  const { user } = useAuth()
  const { toast, toastError } = useToast()
  const [habitMap, setHabitMap] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    getHabits(user.uid, 60)
      .then(setHabitMap)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [user.uid])

  const today = todayKey()
  const todayValues = habitMap[today] || {}

  const updateHabit = async (key, delta) => {
    const def = HABIT_DEFINITIONS.find((h) => h.key === key)
    const current = todayValues[key] ?? 0
    const next = clamp(current + delta, 0, def.target + (key === 'sleep' ? 4 : 0))
    if (next === current) return
    const newValues = { ...todayValues, [key]: next }
    setHabitMap((m) => ({ ...m, [today]: newValues }))
    setSaving(true)
    try {
      await saveHabitDay(user.uid, new Date(), newValues)
    } catch (e) {
      toastError(e.message)
      setHabitMap((m) => ({ ...m, [today]: todayValues }))
    } finally {
      setSaving(false)
    }
  }

  const streak = useMemo(() => computeStreak(habitMap), [habitMap])

  const weekDays = useMemo(() => lastNDaysKeys(7), [])
  const weekStats = weekDays.map((k) => ({
    key: k,
    label: new Date(k).toLocaleDateString('en-US', { weekday: 'narrow' }),
    pct: dayCompletionPct(habitMap[k]),
    complete: isCompleteDay(habitMap[k]),
  }))

  const todayPct = dayCompletionPct(todayValues)

  if (loading) return <div className="text-sm text-slate-500 py-8 text-center">Loading your habits…</div>

  return (
    <div>
      <PageHeader
        title="Daily habits"
        subtitle="Small consistent wins build big results"
        actions={<Badge color="green">🔥 {streak}-day streak</Badge>}
      />

      {error && <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 mb-4">{error}</div>}

      {!habitMap && (
        <EmptyState icon="✅" title="No habit data yet" message="Complete your first habit below to start your streak." />
      )}

      <Card title="Today" subtitle={dateKey(new Date())} className="mb-5">
        <div className="flex items-center gap-3 mb-4">
          <ProgressBar value={todayPct} className="flex-1" color={todayPct === 100 ? 'bg-emerald-500' : undefined} />
          <span className="text-sm font-semibold text-slate-700">{todayPct}%</span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {HABIT_DEFINITIONS.map((h) => {
            const value = todayValues[h.key] ?? 0
            const done = value >= h.target
            return (
              <div key={h.key} className={`rounded-xl border p-4 ${done ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 bg-white'}`}>
                <div className="text-2xl mb-1">{h.icon}</div>
                <p className="font-medium text-sm text-slate-800">{h.label}</p>
                <p className="text-xs text-slate-500 mb-3">
                  {value}/{h.target} {h.unit}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => updateHabit(h.key, -1)}
                    disabled={saving}
                    className="w-8 h-8 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                  >
                    −
                  </button>
                  <span className="text-sm font-semibold text-slate-700 w-6 text-center">{value}</span>
                  <button
                    onClick={() => updateHabit(h.key, 1)}
                    disabled={saving}
                    className="w-8 h-8 rounded-lg bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </Card>

      <Card title="This week" subtitle="Daily completion percentage">
        <div className="flex gap-2">
          {weekStats.map((d) => (
            <div key={d.key} className="flex-1 flex flex-col items-center gap-1.5">
              <div
                className={`w-full h-16 rounded-lg flex items-center justify-center text-sm font-bold ${
                  d.complete ? 'bg-emerald-100 text-emerald-700' : d.pct > 0 ? 'bg-brand-50 text-brand-600' : 'bg-slate-100 text-slate-300'
                }`}
              >
                {d.complete ? '✓' : d.pct}
              </div>
              <span className="text-xs text-slate-500">{d.label}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Last 14 days" className="mt-5">
        <div className="flex gap-1.5">
          {lastNDaysKeys(14).map((k) => {
            const pct = dayCompletionPct(habitMap[k])
            const isToday = k === today
            return (
              <div key={k} className="flex-1 flex flex-col items-center gap-1">
                <div
                  title={`${k}: ${pct}%`}
                  className={`w-full h-8 rounded-md ${pct >= 100 ? 'bg-emerald-400' : pct >= 50 ? 'bg-emerald-200' : pct > 0 ? 'bg-amber-200' : 'bg-slate-100'} ${isToday ? 'ring-2 ring-brand-500' : ''}`}
                />
                <span className="text-[9px] text-slate-400">{new Date(k).toLocaleDateString('en-US', { day: 'numeric' })}</span>
              </div>
            )
          })}
        </div>
        <div className="flex gap-3 mt-3 text-[10px] text-slate-500">
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-emerald-400 inline-block" /> Complete</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-amber-200 inline-block" /> Partial</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-slate-100 inline-block" /> Missed</span>
        </div>
      </Card>
    </div>
  )
}
