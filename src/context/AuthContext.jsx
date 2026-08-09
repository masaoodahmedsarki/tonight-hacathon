import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db } from '../lib/firebase'
import { createUserProfile, claimFirstAdmin, updateUserProfile } from '../lib/data'
import { friendlyAuthError } from '../lib/errors'
import { logAuthEvent } from '../lib/logging'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null)
        setProfile(null)
        setLoading(false)
        return
      }
      setUser(firebaseUser)
      try {
        const snap = await getDoc(doc(db, 'users', firebaseUser.uid))
        if (snap.exists()) {
          setProfile(snap.data())
          updateUserProfile(firebaseUser.uid, { lastLoginAt: new Date() }).catch(() => {})
        } else {
          setProfile(null)
        }
      } catch (e) {
        setProfile(null)
      }
      setLoading(false)
    })
    return unsub
  }, [])

  const signup = useCallback(async ({ name, email, password }) => {
    setError(null)
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password)
      const uid = cred.user.uid
      const adminSnap = await getDoc(doc(db, 'bootstrap', 'admin'))
      const firstAdmin = !adminSnap.exists()
      await createUserProfile({ uid, name, email, role: 'user' })
      if (firstAdmin) {
        await claimFirstAdmin(uid)
      }
      logAuthEvent(uid, 'signup', { firstAdmin })
      setUser(cred.user)
      return { firstAdmin }
    } catch (e) {
      const message = friendlyAuthError(e)
      setError(message)
      throw new Error(message)
    }
  }, [])

  const login = useCallback(async (email, password) => {
    setError(null)
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password)
      logAuthEvent(cred.user.uid, 'login')
      return cred.user
    } catch (e) {
      const message = friendlyAuthError(e)
      setError(message)
      throw new Error(message)
    }
  }, [])

  const logout = useCallback(async () => {
    try {
      if (user) logAuthEvent(user.uid, 'logout')
    } catch {
      /* no-op */
    }
    await signOut(auth)
    setUser(null)
    setProfile(null)
  }, [user])

  const isAdmin = profile?.role === 'admin'
  const isDeactivated = profile?.status === 'deactivated' || profile?.status === 'banned'

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        error,
        isAdmin,
        isDeactivated,
        signup,
        login,
        logout,
        setProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
