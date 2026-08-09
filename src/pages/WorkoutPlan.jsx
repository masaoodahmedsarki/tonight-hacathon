import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { PageHeader, EmptyState, ErrorState, ConfirmDialog } from '../components/feedback'
import { Button, Card, Badge } from '../components/ui'
import { getPlans, savePlan, deletePlan } from '../lib/data'
import { generateWorkoutPlan, aiEnabled } from '../lib/ai'
import { formatDateTime, capitalize } from '../lib/utils'

export default function WorkoutPlan() {
  const { user, profile } = useAuth()
  const { toast, toastError } = useToast()
  const [plans, setPlans] = useState([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(null)

  const load = () => {
    setLoading(true)
    getPlans(user.uid, 'workout')
      .then(setPlans)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(load, [user.uid])

  const generate = async () => {
    if (!profile?.onboardingComplete) {
      toastError('Complete onboarding first.')
      return
    }
    setGenerating(true)
    setError('')
    try {
      const plan = await generateWorkoutPlan({ profile, uid: user.uid })
      await savePlan(user.uid, {
        type: 'workout',
        title: plan.name,
        data: plan,
        isDemo: plan.isDemo,
        provider: plan.provider,
        model: plan.model,
      })
      toast(plan.isDemo ? 'Demo workout plan generated (no AI key configured).' : 'AI workout plan generated and saved.')
      load()
    } catch (e) {
      setError(e.message)
      toastError('Could not generate the plan. ' + e.message)
    } finally {
      setGenerating(false)
    }
  }

  const remove = async () => {
    try {
      await deletePlan(user.uid, confirmDelete)
      toast('Plan deleted.')
      setConfirmDelete(null)
      load()
    } catch (e) {
      toastError(e.message)
    }
  }

  const current = plans[0]

  return (
    <div>
      <PageHeader
        title="Workout plan"
        subtitle="Personalised training split from your AI coach"
        actions={
          <Button onClick={generate} loading={generating} disabled={generating}>
            {generating ? 'Generating…' : plans.length ? 'Regenerate plan' : 'Generate plan'}
          </Button>
        }
      />

      {!aiEnabled() && (
        <div className="mb-5 rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-700">
          AI mode is in <strong>demo fallback</strong>: no <code>VITE_GEMINI_API_KEY</code> is configured, so plans come
          from a built-in generator and are clearly labelled as demo data. Add a key to enable real AI generation.
        </div>
      )}

      {error && <ErrorState message={error} onRetry={generate} />}

      {loading && <div className="text-sm text-slate-500 py-8 text-center">Loading…</div>}

      {!loading && plans.length === 0 && (
        <EmptyState
          icon="🏋️"
          title="No workout plan yet"
          message="Generate a weekly training split matched to your goal, experience and home/gym equipment."
          action={
            <Button onClick={generate} loading={generating}>
              {generating ? 'Generating…' : 'Generate my workout plan'}
            </Button>
          }
        />
      )}

      {current && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge color={current.isDemo ? 'amber' : 'green'}>
              {current.isDemo ? 'Demo data' : `${current.provider} · ${current.model}`}
            </Badge>
            <Badge color="blue">{capitalize(current.data.difficulty || '')}</Badge>
            <Badge color="purple">{current.data.environment === 'home' ? 'Home' : current.data.environment === 'gym' ? 'Gym' : 'Mixed'}</Badge>
            <span className="text-xs text-slate-500">Generated {formatDateTime(current.createdAt)}</span>
            <button onClick={() => setConfirmDelete(current.id)} className="ml-auto text-xs font-medium text-red-600 hover:text-red-700">
              Delete plan
            </button>
          </div>

          <Card title={current.data.name} subtitle={current.data.split}>
            <p className="text-sm text-slate-600 mb-3">
              Rest: <strong>{current.data.rest}</strong> · Difficulty: <strong>{capitalize(current.data.difficulty)}</strong>
            </p>
            <div className="grid md:grid-cols-3 gap-4">
              {current.data.days.map((d, i) => (
                <div key={i} className="rounded-xl border border-slate-200 p-4">
                  <p className="font-semibold text-slate-800 text-sm">{d.day}</p>
                  <p className="text-xs text-slate-500 mb-3">{d.focus}</p>
                  <ul className="space-y-2">
                    {d.exercises.map((ex, j) => (
                      <li key={j} className="text-sm flex items-start justify-between gap-2">
                        <span className="text-slate-600">{ex.name}</span>
                        <span className="text-slate-400 whitespace-nowrap text-xs pt-0.5">
                          {ex.sets}×{ex.reps}{ex.unit === 'min' ? ' min' : ''}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Card>

          {current.data.notes?.length > 0 && (
            <Card title="Coach notes">
              <ul className="space-y-1.5 text-sm text-slate-600 list-disc pl-5">
                {current.data.notes.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            </Card>
          )}

          {current.data.disclaimer && (
            <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-4 py-3">
              ⚠️ {current.data.disclaimer}
            </p>
          )}
        </div>
      )}

      {plans.length > 1 && (
        <Card title="Previous workout plans" className="mt-6">
          <div className="space-y-2">
            {plans.slice(1).map((p) => (
              <div key={p.id} className="flex items-center justify-between text-sm border-b border-slate-100 pb-2 last:border-0">
                <span className="text-slate-600">{p.title}</span>
                <span className="text-xs text-slate-400">{formatDateTime(p.createdAt)}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={remove}
        title="Delete workout plan?"
        message="This plan will be permanently removed from your account."
        confirmLabel="Delete"
      />
    </div>
  )
}
