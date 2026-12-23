import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Clock,
  ListChecks,
  MapPin,
  Quote,
  Trophy,
  X,
  Zap,
} from 'lucide-react'
import DefiExpressModal from '../components/DefiExpressModal'
import { useAuth } from '../context/AuthContext'
import { readAllBestScores } from '../lib/defiExpress'
import {
  formatCoefficient,
  formatDateFR,
  formatLocalDateISO,
  getCountdownLabel,
  getJoursRestants,
  getJourSemaineISO,
  isControleAlerte,
  separerControles,
} from '../lib/dates'
import {
  formatDuree,
  formatHeure,
  getDureeMinutes,
  getPrioriteInfo,
  getRevisedControleIds,
  getTempsReviseParControle,
} from '../lib/horaires'
import {
  choisirCitationDuJour,
  getCachedCitations,
  listCitations,
} from '../services/citationsService'
import { getCachedControles, listControles } from '../services/controlesService'
import { getCachedEmplois, listEmplois } from '../services/emploisService'
import { getCachedMatieres, listMatieres } from '../services/matieresService'
import {
  getCachedRevisions,
  listRevisions,
  updateRevisionStatut,
} from '../services/revisionsService'

function getControleBadgeClass(controle, revisedIds, referenceDate) {
  const jours = getJoursRestants(controle.date_controle, referenceDate)
  if (jours === null || jours < 0) return 'badge-ghost'
  if (isControleAlerte(controle, revisedIds, referenceDate)) return 'badge-error'
  if (jours <= 7) return 'badge-warning'
  return 'badge-ghost'
}

export default function DashboardPage() {
  const { user, profile } = useAuth()

  const initialMatieres = getCachedMatieres(user?.id)
  const initialEmplois = getCachedEmplois(user?.id)
  const initialControles = getCachedControles(user?.id)
  const initialRevisions = getCachedRevisions(user?.id)
  const initialCitations = getCachedCitations()
  const hasInitialCache =
    initialMatieres !== null &&
    initialEmplois !== null &&
    initialControles !== null &&
    initialRevisions !== null

  const [matieres, setMatieres] = useState(() => initialMatieres || [])
  const [emplois, setEmplois] = useState(() => initialEmplois || [])
  const [controles, setControles] = useState(() => initialControles || [])
  const [revisions, setRevisions] = useState(() => initialRevisions || [])
  const [citations, setCitations] = useState(() => initialCitations || [])
  const [loading, setLoading] = useState(() => !hasInitialCache)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [togglingId, setTogglingId] = useState(null)
  const [defiOpen, setDefiOpen] = useState(false)
  const [bestScores, setBestScores] = useState(() => readAllBestScores())

  const fetchDashboard = useCallback(
    async ({ background = false } = {}) => {
      if (!user?.id) return
      if (!background) {
        setLoading(true)
      }
      setLoadError('')
      try {
        const [matieresData, emploisData, controlesData, revisionsData, citationsResult] =
          await Promise.all([
            listMatieres(user.id),
            listEmplois(user.id),
            listControles(user.id),
            listRevisions(user.id),
            listCitations().catch(() => getCachedCitations() || []),
          ])
        setMatieres(matieresData)
        setEmplois(emploisData)
        setControles(controlesData)
        setRevisions(revisionsData)
        setCitations(citationsResult)
      } catch (error) {
        if (!background) {
          setLoadError(error.message || 'Impossible de charger le tableau de bord.')
        }
      } finally {
        if (!background) {
          setLoading(false)
        }
      }
    },
    [user?.id]
  )

  useEffect(() => {
    const cachedMatieres = getCachedMatieres(user?.id)
    const cachedEmplois = getCachedEmplois(user?.id)
    const cachedControles = getCachedControles(user?.id)
    const cachedRevisions = getCachedRevisions(user?.id)
    const cachedCitations = getCachedCitations()
    if (
      cachedMatieres !== null &&
      cachedEmplois !== null &&
      cachedControles !== null &&
      cachedRevisions !== null
    ) {
      setMatieres(cachedMatieres)
      setEmplois(cachedEmplois)
      setControles(cachedControles)
      setRevisions(cachedRevisions)
      if (cachedCitations !== null) {
        setCitations(cachedCitations)
      }
      setLoading(false)
      fetchDashboard({ background: true })
    } else {
      fetchDashboard({ background: false })
    }
  }, [fetchDashboard, user?.id])

  const referenceDate = useMemo(() => new Date(), [controles, revisions, emplois])
  const todayISO = useMemo(() => formatLocalDateISO(referenceDate), [referenceDate])
  const todayWeekday = useMemo(() => getJourSemaineISO(referenceDate), [referenceDate])

  const matieresById = useMemo(() => {
    const map = new Map()
    for (const matiere of matieres) {
      map.set(String(matiere.id), matiere)
    }
    return map
  }, [matieres])

  const coursDuJour = useMemo(() => {
    return emplois
      .filter((cours) => Number(cours.jour_semaine) === todayWeekday)
      .sort((a, b) => formatHeure(a.heure_debut).localeCompare(formatHeure(b.heure_debut)))
  }, [emplois, todayWeekday])

  const revisedControleIds = useMemo(() => getRevisedControleIds(revisions), [revisions])
  const tempsReviseParControle = useMemo(() => getTempsReviseParControle(revisions), [revisions])

  const controlesAVenirTous = useMemo(() => {
    return separerControles(controles, revisedControleIds, referenceDate).aVenir
  }, [controles, revisedControleIds, referenceDate])

  const controlesAVenir = useMemo(() => controlesAVenirTous.slice(0, 5), [controlesAVenirTous])

  const nbAlertesUrgentes = useMemo(() => {
    return controlesAVenirTous.filter((controle) =>
      isControleAlerte(controle, revisedControleIds, referenceDate)
    ).length
  }, [controlesAVenirTous, revisedControleIds, referenceDate])

  const revisionsAPlanifier = useMemo(() => {
    return revisions
      .filter((rev) => rev.statut === 'prevu' && rev.date_revision <= todayISO)
      .sort((a, b) => {
        const dateDiff = String(a.date_revision).localeCompare(String(b.date_revision))
        if (dateDiff !== 0) return dateDiff
        return formatHeure(a.heure_debut).localeCompare(formatHeure(b.heure_debut))
      })
  }, [revisions, todayISO])

  const citationDuJour = useMemo(
    () => choisirCitationDuJour(citations, todayISO),
    [citations, todayISO]
  )

  const displayName =
    profile?.nom || user?.user_metadata?.nom || user?.email?.split('@')[0] || 'Étudiant'

  const prochainControle = controlesAVenirTous[0] || null
  const prochainDelai = prochainControle
    ? getCountdownLabel(getJoursRestants(prochainControle.date_controle, referenceDate))
    : 'Aucun'

  async function handleCompleteRevision(revision) {
    setActionError('')
    setTogglingId(revision.id)
    try {
      const updated = await updateRevisionStatut({
        id: revision.id,
        etudiantId: user.id,
        statut: 'termine',
      })
      setRevisions((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
    } catch (error) {
      setActionError(error.message || 'Impossible de marquer cette révision comme terminée.')
    } finally {
      setTogglingId(null)
    }
  }

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-base-content sm:text-3xl">
          Tableau de bord
        </h1>
        <p className="text-sm text-base-content/65">
          Bonjour <span className="font-medium text-base-content">{displayName}</span> —{' '}
          {formatDateFR(todayISO)}.
        </p>
      </header>

      {(loadError || actionError) && (
        <div
          role="alert"
          className="alert alert-error alert-soft justify-between border border-error/25 text-sm"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{loadError || actionError}</span>
          </div>
          {loadError ? (
            <button type="button" onClick={fetchDashboard} className="btn btn-ghost btn-sm">
              Réessayer
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setActionError('')}
              aria-label="Fermer le message d'erreur"
              className="btn btn-ghost btn-xs btn-square"
            >
              <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div className="surface-card flex flex-row items-center justify-center gap-3 py-16 text-sm text-base-content/65">
          <span className="loading loading-spinner loading-md text-primary" aria-hidden="true" />
          <span>Chargement du tableau de bord...</span>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="surface-card p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-base-content/60">Cours du jour</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <CalendarDays className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2.5 text-2xl font-bold tracking-tight tabular-nums text-base-content">
                {coursDuJour.length}
              </p>
            </div>

            <div className="surface-card p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-base-content/60">Révisions à faire</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-info/10 text-info">
                  <ListChecks className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2.5 text-2xl font-bold tracking-tight tabular-nums text-base-content">
                {revisionsAPlanifier.length}
              </p>
            </div>

            <div className="surface-card p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-base-content/60">Alertes urgentes</span>
                <span
                  className={[
                    'flex h-8 w-8 items-center justify-center rounded-lg',
                    nbAlertesUrgentes > 0
                      ? 'bg-error/10 text-error'
                      : 'bg-success/10 text-success',
                  ].join(' ')}
                >
                  {nbAlertesUrgentes > 0 ? (
                    <AlertTriangle className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  )}
                </span>
              </div>
              <p className="mt-2.5 text-2xl font-bold tracking-tight tabular-nums text-base-content">
                {nbAlertesUrgentes}
              </p>
            </div>

            <div className="surface-card p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-base-content/60">Prochain contrôle</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-warning/12 text-warning">
                  <ClipboardCheck className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2.5 truncate text-lg font-bold tracking-tight text-base-content sm:text-xl">
                {prochainDelai}
              </p>
            </div>
          </div>

          {citationDuJour && (
            <figure className="surface-card border-l-4 border-l-primary p-5">
              <div className="flex items-start gap-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Quote className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <div className="min-w-0 space-y-1">
                  <blockquote className="text-sm font-medium leading-relaxed text-base-content sm:text-base">
                    {citationDuJour.texte}
                  </blockquote>
                  <figcaption className="text-xs font-medium text-base-content/55">
                    {citationDuJour.auteur || 'Anonyme'}
                  </figcaption>
                </div>
              </div>
            </figure>
          )}

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="surface-card p-5">
              <div className="mb-4 flex items-center justify-between gap-2 border-b border-base-300/75 pb-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <CalendarDays className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <h2 className="text-base font-bold tracking-tight text-base-content">
                    Cours du jour
                  </h2>
                </div>
                <Link
                  to="/emploi-du-temps"
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/8"
                >
                  <span>Voir tout</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                </Link>
              </div>

              {coursDuJour.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-8 text-center">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-base-200 text-base-content/45">
                    <CalendarDays className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <p className="text-sm text-base-content/60">Aucun cours prévu aujourd'hui.</p>
                </div>
              ) : (
                <ul className="divide-y divide-base-300/60">
                  {coursDuJour.map((cours) => {
                    const matiere = cours.matieres || matieresById.get(String(cours.matiere_id))
                    return (
                      <li
                        key={cours.id}
                        className="flex items-center gap-3 rounded-lg px-1 py-3 transition-colors first:pt-1 last:pb-1 hover:bg-base-200/50"
                      >
                        <span
                          className="h-9 w-1 shrink-0 rounded-full"
                          style={{ backgroundColor: matiere?.couleur || '#4F46E5' }}
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="truncate text-sm font-semibold text-base-content">
                            {matiere?.nom || 'Matière'}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-base-content/65">
                            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                              <Clock className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                              {formatHeure(cours.heure_debut)} - {formatHeure(cours.heure_fin)}
                            </span>
                            {cours.salle && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-base-200 px-1.5 py-0.5 text-[11px] font-medium text-base-content/75">
                                <MapPin className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                                <span className="truncate">{cours.salle}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>

            <div className="surface-card p-5">
              <div className="mb-4 flex items-center justify-between gap-2 border-b border-base-300/75 pb-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-info/10 text-info">
                    <ListChecks className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <h2 className="text-base font-bold tracking-tight text-base-content">
                    Révisions à faire
                  </h2>
                </div>
                <Link
                  to="/revisions"
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/8"
                >
                  <span>Voir tout</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                </Link>
              </div>

              {revisionsAPlanifier.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-8 text-center">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-success/10 text-success">
                    <CheckCircle2 className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <p className="text-sm text-base-content/60">
                    Aucune révision prévue ou en retard.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-base-300/60">
                  {revisionsAPlanifier.map((revision) => {
                    const matiere =
                      revision.matieres || matieresById.get(String(revision.matiere_id))
                    const nomMatiere = matiere?.nom || 'Matière'
                    const isLate = revision.date_revision < todayISO
                    const prioriteInfo = getPrioriteInfo(revision.priorite)
                    const duree = getDureeMinutes(revision.heure_debut, revision.heure_fin)
                    const isToggling = togglingId === revision.id

                    return (
                      <li
                        key={revision.id}
                        className="flex items-start gap-2.5 rounded-lg px-1 py-3 transition-colors first:pt-1 last:pb-1 hover:bg-base-200/50"
                      >
                        <button
                          type="button"
                          disabled={isToggling}
                          onClick={() => handleCompleteRevision(revision)}
                          aria-label={`Marquer la révision de ${nomMatiere} comme terminée`}
                          className="btn btn-ghost btn-xs btn-circle mt-0.5 shrink-0 text-base-content/45 hover:bg-success/10 hover:text-success"
                        >
                          {isToggling ? (
                            <span className="loading loading-spinner loading-xs" aria-hidden="true" />
                          ) : (
                            <Circle className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                          )}
                        </button>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: matiere?.couleur || '#4F46E5' }}
                              aria-hidden="true"
                            />
                            <p className="truncate text-sm font-semibold text-base-content">
                              {nomMatiere}
                            </p>
                            {isLate ? (
                              <span className="badge badge-error badge-soft badge-xs font-semibold">
                                En retard
                              </span>
                            ) : (
                              <span
                                className={`badge badge-soft badge-xs font-semibold ${prioriteInfo.badgeClass}`}
                              >
                                {prioriteInfo.label}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-base-content/65">
                            <span className="font-mono tabular-nums">
                              {formatHeure(revision.heure_debut)} - {formatHeure(revision.heure_fin)}
                              {duree > 0 ? ` (${formatDuree(duree)})` : ''}
                            </span>
                            {isLate && <span>{formatDateFR(revision.date_revision)}</span>}
                            {revision.controles?.titre && (
                              <span className="truncate font-medium text-base-content/80">
                                {revision.controles.titre}
                              </span>
                            )}
                          </div>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </div>

          <div className="surface-card p-5">
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-base-300/75 pb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-warning/12 text-warning">
                  <ClipboardCheck className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <h2 className="text-base font-bold tracking-tight text-base-content">
                  Prochains contrôles
                </h2>
              </div>
              <Link
                to="/controles"
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/8"
              >
                <span>Voir tout</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>

            {controlesAVenir.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-8 text-center">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-base-200 text-base-content/45">
                  <ClipboardCheck className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <p className="text-sm text-base-content/60">
                  Aucun contrôle à venir pour le moment.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-base-300/60">
                {controlesAVenir.map((controle) => {
                  const matiere =
                    controle.matieres || matieresById.get(String(controle.matiere_id))
                  const jours = getJoursRestants(controle.date_controle, referenceDate)
                  const countdown = getCountdownLabel(jours)
                  const alerte = isControleAlerte(controle, revisedControleIds, referenceDate)
                  const badgeClass = getControleBadgeClass(
                    controle,
                    revisedControleIds,
                    referenceDate
                  )
                  const minutesRevisees = tempsReviseParControle.get(String(controle.id)) || 0

                  return (
                    <li
                      key={controle.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg px-1 py-3 transition-colors first:pt-1 last:pb-1 hover:bg-base-200/50"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className="h-9 w-1 shrink-0 rounded-full"
                          style={{ backgroundColor: matiere?.couleur || '#4F46E5' }}
                          aria-hidden="true"
                        />
                        <div className="min-w-0 space-y-0.5">
                          <p className="truncate text-sm font-semibold text-base-content">
                            {controle.titre}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-base-content/65">
                            <span className="font-medium text-base-content/85">
                              {matiere?.nom || 'Matière'}
                            </span>
                            <span>{formatDateFR(controle.date_controle)}</span>
                            <span className="font-mono tabular-nums">
                              Coeff. {formatCoefficient(controle.coefficient)}
                            </span>
                            {minutesRevisees > 0 && (
                              <span className="inline-flex items-center gap-1 font-semibold text-success">
                                <CheckCircle2
                                  className="h-3 w-3 shrink-0"
                                  strokeWidth={2}
                                  aria-hidden="true"
                                />
                                Révisé : {formatDuree(minutesRevisees)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <span className={`badge badge-sm gap-1 font-semibold ${badgeClass}`}>
                        {alerte && (
                          <AlertTriangle
                            className="h-3 w-3 shrink-0"
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                        )}
                        {countdown}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>
      )}

      <div className="surface-card surface-card-hover flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
        <div className="flex min-w-0 items-center gap-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Zap className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-bold text-base-content">Pause rapide : Défi Express</p>
              {Math.max(bestScores.calc, bestScores.binary) > 0 && (
                <span className="badge badge-ghost badge-xs gap-1 font-mono tabular-nums">
                  <Trophy className="h-2.5 w-2.5" strokeWidth={2} aria-hidden="true" />
                  Record : {Math.max(bestScores.calc, bestScores.binary)}
                </span>
              )}
            </div>
            <p className="text-xs text-base-content/65">
              Calcul mental ou binaire vers décimal en 45 secondes, 100 % hors ligne.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setDefiOpen(true)}
          className="btn btn-primary btn-sm shrink-0 gap-1.5"
        >
          <Zap className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          <span>Lancer un défi</span>
        </button>
      </div>

      <DefiExpressModal
        open={defiOpen}
        onClose={() => setDefiOpen(false)}
        onBestScoreChange={setBestScores}
      />
    </section>
  )
}
