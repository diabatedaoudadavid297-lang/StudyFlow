import { CalendarDays } from 'lucide-react'
import EmptyPage from '../components/EmptyPage'

export default function EmploiDuTempsPage() {
  return (
    <EmptyPage
      title="Emploi du temps"
      description="Aucun cours enregistré. Votre planning hebdomadaire du lundi au dimanche sera affiché dans cette vue."
      icon={CalendarDays}
    />
  )
}
