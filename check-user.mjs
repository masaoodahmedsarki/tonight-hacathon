import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, getDoc } from 'firebase/firestore';
import 'dotenv/config';

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const uid = process.argv[2];

await signInWithEmailAndPassword(auth, 'local.1786235915281@test.com', 'TestPass123!');
const snap = await getDoc(doc(db, 'users', uid));
if (snap.exists()) {
  const d = snap.data();
  console.log('users doc:', JSON.stringify({ role: d.role, onboarded: d.onboarded, name: d.name, email: d.email }, null, 2));
} else {
  console.log('users doc MISSING');
}
