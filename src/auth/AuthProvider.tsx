import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { FirebaseError } from 'firebase/app'
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth'
import { auth, googleProvider } from '../lib/firebase'
import { AuthContext, type AuthState } from './AuthContext'

const POPUP_FALLBACK_CODES = new Set([
  'auth/popup-blocked',
  'auth/operation-not-supported-in-this-environment',
])

const IGNORED_CODES = new Set(['auth/popup-closed-by-user', 'auth/cancelled-popup-request'])

function describeAuthError(error: unknown): string {
  if (error instanceof FirebaseError) {
    if (error.code === 'auth/unauthorized-domain') {
      return 'Este dominio no está autorizado para iniciar sesión.'
    }
    if (error.code === 'auth/network-request-failed') {
      return 'No hay conexión. Revisa tu red e inténtalo de nuevo.'
    }
  }
  return 'No pudimos iniciar sesión. Inténtalo de nuevo.'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(Boolean(auth))
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!auth) return
    return onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser)
      setLoading(false)
    })
  }, [])

  const signIn = useCallback(async () => {
    if (!auth) return
    setError(null)
    try {
      await signInWithPopup(auth, googleProvider)
    } catch (err) {
      if (err instanceof FirebaseError && IGNORED_CODES.has(err.code)) return
      if (err instanceof FirebaseError && POPUP_FALLBACK_CODES.has(err.code)) {
        await signInWithRedirect(auth, googleProvider)
        return
      }
      setError(describeAuthError(err))
    }
  }, [])

  const signOut = useCallback(async () => {
    if (!auth) return
    await firebaseSignOut(auth)
  }, [])

  const value = useMemo<AuthState>(
    () => ({ user, loading, error, signIn, signOut }),
    [user, loading, error, signIn, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
