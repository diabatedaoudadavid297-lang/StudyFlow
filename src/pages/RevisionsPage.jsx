import { ListChecks } from 'lucide-react'
import EmptyPage from '../components/EmptyPage'

export default function RevisionsPage() {
  return (
    <EmptyPage
      title="Révisions"
      description="Aucune session de révision prévue. Vos créneaux de révision et le suivi du temps préparé par contrôle apparaîtront ici."
      icon={ListChecks}
    />
  )
}
