import { initializeApp } from 'firebase/app'
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth'
import { getFirestore, doc, getDoc, getDocs, collection } from 'firebase/firestore'
import fs from 'node:fs'

const env = Object.fromEntries(
  fs.readFileSync('C:/Users/masao/OneDrive/Desktop/Tonight-Hacathon/tonight-hacathon/.env', 'utf8')
    .split('\n').filter((l) => l.includes('=')).map((l) => {
      const i = l.indexOf('=')
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()]
    })
)
const app = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY, authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID, storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID, appId: env.VITE_FIREBASE_APP_ID,
})
const auth = getAuth(app)
const db = getFirestore(app)
await signInWithEmailAndPassword(auth, 'local.1786235915281@test.com', 'TestPass123!')

try {
  const snap = await getDocs(collection(db, 'authEvents'))
  console.log('authEvents count:', snap.size)
  snap.docs.forEach((d) => {
    const x = d.data()
    console.log(' ', d.id.slice(0, 12), '|', x.type, '| uid:', String(x.uid || x.userId || '').slice(0, 12), '| firstAdmin:', x.firstAdmin, '| ts:', String(x.timestamp?.toDate?.() || x.createdAt?.toDate?.() || '').slice(0, 19))
  })
} catch (e) {
  console.log('authEvents read failed:', e.code, e.message)
}
try {
  const snap = await getDocs(collection(db, 'users'))
  console.log('users count:', snap.size)
  snap.docs.forEach((d) => {
    const x = d.data()
    console.log(' ', d.id.slice(0, 12), '|', x.email, '| role:', x.role, '| onboarded:', x.onboardingComplete)
  })
} catch (e) {
  console.log('users read failed:', e.code, e.message)
}
process.exit(0)
