/* Replicates the app's signup + onboarding save flow using the Firebase JS SDK (same as browser). */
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

const email = `sdk.test.${Date.now()}@test.com`

try {
  const cred = await createUserWithEmailAndPassword(auth, email, 'TestPass123!')
  const uid = cred.user.uid
  console.log('signup ok, uid =', uid)

  const adminSnap = await getDoc(doc(db, 'bootstrap', 'admin'))
  const firstAdmin = !adminSnap.exists()
  console.log('firstAdmin =', firstAdmin)

  await setDoc(doc(db, 'users', uid), {
    uid, name: 'SDK Test', email, role: 'user', status: 'active',
    createdAt: new Date(), lastLoginAt: new Date(), onboardingComplete: false,
  })
  console.log('createUserProfile ok')

  if (firstAdmin) {
    await setDoc(doc(db, 'bootstrap', 'admin'), { uid, claimedAt: new Date() })
    console.log('bootstrap claim doc ok')
    await updateDoc(doc(db, 'users', uid), { role: 'admin' })
    console.log('role -> admin ok')
  }

  const profileData = {
    name: 'SDK Test', age: 25, gender: 'male', heightCm: 170, weightKg: 70,
    startingWeightKg: 70, bmi: 24.2, tdeeEstimate: 2100, allergies: '',
    activityLevel: 'moderate', experience: 'beginner', goal: 'weight_loss',
    dietaryPreference: 'none', workoutPreference: 'hybrid', trainingEnvironment: 'home',
    bodyImages: {}, bodyAnalysis: null, analysisSkipped: false,
  }
  await updateDoc(doc(db, 'users', uid), {
    ...profileData,
    onboardingComplete: true,
    completedOnboardingAt: new Date(),
  })
  console.log('completeOnboarding (update) OK')

  const snap = await getDoc(doc(db, 'users', uid))
  console.log('profile role =', snap.data()?.role, '| onboardingComplete =', snap.data()?.onboardingComplete)

  await updateDoc(doc(db, 'users', uid), { lastLoginAt: new Date() })
  console.log('lastLoginAt update OK')

  // cleanup
  await setDoc(doc(db, 'bootstrap', 'admin'), { uid, claimedAt: new Date() }) // reset to this user so we can delete
  console.log('bootstrap reset ok (still has uid)')
} catch (e) {
  console.log('ERROR:', e.code, e.message)
  process.exitCode = 1
}
