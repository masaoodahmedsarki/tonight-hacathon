/* Exact replication: serverTimestamp variant used by the app's completeOnboarding. */
import { initializeApp } from 'firebase/app'
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth'
import { getFirestore, doc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore'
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

const email = `sdk4.${Date.now()}@test.com`
const cred = await createUserWithEmailAndPassword(auth, email, 'TestPass123!')
const uid = cred.user.uid
console.log('signup ok', uid)

// createUserProfile with serverTimestamp (as app does)
await setDoc(doc(db, 'users', uid), {
  uid, name: 'SDK4', email, role: 'user', status: 'active',
  createdAt: serverTimestamp(), lastLoginAt: serverTimestamp(), onboardingComplete: false,
})
console.log('profile created (serverTimestamp variant)')

// completeOnboarding exactly as data.js
const profileData = {
  name: 'SDK4', age: 25, gender: 'male', heightCm: 170, weightKg: 70,
  startingWeightKg: 70, bmi: 24.2, tdeeEstimate: 2100, allergies: '',
  activityLevel: 'moderate', experience: 'beginner', goal: 'weight_loss',
  dietaryPreference: 'none', workoutPreference: 'hybrid', trainingEnvironment: 'home',
  bodyImages: {}, bodyAnalysis: null, analysisSkipped: false,
}
const data = { ...profileData, onboardingComplete: true, completedOnboardingAt: serverTimestamp() }
try {
  await updateDoc(doc(db, 'users', uid), data)
  console.log('completeOnboarding update OK')
} catch (e) {
  console.log('completeOnboarding update FAILED:', e.code, e.message)
}
process.exit(0)
