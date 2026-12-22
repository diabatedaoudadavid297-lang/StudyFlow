import { getJourSemaineISO } from './dates.js'

export const JOURS_SEMAINE = [
  { value: 1, label: 'Lundi' },
  { value: 2, label: 'Mardi' },
  { value: 3, label: 'Mercredi' },
  { value: 4, label: 'Jeudi' },
  { value: 5, label: 'Vendredi' },
  { value: 6, label: 'Samedi' },
  { value: 7, label: 'Dimanche' },
]

export function getJourLabel(jourSemaine) {
  return JOURS_SEMAINE.find((jour) => jour.value === Number(jourSemaine))?.label || ''
}

export function formatHeure(value) {
  if (!value || typeof value !== 'string') return ''
  return value.slice(0, 5)
}

export function heureToMinutes(value) {
  const formatted = formatHeure(value)
  const parts = formatted.split(':')
  if (parts.length !== 2) return NaN
  const hours = Number(parts[0])
  const minutes = Number(parts[1])
  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return NaN
  }
  return hours * 60 + minutes
}

export function isPlageHoraireValide(heureDebut, heureFin) {
  const debut = heureToMinutes(heureDebut)
  const fin = heureToMinutes(heureFin)
  if (Number.isNaN(debut) || Number.isNaN(fin)) return false
  return fin > debut
}

/**
 * Retourne le premier cours en conflit horaire sur le meme jour ISO, ou null.
 * Regle stricte : debut_A < fin_B ET fin_A > debut_B.
 */
export function trouverConflitCours(coursExistants, candidat, excludeId = null) {
  const jourCandidat = Number(candidat.jour_semaine)
  const debutCandidat = heureToMinutes(candidat.heure_debut)
  const finCandidat = heureToMinutes(candidat.heure_fin)

  if (Number.isNaN(debutCandidat) || Number.isNaN(finCandidat)) {
    return null
  }

  for (const cours of coursExistants) {
    if (excludeId !== null && String(cours.id) === String(excludeId)) {
      continue
    }
    if (Number(cours.jour_semaine) !== jourCandidat) {
      continue
    }
    const debutExistant = heureToMinutes(cours.heure_debut)
    const finExistant = heureToMinutes(cours.heure_fin)
    if (Number.isNaN(debutExistant) || Number.isNaN(finExistant)) {
      continue
    }
    if (debutCandidat < finExistant && finCandidat > debutExistant) {
      return cours
    }
  }

  return null
}

export const COULEURS_MATIERES = [
  { label: 'Bleu Nord', value: '#5E81AC' },
  { label: 'Givre', value: '#81A1C1' },
  { label: 'Ardoise', value: '#4C566A' },
  { label: 'Glacier', value: '#88C0D0' },
  { label: 'Vert sauge', value: '#A3BE8C' },
  { label: 'Ambre doux', value: '#EBCB8B' },
  { label: 'Terre cuite', value: '#D08770' },
  { label: 'Brique sobre', value: '#BF616A' },
  { label: 'Prune douce', value: '#B48EAD' },
]

export function isValidHexColor(color) {
  return typeof color === 'string' && /^#[0-9a-fA-F]{6}$/.test(color)
}

export const PRIORITES_REVISIONS = [
  { value: 'basse', label: 'Basse', badgeClass: 'badge-ghost' },
  { value: 'moyenne', label: 'Moyenne', badgeClass: 'badge-warning' },
  { value: 'haute', label: 'Haute', badgeClass: 'badge-error' },
]

export function getPrioriteInfo(priorite) {
  return (
    PRIORITES_REVISIONS.find((item) => item.value === priorite) || PRIORITES_REVISIONS[1]
  )
}

export function getDureeMinutes(heureDebut, heureFin) {
  const debut = heureToMinutes(heureDebut)
  const fin = heureToMinutes(heureFin)
  if (Number.isNaN(debut) || Number.isNaN(fin) || fin <= debut) return 0
  return fin - debut
}

export function formatDuree(totalMinutes) {
  const minutes = Math.max(0, Math.round(Number(totalMinutes) || 0))
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest} min`
  if (rest === 0) return `${hours} h`
  return `${hours} h ${String(rest).padStart(2, '0')}`
}

/**
 * Verifie si une session de revision chevauche un cours hebdomadaire (Regle 1).
 */
export function trouverConflitRevisionAvecCours(coursExistants, revisionCandidat) {
  const jourSemaine = getJourSemaineISO(revisionCandidat.date_revision)
  if (jourSemaine === null) return null
  return trouverConflitCours(coursExistants, {
    jour_semaine: jourSemaine,
    heure_debut: revisionCandidat.heure_debut,
    heure_fin: revisionCandidat.heure_fin,
  })
}

/**
 * Retourne l'ensemble des controle_id possedant au moins une revision terminee.
 */
export function getRevisedControleIds(revisions) {
  const ids = new Set()
  if (!Array.isArray(revisions)) return ids
  for (const revision of revisions) {
    if (revision?.statut === 'termine' && revision?.controle_id != null) {
      ids.add(String(revision.controle_id))
    }
  }
  return ids
}

/**
 * Calcule la duree totale (en minutes) des revisions terminees par controle (Regle 2).
 */
export function getTempsReviseParControle(revisions) {
  const totals = new Map()
  if (!Array.isArray(revisions)) return totals
  for (const revision of revisions) {
    if (revision?.statut !== 'termine' || revision?.controle_id == null) continue
    const duree = getDureeMinutes(revision.heure_debut, revision.heure_fin)
    if (duree <= 0) continue
    const key = String(revision.controle_id)
    totals.set(key, (totals.get(key) || 0) + duree)
  }
  return totals
}
