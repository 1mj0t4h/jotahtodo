import { Logo } from './Logo'

/** Shown in development when the Firebase environment variables are missing. */
export function SetupScreen({ missing }: { missing: readonly string[] }) {
  return (
    <main className="center-screen">
      <div className="sign-in">
        <Logo size={64} />
        <h1 className="sign-in__title">Falta configurar Firebase</h1>
        <p className="sign-in__subtitle">
          Copia <code>.env.example</code> como <code>.env.local</code>, completa los valores de tu
          app web de Firebase y reinicia el servidor de desarrollo.
        </p>
        <p className="sign-in__note">Valores pendientes: {missing.join(', ')}</p>
      </div>
    </main>
  )
}
