/* Check whether the browser's failed save actually wrote the profile. */
import { initializeApp } from 'firebase/app'
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth'
import { getFirestore, doc, getDoc } from 'firebase/firestore'
import fs from 'node:fs'

const env = Object.fromEntries(
  fs.readFileSync('C:/Users/masao/OneDrive/Desktop/Tonight-Hacathon/tonight-hacathon/.env', 'utf8')
    .split('\n').filter((l) => l.includes('=')).map((l) => {
      const i = l.indexOf('=')
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()]
    })
)
const app = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
})
const auth = getAuth(app)
const db = getFirestore(app)

const checks = [
  { uid: 'G3c0FhPMhYNBUG71bnNljLDFqYE2', email: 'e2e.1786234988646@test.com', label: 'e2e (7/8 run, first user)' },
  { uid: '72eochBS4ZSPPIwis6tSHxK8OB73', email: 'dbg.1786235157723@test.com', label: 'dbg run 1' },
  { uid: 'YMPjuVYmbxSLWI1UxRJ9SPvWAyI3', email: 'dbg.1786235199071@test.com', label: 'dbg run 2' },
]
for (const c of checks) {
  try {
    await signInWithEmailAndPassword(auth, c.email, 'TestPass123!')
    const snap = await getDoc(doc(db, 'users', c.uid))
    if (!snap.exists()) { console.log(c.label, '-> NO PROFILE DOC'); continue }
    const d = snap.data()
    console.log(c.label, '-> role:', d.role, '| onboardingComplete:', d.onboardingComplete, '| age:', d.age, '| name:', d.name)
  } catch (e) {
    console.log(c.label, '-> ERROR:', e.code, e.message)
  }
}
process.exit(0)
