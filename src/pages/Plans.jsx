import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getPlans } from '../lib/data'
import { PageHeader, EmptyState } from '../components/feedback'
import { Card, Badge, Skeleton } from '../components/ui'
import { formatDateTime } from '../lib/utils'

export default function Plans() {
  const { user, profile } = useAuth()
  const [plans, setPlans] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getPlans(user.uid)
      .then((p) => active && setPlans(p))
      .catch((e) => active && setError(e.message))
    return () => {
      active = false
    }
  }, [user.uid])

  if (!profile?.onboardingComplete) {
    return (
      <EmptyState
        icon="🛠️"
        title="Finish onboarding first"
        message="Complete your profile setup to unlock AI-generated plans."
        action={
          <Link to="/onboarding" className="inline-block bg-brand-600 text-white font-semibold px-5 py-2.5 rounded-lg text-sm">
            Go to onboarding
          </Link>
        }
      />
    )
  }

  return (
    <div>
      <PageHeader
        title="Your plans"
        subtitle="AI-generated diet and workout plans based on your profile"
        actions={
          <>
            <Link to="/diet" className="inline-flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white font-semibold px-4 py-2.5 rounded-lg text-sm">
              🥗 Generate diet
            </Link>
            <Link to="/workout" className="inline-flex items-center gap-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold px-4 py-2.5 rounded-lg text-sm">
              🏋️ Generate workout
            </Link>
          </>
        }
      />

      {error && <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 mb-4">{error}</div>}

      {!plans ? (
        <div className="grid sm:grid-cols-2 gap-4">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      ) : plans.length === 0 ? (
        <EmptyState
          icon="📋"
          title="No plans yet"
          message="Generate a personalised diet plan and workout plan with your AI coach."
          action={
            <Link to="/diet" className="inline-block bg-brand-600 text-white font-semibold px-5 py-2.5 rounded-lg text-sm">
              Create your first plan
            </Link>
          }
        />
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {plans.map((p) => (
            <Link key={p.id} to={p.type === 'diet' ? '/diet' : '/workout'}>
              <Card className="hover:shadow-md transition-shadow h-full">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-xl ${p.type === 'diet' ? 'bg-emerald-100' : 'bg-brand-100'}`}>
                      {p.type === 'diet' ? '🥗' : '🏋️'}
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-800">{p.title || (p.type === 'diet' ? 'Diet plan' : 'Workout plan')}</h3>
                      <p className="text-xs text-slate-500">{formatDateTime(p.createdAt)}</p>
                    </div>
                  </div>
                  <Badge color={p.type === 'diet' ? 'green' : 'blue'}>{p.type === 'diet' ? 'Diet' : 'Workout'}</Badge>
                </div>
                {p.isDemo ? (
                  <p className="mt-3 text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    Demo plan (no AI key configured) — informational only.
                  </p>
                ) : (
                  <p className="mt-3 text-xs text-slate-400">Generated with {p.provider} ({p.model})</p>
                )}
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
