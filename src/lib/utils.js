import { HABIT_DEFINITIONS } from './constants'

export const pad = (n) => String(n).padStart(2, '0')

export const dateKey = (d = new Date()) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const parseDateKey = (key) => {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const daysAgo = (d = new Date(), n) => {
  const copy = new Date(d)
  copy.setDate(copy.getDate() - n)
  return copy
}

export const todayKey = () => dateKey(new Date())

export const weekStartKey = (d = new Date()) => {
  const day = d.getDay()
  const monday = daysAgo(d, day === 0 ? 6 : day - 1)
  return dateKey(monday)
}

export const lastNDaysKeys = (n, end = new Date()) => {
  const keys = []
  for (let i = n - 1; i >= 0; i--) keys.push(dateKey(daysAgo(end, i)))
  return keys
}

export const formatDate = (d) => {
  if (!d) return ''
  const date = typeof d === 'string' ? parseDateKey(d) : d
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export const formatDateTime = (ts) => {
  if (!ts) return ''
  const d = ts.toDate ? ts.toDate() : new Date(ts)
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export const formatTime = (ts) => {
  if (!ts) return ''
  const d = ts.toDate ? ts.toDate() : new Date(ts)
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

export const relativeTime = (ts) => {
  if (!ts) return ''
  const d = ts.toDate ? ts.toDate() : new Date(ts)
  const diff = Date.now() - d.getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return formatDate(d)
}

export const clamp = (v, min, max) => Math.min(max, Math.max(min, v))

export const round = (v, places = 1) => {
  const f = Math.pow(10, places)
  return Math.round(v * f) / f
}

export const calcBMI = (weightKg, heightCm) => {
  if (!weightKg || !heightCm || weightKg <= 0 || heightCm <= 0) return null
  const m = heightCm / 100
  return round(weightKg / (m * m), 1)
}

export const bmiCategory = (bmi) => {
  if (bmi == null) return null
  if (bmi < 18.5) return { label: 'Underweight', color: 'text-sky-600' }
  if (bmi < 25) return { label: 'Healthy range', color: 'text-emerald-600' }
  if (bmi < 30) return { label: 'Overweight', color: 'text-amber-600' }
  return { label: 'Obese range', color: 'text-red-600' }
}

export const estimateBMR = (profile) => {
  const { weightKg, heightCm, age, gender } = profile
  if (!weightKg || !heightCm || !age) return null
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age
  return gender === 'male' ? base + 5 : base - 161
}

export const activityMultiplier = (level) => {
  const map = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    athlete: 1.9,
  }
  return map[level] || 1.375
}

export const estimateTDEE = (profile) => {
  const bmr = estimateBMR(profile)
  if (bmr == null) return null
  return round(bmr * activityMultiplier(profile.activityLevel))
}

export const isCompleteDay = (habitValues) => {
  if (!habitValues || Object.keys(habitValues).length === 0) return false
  return HABIT_DEFINITIONS.every((h) => (habitValues[h.key] ?? 0) >= h.target)
}

export const dayCompletionPct = (habitValues) => {
  if (!habitValues || Object.keys(habitValues).length === 0) return 0
  const total = HABIT_DEFINITIONS.reduce((s, h) => s + h.target, 0)
  const done = HABIT_DEFINITIONS.reduce((s, h) => s + Math.min(h.target, habitValues[h.key] ?? 0), 0)
  return Math.round((done / total) * 100)
}

export const computeStreak = (habitMap) => {
  let streak = 0
  const today = todayKey()
  for (let i = 0; i < 365; i++) {
    const key = dateKey(daysAgo(new Date(), i))
    const values = habitMap[key]
    if (values && isCompleteDay(values)) {
      streak += 1
    } else if (i !== 0) {
      break
    } else if (i === 0 && !values) {
      break
    }
  }
  return streak
}

export const computeFitnessScore = ({ habitMap, profile, plans, progressCount }) => {
  const habitKeys = lastNDaysKeys(28)
  const doneDays = habitKeys.filter((k) => habitMap[k] && isCompleteDay(habitMap[k])).length
  const habitScore = Math.round((doneDays / 28) * 50)
  const hasPlan = plans && plans.length > 0 ? 15 : 0
  const photoScore = Math.min(progressCount || 0, 4) * 5
  let weightScore = 0
  if (profile?.startingWeightKg && profile?.weightKg && profile.startingWeightKg !== profile.weightKg) {
    const direction =
      profile.goal === 'weight_gain' ? 1 : profile.goal === 'maintenance' ? 0 : -1
    const delta = profile.weightKg - profile.startingWeightKg
    if (direction !== 0) {
      const toward = direction * delta
      weightScore = Math.min(20, Math.max(0, Math.round(toward * 10)))
    }
  }
  const base = Math.min(100, habitScore + hasPlan + photoScore + weightScore)
  return { score: Math.round(base), habitScore, hasPlan, photoScore, weightScore }
}

export const uid = () => {
  const abc = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let s = ''
  for (let i = 0; i < 20; i++) s += abc[Math.floor(Math.random() * abc.length)]
  return `${Date.now().toString(36)}${s}`
}

export const fileToDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Could not read file'))
    reader.readAsDataURL(file)
  })

export const validateImageFile = (file) => {
  if (!file) return 'No file selected'
  if (!/^image\/(png|jpe?g|webp)$/i.test(file.type)) {
    return 'Only PNG, JPG or WebP images are supported'
  }
  if (file.size > 15 * 1024 * 1024) return 'Image must be under 15 MB'
  return null
}

export const initials = (name) => {
  if (!name) return '?'
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

export const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '')

export const goalLabel = (v) =>
  ({ weight_loss: 'Weight Loss', weight_gain: 'Weight Gain', muscle_building: 'Muscle Building', maintenance: 'Maintenance' }[v] || v)

export const activityLabel = (v) =>
  ({
    sedentary: 'Sedentary',
    light: 'Lightly active',
    moderate: 'Moderately active',
    active: 'Very active',
    athlete: 'Athlete',
  }[v] || v)

export const dietaryLabel = (v) =>
  ({
    none: 'No preference',
    vegetarian: 'Vegetarian',
    vegan: 'Vegan',
    pescatarian: 'Pescatarian',
    keto: 'Keto / low carb',
    halal: 'Halal',
    gluten_free: 'Gluten-free',
  }[v] || v)
