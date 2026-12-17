import { useAuth } from './auth/AuthContext'
import { useBoard } from './board/useBoard'
import { AppHeader } from './components/AppHeader'
import { Board } from './components/Board'
import { SetupScreen } from './components/SetupScreen'
import { SignInScreen } from './components/SignInScreen'
import { isFirebaseConfigured, missingConfigKeys } from './lib/firebase'

export default function App() {
  const { user, loading, error, signIn, signOut } = useAuth()

  if (!isFirebaseConfigured) return <SetupScreen missing={missingConfigKeys} />
  if (loading) return <Splash />
  if (!user) return <SignInScreen error={error} onSignIn={signIn} />

  return (
    <div className="app">
      <AppHeader user={user} onSignOut={signOut} />
      {/* Keyed by uid so nothing from a previous session survives a user switch. */}
      <Workspace key={user.uid} uid={user.uid} />
    </div>
  )
}

function Workspace({ uid }: { uid: string }) {
  const board = useBoard(uid)

  return (
    <main className="workspace">
      {board.status === 'loading' && <Splash inline />}
      {board.status === 'error' && (
        <p className="empty" role="alert">
          No se pudo cargar tu tablero. Recarga la página para intentarlo de nuevo.
        </p>
      )}
      {board.status === 'ready' && <Board board={board} />}

      {board.error && board.status !== 'error' && (
        <div className="toast" role="alert">
          <span>{board.error}</span>
          <button type="button" className="icon-btn" onClick={board.dismissError} aria-label="Cerrar">
            ✕
          </button>
        </div>
      )}
    </main>
  )
}

function Splash({ inline = false }: { inline?: boolean }) {
  return (
    <div className={inline ? 'splash splash--inline' : 'splash'} role="status">
      <span className="spinner" aria-hidden="true" />
      <span className="sr-only">Cargando…</span>
    </div>
  )
}
