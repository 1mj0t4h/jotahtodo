import { initializeApp, type FirebaseOptions } from 'firebase/app'
import { connectAuthEmulator, getAuth, GoogleAuthProvider } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'

/**
 * Firebase web config is read from environment variables at build time
 * (see `.env.example`). Values are never hard-coded in the repository.
 *
 * Note: a Firebase web config identifies the project, it does not grant access.
 * Data is protected by Firebase Authentication and the rules in `firestore.rules`.
 */
const config: FirebaseOptions = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

const REQUIRED_KEYS = ['apiKey', 'authDomain', 'projectId', 'appId'] as const

export const missingConfigKeys = REQUIRED_KEYS.filter((key) => !config[key])
export const isFirebaseConfigured = missingConfigKeys.length === 0

const useEmulators = import.meta.env.DEV && import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true'

export const app = isFirebaseConfigured ? initializeApp(config) : null

export const auth = app ? getAuth(app) : null

// Default in-memory cache: no task data is left in the browser's storage after
// signing out, which matters on shared computers.
export const db = app ? getFirestore(app) : null

if (useEmulators && auth && db) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
}

export const googleProvider = new GoogleAuthProvider()
googleProvider.setCustomParameters({ prompt: 'select_account' })
