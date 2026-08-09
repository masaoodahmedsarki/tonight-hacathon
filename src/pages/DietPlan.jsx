import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { PageHeader, EmptyState, ErrorState } from '../components/feedback'
import { Button, Card, Badge } from '../components/ui'
import { getPlans, savePlan, deletePlan } from '../lib/data'
import { generateDietPlan } from '../lib/ai'
import { aiEnabled } from '../lib/ai'
import { ConfirmDialog } from '../components/feedback'
import { capitalize } from '../lib/utils'
import { formatDateTime } from '../lib/utils'

export default function DietPlan() {
  const { user, profile } = useAuth()
  const { toast, toastError } = useToast()
  const [plans, setPlans] = useState([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(null)

  const load = () => {
    setLoading(true)
    getPlans(user.uid, 'diet')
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
      const plan = await generateDietPlan({ profile, uid: user.uid })
      await savePlan(user.uid, {
        type: 'diet',
        title: `${plan.calories} kcal/day · ${capitalize((profile.goal || 'maintenance').replace('_', ' '))}`,
        data: plan,
        isDemo: plan.isDemo,
        provider: plan.provider,
        model: plan.model,
      })
      toast(plan.isDemo ? 'Demo diet plan generated (no AI key configured).' : 'AI diet plan generated and saved.')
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
        title="Diet plan"
        subtitle="Personalised nutrition plan from your AI coach"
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
          icon="🥗"
          title="No diet plan yet"
          message="Generate a personalised meal plan with target calories and macros based on your goal, weight, height and preferences."
          action={
            <Button onClick={generate} loading={generating}>
              {generating ? 'Generating…' : 'Generate my diet plan'}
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
            <span className="text-xs text-slate-500">Generated {formatDateTime(current.createdAt)}</span>
            <button onClick={() => setConfirmDelete(current.id)} className="ml-auto text-xs font-medium text-red-600 hover:text-red-700">
              Delete plan
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Calories', value: current.data.calories, unit: 'kcal/day' },
              { label: 'Protein', value: current.data.protein, unit: 'g' },
              { label: 'Carbs', value: current.data.carbs, unit: 'g' },
              { label: 'Fats', value: current.data.fats, unit: 'g' },
            ].map((m) => (
              <Card key={m.label} className="text-center">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{m.label}</p>
                <p className="text-2xl font-bold text-brand-700 mt-1">{m.value}</p>
                <p className="text-xs text-slate-400">{m.unit}</p>
              </Card>
            ))}
          </div>

          {current.data.notes && (
            <Card title="Plan notes">
              <p className="text-sm text-slate-600">{current.data.notes}</p>
            </Card>
          )}

          <Card title="Meals" subtitle="Suggested timing — adjust to your day">
            <div className="space-y-3">
              {current.data.meals.map((m, i) => (
                <div key={i} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3">
                  <div>
                    <p className="font-medium text-slate-800 text-sm">
                      {m.name} <span className="text-slate-400 font-normal">· {m.time}</span>
                    </p>
                    <p className="text-sm text-slate-500">{m.dish}</p>
                  </div>
                  <span className="text-sm font-semibold text-slate-700 whitespace-nowrap">{m.calories} kcal</span>
                </div>
              ))}
            </div>
          </Card>

          {current.data.alternatives?.length > 0 && (
            <Card title="Alternatives & flexibility">
              <ul className="space-y-1.5 text-sm text-slate-600 list-disc pl-5">
                {current.data.alternatives.map((a, i) => (
                  <li key={i}>{a}</li>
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
        <Card title="Previous diet plans" className="mt-6">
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
        title="Delete diet plan?"
        message="This plan will be permanently removed from your account."
        confirmLabel="Delete"
      />
    </div>
  )
}
