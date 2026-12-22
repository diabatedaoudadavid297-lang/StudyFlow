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
    <main className="flex min-h-dvh items-center justify-center bg-base-200 px-4 py-10 text-base-content">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <GraduationCap className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <h1 className="text-2xl font-semibold tracking-tight">Organisateur Étudiant</h1>
          <p className="text-sm text-base-content/70">
            Connectez-vous pour retrouver vos cours, contrôles et révisions.
          </p>
        </div>

        <div className="card border border-base-300 bg-base-100 shadow-xs">
          <div className="card-body gap-5 p-6 sm:p-7">
            <h2 className="text-lg font-semibold tracking-tight">Connexion</h2>

            {errorMessage && (
              <div role="alert" className="alert alert-error alert-soft text-sm">
                <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="login-email" className="block text-sm font-medium">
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
                  className="input input-bordered w-full"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="login-password" className="block text-sm font-medium">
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
                    className="input input-bordered w-full pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                    aria-pressed={showPassword}
                    className="btn btn-ghost btn-sm btn-square absolute right-1.5 top-1/2 -translate-y-1/2 text-base-content/60 hover:text-base-content"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={submitting} className="btn btn-primary w-full">
                {submitting && (
                  <span className="loading loading-spinner loading-xs" aria-hidden="true" />
                )}
                {submitting ? 'Connexion en cours...' : 'Se connecter'}
              </button>
            </form>

            <p className="text-center text-sm text-base-content/70">
              Pas encore de compte ?{' '}
              <Link to="/inscription" className="link link-primary font-medium">
                Créer un compte
              </Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  )
}
