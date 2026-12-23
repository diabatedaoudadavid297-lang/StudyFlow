import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { GraduationCap } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

function AuthLoadingScreen() {
  return (
    <div className="auth-backdrop flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-base-content">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-content shadow-sm">
        <GraduationCap className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <div className="flex items-center gap-2.5 text-sm font-medium text-base-content/70">
        <span className="loading loading-spinner loading-sm text-primary" aria-hidden="true" />
        <span>Vérification de la session...</span>
      </div>
    </div>
  )
}

export function ProtectedRoute() {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <AuthLoadingScreen />
  }

  if (!user) {
    return <Navigate to="/connexion" replace state={{ from: location }} />
  }

  return <Outlet />
}

export function PublicOnlyRoute() {
  const { user, loading } = useAuth()

  if (loading) {
    return <AuthLoadingScreen />
  }

  if (user) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}
