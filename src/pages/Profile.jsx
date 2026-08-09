import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { PageHeader } from '../components/feedback'
import { Card, Badge, Input, Select, Button } from '../components/ui'
import { updateUserProfile } from '../lib/data'
import { GOALS, ACTIVITY_LEVELS, DIETARY_PREFERENCES, WORKOUT_PREFERENCES, TRAINING_ENVIRONMENTS, FITNESS_DISCLAIMER } from '../lib/constants'
import { activityLabel, dietaryLabel, calcBMI, bmiCategory, goalLabel } from '../lib/utils'

export default function Profile() {
  const { user, profile, setProfile } = useAuth()
  const { toast, toastError } = useToast()
  const [form, setForm] = useState({
    name: profile?.name || '',
    age: profile?.age || '',
    gender: profile?.gender || '',
    heightCm: profile?.heightCm || '',
    weightKg: profile?.weightKg || '',
    activityLevel: profile?.activityLevel || '',
    experience: profile?.experience || '',
    goal: profile?.goal || '',
    allergies: profile?.allergies || '',
    dietaryPreference: profile?.dietaryPreference || 'none',
    workoutPreference: profile?.workoutPreference || '',
    trainingEnvironment: profile?.trainingEnvironment || '',
  })
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const save = async () => {
    const e = {}
    if (!form.name.trim() || form.name.trim().length < 2) e.name = 'Enter your name (min 2 characters).'
    if (!form.age || form.age < 13 || form.age > 100) e.age = 'Age must be between 13 and 100.'
    if (!form.heightCm || form.heightCm < 100 || form.heightCm > 250) e.heightCm = 'Height must be between 100 and 250 cm.'
    if (!form.weightKg || form.weightKg < 30 || form.weightKg > 300) e.weightKg = 'Weight must be between 30 and 300 kg.'
    if (!form.activityLevel) e.activityLevel = 'Required.'
    if (!form.experience) e.experience = 'Required.'
    if (!form.goal) e.goal = 'Required.'
    setErrors(e)
    if (Object.keys(e).length) return
    setSaving(true)
    try {
      await updateUserProfile(user.uid, {
        name: form.name.trim(),
        age: Number(form.age),
        gender: form.gender,
        heightCm: Number(form.heightCm),
        weightKg: Number(form.weightKg),
        activityLevel: form.activityLevel,
        experience: form.experience,
        goal: form.goal,
        allergies: form.allergies.trim(),
        dietaryPreference: form.dietaryPreference,
        workoutPreference: form.workoutPreference,
        trainingEnvironment: form.trainingEnvironment,
        bmi: calcBMI(Number(form.weightKg), Number(form.heightCm)),
      })
      setProfile((p) => ({ ...p, ...form, bmi: calcBMI(Number(form.weightKg), Number(form.heightCm)) }))
      toast('Profile updated.')
    } catch (err) {
      toastError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const bmi = calcBMI(Number(form.weightKg), Number(form.heightCm))
  const bmiCat = bmiCategory(bmi)

  return (
    <div>
      <PageHeader title="Profile" subtitle="Your personal details and preferences" />

      <div className="grid lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <div className="grid sm:grid-cols-2 gap-x-4">
            <Input id="name" label="Full name" value={form.name} onChange={set('name')} error={errors.name} />
            <Input id="age" label="Age" type="number" min="13" max="100" value={form.age} onChange={set('age')} error={errors.age} />
            <Input id="height" label="Height (cm)" type="number" min="100" max="250" value={form.heightCm} onChange={set('heightCm')} error={errors.heightCm} />
            <Input id="weight" label="Weight (kg)" type="number" min="30" max="300" value={form.weightKg} onChange={set('weightKg')} error={errors.weightKg} />
            <Select id="activity" label="Activity level" value={form.activityLevel} onChange={set('activityLevel')} error={errors.activityLevel}>
              <option value="">Select…</option>
              {ACTIVITY_LEVELS.map((a) => (
                <option key={a.value} value={a.value}>{a.label}</option>
              ))}
            </Select>
            <Select id="experience" label="Experience" value={form.experience} onChange={set('experience')} error={errors.experience}>
              <option value="">Select…</option>
              {['beginner', 'intermediate', 'advanced'].map((x) => (
                <option key={x} value={x}>{x.charAt(0).toUpperCase() + x.slice(1)}</option>
              ))}
            </Select>
            <Select id="goal" label="Goal" value={form.goal} onChange={set('goal')} error={errors.goal}>
              <option value="">Select…</option>
              {GOALS.map((g) => (
                <option key={g.value} value={g.value}>{g.label}</option>
              ))}
            </Select>
            <Select id="diet" label="Dietary preference" value={form.dietaryPreference} onChange={set('dietaryPreference')}>
              {DIETARY_PREFERENCES.map((d) => (
                <option key={d.value} value={d.value}>{d.label}</option>
              ))}
            </Select>
            <Select id="workoutPref" label="Workout preference" value={form.workoutPreference} onChange={set('workoutPreference')}>
              <option value="">Select…</option>
              {WORKOUT_PREFERENCES.map((w) => (
                <option key={w.value} value={w.value}>{w.label}</option>
              ))}
            </Select>
            <Select id="env" label="Environment" value={form.trainingEnvironment} onChange={set('trainingEnvironment')}>
              <option value="">Select…</option>
              {TRAINING_ENVIRONMENTS.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </Select>
            <div className="sm:col-span-2">
              <Input id="allergies" label="Allergies / foods to avoid" placeholder="Comma separated" value={form.allergies} onChange={set('allergies')} />
            </div>
          </div>
          <Button onClick={save} loading={saving}>Save changes</Button>
        </Card>

        <div className="space-y-5">
          <Card>
            <div className="flex items-center gap-4 mb-4">
              <div className="w-14 h-14 rounded-2xl bg-brand-100 text-brand-700 flex items-center justify-center text-lg font-bold">
                {(form.name || '?').split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase()}
              </div>
              <div>
                <p className="font-semibold text-slate-800">{form.name || '—'}</p>
                <p className="text-sm text-slate-500">{user?.email}</p>
              </div>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-slate-500">Role</span><Badge color={profile?.role === 'admin' ? 'purple' : 'slate'}>{profile?.role}</Badge></div>
              <div className="flex justify-between"><span className="text-slate-500">Status</span><Badge color={profile?.status === 'active' ? 'green' : 'amber'}>{profile?.status}</Badge></div>
              <div className="flex justify-between"><span className="text-slate-500">Goal</span><span className="font-medium">{goalLabel(form.goal) || '—'}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Activity</span><span className="font-medium">{activityLabel(form.activityLevel) || '—'}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Diet</span><span className="font-medium">{dietaryLabel(form.dietaryPreference)}</span></div>
            </div>
          </Card>
          <Card title="Body estimate">
            {bmi != null ? (
              <>
                <p className="text-3xl font-bold text-slate-800">{bmi} <span className="text-sm font-medium text-slate-400">BMI</span></p>
                <p className={`text-sm mt-1 ${bmiCat?.color}`}>{bmiCat?.label}</p>
                <p className="text-xs text-slate-400 mt-2">Estimated from height & weight — not a medical assessment.</p>
              </>
            ) : (
              <p className="text-sm text-slate-500">Enter height & weight to see your BMI estimate.</p>
            )}
          </Card>
          <Card title="Account info">
            <p className="text-xs text-slate-500 leading-relaxed">
              Member since:{' '}
              <span className="font-medium text-slate-700">
                {profile?.createdAt ? new Date(profile.createdAt.toDate()).toLocaleDateString() : '—'}
              </span>
            </p>
          </Card>
          <p className="text-[11px] text-slate-400 leading-relaxed">{FITNESS_DISCLAIMER}</p>
        </div>
      </div>
    </div>
  )
}
