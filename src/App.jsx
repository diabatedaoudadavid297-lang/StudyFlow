import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ControlesPage from './pages/ControlesPage'
import DashboardPage from './pages/DashboardPage'
import EmploiDuTempsPage from './pages/EmploiDuTempsPage'
import MatieresPage from './pages/MatieresPage'
import RevisionsPage from './pages/RevisionsPage'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/emploi-du-temps" element={<EmploiDuTempsPage />} />
        <Route path="/controles" element={<ControlesPage />} />
        <Route path="/revisions" element={<RevisionsPage />} />
        <Route path="/matieres" element={<MatieresPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
