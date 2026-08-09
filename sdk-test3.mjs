/* Reproduce: profile with role='admin', then own update without role change. */
import { initializeApp } from 'firebase/app'
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth'
import { getFirestore, doc, setDoc, updateDoc, getDoc } from 'firebase/firestore'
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

const email = `sdk3.${Date.now()}@test.com`
const cred = await createUserWithEmailAndPassword(auth, email, 'TestPass123!')
const uid = cred.user.uid
console.log('signup ok', uid)

await setDoc(doc(db, 'users', uid), {
  uid, name: 'SDK3', email, role: 'user', status: 'active',
  createdAt: new Date(), lastLoginAt: new Date(), onboardingComplete: false,
})
console.log('profile created (role=user)')

// simulate claimFirstAdmin
await setDoc(doc(db, 'bootstrap', 'admin'), { uid, claimedAt: new Date() })
await updateDoc(doc(db, 'users', uid), { role: 'admin' })
console.log('claimed admin, role =', (await getDoc(doc(db, 'users', uid))).data().role)

try {
  await updateDoc(doc(db, 'users', uid), { onboardingComplete: true, lastLoginAt: new Date() })
  console.log('own update (role=admin profile, no role change) OK')
} catch (e) {
  console.log('own update FAILED:', e.code, e.message)
}

const snap = await getDoc(doc(db, 'users', uid))
console.log('final role =', snap.data().role)
