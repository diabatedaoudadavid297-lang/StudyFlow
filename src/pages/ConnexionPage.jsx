import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, Eye, EyeOff, GraduationCap } from 'lucide-react'
import { getAuthErrorMessage, useAuth } from '../context/AuthContext'

export default function ConnexionPage() {
  const { signIn } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setErrorMessage('')

    if (!email.trim() || !password) {
      setErrorMessage('Veuillez renseigner votre email et votre mot de passe.')
      return
    }

    setSubmitting(true)
    try {
      const { error } = await signIn(email, password)
      if (error) {
        setErrorMessage(getAuthErrorMessage(error))
        return
      }
      navigate('/', { replace: true })
    } catch (error) {
      setErrorMessage(getAuthErrorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-backdrop flex min-h-dvh items-center justify-center px-4 py-12 text-base-content">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-content shadow-sm">
            <GraduationCap className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-base-content">
              Organisateur Étudiant
            </h1>
            <p className="text-sm text-base-content/65">
              Connectez-vous pour retrouver vos cours, contrôles et révisions.
            </p>
          </div>
        </div>

        <div className="surface-card p-6 sm:p-8">
          <div className="space-y-5">
            <div className="space-y-1">
              <h2 className="text-lg font-bold tracking-tight text-base-content">Connexion</h2>
              <p className="text-xs text-base-content/60">
                Accédez à votre espace personnel de planification.
              </p>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="alert alert-error alert-soft border border-error/25 text-sm"
              >
                <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="login-email" className="block text-sm font-medium text-base-content">
                  Adresse email
                </label>
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  spellCheck={false}
                  enterKeyHint="next"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="etudiant@exemple.fr"
                  className="input input-bordered w-full bg-base-100"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-base-content"
                >
                  Mot de passe
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    enterKeyHint="done"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Votre mot de passe"
                    className="input input-bordered w-full bg-base-100 pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                    aria-pressed={showPassword}
                    className="btn btn-ghost btn-sm btn-square absolute right-1.5 top-1/2 -translate-y-1/2 text-base-content/55 hover:text-base-content"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={submitting} className="btn btn-primary mt-2 w-full">
                {submitting && (
                  <span className="loading loading-spinner loading-xs" aria-hidden="true" />
                )}
                {submitting ? 'Connexion en cours...' : 'Se connecter'}
              </button>
            </form>

            <div className="border-t border-base-300/75 pt-4 text-center text-sm text-base-content/65">
              Pas encore de compte ?{' '}
              <Link to="/inscription" className="link link-primary font-semibold no-underline hover:underline">
                Créer un compte
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
