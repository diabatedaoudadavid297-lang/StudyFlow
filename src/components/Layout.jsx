import { NavLink, Outlet } from 'react-router-dom'
import {
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
} from 'lucide-react'

const navItems = [
  { to: '/', label: 'Tableau de bord', shortLabel: 'Accueil', icon: LayoutDashboard, end: true },
  { to: '/emploi-du-temps', label: 'Emploi du temps', shortLabel: 'Cours', icon: CalendarDays },
  { to: '/controles', label: 'Contrôles', shortLabel: 'Contrôles', icon: ClipboardCheck },
  { to: '/revisions', label: 'Révisions', shortLabel: 'Révisions', icon: ListChecks },
  { to: '/matieres', label: 'Matières', shortLabel: 'Matières', icon: BookOpen },
]

export default function Layout() {
  return (
    <div className="min-h-dvh bg-base-200 text-base-content md:flex">
      <aside className="md:sticky md:top-0 md:flex md:h-dvh md:w-64 md:shrink-0 md:flex-col md:border-r md:border-base-300 md:bg-base-100">
        <div className="hidden items-center gap-3 border-b border-base-300 px-5 py-5 md:flex">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <GraduationCap className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight">Organisateur Étudiant</p>
            <p className="truncate text-xs text-base-content/60">Planification V1</p>
          </div>
        </div>

        <nav
          aria-label="Navigation principale"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-base-300 bg-base-100/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:static md:flex-1 md:overflow-y-auto md:border-t-0 md:bg-transparent md:px-3 md:py-4 md:pb-4 md:backdrop-blur-none"
        >
          <ul className="grid grid-cols-5 md:flex md:flex-col md:gap-1">
            {navItems.map((item) => {
              const Icon = item.icon
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      [
                        'relative flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary md:min-h-10 md:flex-row md:justify-start md:gap-3 md:rounded-lg md:px-3 md:py-2.5 md:text-sm',
                        isActive
                          ? 'font-semibold text-primary before:absolute before:inset-x-3 before:top-0 before:h-0.5 before:rounded-b before:bg-primary md:bg-primary/10 md:before:inset-y-2 md:before:left-0 md:before:right-auto md:before:h-auto md:before:w-1 md:before:rounded-r'
                          : 'text-base-content/70 hover:bg-base-200/70 hover:text-base-content',
                      ].join(' ')
                    }
                  >
                    <Icon
                      className="h-5 w-5 shrink-0 md:h-[18px] md:w-[18px]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span className="truncate md:hidden">{item.shortLabel}</span>
                    <span className="hidden truncate md:inline">{item.label}</span>
                  </NavLink>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="hidden border-t border-base-300 px-5 py-3 text-xs text-base-content/55 md:block">
          Socle &amp; Design — Jalon 1
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center gap-2.5 border-b border-base-300 bg-base-100/95 px-4 py-3 backdrop-blur md:hidden">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <GraduationCap className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <span className="text-base font-semibold tracking-tight">Organisateur Étudiant</span>
        </header>

        <main className="flex-1 px-4 pb-24 pt-6 sm:px-6 md:px-8 md:pb-10 md:pt-8">
          <div className="mx-auto w-full max-w-5xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
