import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute'

const ConnexionPage = lazy(() => import('./pages/ConnexionPage'))
const InscriptionPage = lazy(() => import('./pages/InscriptionPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const EmploiDuTempsPage = lazy(() => import('./pages/EmploiDuTempsPage'))
const ControlesPage = lazy(() => import('./pages/ControlesPage'))
const RevisionsPage = lazy(() => import('./pages/RevisionsPage'))
const MatieresPage = lazy(() => import('./pages/MatieresPage'))

function PageFallback() {
  return (
    <div className="flex min-h-[50dvh] flex-col items-center justify-center gap-3 text-base-content/65">
      <span className="loading loading-spinner loading-md text-primary" aria-hidden="true" />
      <p className="text-sm">Chargement de la page...</p>
    </div>
  )
}

export default function App() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route element={<PublicOnlyRoute />}>
          <Route path="/connexion" element={<ConnexionPage />} />
          <Route path="/inscription" element={<InscriptionPage />} />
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
    </Suspense>
  )
}
