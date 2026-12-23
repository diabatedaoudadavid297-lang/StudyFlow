import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { AlertCircle, BookOpen, Pencil, Plus, Trash2, X } from 'lucide-react'
import ConfirmDialog from '../components/ConfirmDialog'
import { useAuth } from '../context/AuthContext'
import { COULEURS_MATIERES, isValidHexColor } from '../lib/horaires'
import {
  createMatiere,
  deleteMatiere,
  getCachedMatieres,
  listMatieres,
  updateMatiere,
} from '../services/matieresService'

const DEFAULT_COLOR = '#5E81AC'

export default function MatieresPage() {
  const { user } = useAuth()
  const formDialogRef = useRef(null)
  const formTitleId = useId()

  const initialMatieres = getCachedMatieres(user?.id)
  const [matieres, setMatieres] = useState(() => initialMatieres || [])
  const [loading, setLoading] = useState(() => initialMatieres === null)
  const [loadError, setLoadError] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editingMatiere, setEditingMatiere] = useState(null)
  const [nom, setNom] = useState('')
  const [couleur, setCouleur] = useState(DEFAULT_COLOR)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const [matiereToDelete, setMatiereToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const fetchMatieres = useCallback(
    async ({ background = false } = {}) => {
      if (!user?.id) return
      if (!background) {
        setLoading(true)
      }
      setLoadError('')
      try {
        const data = await listMatieres(user.id)
        setMatieres(data)
      } catch (error) {
        if (!background) {
          setLoadError(error.message || 'Impossible de charger vos matières.')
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
    const cached = getCachedMatieres(user?.id)
    if (cached !== null) {
      setMatieres(cached)
      setLoading(false)
      fetchMatieres({ background: true })
    } else {
      fetchMatieres({ background: false })
    }
  }, [fetchMatieres, user?.id])

  useEffect(() => {
    const dialog = formDialogRef.current
    if (!dialog) return
    if (formOpen && !dialog.open) {
      dialog.showModal()
    } else if (!formOpen && dialog.open) {
      dialog.close()
    }
  }, [formOpen])

  function openCreateForm() {
    setEditingMatiere(null)
    setNom('')
    setCouleur(DEFAULT_COLOR)
    setFormError('')
    setFormOpen(true)
  }

  function openEditForm(matiere) {
    setEditingMatiere(matiere)
    setNom(matiere.nom)
    setCouleur(isValidHexColor(matiere.couleur) ? matiere.couleur : DEFAULT_COLOR)
    setFormError('')
    setFormOpen(true)
  }

  function closeForm() {
    if (saving) return
    setFormOpen(false)
    setEditingMatiere(null)
    setFormError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')

    const cleanNom = nom.trim()
    if (!cleanNom) {
      setFormError('Veuillez renseigner le nom de la matière.')
      return
    }
    if (!isValidHexColor(couleur)) {
      setFormError('Veuillez sélectionner une couleur hexadécimale valide (ex. #5E81AC).')
      return
    }

    setSaving(true)
    try {
      if (editingMatiere) {
        const updated = await updateMatiere({
          id: editingMatiere.id,
          etudiantId: user.id,
          nom: cleanNom,
          couleur,
        })
        setMatieres((prev) =>
          prev
            .map((item) => (item.id === updated.id ? updated : item))
            .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))
        )
      } else {
        const created = await createMatiere({
          etudiantId: user.id,
          nom: cleanNom,
          couleur,
        })
        setMatieres((prev) => [...prev, created].sort((a, b) => a.nom.localeCompare(b.nom, 'fr')))
      }
      setFormOpen(false)
      setEditingMatiere(null)
    } catch (error) {
      setFormError(error.message || 'Impossible de sauvegarder la matière.')
    } finally {
      setSaving(false)
    }
  }

  function openDeleteConfirm(matiere) {
    setDeleteError('')
    setMatiereToDelete(matiere)
  }

  function closeDeleteConfirm() {
    if (deleting) return
    setMatiereToDelete(null)
    setDeleteError('')
  }

  async function handleConfirmDelete() {
    if (!matiereToDelete) return
    setDeleting(true)
    setDeleteError('')
    try {
      await deleteMatiere({ id: matiereToDelete.id, etudiantId: user.id })
      setMatieres((prev) => prev.filter((item) => item.id !== matiereToDelete.id))
      setMatiereToDelete(null)
    } catch (error) {
      setDeleteError(error.message || 'Impossible de supprimer la matière.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-base-content sm:text-3xl">
            Matières
          </h1>
          <p className="text-sm text-base-content/65">
            Organisez vos matières et attribuez-leur une couleur pour repérer rapidement vos cours.
          </p>
        </div>

        <button type="button" onClick={openCreateForm} className="btn btn-primary">
          <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          <span>Ajouter une matière</span>
        </button>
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
          <button type="button" onClick={fetchMatieres} className="btn btn-ghost btn-sm">
            Réessayer
          </button>
        </div>
      )}

      {loading ? (
        <div className="surface-card flex flex-row items-center justify-center gap-3 py-16 text-sm text-base-content/65">
          <span className="loading loading-spinner loading-md text-primary" aria-hidden="true" />
          <span>Chargement des matières...</span>
        </div>
      ) : matieres.length === 0 && !loadError ? (
        <div className="surface-card">
          <div className="flex flex-col items-center px-6 py-14 text-center sm:py-16">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <BookOpen className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <p className="text-base font-bold text-base-content">Aucune matière enregistrée</p>
            <p className="mt-1 max-w-md text-sm leading-relaxed text-base-content/65">
              Créez votre première matière pour pouvoir construire votre emploi du temps.
            </p>
            <button type="button" onClick={openCreateForm} className="btn btn-primary btn-sm mt-5">
              <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Créer une matière</span>
            </button>
          </div>
        </div>
      ) : (
        matieres.length > 0 && (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {matieres.map((matiere) => (
              <li key={matiere.id} className="surface-card surface-card-hover overflow-hidden">
                <div className="flex items-center justify-between gap-3 p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-base-content/10"
                      style={{ backgroundColor: `${matiere.couleur}1a`, color: matiere.couleur }}
                      aria-hidden="true"
                    >
                      <BookOpen className="h-5 w-5" strokeWidth={1.75} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-base-content">
                        {matiere.nom}
                      </p>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: matiere.couleur }}
                          aria-hidden="true"
                        />
                        <p className="font-mono text-[11px] uppercase text-base-content/55">
                          {matiere.couleur}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditForm(matiere)}
                      aria-label={`Modifier ${matiere.nom}`}
                      className="btn btn-ghost btn-sm btn-square rounded-lg text-base-content/60 hover:bg-base-200 hover:text-base-content"
                    >
                      <Pencil className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openDeleteConfirm(matiere)}
                      aria-label={`Supprimer ${matiere.nom}`}
                      className="btn btn-ghost btn-sm btn-square rounded-lg text-base-content/60 hover:bg-error/10 hover:text-error"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )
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
              {editingMatiere ? 'Modifier la matière' : 'Nouvelle matière'}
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

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <label htmlFor="matiere-nom" className="block text-sm font-medium">
                Nom de la matière
              </label>
              <input
                id="matiere-nom"
                name="nom"
                type="text"
                autoFocus
                required
                value={nom}
                onChange={(event) => setNom(event.target.value)}
                placeholder="Ex. Mathématiques"
                className="input input-bordered w-full bg-base-100"
              />
            </div>

            <div className="space-y-3">
              <span className="block text-sm font-medium">Couleur</span>
              <div className="flex flex-wrap gap-2.5">
                {COULEURS_MATIERES.map((swatch) => {
                  const selected = couleur.toLowerCase() === swatch.value.toLowerCase()
                  return (
                    <button
                      key={swatch.value}
                      type="button"
                      onClick={() => setCouleur(swatch.value)}
                      aria-label={swatch.label}
                      aria-pressed={selected}
                      title={swatch.label}
                      className={[
                        'h-8 w-8 rounded-full border transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                        selected
                          ? 'scale-110 border-base-content ring-2 ring-primary/30'
                          : 'border-base-content/15 hover:scale-105',
                      ].join(' ')}
                      style={{ backgroundColor: swatch.value }}
                    />
                  )
                })}
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-base-300 bg-base-200/60 px-3 py-2">
                <label htmlFor="matiere-couleur" className="text-xs font-medium text-base-content/70">
                  Couleur personnalisée
                </label>
                <input
                  id="matiere-couleur"
                  name="couleur"
                  type="color"
                  value={isValidHexColor(couleur) ? couleur : DEFAULT_COLOR}
                  onChange={(event) => setCouleur(event.target.value.toUpperCase())}
                  className="ml-auto h-8 w-12 cursor-pointer rounded-lg border border-base-300 bg-base-100 p-0.5"
                />
                <span className="font-mono text-xs uppercase text-base-content/70">{couleur}</span>
              </div>
            </div>

            <div className="modal-action mt-6 gap-2">
              <button type="button" onClick={closeForm} disabled={saving} className="btn btn-ghost">
                Annuler
              </button>
              <button type="submit" disabled={saving} className="btn btn-primary">
                {saving && <span className="loading loading-spinner loading-xs" aria-hidden="true" />}
                {editingMatiere ? 'Enregistrer' : 'Créer'}
              </button>
            </div>
          </form>
        </div>
      </dialog>

      <ConfirmDialog
        open={Boolean(matiereToDelete)}
        title="Supprimer cette matière ?"
        message={
          matiereToDelete
            ? `La suppression de "${matiereToDelete.nom}" supprimera également tous les cours, contrôles et révisions associés. Cette action est irréversible.`
            : ''
        }
        confirmLabel="Supprimer définitivement"
        loading={deleting}
        errorMessage={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={closeDeleteConfirm}
      />
    </section>
  )
}
