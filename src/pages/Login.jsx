import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Button, Input, Card } from '../components/ui'

export default function Login() {
  const { login, isDeactivated } = useAuth()
  const { toast, toastError } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const from = location.state?.from || '/dashboard'

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!email || !password) {
      setError('Please enter your email and password.')
      return
    }
    setLoading(true)
    try {
      await login(email, password)
      toast('Welcome back!')
      navigate(from, { replace: true })
    } catch (err) {
      setError(err.message)
      toastError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <Link to="/" className="inline-flex items-center gap-2">
            <span className="w-10 h-10 rounded-xl bg-brand-600 text-white flex items-center justify-center font-bold">
              F
            </span>
            <span className="font-bold text-slate-800 text-lg">FitPilot AI</span>
          </Link>
        </div>
        <Card title="Log in" subtitle="Welcome back — track your progress">
          <form onSubmit={handleSubmit} className="mt-2">
            {error && (
              <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
                {error}
              </div>
            )}
            {isDeactivated && (
              <div className="mb-4 rounded-lg bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-sm text-amber-700">
                This account has been deactivated. Contact an administrator.
              </div>
            )}
            <Input
              id="email"
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              id="password"
              label="Password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <Button type="submit" loading={loading} className="w-full mt-2" size="lg">
              Log in
            </Button>
          </form>
          <p className="text-sm text-slate-500 mt-4 text-center">
            New here?{' '}
            <Link to="/signup" className="font-medium text-brand-600 hover:text-brand-700">
              Create an account
            </Link>
          </p>
        </Card>
        <p className="text-center text-xs text-slate-400 mt-6">
          The first account created becomes the admin.
        </p>
      </div>
    </div>
  )
}
