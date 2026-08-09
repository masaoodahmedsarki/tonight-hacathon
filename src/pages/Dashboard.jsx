import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { PageHeader, ProgressBar } from '../components/feedback'
import { Card, StatCard, Badge } from '../components/ui'
import { DonutChart, BarChart } from '../components/charts'
import { getPlans, getHabits, getProgress } from '../lib/data'
import { computeFitnessScore, computeStreak, lastNDaysKeys, dayCompletionPct, isCompleteDay, goalLabel, calcBMI, bmiCategory, formatDateTime } from '../lib/utils'
import { HABIT_DEFINITIONS } from '../lib/constants'

export default function Dashboard() {
  const { profile } = useAuth()
  const [plans, setPlans] = useState([])
  const [habitMap, setHabitMap] = useState({})
  const [progress, setProgress] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile?.uid) return
    let active = true
    Promise.all([getPlans(profile.uid), getHabits(profile.uid, 40), getProgress(profile.uid)])
      .then(([p, h, pr]) => {
        if (!active) return
        setPlans(p)
        setHabitMap(h)
        setProgress(pr)
      })
      .catch(() => {})
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [profile?.uid])

  const streak = useMemo(() => computeStreak(habitMap), [habitMap])
  const fitness = useMemo(
    () => (profile?.uid ? computeFitnessScore({ habitMap, profile, plans, progressCount: progress.length }) : null),
    [habitMap, profile, plans, progress.length]
  )

  const weekBars = useMemo(
    () =>
      lastNDaysKeys(7).map((k) => ({
        label: new Date(k).toLocaleDateString('en-US', { weekday: 'narrow' }),
        value: dayCompletionPct(habitMap[k]),
        color: isCompleteDay(habitMap[k]) ? '#10b981' : '#2547eb',
      })),
    [habitMap]
  )

  const latestWeight = progress[0]?.weightKg
  const todayValues = habitMap[lastNDaysKeys(1)[0]] || {}
  const bmi = calcBMI(profile?.weightKg, profile?.heightCm)
  const bmiCat = bmiCategory(bmi)
  const dietPlan = plans.find((p) => p.type === 'diet')
  const workoutPlan = plans.find((p) => p.type === 'workout')

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${profile?.name?.split(' ')[0] || 'there'} 👋`}
        subtitle="Here's your fitness snapshot"
        actions={<Badge color={profile?.goal ? 'blue' : 'slate'}>{goalLabel(profile?.goal) || 'No goal set'}</Badge>}
      />

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
            <StatCard label="Weight" value={latestWeight ? `${latestWeight} kg` : '—'} sub={profile?.startingWeightKg ? `started at ${profile.startingWeightKg} kg` : 'log your first entry'} icon="⚖️" color="bg-slate-700" />
            <StatCard label="Calorie target" value={dietPlan?.data?.calories ? `${dietPlan.data.calories}` : '—'} sub="kcal/day from diet plan" icon="🔥" color="bg-amber-600" />
            <StatCard label="Streak" value={streak} sub="consecutive perfect days" icon="🔥" color="bg-orange-600" />
            <StatCard label="Fitness score" value={fitness?.score ?? '—'} sub="estimated from your activity" icon="⭐" color="bg-brand-600" />
          </div>

          <div className="grid lg:grid-cols-3 gap-5 mb-5">
            <Card title="Today's habits" subtitle={`${dayCompletionPct(todayValues)}% complete`}>
              <div className="space-y-3">
                {HABIT_DEFINITIONS.map((h) => {
                  const v = todayValues[h.key] ?? 0
                  return (
                    <div key={h.key} className="flex items-center gap-3">
                      <span className="text-lg">{h.icon}</span>
                      <div className="flex-1">
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-600 font-medium">{h.label}</span>
                          <span className="text-slate-400">{v}/{h.target}</span>
                        </div>
                        <ProgressBar value={(v / h.target) * 100} color={v >= h.target ? 'bg-emerald-500' : undefined} className="h-1.5" />
                      </div>
                    </div>
                  )
                })}
              </div>
              <Link to="/habits" className="block text-center text-sm font-medium text-brand-600 hover:text-brand-700 mt-4">
                Track today →
              </Link>
            </Card>

            <Card title="This week" subtitle="Daily completion %">
              <BarChart data={weekBars} height={170} unit="%" />
            </Card>

            <Card title="Your plans" subtitle="AI-generated for your goal">
              {!dietPlan && !workoutPlan ? (
                <div className="text-center py-6">
                  <p className="text-sm text-slate-500 mb-3">No plans yet — generate them in a minute.</p>
                  <Link to="/plans" className="inline-block bg-brand-600 text-white font-semibold px-4 py-2 rounded-lg text-sm">
                    Generate plans
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {dietPlan && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 flex items-center justify-between">
                      <div>
                        <p className="text-xs text-emerald-600 font-medium uppercase">Diet plan</p>
                        <p className="text-sm font-semibold text-slate-800">{dietPlan.data.calories} kcal/day</p>
                      </div>
                      <Link to="/diet" className="text-xs font-medium text-emerald-700 hover:underline">View →</Link>
                    </div>
                  )}
                  {workoutPlan && (
                    <div className="rounded-xl border border-brand-200 bg-brand-50 p-3.5 flex items-center justify-between">
                      <div>
                        <p className="text-xs text-brand-600 font-medium uppercase">Workout plan</p>
                        <p className="text-sm font-semibold text-slate-800">{workoutPlan.data.name}</p>
                      </div>
                      <Link to="/workout" className="text-xs font-medium text-brand-700 hover:underline">View →</Link>
                    </div>
                  )}
                </div>
              )}
            </Card>
          </div>

          <div className="grid lg:grid-cols-2 gap-5">
            <Card title="Progress snapshot">
              {progress.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">
                  No progress entries yet.{' '}
                  <Link to="/progress" className="text-brand-600 font-medium hover:underline">Log your first →</Link>
                </p>
              ) : (
                <div className="space-y-2.5">
                  {progress.slice(0, 4).map((e) => (
                    <div key={e.id} className="flex items-center justify-between text-sm border-b border-slate-100 pb-2 last:border-0">
                      <span className="text-slate-600 font-medium">{e.weightKg} kg</span>
                      <span className="text-xs text-slate-400">{formatDateTime(e.createdAt)}</span>
                    </div>
                  ))}
                  <Link to="/progress" className="block text-center text-sm font-medium text-brand-600 hover:text-brand-700 pt-1">
                    View all progress →
                  </Link>
                </div>
              )}
            </Card>

            <Card title="Body snapshot">
              <div className="flex items-center gap-5">
                {bmi != null ? (
                  <>
                    <DonutChart
                      value={Math.min(100, ((bmi - 14) / 26) * 100)}
                      label={String(bmi)}
                      size={110}
                      color={bmiCat?.color === 'text-emerald-600' ? '#10b981' : bmiCat?.color === 'text-amber-600' ? '#d97706' : bmiCat?.color === 'text-red-600' ? '#dc2626' : '#0ea5e9'}
                    />
                    <div className="text-sm">
                      <p className="text-slate-700">
                        BMI <strong>{bmi}</strong> — <span className={bmiCat?.color}>{bmiCat?.label}</span>
                      </p>
                      <p className="text-xs text-slate-400 mt-2 max-w-[220px]">
                        Calculated from your height & weight. An estimate — not a medical assessment.
                      </p>
                      <p className="text-xs text-slate-500 mt-1">Estimated daily need: <strong>{profile?.tdeeEstimate || '—'} kcal</strong></p>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-slate-500 py-6 text-center w-full">Complete onboarding to see your BMI estimate.</p>
                )}
              </div>
            </Card>
          </div>

          {fitness && (
            <Card title="Fitness score breakdown" subtitle="Estimated from your habits, plans, photos and weight trend" className="mt-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                <div>
                  <p className="text-xl font-bold text-brand-700">{fitness.habitScore}/50</p>
                  <p className="text-xs text-slate-500">Habit consistency (28 days)</p>
                </div>
                <div>
                  <p className="text-xl font-bold text-brand-700">{fitness.hasPlan}/15</p>
                  <p className="text-xs text-slate-500">Active plan bonus</p>
                </div>
                <div>
                  <p className="text-xl font-bold text-brand-700">{fitness.photoScore}/20</p>
                  <p className="text-xs text-slate-500">Progress photos</p>
                </div>
                <div>
                  <p className="text-xl font-bold text-brand-700">{fitness.weightScore}/15</p>
                  <p className="text-xs text-slate-500">Weight goal progress</p>
                </div>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  )
}
