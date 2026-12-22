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
