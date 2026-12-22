import { ClipboardCheck } from 'lucide-react'
import EmptyPage from '../components/EmptyPage'

export default function ControlesPage() {
  return (
    <EmptyPage
      title="Contrôles"
      description="Aucun contrôle planifié. Vos examens à venir, leurs coefficients et leur compte à rebours s'afficheront ici."
      icon={ClipboardCheck}
    />
  )
}
