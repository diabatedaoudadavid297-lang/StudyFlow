import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  BookOpen,
  CalendarDays,
  Clock,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import ConfirmDialog from '../components/ConfirmDialog'
import { useAuth } from '../context/AuthContext'
import {
  formatHeure,
  getJourLabel,
  isPlageHoraireValide,
  JOURS_SEMAINE,
  trouverConflitCours,
} from '../lib/horaires'
import {
  createEmploi,
  deleteEmploi,
  getCachedEmplois,
  listEmplois,
  updateEmploi,
} from '../services/emploisService'
import { getCachedMatieres, listMatieres } from '../services/matieresService'

function sortCours(list) {
  return [...list].sort((a, b) => {
    const jourDiff = Number(a.jour_semaine) - Number(b.jour_semaine)
    if (jourDiff !== 0) return jourDiff
    return formatHeure(a.heure_debut).localeCompare(formatHeure(b.heure_debut))
  })
}

export default function EmploiDuTempsPage() {
  const { user } = useAuth()
  const formDialogRef = useRef(null)
  const formTitleId = useId()

  const initialMatieres = getCachedMatieres(user?.id)
  const initialEmplois = getCachedEmplois(user?.id)
  const hasInitialCache = initialMatieres !== null && initialEmplois !== null

  const [matieres, setMatieres] = useState(() => initialMatieres || [])
  const [emplois, setEmplois] = useState(() => (initialEmplois ? sortCours(initialEmplois) : []))
  const [loading, setLoading] = useState(() => !hasInitialCache)
  const [loadError, setLoadError] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editingCours, setEditingCours] = useState(null)
  const [matiereId, setMatiereId] = useState('')
  const [jourSemaine, setJourSemaine] = useState('1')
  const [heureDebut, setHeureDebut] = useState('08:00')
  const [heureFin, setHeureFin] = useState('10:00')
  const [salle, setSalle] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const [coursToDelete, setCoursToDelete] = useState(null)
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
        const [matieresData, emploisData] = await Promise.all([
          listMatieres(user.id),
          listEmplois(user.id),
        ])
        setMatieres(matieresData)
        setEmplois(sortCours(emploisData))
      } catch (error) {
        if (!background) {
          setLoadError(error.message || "Impossible de charger l'emploi du temps.")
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
    if (cachedMatieres !== null && cachedEmplois !== null) {
      setMatieres(cachedMatieres)
      setEmplois(sortCours(cachedEmplois))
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

  const coursParJour = useMemo(() => {
    return JOURS_SEMAINE.map((jour) => ({
      ...jour,
      cours: emplois.filter((item) => Number(item.jour_semaine) === jour.value),
    })).filter((groupe) => groupe.cours.length > 0)
  }, [emplois])

  function getMatiereInfo(cours) {
    return cours.matieres || matieresById.get(String(cours.matiere_id)) || null
  }

  function openCreateForm(defaultJour = 1) {
    setEditingCours(null)
    setMatiereId(matieres[0] ? String(matieres[0].id) : '')
    setJourSemaine(String(defaultJour))
    setHeureDebut('08:00')
    setHeureFin('10:00')
    setSalle('')
    setFormError('')
    setFormOpen(true)
  }

  function openEditForm(cours) {
    setEditingCours(cours)
    setMatiereId(String(cours.matiere_id))
    setJourSemaine(String(cours.jour_semaine))
    setHeureDebut(formatHeure(cours.heure_debut))
    setHeureFin(formatHeure(cours.heure_fin))
    setSalle(cours.salle || '')
    setFormError('')
    setFormOpen(true)
  }

  function closeForm() {
    if (saving) return
    setFormOpen(false)
    setEditingCours(null)
    setFormError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')

    if (!matiereId) {
      setFormError('Veuillez sélectionner une matière.')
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

    const conflit = trouverConflitCours(
      emplois,
      {
        jour_semaine: Number(jourSemaine),
        heure_debut: heureDebut,
        heure_fin: heureFin,
      },
      editingCours ? editingCours.id : null
    )

    if (conflit) {
      const matiereConflit = getMatiereInfo(conflit)?.nom || 'une autre matière'
      setFormError(
        `Conflit horaire détecté le ${getJourLabel(conflit.jour_semaine)} avec le cours de ${matiereConflit} (${formatHeure(conflit.heure_debut)} - ${formatHeure(conflit.heure_fin)}).`
      )
      return
    }

    setSaving(true)
    try {
      if (editingCours) {
        const updated = await updateEmploi({
          id: editingCours.id,
          etudiantId: user.id,
          matiereId,
          jourSemaine,
          heureDebut,
          heureFin,
          salle,
        })
        setEmplois((prev) =>
          sortCours(prev.map((item) => (item.id === updated.id ? updated : item)))
        )
      } else {
        const created = await createEmploi({
          etudiantId: user.id,
          matiereId,
          jourSemaine,
          heureDebut,
          heureFin,
          salle,
        })
        setEmplois((prev) => sortCours([...prev, created]))
      }
      setFormOpen(false)
      setEditingCours(null)
    } catch (error) {
      setFormError(error.message || 'Impossible de sauvegarder ce cours.')
    } finally {
      setSaving(false)
    }
  }

  function openDeleteConfirm(cours) {
    setDeleteError('')
    setCoursToDelete(cours)
  }

  function closeDeleteConfirm() {
    if (deleting) return
    setCoursToDelete(null)
    setDeleteError('')
  }

  async function handleConfirmDelete() {
    if (!coursToDelete) return
    setDeleting(true)
    setDeleteError('')
    try {
      await deleteEmploi({ id: coursToDelete.id, etudiantId: user.id })
      setEmplois((prev) => prev.filter((item) => item.id !== coursToDelete.id))
      setCoursToDelete(null)
    } catch (error) {
      setDeleteError(error.message || 'Impossible de supprimer ce cours.')
    } finally {
      setDeleting(false)
    }
  }

  const coursToDeleteMatiere = coursToDelete ? getMatiereInfo(coursToDelete)?.nom : ''

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-base-content sm:text-3xl">
            Emploi du temps
          </h1>
          <p className="text-sm text-base-content/65">
            Vos cours hebdomadaires récurrents du lundi au dimanche.
          </p>
        </div>

        {!loading && matieres.length > 0 && (
          <button type="button" onClick={() => openCreateForm(1)} className="btn btn-primary">
            <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            <span>Ajouter un cours</span>
          </button>
        )}
      </header>

      {loadError && (
        <div
          role="alert"
          className="alert alert-error alert-soft justify-between border border-error/25 text-sm"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{loadError}</span>
          </div>
          <button type="button" onClick={fetchData} className="btn btn-ghost btn-sm">
            Réessayer
          </button>
        </div>
      )}

      {loading ? (
        <div className="surface-card flex flex-row items-center justify-center gap-3 py-16 text-sm text-base-content/65">
          <span className="loading loading-spinner loading-md text-primary" aria-hidden="true" />
          <span>Chargement de l'emploi du temps...</span>
        </div>
      ) : matieres.length === 0 && !loadError ? (
        <div className="surface-card">
          <div className="flex flex-col items-center px-6 py-14 text-center sm:py-16">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <BookOpen className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <p className="text-base font-bold text-base-content">Créez d'abord une matière</p>
            <p className="mt-1 max-w-md text-sm leading-relaxed text-base-content/65">
              Vous devez enregistrer au moins une matière avant de pouvoir ajouter des cours à votre
              emploi du temps.
            </p>
            <Link to="/matieres" className="btn btn-primary btn-sm mt-5">
              <span>Aller aux matières</span>
            </Link>
          </div>
        </div>
      ) : emplois.length === 0 && !loadError ? (
        <div className="surface-card">
          <div className="flex flex-col items-center px-6 py-14 text-center sm:py-16">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <CalendarDays className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <p className="text-base font-bold text-base-content">Aucun cours enregistré</p>
            <p className="mt-1 max-w-md text-sm leading-relaxed text-base-content/65">
              Ajoutez vos créneaux de cours pour visualiser votre semaine et éviter tout
              chevauchement horaire.
            </p>
            <button
              type="button"
              onClick={() => openCreateForm(1)}
              className="btn btn-primary btn-sm mt-5"
            >
              <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Ajouter un cours</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {coursParJour.map((groupe) => (
            <div key={groupe.value} className="surface-card p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-2 border-b border-base-300/75 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <CalendarDays className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <h2 className="text-base font-bold tracking-tight text-base-content">
                    {groupe.label}
                  </h2>
                  <span className="badge badge-ghost badge-sm font-mono tabular-nums">
                    {groupe.cours.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => openCreateForm(groupe.value)}
                  aria-label={`Ajouter un cours le ${groupe.label}`}
                  className="btn btn-ghost btn-xs gap-1 rounded-lg text-primary hover:bg-primary/10"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                  <span>Ajouter</span>
                </button>
              </div>

              <ul className="divide-y divide-base-300/60">
                {groupe.cours.map((cours) => {
                  const matiereInfo = getMatiereInfo(cours)
                  const nomMatiere = matiereInfo?.nom || 'Matière'
                  const couleurMatiere = matiereInfo?.couleur || '#4F46E5'

                  return (
                    <li
                      key={cours.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg px-1 py-3 transition-colors first:pt-1 last:pb-1 hover:bg-base-200/50 sm:flex-nowrap"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <span
                          className="h-10 w-1 shrink-0 rounded-full"
                          style={{ backgroundColor: couleurMatiere }}
                          aria-hidden="true"
                        />
                        <div className="min-w-0 space-y-1">
                          <p className="truncate text-sm font-semibold text-base-content">
                            {nomMatiere}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-base-content/65">
                            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                              <Clock
                                className="h-3.5 w-3.5 shrink-0"
                                strokeWidth={1.75}
                                aria-hidden="true"
                              />
                              {formatHeure(cours.heure_debut)} - {formatHeure(cours.heure_fin)}
                            </span>
                            {cours.salle && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-base-200 px-1.5 py-0.5 text-[11px] font-medium text-base-content/75">
                                <MapPin
                                  className="h-3 w-3 shrink-0"
                                  strokeWidth={1.75}
                                  aria-hidden="true"
                                />
                                <span className="truncate">{cours.salle}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditForm(cours)}
                          aria-label={`Modifier le cours de ${nomMatiere} du ${groupe.label}`}
                          className="btn btn-ghost btn-sm btn-square rounded-lg text-base-content/60 hover:bg-base-200 hover:text-base-content"
                        >
                          <Pencil className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openDeleteConfirm(cours)}
                          aria-label={`Supprimer le cours de ${nomMatiere} du ${groupe.label}`}
                          className="btn btn-ghost btn-sm btn-square rounded-lg text-base-content/60 hover:bg-error/10 hover:text-error"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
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
              {editingCours ? 'Modifier le cours' : 'Nouveau cours'}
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
              <label htmlFor="cours-matiere" className="block text-sm font-medium">
                Matière
              </label>
              <select
                id="cours-matiere"
                name="matiere_id"
                autoFocus
                required
                value={matiereId}
                onChange={(event) => setMatiereId(event.target.value)}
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
              <label htmlFor="cours-jour" className="block text-sm font-medium">
                Jour de la semaine
              </label>
              <select
                id="cours-jour"
                name="jour_semaine"
                required
                value={jourSemaine}
                onChange={(event) => setJourSemaine(event.target.value)}
                className="select select-bordered w-full bg-base-100"
              >
                {JOURS_SEMAINE.map((jour) => (
                  <option key={jour.value} value={String(jour.value)}>
                    {jour.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="cours-debut" className="block text-sm font-medium">
                  Heure de début
                </label>
                <input
                  id="cours-debut"
                  name="heure_debut"
                  type="time"
                  required
                  value={heureDebut}
                  onChange={(event) => setHeureDebut(event.target.value)}
                  className="input input-bordered w-full bg-base-100"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="cours-fin" className="block text-sm font-medium">
                  Heure de fin
                </label>
                <input
                  id="cours-fin"
                  name="heure_fin"
                  type="time"
                  required
                  value={heureFin}
                  onChange={(event) => setHeureFin(event.target.value)}
                  className="input input-bordered w-full bg-base-100"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="cours-salle" className="block text-sm font-medium">
                Salle <span className="font-normal text-base-content/55">(optionnel)</span>
              </label>
              <input
                id="cours-salle"
                name="salle"
                type="text"
                value={salle}
                onChange={(event) => setSalle(event.target.value)}
                placeholder="Ex. Salle B204"
                className="input input-bordered w-full bg-base-100"
              />
            </div>

            <div className="modal-action mt-6 gap-2">
              <button type="button" onClick={closeForm} disabled={saving} className="btn btn-ghost">
                Annuler
              </button>
              <button type="submit" disabled={saving} className="btn btn-primary">
                {saving && <span className="loading loading-spinner loading-xs" aria-hidden="true" />}
                {editingCours ? 'Enregistrer' : 'Ajouter'}
              </button>
            </div>
          </form>
        </div>
      </dialog>

      <ConfirmDialog
        open={Boolean(coursToDelete)}
        title="Supprimer ce cours ?"
        message={
          coursToDelete
            ? `Voulez-vous supprimer le cours de ${coursToDeleteMatiere || 'cette matière'} du ${getJourLabel(coursToDelete.jour_semaine)} (${formatHeure(coursToDelete.heure_debut)} - ${formatHeure(coursToDelete.heure_fin)}) ?`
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
