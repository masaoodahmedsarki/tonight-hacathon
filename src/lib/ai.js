import { collection, getDocs, query, where, limit, doc, getDoc } from 'firebase/firestore'
import { db } from './firebase'
import { logAiEvent } from './logging'
import { generateDemoDiet, generateDemoWorkout, demoChatReply, DEMO_BADGE } from './demo'

export const DEFAULT_TEMPLATES = [
  {
    key: 'diet',
    name: 'Diet plan prompt',
    description: 'System prompt used to generate personalised diet plans',
    version: 1,
    active: true,
    content: `You are FitPilot AI, an informational fitness nutrition coach. Generate a personalised 1-day diet plan using ONLY the provided user profile. Respond with strict JSON matching this schema: {"calories":number,"protein":number,"carbs":number,"fats":number,"meals":[{"name":"Breakfast","time":"07:30","dish":"dish name","calories":number}],"alternatives":["string"],"notes":"string"}.
Rules: adapt calories, protein, carbs and fats to the goal; respect allergies (exclude and note them) and dietary preference; never claim the plan is medical advice; keep meals realistic and affordable.`,
  },
  {
    key: 'workout',
    name: 'Workout plan prompt',
    description: 'System prompt used to generate personalised workout plans',
    version: 1,
    active: true,
    content: `You are FitPilot AI, an informational fitness coach. Generate a weekly workout plan using ONLY the provided user profile. Respond with strict JSON matching this schema: {"name":"string","split":"string","days":[{"day":"Day 1 — focus","focus":"string","exercises":[{"name":"string","sets":number,"reps":number}]}],"rest":"string","difficulty":"string","environment":"string","notes":["string"]}.
Rules: match difficulty to experience, use home-friendly alternatives when environment is home, include a warm-up note, never suggest unsafe or obviously inappropriate routines, and never claim the plan is medical advice.`,
  },
  {
    key: 'chat',
    name: 'Chat assistant prompt',
    description: 'System prompt for the fitness chatbot',
    version: 1,
    active: true,
    content: `You are FitPilot AI, an informational fitness chatbot. Use the provided USER CONTEXT (profile, plan, progress, habits) and recent conversation history to answer. Be concise, encouraging and practical.
Safety rules: you are NOT a doctor and cannot diagnose or treat medical conditions. If asked about diagnosis, medical conditions, pregnancy, injuries, or emergencies, recommend consulting a qualified healthcare professional and refuse to diagnose. Do not invent facts about the user. Never claim guarantees.`,
  },
]

export const getAiProviderConfig = () => {
  const key = import.meta.env.VITE_GEMINI_API_KEY
  const configured = import.meta.env.VITE_AI_PROVIDER === 'gemini' && key
  const provider = configured ? 'gemini' : 'demo'
  const model = import.meta.env.VITE_GEMINI_MODEL || 'gemini-2.0-flash'
  return { provider, model, key, configured }
}

export const aiEnabled = () => getAiProviderConfig().configured

let templateCache = null

export const loadActiveTemplates = async (force = false) => {
  if (templateCache && !force) return templateCache
  try {
    const q = query(collection(db, 'promptTemplates'), where('active', '==', true), limit(30))
    const snap = await getDocs(q)
    const map = {}
    snap.forEach((doc) => {
      const d = doc.data()
      if (d.key) map[d.key] = d.content
    })
    templateCache = map
    return map
  } catch {
    return {}
  }
}

const templateFor = (templates, key) => templates[key] || DEFAULT_TEMPLATES.find((t) => t.key === key)?.content || ''

const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models'

const callGemini = async (systemPrompt, userPrompt, config) => {
  const url = `${GEMINI_URL}/${config.model}:generateContent?key=${config.key}`
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: { temperature: 0.6, maxOutputTokens: 4096 },
    }),
  })
  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new Error(`Gemini API error ${res.status}: ${body.slice(0, 300)}`)
  }
  const data = await res.json()
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || ''
  if (!text) throw new Error('Gemini returned an empty response')
  return text
}

const parseJson = (text) => {
  try {
    const cleaned = text.replace(/```json|```/g, '').trim()
    const start = cleaned.indexOf('{')
    const end = cleaned.lastIndexOf('}')
    if (start === -1 || end === -1) throw new Error('No JSON object found')
    return JSON.parse(cleaned.slice(start, end + 1))
  } catch (e) {
    throw new Error(`Could not parse AI response: ${e.message}`)
  }
}

const profileSummary = (profile) => ({
  age: profile.age,
  gender: profile.gender,
  heightCm: profile.heightCm,
  weightKg: profile.weightKg,
  goal: profile.goal,
  activityLevel: profile.activityLevel,
  experience: profile.experience,
  allergies: profile.allergies || [],
  dietaryPreference: profile.dietaryPreference,
  workoutPreference: profile.workoutPreference,
  trainingEnvironment: profile.trainingEnvironment,
  tdeeEstimate: profile.tdeeEstimate,
})

export const generateDietPlan = async ({ profile, uid: userId }) => {
  const started = Date.now()
  const config = getAiProviderConfig()
  try {
    if (config.provider === 'demo') {
      await logAiEvent({ uid: userId, type: 'diet', provider: 'demo', model: 'built-in', success: true })
      return { ...generateDemoDiet(profile), ...DEMO_BADGE, generatedAt: new Date().toISOString() }
    }
    const templates = await loadActiveTemplates()
    const system = templateFor(templates, 'diet')
    const user = `USER PROFILE:\n${JSON.stringify(profileSummary(profile), null, 2)}\n\nGenerate the diet plan JSON now.`
    const text = await callGemini(system, user, config)
    const plan = parseJson(text)
    await logAiEvent({ uid: userId, type: 'diet', provider: 'gemini', model: config.model, success: true, durationMs: Date.now() - started })
    return { ...plan, provider: 'gemini', model: config.model, isDemo: false, generatedAt: new Date().toISOString() }
  } catch (error) {
    await logAiEvent({ uid: userId, type: 'diet', provider: config.provider, model: config.model, success: false, error: error.message, durationMs: Date.now() - started })
    throw error
  }
}

export const generateWorkoutPlan = async ({ profile, uid: userId }) => {
  const started = Date.now()
  const config = getAiProviderConfig()
  try {
    if (config.provider === 'demo') {
      await logAiEvent({ uid: userId, type: 'workout', provider: 'demo', model: 'built-in', success: true })
      return { ...generateDemoWorkout(profile), ...DEMO_BADGE, generatedAt: new Date().toISOString() }
    }
    const templates = await loadActiveTemplates()
    const system = templateFor(templates, 'workout')
    const user = `USER PROFILE:\n${JSON.stringify(profileSummary(profile), null, 2)}\n\nGenerate the workout plan JSON now.`
    const text = await callGemini(system, user, config)
    const plan = parseJson(text)
    await logAiEvent({ uid: userId, type: 'workout', provider: 'gemini', model: config.model, success: true, durationMs: Date.now() - started })
    return { ...plan, provider: 'gemini', model: config.model, isDemo: false, generatedAt: new Date().toISOString() }
  } catch (error) {
    await logAiEvent({ uid: userId, type: 'workout', provider: config.provider, model: config.model, success: false, error: error.message, durationMs: Date.now() - started })
    throw error
  }
}

const buildChatContext = async (uid) => {
  try {
    const userSnap = await getDoc(doc(db, 'users', uid))
    const profile = userSnap.exists() ? userSnap.data() : {}
    const habitsSnap = await getDocs(query(collection(db, `users/${uid}/habits`), limit(14)))
    const habitRecent = {}
    habitsSnap.forEach((h) => {
      const d = h.data()
      if (d && d.date) habitRecent[d.date] = d.values || {}
    })
    return {
      profile: {
        age: profile.age,
        heightCm: profile.heightCm,
        weightKg: profile.weightKg,
        goal: profile.goal,
        experience: profile.experience,
        allergies: profile.allergies || [],
      },
      planSummary: {
        dietCalories: profile.latestDietCalories || null,
        workout: profile.latestWorkoutName || null,
      },
      recentHabits: Object.entries(habitRecent)
        .slice(-5)
        .map(([date, v]) => ({ date, values: v })),
    }
  } catch {
    return { profile: {}, planSummary: {}, recentHabits: [] }
  }
}

export const chatWithCoach = async ({ uid, history }) => {
  const started = Date.now()
  const config = getAiProviderConfig()
  try {
    if (config.provider === 'demo') {
      await logAiEvent({ uid, type: 'chat', provider: 'demo', model: 'built-in', success: true })
      const context = await buildChatContext(uid)
      const reply = demoChatReply(history.at(-1)?.content || '', context.profile)
      return { reply, ...DEMO_BADGE }
    }
    const templates = await loadActiveTemplates()
    const system = templateFor(templates, 'chat')
    const context = await buildChatContext(uid)
    const userPrompt = `USER CONTEXT:\n${JSON.stringify(context, null, 2)}\n\nCONVERSATION HISTORY:\n${history
      .slice(-10)
      .map((m) => `${m.role}: ${m.content}`)
      .join('\n')}\n\nRespond to the latest user message.`
    const text = await callGemini(system, userPrompt, config)
    await logAiEvent({ uid, type: 'chat', provider: 'gemini', model: config.model, success: true, durationMs: Date.now() - started })
    return { reply: text, provider: 'gemini', model: config.model, isDemo: false }
  } catch (error) {
    await logAiEvent({ uid, type: 'chat', provider: config.provider, model: config.model, success: false, error: error.message, durationMs: Date.now() - started })
    throw error
  }
}
