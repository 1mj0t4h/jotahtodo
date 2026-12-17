import type { User } from 'firebase/auth'
import { Logo } from './Logo'

export function AppHeader({ user, onSignOut }: { user: User; onSignOut: () => void }) {
  const name = user.displayName ?? 'Tu cuenta'
  const initial = name.trim().charAt(0).toUpperCase() || '?'

  return (
    <header className="topbar">
      <div className="topbar__brand">
        <Logo size={28} />
        <span className="topbar__name">jotahtodo</span>
      </div>
      <div className="topbar__user">
        {user.photoURL ? (
          <img
            className="avatar"
            src={user.photoURL}
            alt=""
            width={32}
            height={32}
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="avatar avatar--fallback" aria-hidden="true">
            {initial}
          </span>
        )}
        <span className="topbar__username">{name}</span>
        <button type="button" className="btn btn--ghost" onClick={onSignOut}>
          Cerrar sesión
        </button>
      </div>
    </header>
  )
}
