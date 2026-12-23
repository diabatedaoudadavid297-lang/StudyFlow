import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import ConfirmDialog from '../components/ConfirmDialog'
import { useAuth } from '../context/AuthContext'
import {
  formatCoefficient,
  formatDateFR,
  formatLocalDateISO,
  getCountdownLabel,
  getJoursRestants,
  isControleAlerte,
  parseLocalDate,
  separerControles,
} from '../lib/dates'
import {
  formatDuree,
  getRevisedControleIds,
  getTempsReviseParControle,
} from '../lib/horaires'
import {
  createControle,
  deleteControle,
  getCachedControles,
  listControles,
  updateControle,
} from '../services/controlesService'
import { getCachedMatieres, listMatieres } from '../services/matieresService'
import { getCachedRevisions, listRevisions } from '../services/revisionsService'

function getBadgeClasses(controle, revisedIds, referenceDate) {
  const jours = getJoursRestants(controle.date_controle, referenceDate)
  if (jours === null) return 'badge-ghost'
  if (jours < 0) return 'badge-ghost opacity-75'
  if (isControleAlerte(controle, revisedIds, referenceDate)) return 'badge-error'
  if (jours <= 7) return 'badge-warning badge-soft'
  return 'badge-ghost'
}

export default function ControlesPage() {
  const { user } = useAuth()
  const formDialogRef = useRef(null)
  const formTitleId = useId()
  const pastSectionId = useId()

  const initialMatieres = getCachedMatieres(user?.id)
  const initialControles = getCachedControles(user?.id)
  const initialRevisions = getCachedRevisions(user?.id)
  const hasInitialCache =
    initialMatieres !== null && initialControles !== null && initialRevisions !== null

  const [matieres, setMatieres] = useState(() => initialMatieres || [])
  const [controles, setControles] = useState(() => initialControles || [])
  const [revisions, setRevisions] = useState(() => initialRevisions || [])
  const [loading, setLoading] = useState(() => !hasInitialCache)
  const [loadError, setLoadError] = useState('')
  const [showPast, setShowPast] = useState(false)

  const [formOpen, setFormOpen] = useState(false)
  const [editingControle, setEditingControle] = useState(null)
  const [matiereId, setMatiereId] = useState('')
  const [titre, setTitre] = useState('')
  const [dateControle, setDateControle] = useState(() => formatLocalDateISO())
  const [coefficient, setCoefficient] = useState('1')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const [controleToDelete, setControleToDelete] = useState(null)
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
        const [matieresData, controlesData, revisionsData] = await Promise.all([
          listMatieres(user.id),
          listControles(user.id),
          listRevisions(user.id),
        ])
        setMatieres(matieresData)
        setControles(controlesData)
        setRevisions(revisionsData)
      } catch (error) {
        if (!background) {
          setLoadError(error.message || 'Impossible de charger vos contrôles.')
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
    const cachedControles = getCachedControles(user?.id)
    const cachedRevisions = getCachedRevisions(user?.id)
    if (cachedMatieres !== null && cachedControles !== null && cachedRevisions !== null) {
      setMatieres(cachedMatieres)
      setControles(cachedControles)
      setRevisions(cachedRevisions)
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

  const revisedControleIds = useMemo(() => getRevisedControleIds(revisions), [revisions])
  const tempsReviseParControle = useMemo(() => getTempsReviseParControle(revisions), [revisions])

  const referenceDate = useMemo(() => new Date(), [controles, revisions])

  const { aVenir, passes } = useMemo(
    () => separerControles(controles, revisedControleIds, referenceDate),
    [controles, revisedControleIds, referenceDate]
  )

  function getMatiereInfo(controle) {
    return controle.matieres || matieresById.get(String(controle.matiere_id)) || null
  }

  function openCreateForm() {
    setEditingControle(null)
    setMatiereId(matieres[0] ? String(matieres[0].id) : '')
    setTitre('')
    setDateControle(formatLocalDateISO())
    setCoefficient('1')
    setFormError('')
    setFormOpen(true)
  }

  function openEditForm(controle) {
    setEditingControle(controle)
    setMatiereId(String(controle.matiere_id))
    setTitre(controle.titre)
    setDateControle(controle.date_controle)
    setCoefficient(String(controle.coefficient))
    setFormError('')
    setFormOpen(true)
  }

  function closeForm() {
    if (saving) return
    setFormOpen(false)
    setEditingControle(null)
    setFormError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')

    const cleanTitre = titre.trim()
    const coefNum = Number(coefficient)

    if (!matiereId) {
      setFormError('Veuillez sélectionner une matière.')
      return
    }
    if (!cleanTitre) {
      setFormError('Veuillez renseigner le titre du contrôle.')
      return
    }
    if (!parseLocalDate(dateControle)) {
      setFormError('Veuillez renseigner une date valide.')
      return
    }
    if (Number.isNaN(coefNum) || coefNum <= 0 || coefNum > 99.99) {
      setFormError('Le coefficient doit être un nombre supérieur à 0 (maximum 99,99).')
      return
    }

    setSaving(true)
    try {
      if (editingControle) {
        const updated = await updateControle({
          id: editingControle.id,
          etudiantId: user.id,
          matiereId,
          titre: cleanTitre,
          dateControle,
          coefficient: coefNum,
        })
        setControles((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
      } else {
        const created = await createControle({
          etudiantId: user.id,
          matiereId,
          titre: cleanTitre,
          dateControle,
          coefficient: coefNum,
        })
        setControles((prev) => [...prev, created])
      }
      setFormOpen(false)
      setEditingControle(null)
    } catch (error) {
      setFormError(error.message || 'Impossible de sauvegarder ce contrôle.')
    } finally {
      setSaving(false)
    }
  }

  function openDeleteConfirm(controle) {
    setDeleteError('')
    setControleToDelete(controle)
  }

  function closeDeleteConfirm() {
    if (deleting) return
    setControleToDelete(null)
    setDeleteError('')
  }

  async function handleConfirmDelete() {
    if (!controleToDelete) return
    setDeleting(true)
    setDeleteError('')
    try {
      await deleteControle({ id: controleToDelete.id, etudiantId: user.id })
      setControles((prev) => prev.filter((item) => item.id !== controleToDelete.id))
      setControleToDelete(null)
    } catch (error) {
      setDeleteError(error.message || 'Impossible de supprimer ce contrôle.')
    } finally {
      setDeleting(false)
    }
  }

  function renderControleItem(controle, isPast = false) {
    const matiereInfo = getMatiereInfo(controle)
    const nomMatiere = matiereInfo?.nom || 'Matière'
    const couleurMatiere = matiereInfo?.couleur || '#4F46E5'
    const jours = getJoursRestants(controle.date_controle, referenceDate)
    const countdown = getCountdownLabel(jours)
    const alerte = !isPast && isControleAlerte(controle, revisedControleIds, referenceDate)
    const badgeClass = getBadgeClasses(controle, revisedControleIds, referenceDate)
    const minutesRevisees = tempsReviseParControle.get(String(controle.id)) || 0

    return (
      <li
        key={controle.id}
        className={[
          'surface-card surface-card-hover p-4',
          alerte ? 'border-l-4 border-l-error border-error/40' : '',
          isPast ? 'opacity-75' : '',
        ].join(' ')}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-3.5 sm:items-center">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-base-content/10"
              style={{ backgroundColor: `${couleurMatiere}1a`, color: couleurMatiere }}
              aria-hidden="true"
            >
              <ClipboardCheck className="h-5 w-5" strokeWidth={1.75} />
            </span>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate text-sm font-semibold text-base-content sm:text-base">
                  {controle.titre}
                </p>
                <span className={`badge badge-sm gap-1 font-semibold ${badgeClass}`}>
                  {alerte && (
                    <AlertTriangle className="h-3 w-3 shrink-0" strokeWidth={2} aria-hidden="true" />
                  )}
                  {countdown}
                </span>
                {minutesRevisees > 0 && (
                  <span className="badge badge-success badge-soft badge-sm gap-1 font-semibold">
                    <CheckCircle2 className="h-3 w-3 shrink-0" strokeWidth={2} aria-hidden="true" />
                    Révisé : {formatDuree(minutesRevisees)}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-base-content/65">
                <span className="font-medium text-base-content/85">{nomMatiere}</span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  {formatDateFR(controle.date_controle)}
                </span>
                <span className="rounded-md bg-base-200 px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-base-content/75">
                  Coeff. {formatCoefficient(controle.coefficient)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-1">
            <button
              type="button"
              onClick={() => openEditForm(controle)}
              aria-label={`Modifier le contrôle ${controle.titre}`}
              className="btn btn-ghost btn-sm btn-square rounded-lg text-base-content/60 hover:bg-base-200 hover:text-base-content"
            >
              <Pencil className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => openDeleteConfirm(controle)}
              aria-label={`Supprimer le contrôle ${controle.titre}`}
              className="btn btn-ghost btn-sm btn-square rounded-lg text-base-content/60 hover:bg-error/10 hover:text-error"
            >
              <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </div>
      </li>
    )
  }

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-base-content sm:text-3xl">
            Contrôles
          </h1>
          <p className="text-sm text-base-content/65">
            Suivez vos examens à venir, leur temps révisé et les échéances prioritaires.
          </p>
        </div>

        {!loading && matieres.length > 0 && (
          <button type="button" onClick={openCreateForm} className="btn btn-primary">
            <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            <span>Ajouter un contrôle</span>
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
          <span>Chargement des contrôles...</span>
        </div>
      ) : matieres.length === 0 && !loadError ? (
        <div className="surface-card">
          <div className="flex flex-col items-center px-6 py-14 text-center sm:py-16">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <BookOpen className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <p className="text-base font-bold text-base-content">Créez d'abord une matière</p>
            <p className="mt-1 max-w-md text-sm leading-relaxed text-base-content/65">
              Vous devez enregistrer au moins une matière avant de pouvoir planifier un contrôle.
            </p>
            <Link to="/matieres" className="btn btn-primary btn-sm mt-5">
              <span>Aller aux matières</span>
            </Link>
          </div>
        </div>
      ) : controles.length === 0 && !loadError ? (
        <div className="surface-card">
          <div className="flex flex-col items-center px-6 py-14 text-center sm:py-16">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <ClipboardCheck className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <p className="text-base font-bold text-base-content">Aucun contrôle planifié</p>
            <p className="mt-1 max-w-md text-sm leading-relaxed text-base-content/65">
              Ajoutez vos examens à venir pour suivre leur compte à rebours et leur priorité.
            </p>
            <button type="button" onClick={openCreateForm} className="btn btn-primary btn-sm mt-5">
              <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Ajouter un contrôle</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {aVenir.length > 0 ? (
            <ul className="space-y-3">{aVenir.map((controle) => renderControleItem(controle))}</ul>
          ) : (
            <div className="surface-card px-6 py-10 text-center">
              <p className="text-sm text-base-content/65">Aucun contrôle à venir pour le moment.</p>
            </div>
          )}

          {passes.length > 0 && (
            <div className="space-y-3 border-t border-base-300/80 pt-5">
              <button
                type="button"
                aria-expanded={showPast}
                aria-controls={pastSectionId}
                onClick={() => setShowPast((prev) => !prev)}
                className="btn btn-ghost btn-sm gap-2 rounded-lg px-2.5 text-base-content/70 hover:bg-base-300/40 hover:text-base-content"
              >
                {showPast ? (
                  <ChevronUp className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                )}
                <span>Contrôles passés</span>
                <span className="badge badge-ghost badge-xs font-mono tabular-nums">
                  {passes.length}
                </span>
              </button>

              {showPast && (
                <ul id={pastSectionId} className="space-y-3">
                  {passes.map((controle) => renderControleItem(controle, true))}
                </ul>
              )}
            </div>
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
              {editingControle ? 'Modifier le contrôle' : 'Nouveau contrôle'}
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
              <label htmlFor="controle-matiere" className="block text-sm font-medium">
                Matière
              </label>
              <select
                id="controle-matiere"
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
              <label htmlFor="controle-titre" className="block text-sm font-medium">
                Titre
              </label>
              <input
                id="controle-titre"
                name="titre"
                type="text"
                required
                value={titre}
                onChange={(event) => setTitre(event.target.value)}
                placeholder="Ex. Partiel d'algèbre"
                className="input input-bordered w-full bg-base-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="controle-date" className="block text-sm font-medium">
                  Date
                </label>
                <input
                  id="controle-date"
                  name="date_controle"
                  type="date"
                  required
                  value={dateControle}
                  onChange={(event) => setDateControle(event.target.value)}
                  className="input input-bordered w-full bg-base-100"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="controle-coefficient" className="block text-sm font-medium">
                  Coefficient
                </label>
                <input
                  id="controle-coefficient"
                  name="coefficient"
                  type="number"
                  step="0.01"
                  min="0.01"
                  max="99.99"
                  required
                  value={coefficient}
                  onChange={(event) => setCoefficient(event.target.value)}
                  className="input input-bordered w-full bg-base-100"
                />
              </div>
            </div>

            <div className="modal-action mt-6 gap-2">
              <button type="button" onClick={closeForm} disabled={saving} className="btn btn-ghost">
                Annuler
              </button>
              <button type="submit" disabled={saving} className="btn btn-primary">
                {saving && <span className="loading loading-spinner loading-xs" aria-hidden="true" />}
                {editingControle ? 'Enregistrer' : 'Ajouter'}
              </button>
            </div>
          </form>
        </div>
      </dialog>

      <ConfirmDialog
        open={Boolean(controleToDelete)}
        title="Supprimer ce contrôle ?"
        message={
          controleToDelete
            ? `Voulez-vous supprimer le contrôle "${controleToDelete.titre}" ? Les sessions de révision associées seront conservées (leur référence de contrôle sera remise à vide).`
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
