import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Spinner } from '../components/ui'
import { FITNESS_DISCLAIMER } from '../lib/constants'

const FEATURES = [
  { icon: '🤖', title: 'AI Coach', desc: 'Personalised diet & workout plans generated from your profile.' },
  { icon: '📷', title: 'Body Analysis', desc: 'Upload body photos for approximate posture & pose analysis.' },
  { icon: '✅', title: 'Habit Tracking', desc: 'Track meals, water, workouts and sleep with streaks.' },
  { icon: '📈', title: 'Progress Insights', desc: 'Weekly progress photos, weight trends and fitness score.' },
  { icon: '💬', title: 'AI Chatbot', desc: 'A context-aware fitness assistant that knows your plan.' },
  { icon: '🛡️', title: 'Private by Design', desc: 'Your data is secured with strict Firebase security rules.' },
]

export default function Landing() {
  const { user, loading } = useAuth()
  const cta = loading ? (
    <span className="inline-flex items-center gap-2">
      <Spinner className="w-4 h-4" /> Loading…
    </span>
  ) : user ? (
    <Link
      to="/dashboard"
      className="inline-block bg-brand-600 hover:bg-brand-700 text-white font-semibold px-8 py-3.5 rounded-xl transition-colors"
    >
      Go to your dashboard →
    </Link>
  ) : (
    <div className="flex flex-col sm:flex-row gap-3 justify-center">
      <Link
        to="/signup"
        className="bg-brand-600 hover:bg-brand-700 text-white font-semibold px-8 py-3.5 rounded-xl transition-colors text-center"
      >
        Start free — sign up
      </Link>
      <Link
        to="/login"
        className="bg-white hover:bg-slate-50 text-brand-700 border border-brand-200 font-semibold px-8 py-3.5 rounded-xl transition-colors text-center"
      >
        Log in
      </Link>
    </div>
  )

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-brand-600 text-white flex items-center justify-center font-bold">
              F
            </span>
            <span className="font-bold text-slate-800">FitPilot AI</span>
          </div>
          <nav className="flex items-center gap-3">
            {!user && (
              <>
                <Link to="/login" className="text-sm font-medium text-slate-600 hover:text-brand-700 px-3 py-2">
                  Log in
                </Link>
                <Link
                  to="/signup"
                  className="text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 px-4 py-2 rounded-lg"
                >
                  Sign up
                </Link>
              </>
            )}
            {user && (
              <Link to="/dashboard" className="text-sm font-medium text-brand-700 px-3 py-2">
                Dashboard →
              </Link>
            )}
          </nav>
        </div>
      </header>

      <section className="bg-gradient-to-b from-brand-50 to-slate-50">
        <div className="max-w-6xl mx-auto px-4 py-16 sm:py-24 text-center">
          <h1 className="text-4xl sm:text-6xl font-extrabold text-slate-900 leading-tight">
            Your personal <span className="text-brand-600">AI fitness coach</span>
          </h1>
          <p className="mt-5 text-lg text-slate-600 max-w-2xl mx-auto">
            Get personalised diet and workout plans, track daily habits, monitor your progress and chat
            with an AI coach that knows your goals.
          </p>
          <div className="mt-8">{cta}</div>
          <p className="mt-6 text-xs text-slate-400">Free for the hackathon · No credit card · Your data stays yours</p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 py-14">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((f) => (
            <div key={f.title} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <div className="text-3xl mb-3">{f.icon}</div>
              <h3 className="font-semibold text-slate-800 mb-1">{f.title}</h3>
              <p className="text-sm text-slate-500">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 pb-16">
        <div className="bg-slate-900 rounded-2xl p-8 sm:p-12 text-center text-white">
          <h2 className="text-2xl sm:text-3xl font-bold">How it works</h2>
          <div className="grid sm:grid-cols-3 gap-6 mt-8 text-left">
            <div className="bg-slate-800 rounded-xl p-5">
              <div className="text-2xl font-bold text-brand-300 mb-2">1</div>
              <p className="text-sm text-slate-300">
                Create your profile — age, height, weight, goal, activity level and preferences.
              </p>
            </div>
            <div className="bg-slate-800 rounded-xl p-5">
              <div className="text-2xl font-bold text-brand-300 mb-2">2</div>
              <p className="text-sm text-slate-300">
                Upload body photos for approximate posture analysis and get AI-generated diet & workout plans.
              </p>
            </div>
            <div className="bg-slate-800 rounded-xl p-5">
              <div className="text-2xl font-bold text-brand-300 mb-2">3</div>
              <p className="text-sm text-slate-300">
                Track habits daily, log weekly progress photos and chat with your AI coach anytime.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 py-8">
        <div className="max-w-6xl mx-auto px-4">
          <p className="text-xs text-slate-500 leading-relaxed">{FITNESS_DISCLAIMER}</p>
        </div>
      </footer>
    </div>
  )
}
