import { LayoutDashboard } from 'lucide-react'
import EmptyPage from '../components/EmptyPage'

export default function DashboardPage() {
  return (
    <EmptyPage
      title="Tableau de bord"
      description="Aucun élément pour le moment. Les cours du jour, les prochains contrôles, les révisions prévues et la citation du jour apparaîtront ici."
      icon={LayoutDashboard}
    />
  )
}
