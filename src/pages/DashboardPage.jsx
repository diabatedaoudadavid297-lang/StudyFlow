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
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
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
import { choisirCitationDuJour, listCitations } from '../services/citationsService'
import { listControles } from '../services/controlesService'
import { listEmplois } from '../services/emploisService'
import { listMatieres } from '../services/matieresService'
import { listRevisions, updateRevisionStatut } from '../services/revisionsService'

function getControleBadgeClass(controle, revisedIds, referenceDate) {
  const jours = getJoursRestants(controle.date_controle, referenceDate)
  if (jours === null || jours < 0) return 'badge-ghost'
  if (isControleAlerte(controle, revisedIds, referenceDate)) return 'badge-error'
  if (jours <= 7) return 'badge-warning'
  return 'badge-ghost'
}

export default function DashboardPage() {
  const { user, profile } = useAuth()

  const [matieres, setMatieres] = useState([])
  const [emplois, setEmplois] = useState([])
  const [controles, setControles] = useState([])
  const [revisions, setRevisions] = useState([])
  const [citations, setCitations] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [togglingId, setTogglingId] = useState(null)

  const fetchDashboard = useCallback(async () => {
    if (!user?.id) return
    setLoading(true)
    setLoadError('')
    try {
      const [matieresData, emploisData, controlesData, revisionsData, citationsResult] =
        await Promise.all([
          listMatieres(user.id),
          listEmplois(user.id),
          listControles(user.id),
          listRevisions(user.id),
          listCitations().catch(() => []),
        ])
      setMatieres(matieresData)
      setEmplois(emploisData)
      setControles(controlesData)
      setRevisions(revisionsData)
      setCitations(citationsResult)
    } catch (error) {
      setLoadError(error.message || 'Impossible de charger le tableau de bord.')
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    fetchDashboard()
  }, [fetchDashboard])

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

  const controlesAVenir = useMemo(() => {
    return separerControles(controles, revisedControleIds, referenceDate).aVenir.slice(0, 5)
  }, [controles, revisedControleIds, referenceDate])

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
        <h1 className="text-2xl font-semibold tracking-tight text-base-content sm:text-3xl">
          Tableau de bord
        </h1>
        <p className="text-sm text-base-content/70">
          Bonjour {displayName} — {formatDateFR(todayISO)}.
        </p>
      </header>

      {(loadError || actionError) && (
        <div role="alert" className="alert alert-error alert-soft justify-between text-sm">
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
        <div className="card border border-base-300 bg-base-100 shadow-xs">
          <div className="card-body flex-row items-center justify-center gap-3 py-16 text-sm text-base-content/70">
            <span className="loading loading-spinner loading-md text-primary" aria-hidden="true" />
            <span>Chargement du tableau de bord...</span>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {citationDuJour && (
            <figure className="card border border-base-300 bg-base-100 shadow-xs">
              <div className="card-body flex-row items-start gap-3.5 p-5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Quote className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <div className="min-w-0 space-y-1">
                  <blockquote className="text-sm font-medium leading-relaxed text-base-content sm:text-base">
                    {citationDuJour.texte}
                  </blockquote>
                  <figcaption className="text-xs text-base-content/60">
                    {citationDuJour.auteur || 'Anonyme'}
                  </figcaption>
                </div>
              </div>
            </figure>
          )}

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="card border border-base-300 bg-base-100 shadow-xs">
              <div className="card-body gap-4 p-5">
                <div className="flex items-center justify-between gap-2 border-b border-base-200 pb-3">
                  <div className="flex items-center gap-2">
                    <CalendarDays
                      className="h-4 w-4 text-primary"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <h2 className="text-base font-semibold tracking-tight">Cours du jour</h2>
                  </div>
                  <Link
                    to="/emploi-du-temps"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    <span>Voir tout</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  </Link>
                </div>

                {coursDuJour.length === 0 ? (
                  <p className="py-6 text-center text-sm text-base-content/65">
                    Aucun cours prévu aujourd'hui.
                  </p>
                ) : (
                  <ul className="divide-y divide-base-200">
                    {coursDuJour.map((cours) => {
                      const matiere = cours.matieres || matieresById.get(String(cours.matiere_id))
                      return (
                        <li key={cours.id} className="flex items-center gap-3 py-3 first:pt-1 last:pb-1">
                          <span
                            className="h-9 w-1 shrink-0 rounded-full"
                            style={{ backgroundColor: matiere?.couleur || '#5E81AC' }}
                            aria-hidden="true"
                          />
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <p className="truncate text-sm font-semibold text-base-content">
                              {matiere?.nom || 'Matière'}
                            </p>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-base-content/70">
                              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                                <Clock className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                                {formatHeure(cours.heure_debut)} - {formatHeure(cours.heure_fin)}
                              </span>
                              {cours.salle && (
                                <span className="inline-flex items-center gap-1">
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
            </div>

            <div className="card border border-base-300 bg-base-100 shadow-xs">
              <div className="card-body gap-4 p-5">
                <div className="flex items-center justify-between gap-2 border-b border-base-200 pb-3">
                  <div className="flex items-center gap-2">
                    <ListChecks
                      className="h-4 w-4 text-primary"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <h2 className="text-base font-semibold tracking-tight">
                      Révisions à faire
                    </h2>
                  </div>
                  <Link
                    to="/revisions"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    <span>Voir tout</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  </Link>
                </div>

                {revisionsAPlanifier.length === 0 ? (
                  <div className="flex flex-col items-center gap-1.5 py-6 text-center text-sm text-base-content/65">
                    <CheckCircle2 className="h-5 w-5 text-success" strokeWidth={1.75} aria-hidden="true" />
                    <p>Aucune révision prévue ou en retard.</p>
                  </div>
                ) : (
                  <ul className="divide-y divide-base-200">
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
                          className="flex items-start gap-2.5 py-3 first:pt-1 last:pb-1"
                        >
                          <button
                            type="button"
                            disabled={isToggling}
                            onClick={() => handleCompleteRevision(revision)}
                            aria-label={`Marquer la révision de ${nomMatiere} comme terminée`}
                            className="btn btn-ghost btn-xs btn-circle mt-0.5 shrink-0 text-base-content/50 hover:text-success"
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
                                style={{ backgroundColor: matiere?.couleur || '#5E81AC' }}
                                aria-hidden="true"
                              />
                              <p className="truncate text-sm font-semibold text-base-content">
                                {nomMatiere}
                              </p>
                              {isLate ? (
                                <span className="badge badge-error badge-xs font-medium">
                                  En retard
                                </span>
                              ) : (
                                <span className={`badge badge-xs font-medium ${prioriteInfo.badgeClass}`}>
                                  {prioriteInfo.label}
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-base-content/70">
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
          </div>

          <div className="card border border-base-300 bg-base-100 shadow-xs">
            <div className="card-body gap-4 p-5">
              <div className="flex items-center justify-between gap-2 border-b border-base-200 pb-3">
                <div className="flex items-center gap-2">
                  <ClipboardCheck
                    className="h-4 w-4 text-primary"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <h2 className="text-base font-semibold tracking-tight">
                    Prochains contrôles
                  </h2>
                </div>
                <Link
                  to="/controles"
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  <span>Voir tout</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                </Link>
              </div>

              {controlesAVenir.length === 0 ? (
                <p className="py-6 text-center text-sm text-base-content/65">
                  Aucun contrôle à venir pour le moment.
                </p>
              ) : (
                <ul className="divide-y divide-base-200">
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
                        className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className="h-9 w-1 shrink-0 rounded-full"
                            style={{ backgroundColor: matiere?.couleur || '#5E81AC' }}
                            aria-hidden="true"
                          />
                          <div className="min-w-0 space-y-0.5">
                            <p className="truncate text-sm font-semibold text-base-content">
                              {controle.titre}
                            </p>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-base-content/70">
                              <span className="font-medium text-base-content/85">
                                {matiere?.nom || 'Matière'}
                              </span>
                              <span>{formatDateFR(controle.date_controle)}</span>
                              <span className="font-mono tabular-nums">
                                Coeff. {formatCoefficient(controle.coefficient)}
                              </span>
                              {minutesRevisees > 0 && (
                                <span className="inline-flex items-center gap-1 font-medium text-success">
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

                        <span className={`badge badge-sm gap-1 font-medium ${badgeClass}`}>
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
        </div>
      )}
    </section>
  )
}
