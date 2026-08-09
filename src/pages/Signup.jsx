import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Button, Input, Card } from '../components/ui'

export default function Signup() {
  const { signup } = useAuth()
  const { toast, toastInfo, toastError } = useToast()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const validate = () => {
    const e = {}
    if (!name.trim()) e.name = 'Please enter your name.'
    else if (name.trim().length < 2) e.name = 'Name must be at least 2 characters.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Please enter a valid email.'
    if (password.length < 6) e.password = 'Password must be at least 6 characters.'
    else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      e.password = 'Password must contain letters and numbers.'
    }
    if (confirm !== password) e.confirm = 'Passwords do not match.'
    return e
  }

  const handleSubmit = async (ev) => {
    ev.preventDefault()
    const e = validate()
    setErrors(e)
    if (Object.keys(e).length > 0) return
    setLoading(true)
    try {
      const { firstAdmin } = await signup({ name: name.trim(), email, password })
      if (firstAdmin) {
        toastInfo('Admin access granted: you are the first account on this app.')
      }
      toast(`Welcome, ${name.trim().split(' ')[0]}! Let's set up your profile.`)
      navigate('/onboarding', { replace: true })
    } catch (err) {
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
        <Card title="Create your account" subtitle="Free · takes under a minute">
          <form onSubmit={handleSubmit} className="mt-2" noValidate>
            <Input
              id="name"
              label="Full name"
              placeholder="Alex Johnson"
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={errors.name}
            />
            <Input
              id="email"
              label="Email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
            />
            <Input
              id="password"
              label="Password"
              type="password"
              placeholder="At least 6 chars, letters + numbers"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
            />
            <Input
              id="confirm"
              label="Confirm password"
              type="password"
              placeholder="Repeat your password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              error={errors.confirm}
            />
            <Button type="submit" loading={loading} className="w-full mt-2" size="lg">
              Create account
            </Button>
          </form>
          <p className="text-sm text-slate-500 mt-4 text-center">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-brand-600 hover:text-brand-700">
              Log in
            </Link>
          </p>
        </Card>
        <p className="text-center text-xs text-slate-400 mt-6">
          The first account created becomes the app administrator.
        </p>
      </div>
    </div>
  )
}
