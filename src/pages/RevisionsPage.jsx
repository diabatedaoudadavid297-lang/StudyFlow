import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Clock,
  ListChecks,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import ConfirmDialog from '../components/ConfirmDialog'
import { useAuth } from '../context/AuthContext'
import { formatDateFR, formatLocalDateISO, parseLocalDate } from '../lib/dates'
import {
  formatDuree,
  formatHeure,
  getDureeMinutes,
  getJourLabel,
  getPrioriteInfo,
  isPlageHoraireValide,
  PRIORITES_REVISIONS,
  trouverConflitRevisionAvecCours,
} from '../lib/horaires'
import { getCachedControles, listControles } from '../services/controlesService'
import { getCachedEmplois, listEmplois } from '../services/emploisService'
import { getCachedMatieres, listMatieres } from '../services/matieresService'
import {
  createRevision,
  deleteRevision,
  getCachedRevisions,
  listRevisions,
  updateRevision,
  updateRevisionStatut,
} from '../services/revisionsService'

const FILTRES_STATUT = [
  { value: 'toutes', label: 'Toutes' },
  { value: 'prevu', label: 'Prévues' },
  { value: 'termine', label: 'Terminées' },
]

function sortRevisions(list) {
  return [...list].sort((a, b) => {
    const dateDiff = String(a.date_revision).localeCompare(String(b.date_revision))
    if (dateDiff !== 0) return dateDiff
    return formatHeure(a.heure_debut).localeCompare(formatHeure(b.heure_debut))
  })
}

export default function RevisionsPage() {
  const { user } = useAuth()
  const formDialogRef = useRef(null)
  const formTitleId = useId()

  const initialMatieres = getCachedMatieres(user?.id)
  const initialEmplois = getCachedEmplois(user?.id)
  const initialControles = getCachedControles(user?.id)
  const initialRevisions = getCachedRevisions(user?.id)
  const hasInitialCache =
    initialMatieres !== null &&
    initialEmplois !== null &&
    initialControles !== null &&
    initialRevisions !== null

  const [matieres, setMatieres] = useState(() => initialMatieres || [])
  const [emplois, setEmplois] = useState(() => initialEmplois || [])
  const [controles, setControles] = useState(() => initialControles || [])
  const [revisions, setRevisions] = useState(() =>
    initialRevisions ? sortRevisions(initialRevisions) : []
  )
  const [loading, setLoading] = useState(() => !hasInitialCache)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')

  const [filtreStatut, setFiltreStatut] = useState('toutes')
  const [togglingId, setTogglingId] = useState(null)

  const [formOpen, setFormOpen] = useState(false)
  const [editingRevision, setEditingRevision] = useState(null)
  const [matiereId, setMatiereId] = useState('')
  const [controleId, setControleId] = useState('')
  const [dateRevision, setDateRevision] = useState(() => formatLocalDateISO())
  const [heureDebut, setHeureDebut] = useState('18:00')
  const [heureFin, setHeureFin] = useState('19:30')
  const [priorite, setPriorite] = useState('moyenne')
  const [statut, setStatut] = useState('prevu')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const [revisionToDelete, setRevisionToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const fetchData = useCallback(
    async ({ background = false } = {}) => {
      if (!user?.id) return
      if (!background) {
        setLoading(true)
      }
      setLoadError('')
      try {
        const [matieresData, emploisData, controlesData, revisionsData] = await Promise.all([
          listMatieres(user.id),
          listEmplois(user.id),
          listControles(user.id),
          listRevisions(user.id),
        ])
        setMatieres(matieresData)
        setEmplois(emploisData)
        setControles(controlesData)
        setRevisions(sortRevisions(revisionsData))
      } catch (error) {
        if (!background) {
          setLoadError(error.message || 'Impossible de charger vos révisions.')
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
    if (
      cachedMatieres !== null &&
      cachedEmplois !== null &&
      cachedControles !== null &&
      cachedRevisions !== null
    ) {
      setMatieres(cachedMatieres)
      setEmplois(cachedEmplois)
      setControles(cachedControles)
      setRevisions(sortRevisions(cachedRevisions))
      setLoading(false)
      fetchData({ background: true })
    } else {
      fetchData({ background: false })
    }
  }, [fetchData, user?.id])

  useEffect(() => {
    const dialog = formDialogRef.current
    if (!dialog) return
    if (formOpen && !dialog.open) {
      dialog.showModal()
    } else if (!formOpen && dialog.open) {
      dialog.close()
    }
  }, [formOpen])

  const matieresById = useMemo(() => {
    const map = new Map()
    for (const matiere of matieres) {
      map.set(String(matiere.id), matiere)
    }
    return map
  }, [matieres])

  const controlesByMatiere = useMemo(() => {
    if (!matiereId) return []
    return controles.filter((item) => String(item.matiere_id) === String(matiereId))
  }, [controles, matiereId])

  const revisionsFiltrees = useMemo(() => {
    if (filtreStatut === 'toutes') return revisions
    return revisions.filter((item) => item.statut === filtreStatut)
  }, [revisions, filtreStatut])

  const todayISO = useMemo(() => formatLocalDateISO(), [])

  function getMatiereInfo(item) {
    return item.matieres || matieresById.get(String(item.matiere_id)) || null
  }

  function handleMatiereChange(nextMatiereId) {
    setMatiereId(nextMatiereId)
    if (controleId) {
      const stillValid = controles.some(
        (c) => String(c.id) === String(controleId) && String(c.matiere_id) === String(nextMatiereId)
      )
      if (!stillValid) {
        setControleId('')
      }
    }
  }

  function openCreateForm() {
    setEditingRevision(null)
    setMatiereId(matieres[0] ? String(matieres[0].id) : '')
    setControleId('')
    setDateRevision(formatLocalDateISO())
    setHeureDebut('18:00')
    setHeureFin('19:30')
    setPriorite('moyenne')
    setStatut('prevu')
    setFormError('')
    setFormOpen(true)
  }

  function openEditForm(revision) {
    setEditingRevision(revision)
    setMatiereId(String(revision.matiere_id))
    setControleId(revision.controle_id != null ? String(revision.controle_id) : '')
    setDateRevision(revision.date_revision)
    setHeureDebut(formatHeure(revision.heure_debut))
    setHeureFin(formatHeure(revision.heure_fin))
    setPriorite(revision.priorite || 'moyenne')
    setStatut(revision.statut || 'prevu')
    setFormError('')
    setFormOpen(true)
  }

  function closeForm() {
    if (saving) return
    setFormOpen(false)
    setEditingRevision(null)
    setFormError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')

    if (!matiereId) {
      setFormError('Veuillez sélectionner une matière.')
      return
    }
    if (!parseLocalDate(dateRevision)) {
      setFormError('Veuillez renseigner une date de révision valide.')
      return
    }
    if (!heureDebut || !heureFin) {
      setFormError('Veuillez renseigner une heure de début et une heure de fin.')
      return
    }
    if (!isPlageHoraireValide(heureDebut, heureFin)) {
      setFormError("L'heure de fin doit être strictement après l'heure de début.")
      return
    }

    const conflit = trouverConflitRevisionAvecCours(emplois, {
      date_revision: dateRevision,
      heure_debut: heureDebut,
      heure_fin: heureFin,
    })

    if (conflit) {
      const matiereConflit =
        conflit.matieres?.nom || matieresById.get(String(conflit.matiere_id))?.nom || 'un cours'
      setFormError(
        `Conflit horaire détecté le ${getJourLabel(conflit.jour_semaine)} avec le cours de ${matiereConflit} (${formatHeure(conflit.heure_debut)} - ${formatHeure(conflit.heure_fin)}).`
      )
      return
    }

    setSaving(true)
    try {
      if (editingRevision) {
        const updated = await updateRevision({
          id: editingRevision.id,
          etudiantId: user.id,
          matiereId,
          controleId: controleId || null,
          dateRevision,
          heureDebut,
          heureFin,
          statut,
          priorite,
        })
        setRevisions((prev) =>
          sortRevisions(prev.map((item) => (item.id === updated.id ? updated : item)))
        )
      } else {
        const created = await createRevision({
          etudiantId: user.id,
          matiereId,
          controleId: controleId || null,
          dateRevision,
          heureDebut,
          heureFin,
          statut,
          priorite,
        })
        setRevisions((prev) => sortRevisions([...prev, created]))
      }
      setFormOpen(false)
      setEditingRevision(null)
    } catch (error) {
      setFormError(error.message || 'Impossible de sauvegarder cette session de révision.')
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleStatut(revision) {
    setActionError('')
    setTogglingId(revision.id)
    const nextStatut = revision.statut === 'termine' ? 'prevu' : 'termine'
    try {
      const updated = await updateRevisionStatut({
        id: revision.id,
        etudiantId: user.id,
        statut: nextStatut,
      })
      setRevisions((prev) =>
        sortRevisions(prev.map((item) => (item.id === updated.id ? updated : item)))
      )
    } catch (error) {
      setActionError(error.message || 'Impossible de modifier le statut de la révision.')
    } finally {
      setTogglingId(null)
    }
  }

  function openDeleteConfirm(revision) {
    setDeleteError('')
    setRevisionToDelete(revision)
  }

  function closeDeleteConfirm() {
    if (deleting) return
    setRevisionToDelete(null)
    setDeleteError('')
  }

  async function handleConfirmDelete() {
    if (!revisionToDelete) return
    setDeleting(true)
    setDeleteError('')
    try {
      await deleteRevision({ id: revisionToDelete.id, etudiantId: user.id })
      setRevisions((prev) => prev.filter((item) => item.id !== revisionToDelete.id))
      setRevisionToDelete(null)
    } catch (error) {
      setDeleteError(error.message || 'Impossible de supprimer cette session de révision.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-base-content sm:text-3xl">
            Révisions
          </h1>
          <p className="text-sm text-base-content/65">
            Planifiez vos créneaux de révision sans conflit avec votre emploi du temps.
          </p>
        </div>

        {!loading && matieres.length > 0 && (
          <button type="button" onClick={openCreateForm} className="btn btn-primary">
            <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            <span>Ajouter une révision</span>
          </button>
        )}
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
            <button type="button" onClick={fetchData} className="btn btn-ghost btn-sm">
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
          <span>Chargement des révisions...</span>
        </div>
      ) : matieres.length === 0 && !loadError ? (
        <div className="surface-card">
          <div className="flex flex-col items-center px-6 py-14 text-center sm:py-16">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <BookOpen className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <p className="text-base font-bold text-base-content">Créez d'abord une matière</p>
            <p className="mt-1 max-w-md text-sm leading-relaxed text-base-content/65">
              Vous devez enregistrer au moins une matière avant de pouvoir planifier une session de
              révision.
            </p>
            <Link to="/matieres" className="btn btn-primary btn-sm mt-5">
              <span>Aller aux matières</span>
            </Link>
          </div>
        </div>
      ) : revisions.length === 0 && !loadError ? (
        <div className="surface-card">
          <div className="flex flex-col items-center px-6 py-14 text-center sm:py-16">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <ListChecks className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <p className="text-base font-bold text-base-content">
              Aucune session de révision planifiée
            </p>
            <p className="mt-1 max-w-md text-sm leading-relaxed text-base-content/65">
              Ajoutez un créneau de révision et associez-le éventuellement à un contrôle à venir.
            </p>
            <button type="button" onClick={openCreateForm} className="btn btn-primary btn-sm mt-5">
              <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Ajouter une révision</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div
            className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-base-300 bg-base-100 p-1 shadow-xs"
            role="group"
            aria-label="Filtrer par statut"
          >
            {FILTRES_STATUT.map((filtre) => {
              const active = filtreStatut === filtre.value
              return (
                <button
                  key={filtre.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFiltreStatut(filtre.value)}
                  className={[
                    'rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                    active
                      ? 'bg-primary text-primary-content shadow-xs'
                      : 'text-base-content/65 hover:bg-base-200 hover:text-base-content',
                  ].join(' ')}
                >
                  {filtre.label}
                </button>
              )
            })}
          </div>

          {revisionsFiltrees.length === 0 ? (
            <div className="surface-card px-6 py-10 text-center">
              <p className="text-sm text-base-content/65">
                Aucune révision ne correspond à ce filtre.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {revisionsFiltrees.map((revision) => {
                const matiereInfo = getMatiereInfo(revision)
                const nomMatiere = matiereInfo?.nom || 'Matière'
                const couleurMatiere = matiereInfo?.couleur || '#4F46E5'
                const prioriteInfo = getPrioriteInfo(revision.priorite)
                const isDone = revision.statut === 'termine'
                const isLate = !isDone && revision.date_revision < todayISO
                const duree = getDureeMinutes(revision.heure_debut, revision.heure_fin)
                const isToggling = togglingId === revision.id

                return (
                  <li
                    key={revision.id}
                    className={[
                      'surface-card surface-card-hover p-4',
                      isDone ? 'border-success/35 opacity-80' : '',
                    ].join(' ')}
                  >
                    <div className="flex flex-row items-start justify-between gap-3 sm:items-center">
                      <div className="flex min-w-0 items-start gap-3">
                        <button
                          type="button"
                          disabled={isToggling}
                          onClick={() => handleToggleStatut(revision)}
                          aria-label={
                            isDone
                              ? `Marquer la révision de ${nomMatiere} comme prévue`
                              : `Marquer la révision de ${nomMatiere} comme terminée`
                          }
                          aria-pressed={isDone}
                          className={[
                            'btn btn-ghost btn-sm btn-circle mt-0.5 shrink-0',
                            isDone
                              ? 'text-success hover:bg-success/10'
                              : 'text-base-content/45 hover:bg-primary/10 hover:text-primary',
                          ].join(' ')}
                        >
                          {isToggling ? (
                            <span className="loading loading-spinner loading-xs" aria-hidden="true" />
                          ) : isDone ? (
                            <CheckCircle2 className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                          ) : (
                            <Circle className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                          )}
                        </button>

                        <span
                          className="mt-1 hidden h-10 w-1 shrink-0 rounded-full sm:block"
                          style={{ backgroundColor: couleurMatiere }}
                          aria-hidden="true"
                        />

                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full sm:hidden"
                              style={{ backgroundColor: couleurMatiere }}
                              aria-hidden="true"
                            />
                            <p
                              className={[
                                'truncate text-sm font-semibold sm:text-base',
                                isDone ? 'line-through text-base-content/60' : 'text-base-content',
                              ].join(' ')}
                            >
                              {nomMatiere}
                            </p>
                            {isDone ? (
                              <span className="badge badge-success badge-soft badge-sm font-semibold">
                                Terminée
                              </span>
                            ) : (
                              <>
                                <span
                                  className={`badge badge-soft badge-sm font-semibold ${prioriteInfo.badgeClass}`}
                                >
                                  Priorité {prioriteInfo.label.toLowerCase()}
                                </span>
                                {isLate && (
                                  <span className="badge badge-error badge-sm font-semibold">
                                    En retard
                                  </span>
                                )}
                              </>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-base-content/65">
                            <span className="inline-flex items-center gap-1">
                              <Calendar
                                className="h-3.5 w-3.5 shrink-0"
                                strokeWidth={1.75}
                                aria-hidden="true"
                              />
                              {formatDateFR(revision.date_revision)}
                            </span>
                            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                              <Clock
                                className="h-3.5 w-3.5 shrink-0"
                                strokeWidth={1.75}
                                aria-hidden="true"
                              />
                              {formatHeure(revision.heure_debut)} - {formatHeure(revision.heure_fin)}
                              {duree > 0 ? ` (${formatDuree(duree)})` : ''}
                            </span>
                            {revision.controles?.titre && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-base-200 px-1.5 py-0.5 text-[11px] font-medium text-base-content/80">
                                <ClipboardCheck
                                  className="h-3 w-3 shrink-0"
                                  strokeWidth={1.75}
                                  aria-hidden="true"
                                />
                                <span className="truncate">{revision.controles.titre}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditForm(revision)}
                          aria-label={`Modifier la révision de ${nomMatiere}`}
                          className="btn btn-ghost btn-sm btn-square rounded-lg text-base-content/60 hover:bg-base-200 hover:text-base-content"
                        >
                          <Pencil className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openDeleteConfirm(revision)}
                          aria-label={`Supprimer la révision de ${nomMatiere}`}
                          className="btn btn-ghost btn-sm btn-square rounded-lg text-base-content/60 hover:bg-error/10 hover:text-error"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}

      <dialog
        ref={formDialogRef}
        aria-labelledby={formTitleId}
        className="modal"
        onClose={closeForm}
        onCancel={(event) => {
          if (saving) event.preventDefault()
        }}
      >
        <div className="modal-box max-w-md rounded-2xl border border-base-300 bg-base-100 p-6 shadow-xl">
          <div className="mb-5 flex items-center justify-between gap-2">
            <h1 id={formTitleId} className="text-lg font-bold tracking-tight text-base-content">
              {editingRevision ? 'Modifier la révision' : 'Nouvelle révision'}
            </h1>
            <button
              type="button"
              onClick={closeForm}
              disabled={saving}
              aria-label="Fermer"
              className="btn btn-ghost btn-sm btn-square text-base-content/55 hover:text-base-content"
            >
              <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>

          {formError && (
            <div
              role="alert"
              className="alert alert-error alert-soft mb-4 border border-error/25 text-sm"
            >
              <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="revision-matiere" className="block text-sm font-medium">
                Matière
              </label>
              <select
                id="revision-matiere"
                name="matiere_id"
                autoFocus
                required
                value={matiereId}
                onChange={(event) => handleMatiereChange(event.target.value)}
                className="select select-bordered w-full bg-base-100"
              >
                {matieres.map((matiere) => (
                  <option key={matiere.id} value={String(matiere.id)}>
                    {matiere.nom}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="revision-controle" className="block text-sm font-medium">
                Contrôle associé{' '}
                <span className="font-normal text-base-content/55">(optionnel)</span>
              </label>
              <select
                id="revision-controle"
                name="controle_id"
                value={controleId}
                onChange={(event) => setControleId(event.target.value)}
                className="select select-bordered w-full bg-base-100"
              >
                <option value="">Aucun contrôle associé</option>
                {controlesByMatiere.map((controle) => (
                  <option key={controle.id} value={String(controle.id)}>
                    {controle.titre} ({formatDateFR(controle.date_controle)})
                  </option>
                ))}
              </select>
              {controlesByMatiere.length === 0 && (
                <p className="text-xs text-base-content/55">
                  Aucun contrôle enregistré pour cette matière.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="revision-date" className="block text-sm font-medium">
                Date
              </label>
              <input
                id="revision-date"
                name="date_revision"
                type="date"
                required
                value={dateRevision}
                onChange={(event) => setDateRevision(event.target.value)}
                className="input input-bordered w-full bg-base-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="revision-debut" className="block text-sm font-medium">
                  Heure de début
                </label>
                <input
                  id="revision-debut"
                  name="heure_debut"
                  type="time"
                  required
                  value={heureDebut}
                  onChange={(event) => setHeureDebut(event.target.value)}
                  className="input input-bordered w-full bg-base-100"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="revision-fin" className="block text-sm font-medium">
                  Heure de fin
                </label>
                <input
                  id="revision-fin"
                  name="heure_fin"
                  type="time"
                  required
                  value={heureFin}
                  onChange={(event) => setHeureFin(event.target.value)}
                  className="input input-bordered w-full bg-base-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="revision-priorite" className="block text-sm font-medium">
                  Priorité
                </label>
                <select
                  id="revision-priorite"
                  name="priorite"
                  value={priorite}
                  onChange={(event) => setPriorite(event.target.value)}
                  className="select select-bordered w-full bg-base-100"
                >
                  {PRIORITES_REVISIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="revision-statut" className="block text-sm font-medium">
                  Statut
                </label>
                <select
                  id="revision-statut"
                  name="statut"
                  value={statut}
                  onChange={(event) => setStatut(event.target.value)}
                  className="select select-bordered w-full bg-base-100"
                >
                  <option value="prevu">Prévue</option>
                  <option value="termine">Terminée</option>
                </select>
              </div>
            </div>

            <div className="modal-action mt-6 gap-2">
              <button type="button" onClick={closeForm} disabled={saving} className="btn btn-ghost">
                Annuler
              </button>
              <button type="submit" disabled={saving} className="btn btn-primary">
                {saving && <span className="loading loading-spinner loading-xs" aria-hidden="true" />}
                {editingRevision ? 'Enregistrer' : 'Ajouter'}
              </button>
            </div>
          </form>
        </div>
      </dialog>

      <ConfirmDialog
        open={Boolean(revisionToDelete)}
        title="Supprimer cette révision ?"
        message={
          revisionToDelete
            ? `Voulez-vous supprimer la session de révision du ${formatDateFR(revisionToDelete.date_revision)} (${formatHeure(revisionToDelete.heure_debut)} - ${formatHeure(revisionToDelete.heure_fin)}) ?`
            : ''
        }
        confirmLabel="Supprimer"
        loading={deleting}
        errorMessage={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={closeDeleteConfirm}
      />
    </section>
  )
}
