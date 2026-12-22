import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, Eye, EyeOff, GraduationCap, MailCheck } from 'lucide-react'
import { getAuthErrorMessage, useAuth } from '../context/AuthContext'

export default function InscriptionPage() {
  const { signUp } = useAuth()
  const navigate = useNavigate()

  const [nom, setNom] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [confirmationEmail, setConfirmationEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setErrorMessage('')

    const cleanNom = nom.trim()
    const cleanEmail = email.trim()

    if (!cleanNom) {
      setErrorMessage('Veuillez renseigner votre nom.')
      return
    }
    if (!cleanEmail) {
      setErrorMessage('Veuillez renseigner une adresse email valide.')
      return
    }
    if (password.length < 6) {
      setErrorMessage('Le mot de passe doit contenir au moins 6 caractères.')
      return
    }

    setSubmitting(true)
    try {
      const { error, needsEmailConfirmation } = await signUp(cleanNom, cleanEmail, password)
      if (error) {
        setErrorMessage(getAuthErrorMessage(error))
        return
      }

      if (needsEmailConfirmation) {
        setConfirmationEmail(cleanEmail)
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
            Créez votre compte pour centraliser votre planning et vos révisions.
          </p>
        </div>

        <div className="card border border-base-300 bg-base-100 shadow-xs">
          <div className="card-body gap-5 p-6 sm:p-7">
            <h2 className="text-lg font-semibold tracking-tight">Inscription</h2>

            {confirmationEmail ? (
              <div className="space-y-4">
                <div role="status" className="alert alert-info alert-soft items-start text-sm">
                  <MailCheck className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="font-medium">Confirmation par email requise</p>
                    <p>
                      Un lien de confirmation a été envoyé à{' '}
                      <span className="font-medium">{confirmationEmail}</span>. Validez votre
                      adresse email avant de vous connecter.
                    </p>
                  </div>
                </div>
                <Link to="/connexion" className="btn btn-primary w-full">
                  Aller à la connexion
                </Link>
              </div>
            ) : (
              <>
                {errorMessage && (
                  <div role="alert" className="alert alert-error alert-soft text-sm">
                    <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="signup-name" className="block text-sm font-medium">
                      Nom complet
                    </label>
                    <input
                      id="signup-name"
                      name="nom"
                      type="text"
                      autoComplete="name"
                      enterKeyHint="next"
                      required
                      value={nom}
                      onChange={(event) => setNom(event.target.value)}
                      placeholder="Prénom Nom"
                      className="input input-bordered w-full"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="signup-email" className="block text-sm font-medium">
                      Adresse email
                    </label>
                    <input
                      id="signup-email"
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
                    <label htmlFor="signup-password" className="block text-sm font-medium">
                      Mot de passe
                    </label>
                    <div className="relative">
                      <input
                        id="signup-password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        minLength={6}
                        enterKeyHint="done"
                        required
                        aria-describedby="signup-password-hint"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        placeholder="Au moins 6 caractères"
                        className="input input-bordered w-full pr-11"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'
                        }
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
                    <p id="signup-password-hint" className="text-xs text-base-content/60">
                      Minimum 6 caractères.
                    </p>
                  </div>

                  <button type="submit" disabled={submitting} className="btn btn-primary w-full">
                    {submitting && (
                      <span className="loading loading-spinner loading-xs" aria-hidden="true" />
                    )}
                    {submitting ? 'Création en cours...' : 'Créer mon compte'}
                  </button>
                </form>

                <p className="text-center text-sm text-base-content/70">
                  Déjà inscrit ?{' '}
                  <Link to="/connexion" className="link link-primary font-medium">
                    Se connecter
                  </Link>
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
