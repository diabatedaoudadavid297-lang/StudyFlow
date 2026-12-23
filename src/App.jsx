import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute'
import ControlesPage from './pages/ControlesPage'
import DashboardPage from './pages/DashboardPage'
import EmploiDuTempsPage from './pages/EmploiDuTempsPage'
import MatieresPage from './pages/MatieresPage'
import RevisionsPage from './pages/RevisionsPage'

const ConnexionPage = lazy(() => import('./pages/ConnexionPage'))
const InscriptionPage = lazy(() => import('./pages/InscriptionPage'))

function AuthRouteFallback() {
  return (
    <div className="auth-backdrop flex min-h-dvh flex-col items-center justify-center gap-3 text-base-content/65">
      <span className="loading loading-spinner loading-md text-primary" aria-hidden="true" />
      <p className="text-sm">Chargement...</p>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route
          path="/connexion"
          element={
            <Suspense fallback={<AuthRouteFallback />}>
              <ConnexionPage />
            </Suspense>
          }
        />
        <Route
          path="/inscription"
          element={
            <Suspense fallback={<AuthRouteFallback />}>
              <InscriptionPage />
            </Suspense>
          }
        />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/emploi-du-temps" element={<EmploiDuTempsPage />} />
          <Route path="/controles" element={<ControlesPage />} />
          <Route path="/revisions" element={<RevisionsPage />} />
          <Route path="/matieres" element={<MatieresPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
