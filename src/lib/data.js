import {
  collection,
  doc,
  setDoc,
  updateDoc,
  getDoc,
  getDocs,
  query,
  orderBy,
  where,
  limit,
  deleteDoc,
  writeBatch,
  serverTimestamp,
  Timestamp,
  onSnapshot,
} from 'firebase/firestore'
import { db } from './firebase'
import { friendlyFirestoreError } from './errors'
import { dateKey } from './utils'

export const safeErr = (err) => {
  const message = friendlyFirestoreError(err)
  const error = new Error(message)
  error.code = err?.code
  return error
}

// ---------- User profile ----------

export const createUserProfile = async ({ uid, name, email, role = 'user' }) => {
  const ref = doc(db, 'users', uid)
  await setDoc(ref, {
    uid,
    name,
    email,
    role,
    status: 'active',
    createdAt: serverTimestamp(),
    lastLoginAt: serverTimestamp(),
    onboardingComplete: false,
  })
}

export const updateUserProfile = async (uid, data) => {
  try {
    await updateDoc(doc(db, 'users', uid), data)
  } catch (e) {
    console.error('[DEBUG updateUserProfile] code:', e.code)
    console.error('[DEBUG updateUserProfile] message:', e.message)
    console.error('[DEBUG updateUserProfile] keys:', Object.keys(data))
    throw e
  }
}

export const getProfile = async (uid) => {
  const snap = await getDoc(doc(db, 'users', uid))
  return snap.exists() ? snap.data() : null
}

export const claimFirstAdmin = async (uid) => {
  try {
    await setDoc(doc(db, 'bootstrap', 'admin'), { uid, claimedAt: serverTimestamp() })
    await updateDoc(doc(db, 'users', uid), { role: 'admin' })
    return true
  } catch {
    return false
  }
}

export const completeOnboarding = async (uid, profileData) => {
  const data = {
    ...profileData,
    onboardingComplete: true,
    completedOnboardingAt: serverTimestamp(),
  }
  await updateUserProfile(uid, data)
  return data
}

export const watchProfile = (uid, onData, onError) => {
  return onSnapshot(
    doc(db, 'users', uid),
    (s) => onData(s.exists() ? s.data() : null),
    (e) => onError && onError(safeErr(e))
  )
}

// ---------- Plans ----------

export const savePlan = async (uid, { type, title, data, isDemo, provider, model }) => {
  const ref = doc(collection(db, `users/${uid}/plans`))
  const plan = {
    type,
    title,
    data,
    isDemo: !!isDemo,
    provider: provider || null,
    model: model || null,
    createdAt: serverTimestamp(),
  }
  await setDoc(ref, plan)
  const profilePatch = {
    hasPlan: true,
    latestPlanType: type,
    latestPlanId: ref.id,
    latestPlanAt: serverTimestamp(),
  }
  if (type === 'diet') {
    profilePatch.latestDietCalories = data.calories || null
  } else {
    profilePatch.latestWorkoutName = data.name || null
  }
  await updateUserProfile(uid, profilePatch).catch(() => {})
  return { id: ref.id, ...plan }
}

export const getPlans = async (uid, type = null) => {
  const q = type
    ? query(collection(db, `users/${uid}/plans`), where('type', '==', type), orderBy('createdAt', 'desc'), limit(50))
    : query(collection(db, `users/${uid}/plans`), orderBy('createdAt', 'desc'), limit(50))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export const deletePlan = async (uid, planId) => {
  await deleteDoc(doc(db, 'users', uid, 'plans', planId))
}

// ---------- Habits ----------

export const saveHabitDay = async (uid, date = new Date(), values) => {
  const key = dateKey(date)
  await setDoc(doc(db, 'users', uid, 'habits', key), {
    date: key,
    values,
    updatedAt: serverTimestamp(),
  })
}

export const getHabits = async (uid, days = 60) => {
  const q = query(collection(db, `users/${uid}/habits`), limit(days * 2))
  const snap = await getDocs(q)
  const map = {}
  snap.forEach((d) => {
    const data = d.data()
    if (data.date) map[data.date] = data.values || {}
  })
  return map
}

// ---------- Progress ----------

export const addProgressEntry = async (uid, { weightKg, note, photoUrl, photoPath }) => {
  const ref = doc(collection(db, `users/${uid}/progress`))
  const entry = {
    weightKg,
    note: note || '',
    photoUrl: photoUrl || null,
    photoPath: photoPath || null,
    createdAt: serverTimestamp(),
  }
  await setDoc(ref, entry)
  await updateUserProfile(uid, { weightKg }).catch(() => {})
  return { id: ref.id, ...entry }
}

export const getProgress = async (uid) => {
  const q = query(collection(db, `users/${uid}/progress`), orderBy('createdAt', 'desc'), limit(60))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

// ---------- Chat ----------

export const saveChatMessage = async (uid, { role, content, isDemo }) => {
  const ref = doc(collection(db, `users/${uid}/chat`))
  const msg = {
    role,
    content,
    isDemo: !!isDemo,
    createdAt: serverTimestamp(),
  }
  await setDoc(ref, msg)
  return { id: ref.id, ...msg }
}

export const getChatMessages = async (uid) => {
  const q = query(collection(db, `users/${uid}/chat`), orderBy('createdAt', 'asc'), limit(200))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export const watchChatMessages = (uid, onData, onError) => {
  const q = query(collection(db, `users/${uid}/chat`), orderBy('createdAt', 'asc'), limit(200))
  return onSnapshot(q, (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }))), (e) => onError && onError(safeErr(e)))
}

export const clearChat = async (uid) => {
  const q = query(collection(db, `users/${uid}/chat`), limit(200))
  const snap = await getDocs(q)
  const batch = writeBatch(db)
  snap.forEach((d) => batch.delete(d.ref))
  await batch.commit()
}

// ---------- Moderation records ----------

export const addModerationRecord = async ({ userId, imageUrl, imagePath, type, label }) => {
  const ref = doc(collection(db, 'moderation'))
  await setDoc(ref, {
    userId,
    imageUrl,
    imagePath,
    type,
    label,
    status: 'pending',
    createdAt: serverTimestamp(),
  })
  return ref.id
}

export const listModeration = async () => {
  const q = query(collection(db, 'moderation'), orderBy('createdAt', 'desc'), limit(200))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export const updateModeration = async (modId, data) => {
  await updateDoc(doc(db, 'moderation', modId), { ...data, updatedAt: serverTimestamp() })
}

export const deleteModeration = async (modId) => {
  await deleteDoc(doc(db, 'moderation', modId))
}

// ---------- Reports ----------

export const submitReport = async ({ userId, targetUserId, type, reason }) => {
  const ref = doc(collection(db, 'reports'))
  await setDoc(ref, {
    userId,
    targetUserId,
    type,
    reason,
    status: 'open',
    createdAt: serverTimestamp(),
  })
  return ref.id
}

export const listReports = async () => {
  const q = query(collection(db, 'reports'), orderBy('createdAt', 'desc'), limit(100))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export const updateReport = async (reportId, data) => {
  await updateDoc(doc(db, 'reports', reportId), { ...data, updatedAt: serverTimestamp() })
}

// ---------- AI logs ----------

export const listAiLogs = async (days = 30) => {
  const cutoff = Timestamp.fromDate(new Date(Date.now() - days * 86400000))
  const q = query(collection(db, 'aiLogs'), where('timestamp', '>=', cutoff), orderBy('timestamp', 'desc'), limit(300))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

// ---------- Auth events ----------

export const listAuthEvents = async (days = 30) => {
  const cutoff = Timestamp.fromDate(new Date(Date.now() - days * 86400000))
  const q = query(collection(db, 'authEvents'), where('timestamp', '>=', cutoff), orderBy('timestamp', 'desc'), limit(300))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

// ---------- Admin logs ----------

export const listAdminLogs = async (days = 30) => {
  const cutoff = Timestamp.fromDate(new Date(Date.now() - days * 86400000))
  const q = query(collection(db, 'adminLogs'), where('timestamp', '>=', cutoff), orderBy('timestamp', 'desc'), limit(300))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

// ---------- Admin: users ----------

export const listUsers = async () => {
  const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(500))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export const updateUserStatus = async (uid, status, adminUid) => {
  await updateDoc(doc(db, 'users', uid), { status, updatedAt: serverTimestamp() })
}

export const setUserRole = async (uid, role, adminUid) => {
  await updateDoc(doc(db, 'users', uid), { role, updatedAt: serverTimestamp() })
}

export const adminGetUserPlans = async (uid) => getPlans(uid)
export const adminGetUserProgress = async (uid) => getProgress(uid)
export const adminGetUserChat = async (uid) => getChatMessages(uid)

// ---------- Prompt templates ----------

export const listTemplates = async () => {
  const q = query(collection(db, 'promptTemplates'), orderBy('key', 'asc'))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export const saveTemplate = async (template) => {
  const ref = doc(collection(db, 'promptTemplates'))
  await setDoc(ref, {
    ...template,
    version: (template.version || 0) + 1,
    updatedAt: serverTimestamp(),
  })
  return ref.id
}

export const setTemplateActive = async (templateId, active) => {
  await updateDoc(doc(db, 'promptTemplates', templateId), { active, updatedAt: serverTimestamp() })
}

export const deleteTemplate = async (templateId) => {
  await deleteDoc(doc(db, 'promptTemplates', templateId))
}
