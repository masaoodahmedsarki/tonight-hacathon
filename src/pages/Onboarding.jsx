import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Button, Input, Select, Card, Spinner, cx } from '../components/ui'
import { FileUpload } from '../components/FileUpload'
import {
  GOALS,
  ACTIVITY_LEVELS,
  EXPERIENCE_LEVELS,
  DIETARY_PREFERENCES,
  WORKOUT_PREFERENCES,
  TRAINING_ENVIRONMENTS,
  GENDERS,
  BODY_ANGLES,
  FITNESS_DISCLAIMER,
} from '../lib/constants'
import { completeOnboarding, addModerationRecord } from '../lib/data'
import { analyzeImage, isMediaPipeSupported } from '../lib/mediapipe'
import { calcBMI, estimateTDEE, round } from '../lib/utils'

const STEPS = ['Profile', 'Body photos', 'Analysis', 'Goals', 'Review']

export default function Onboarding() {
  const { user, profile, setProfile } = useAuth()
  const { toast, toastError } = useToast()
  const navigate = useNavigate()

  const [step, setStep] = useState(0)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})

  const [form, setForm] = useState({
    name: profile?.name || user?.displayName || '',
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

  const [images, setImages] = useState({})
  const [analysis, setAnalysis] = useState({})
  const [analyzing, setAnalyzing] = useState(false)

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const validateStep = () => {
    const e = {}
    if (step === 0) {
      if (!form.name.trim() || form.name.trim().length < 2) e.name = 'Enter your name (min 2 characters).'
      if (!form.age) e.age = 'Enter your age.'
      else if (form.age < 13 || form.age > 100) e.age = 'Age must be between 13 and 100.'
      if (!form.gender) e.gender = 'Select your gender.'
      if (!form.heightCm) e.heightCm = 'Enter your height.'
      else if (form.heightCm < 100 || form.heightCm > 250) e.heightCm = 'Height must be between 100 and 250 cm.'
      if (!form.weightKg) e.weightKg = 'Enter your weight.'
      else if (form.weightKg < 30 || form.weightKg > 300) e.weightKg = 'Weight must be between 30 and 300 kg.'
      if (!form.activityLevel) e.activityLevel = 'Select your activity level.'
      if (!form.experience) e.experience = 'Select your experience level.'
    }
    if (step === 3) {
      if (!form.goal) e.goal = 'Select your goal.'
      if (!form.workoutPreference) e.workoutPreference = 'Select a workout preference.'
      if (!form.trainingEnvironment) e.trainingEnvironment = 'Select where you train.'
      if (form.allergies && form.allergies.length > 300) e.allergies = 'Allergies list is too long.'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const bmi = useMemo(() => calcBMI(Number(form.weightKg), Number(form.heightCm)), [form.weightKg, form.heightCm])
  const tdee = useMemo(
    () => estimateTDEE({ ...form, weightKg: Number(form.weightKg), heightCm: Number(form.heightCm), age: Number(form.age) }),
    [form]
  )

  const next = () => {
    if (!validateStep()) return
    setStep((s) => Math.min(s + 1, STEPS.length - 1))
  }
  const back = () => setStep((s) => Math.max(s - 1, 0))

  const runAnalysis = async () => {
    if (!isMediaPipeSupported()) {
      setAnalysis({ unavailable: true, reason: 'MediaPipe is not supported in this browser. Skipping analysis.' })
      return
    }
    setAnalyzing(true)
    setAnalysis({})
    try {
      const available = Object.entries(images).filter(([, v]) => v?.url)
      if (available.length === 0) {
        setAnalysis({ skipped: true, reason: 'No photos uploaded — analysis skipped (optional).' })
        return
      }
      const results = {}
      let anyDetected = false
      for (const [angle, img] of available) {
        const el = new Image()
        await new Promise((res, rej) => {
          el.onload = res
          el.onerror = () => rej(new Error('Could not load image'))
          el.src = img.url
        })
        try {
          const r = await analyzeImage(el)
          results[angle] = r
          if (r.detected) anyDetected = true
        } catch {
          results[angle] = { detected: false, reason: 'Analysis failed for this image.' }
        }
      }
      setAnalysis({ results, anyDetected, done: true })
    } catch (e) {
      setAnalysis({ unavailable: true, reason: `Analysis unavailable: ${e.message}` })
    } finally {
      setAnalyzing(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const profileData = {
        ...form,
        age: Number(form.age),
        heightCm: Number(form.heightCm),
        weightKg: Number(form.weightKg),
        startingWeightKg: Number(form.weightKg),
        bmi: bmi != null ? round(bmi, 1) : null,
        tdeeEstimate: tdee != null ? round(tdee) : null,
        allergies: form.allergies.trim(),
        bodyImages: images,
        bodyAnalysis: analysis.results || null,
        analysisSkipped: !!analysis.skipped || !!analysis.unavailable,
      }
      await completeOnboarding(user.uid, profileData)
      for (const [angle, img] of Object.entries(images)) {
        if (img?.url) {
          await addModerationRecord({
            userId: user.uid,
            imageUrl: img.url,
            imagePath: img.path,
            type: 'body',
            label: `${angle} body photo`,
          }).catch(() => {})
        }
      }
      setProfile((p) => ({ ...p, ...profileData, onboardingComplete: true }))
      toast('Profile saved! Generate your plans to get started.')
      navigate('/plans', { replace: true })
    } catch (e) {
      toastError(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Set up your profile</h1>
        <p className="text-sm text-slate-500 mt-1">A few quick steps so your AI coach can personalise everything.</p>
      </div>

      {/* Stepper */}
      <div className="flex items-center gap-1.5 mb-6 overflow-x-auto pb-1">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center gap-1.5 shrink-0">
            <div
              className={cx(
                'w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold',
                i < step
                  ? 'bg-emerald-500 text-white'
                  : i === step
                    ? 'bg-brand-600 text-white'
                    : 'bg-slate-200 text-slate-500'
              )}
            >
              {i < step ? '✓' : i + 1}
            </div>
            <span className={cx('text-xs font-medium', i === step ? 'text-slate-800' : 'text-slate-400')}>{s}</span>
            {i < STEPS.length - 1 && <div className={cx('w-6 h-0.5 rounded', i < step ? 'bg-emerald-400' : 'bg-slate-200')} />}
          </div>
        ))}
      </div>

      <Card padded={false}>
        <div className="p-5 sm:p-6">
          {/* STEP 1 — Profile */}
          {step === 0 && (
            <div className="grid sm:grid-cols-2 gap-x-4">
              <div className="sm:col-span-2">
                <Input id="name" label="Full name" placeholder="Alex Johnson" value={form.name} onChange={set('name')} error={errors.name} />
              </div>
              <Input id="age" label="Age" type="number" min="13" max="100" value={form.age} onChange={set('age')} error={errors.age} />
              <Select id="gender" label="Gender" value={form.gender} onChange={set('gender')} error={errors.gender}>
                <option value="">Select…</option>
                {GENDERS.map((g) => (
                  <option key={g.value} value={g.value}>{g.label}</option>
                ))}
              </Select>
              <Input id="height" label="Height (cm)" type="number" min="100" max="250" value={form.heightCm} onChange={set('heightCm')} error={errors.heightCm} hint={form.heightCm ? `≈ ${(Number(form.heightCm) / 100).toFixed(2)} m` : ''} />
              <Input id="weight" label="Weight (kg)" type="number" min="30" max="300" value={form.weightKg} onChange={set('weightKg')} error={errors.weightKg} hint={form.weightKg ? `≈ ${(Number(form.weightKg) * 2.2046).toFixed(1)} lb` : ''} />
              <Select id="activity" label="Activity level" value={form.activityLevel} onChange={set('activityLevel')} error={errors.activityLevel}>
                <option value="">Select…</option>
                {ACTIVITY_LEVELS.map((a) => (
                  <option key={a.value} value={a.value}>{a.label} — {a.desc}</option>
                ))}
              </Select>
              <Select id="experience" label="Fitness experience" value={form.experience} onChange={set('experience')} error={errors.experience}>
                <option value="">Select…</option>
                {EXPERIENCE_LEVELS.map((x) => (
                  <option key={x.value} value={x.value}>{x.label}</option>
                ))}
              </Select>
              {(bmi != null || tdee != null) && (
                <div className="sm:col-span-2 rounded-lg bg-slate-50 border border-slate-200 px-4 py-3 text-sm text-slate-600">
                  {bmi != null && (
                    <span>
                      Estimated BMI: <strong>{bmi}</strong> (calculated from your height & weight — not a medical assessment).{' '}
                    </span>
                  )}
                  {tdee != null && <span>Estimated daily energy need: <strong>{tdee} kcal</strong>.</span>}
                </div>
              )}
            </div>
          )}

          {/* STEP 2 — Body photos */}
          {step === 1 && (
            <div>
              <p className="text-sm text-slate-600 mb-4">
                Upload body photos (optional but recommended). Used only for approximate posture analysis — stored
                privately in your account and never shared.
              </p>
              <div className="grid grid-cols-2 gap-4">
                {BODY_ANGLES.map((a) => (
                  <div key={a.key}>
                    <p className="text-xs font-medium text-slate-500 mb-1.5">{a.label}</p>
                    <FileUpload
                      path={`body/${user.uid}/${a.key}.jpg`}
                      label={`Upload ${a.label.toLowerCase()} photo`}
                      preview={images[a.key]?.url}
                      onUploaded={(r) => setImages((im) => ({ ...im, [a.key]: r.url ? r : null }))}
                      onError={() => {}}
                    />
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-400 mt-3">
                Tip: full-body photos in well-lit clothing (athletic wear works best) in a front/back/left/right pose.
              </p>
            </div>
          )}

          {/* STEP 3 — Analysis */}
          {step === 2 && (
            <div>
              <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
                <div>
                  <h3 className="font-semibold text-slate-800">Body & posture analysis</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Uses MediaPipe pose detection on your photos. Results are approximate estimates — not a medical assessment.
                  </p>
                </div>
                <Button onClick={runAnalysis} loading={analyzing} disabled={analyzing}>
                  {analyzing ? 'Analyzing…' : Object.keys(analysis).length ? 'Re-run analysis' : 'Run analysis'}
                </Button>
              </div>

              {analyzing && (
                <div className="flex items-center gap-3 text-sm text-slate-500 py-8 justify-center">
                  <Spinner className="w-6 h-6 text-brand-600" /> Analyzing photos… this may take a moment.
                </div>
              )}

              {!analyzing && analysis.unavailable && (
                <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-700">
                  {analysis.reason}
                </div>
              )}
              {!analyzing && analysis.skipped && (
                <div className="rounded-lg bg-slate-50 border border-slate-200 px-4 py-3 text-sm text-slate-600">
                  {analysis.reason} You can still continue — analysis is optional.
                </div>
              )}
              {!analyzing && analysis.done && (
                <div>
                  {analysis.anyDetected ? (
                    <div className="grid sm:grid-cols-2 gap-4">
                      {Object.entries(analysis.results).map(([angle, r]) => (
                        <div key={angle} className="rounded-xl border border-slate-200 p-4">
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2 capitalize">{angle}</p>
                          {r.detected ? (
                            <div className="space-y-1.5 text-sm">
                              <div className="flex justify-between"><span className="text-slate-500">Posture score</span><strong>{r.posture.postureScore}/100</strong></div>
                              <div className="flex justify-between"><span className="text-slate-500">Shoulders</span><span>{r.posture.shoulderLevel}</span></div>
                              <div className="flex justify-between"><span className="text-slate-500">Hips</span><span>{r.posture.hipLevel}</span></div>
                              {r.posture.forwardLeanPct != null && (
                                <div className="flex justify-between"><span className="text-slate-500">Forward lean</span><span>{r.posture.forwardLeanPct}%</span></div>
                              )}
                            </div>
                          ) : (
                            <p className="text-sm text-slate-500">{r.reason}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-700">
                      No pose was detected. Upload clearer full-body photos and run again — or continue without analysis.
                    </div>
                  )}
                  <p className="text-xs text-slate-400 mt-3">⚠️ {analysis.results && Object.values(analysis.results)[0]?.disclaimer}</p>
                </div>
              )}
              {!analyzing && !analysis.done && !analysis.unavailable && !analysis.skipped && (
                <div className="rounded-lg bg-slate-50 border border-slate-200 px-4 py-3 text-sm text-slate-500">
                  Upload photos in the previous step, then run the analysis. You can also skip it.
                </div>
              )}
            </div>
          )}

          {/* STEP 4 — Goals */}
          {step === 3 && (
            <div className="grid sm:grid-cols-2 gap-x-4">
              <Select id="goal" label="Fitness goal" value={form.goal} onChange={set('goal')} error={errors.goal}>
                <option value="">Select…</option>
                {GOALS.map((g) => (
                  <option key={g.value} value={g.value}>{g.label}</option>
                ))}
              </Select>
              <Select id="workoutPref" label="Workout preference" value={form.workoutPreference} onChange={set('workoutPreference')} error={errors.workoutPreference}>
                <option value="">Select…</option>
                {WORKOUT_PREFERENCES.map((w) => (
                  <option key={w.value} value={w.value}>{w.label}</option>
                ))}
              </Select>
              <Select id="env" label="Training environment" value={form.trainingEnvironment} onChange={set('trainingEnvironment')} error={errors.trainingEnvironment}>
                <option value="">Select…</option>
                {TRAINING_ENVIRONMENTS.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </Select>
              <Select id="diet" label="Dietary preference" value={form.dietaryPreference} onChange={set('dietaryPreference')}>
                {DIETARY_PREFERENCES.map((d) => (
                  <option key={d.value} value={d.value}>{d.label}</option>
                ))}
              </Select>
              <div className="sm:col-span-2">
                <Input id="allergies" label="Allergies / foods to avoid" placeholder="e.g. peanuts, shellfish, dairy (comma separated)" value={form.allergies} onChange={set('allergies')} error={errors.allergies} />
              </div>
            </div>
          )}

          {/* STEP 5 — Review */}
          {step === 4 && (
            <div>
              <div className="grid sm:grid-cols-2 gap-x-8 gap-y-1 text-sm">
                <ReviewRow label="Name" value={form.name} />
                <ReviewRow label="Age / gender" value={`${form.age} · ${form.gender}`} />
                <ReviewRow label="Height / weight" value={`${form.heightCm} cm · ${form.weightKg} kg`} />
                <ReviewRow label="Activity" value={ACTIVITY_LEVELS.find((a) => a.value === form.activityLevel)?.label} />
                <ReviewRow label="Experience" value={EXPERIENCE_LEVELS.find((x) => x.value === form.experience)?.label} />
                <ReviewRow label="Goal" value={GOALS.find((g) => g.value === form.goal)?.label} />
                <ReviewRow label="Workout preference" value={WORKOUT_PREFERENCES.find((w) => w.value === form.workoutPreference)?.label} />
                <ReviewRow label="Environment" value={TRAINING_ENVIRONMENTS.find((t) => t.value === form.trainingEnvironment)?.label} />
                <ReviewRow label="Dietary preference" value={DIETARY_PREFERENCES.find((d) => d.value === form.dietaryPreference)?.label} />
                <ReviewRow label="Allergies" value={form.allergies || 'None'} />
                <ReviewRow label="Body photos" value={`${Object.values(images).filter(Boolean).length}/4 uploaded`} />
                <ReviewRow label="Analysis" value={analysis.done ? (analysis.anyDetected ? 'Completed' : 'No pose detected') : analysis.skipped ? 'Skipped' : analysis.unavailable ? 'Unavailable' : 'Not run'} />
              </div>
              <div className="mt-5 rounded-lg bg-slate-50 border border-slate-200 px-4 py-3 text-xs text-slate-500 leading-relaxed">
                {FITNESS_DISCLAIMER}
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-slate-200 px-5 py-4 flex items-center justify-between bg-slate-50/60 rounded-b-2xl">
          <Button variant="secondary" onClick={back} disabled={step === 0 || saving}>
            ← Back
          </Button>
          {step < STEPS.length - 1 ? (
            <Button onClick={next}>Continue →</Button>
          ) : (
            <Button onClick={handleSave} loading={saving} variant="success">
              {saving ? 'Saving…' : 'Save profile'}
            </Button>
          )}
        </div>
      </Card>
    </div>
  )
}

const ReviewRow = ({ label, value }) => (
  <div className="flex justify-between gap-4 py-1.5 border-b border-slate-100">
    <span className="text-slate-500">{label}</span>
    <span className="font-medium text-slate-800 text-right">{value || '—'}</span>
  </div>
)
