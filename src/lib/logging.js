import { collection, addDoc, serverTimestamp } from 'firebase/firestore'
import { db } from './firebase'

export const logAuthEvent = (uid, event, meta = {}) => {
  try {
    addDoc(collection(db, 'authEvents'), {
      uid,
      event,
      meta,
      timestamp: serverTimestamp(),
    }).catch(() => {})
  } catch {
    /* logging must never break the app */
  }
}

export const logAiEvent = async ({ uid, type, provider, model, success, error, durationMs }) => {
  try {
    await addDoc(collection(db, 'aiLogs'), {
      uid,
      type,
      provider,
      model,
      success: !!success,
      error: error ? String(error).slice(0, 500) : null,
      durationMs: durationMs ?? null,
      timestamp: serverTimestamp(),
    })
  } catch {
    /* never break app flow because of logging */
  }
}

export const logAdminEvent = (adminUid, action, meta = {}) => {
  try {
    addDoc(collection(db, 'adminLogs'), {
      adminUid,
      action,
      meta,
      timestamp: serverTimestamp(),
    }).catch(() => {})
  } catch {
    /* no-op */
  }
}

export const logError = (context, error) => {
  try {
    addDoc(collection(db, 'adminLogs'), {
      adminUid: null,
      action: 'app_error',
      meta: { context, message: String(error?.message || error).slice(0, 500) },
      timestamp: serverTimestamp(),
    }).catch(() => {})
  } catch {
    /* no-op */
  }
  // eslint-disable-next-line no-console
  console.error(`[${context}]`, error)
}
