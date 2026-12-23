import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Moon,
  Sun,
  User,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'

const navItems = [
  { to: '/', label: 'Tableau de bord', shortLabel: 'Accueil', icon: LayoutDashboard, end: true },
  { to: '/emploi-du-temps', label: 'Emploi du temps', shortLabel: 'Cours', icon: CalendarDays },
  { to: '/controles', label: 'Contrôles', shortLabel: 'Contrôles', icon: ClipboardCheck },
  { to: '/revisions', label: 'Révisions', shortLabel: 'Révisions', icon: ListChecks },
  { to: '/matieres', label: 'Matières', shortLabel: 'Matières', icon: BookOpen },
]

export default function Layout() {
  const { user, profile, signOut } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState('')

  const displayName =
    profile?.nom || user?.user_metadata?.nom || user?.email?.split('@')[0] || 'Étudiant'

  async function handleSignOut() {
    setSignOutError('')
    setSigningOut(true)
    try {
      const { error } = await signOut()
      if (error) {
        setSignOutError('Impossible de vous déconnecter pour le moment. Veuillez réessayer.')
        return
      }
      navigate('/connexion', { replace: true })
    } catch {
      setSignOutError('Impossible de vous déconnecter pour le moment. Veuillez réessayer.')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="min-h-dvh bg-base-200 text-base-content md:flex">
      <aside className="md:sticky md:top-0 md:flex md:h-dvh md:w-64 md:shrink-0 md:flex-col md:border-r md:border-base-300 md:bg-base-100">
        <div className="hidden items-center justify-between gap-2 border-b border-base-300/80 px-5 py-5 md:flex">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-content shadow-xs">
              <GraduationCap className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight text-base-content">
                StudyFlow
              </p>
              <p className="truncate text-xs text-base-content/55">Espace étudiant</p>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Activer le mode clair' : 'Activer le mode sombre'}
            title={isDark ? 'Mode clair' : 'Mode sombre'}
            className="btn btn-ghost btn-sm btn-square shrink-0 rounded-lg text-base-content/65 hover:bg-base-200 hover:text-base-content"
          >
            {isDark ? (
              <Sun className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
        </div>

        <nav
          aria-label="Navigation principale"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-base-300 bg-base-100/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:static md:flex-1 md:overflow-y-auto md:border-t-0 md:bg-transparent md:px-3 md:py-4 md:pb-4 md:backdrop-blur-none"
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
                        'group relative flex min-h-15 flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary md:min-h-10 md:flex-row md:justify-start md:gap-3 md:rounded-xl md:px-3 md:py-2.5 md:text-sm',
                        isActive
                          ? 'font-semibold text-primary before:absolute before:inset-x-4 before:top-0 before:h-0.5 before:rounded-b-full before:bg-primary md:bg-primary/8 md:before:inset-y-2 md:before:left-0 md:before:right-auto md:before:h-auto md:before:w-[3px] md:before:rounded-r-full'
                          : 'text-base-content/65 hover:bg-base-200/80 hover:text-base-content',
                      ].join(' ')
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span
                          className={[
                            'flex h-7 w-7 items-center justify-center rounded-lg transition-colors duration-150',
                            isActive
                              ? 'bg-primary/12 text-primary'
                              : 'bg-transparent text-current group-hover:bg-base-300/45',
                          ].join(' ')}
                        >
                          <Icon
                            className="h-[18px] w-[18px] shrink-0"
                            strokeWidth={isActive ? 2 : 1.75}
                            aria-hidden="true"
                          />
                        </span>
                        <span className="truncate md:hidden">{item.shortLabel}</span>
                        <span className="hidden truncate md:inline">{item.label}</span>
                      </>
                    )}
                  </NavLink>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="hidden space-y-3 border-t border-base-300/80 p-4 md:block">
          <div className="flex items-center gap-2.5 rounded-xl bg-base-200/75 px-3 py-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <User className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-base-content">{displayName}</p>
              {user?.email && (
                <p className="truncate text-xs text-base-content/55">{user.email}</p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="btn btn-ghost btn-sm w-full justify-start gap-2.5 rounded-xl text-base-content/75 transition-colors hover:bg-error/10 hover:text-error"
          >
            <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{signingOut ? 'Déconnexion...' : 'Déconnexion'}</span>
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-base-300 bg-base-100/95 px-4 py-2.5 backdrop-blur-md md:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-content shadow-xs">
              <GraduationCap className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold leading-tight tracking-tight text-base-content">
                StudyFlow
              </p>
              <p className="truncate text-xs leading-tight text-base-content/60">{displayName}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Activer le mode clair' : 'Activer le mode sombre'}
              className="btn btn-ghost btn-sm btn-square rounded-lg text-base-content/75 hover:bg-base-200 hover:text-base-content"
            >
              {isDark ? (
                <Sun className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              aria-label="Déconnexion"
              className="btn btn-ghost btn-sm shrink-0 gap-1.5 rounded-lg px-2 text-base-content/75 hover:bg-error/10 hover:text-error sm:px-3"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span className="hidden text-xs font-medium sm:inline">Déconnexion</span>
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 pb-24 pt-6 sm:px-6 md:px-10 md:pb-12 md:pt-9">
          <div className="mx-auto w-full max-w-5xl space-y-5">
            {signOutError && (
              <div role="alert" className="alert alert-error alert-soft border border-error/25 text-sm">
                <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{signOutError}</span>
              </div>
            )}
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
