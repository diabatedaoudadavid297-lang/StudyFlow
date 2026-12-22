import { BookOpen } from 'lucide-react'
import EmptyPage from '../components/EmptyPage'

export default function MatieresPage() {
  return (
    <EmptyPage
      title="Matières"
      description="Aucune matière créée pour le moment. Vous pourrez ajouter et organiser vos matières avec une couleur dédiée dans un prochain jalon."
      icon={BookOpen}
    />
  )
}
