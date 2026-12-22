const MS_PER_DAY = 24 * 60 * 60 * 1000

/**
 * Parse une date "YYYY-MM-DD" en heure locale (sans passer par UTC).
 * Retourne null si le format ou la date calendaire est invalide.
 */
export function parseLocalDate(dateStr) {
  if (typeof dateStr !== 'string') return null
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim())
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null
  }
  return date
}

export function formatLocalDateISO(date = new Date()) {
  const year = String(date.getFullYear())
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Retourne le jour de semaine ISO (1 = Lundi ... 7 = Dimanche) en heure locale.
 */
export function getJourSemaineISO(dateOrString = new Date()) {
  const date =
    typeof dateOrString === 'string' ? parseLocalDate(dateOrString) : dateOrString
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null
  const day = date.getDay()
  return day === 0 ? 7 : day
}

export function formatDateFR(dateStr) {
  const date = parseLocalDate(dateStr)
  if (!date) return dateStr || ''
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

/**
 * Calcule le nombre de jours calendaires entre referenceDate (locale) et dateStr.
 * Passe par Date.UTC des composantes locales pour eviter tout decalage DST.
 */
export function getJoursRestants(dateStr, referenceDate = new Date()) {
  const target = parseLocalDate(dateStr)
  if (!target) return null

  const targetUtcDay = Date.UTC(target.getFullYear(), target.getMonth(), target.getDate())
  const refUtcDay = Date.UTC(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  )
  return Math.round((targetUtcDay - refUtcDay) / MS_PER_DAY)
}

export function getCountdownLabel(joursRestants) {
  if (joursRestants === null || Number.isNaN(joursRestants)) return ''
  if (joursRestants === 0) return "Aujourd'hui"
  if (joursRestants === 1) return 'Demain'
  if (joursRestants > 1) return `Dans ${joursRestants} jours`
  if (joursRestants === -1) return 'Passé depuis 1 jour'
  return `Passé depuis ${Math.abs(joursRestants)} jours`
}

function toStringIdSet(ids) {
  if (!ids) return new Set()
  if (ids instanceof Set) {
    return new Set(Array.from(ids, (id) => String(id)))
  }
  return new Set(Array.from(ids, (id) => String(id)))
}

export function isControleAlerte(
  controle,
  revisedControleIds = new Set(),
  referenceDate = new Date()
) {
  const jours = getJoursRestants(controle?.date_controle, referenceDate)
  if (jours === null || jours < 0 || jours >= 3) return false
  const revisedSet = toStringIdSet(revisedControleIds)
  return !revisedSet.has(String(controle.id))
}

/**
 * Trie les controles selon la Regle 3 de SPEC.md :
 * 1. Alertes urgentes (0 <= jours < 3 sans revision terminee)
 * 2. Autres controles a venir (jours >= 0) par date croissante
 * 3. Controles passes (jours < 0) du plus recent au plus ancien
 */
export function trierControles(
  controles,
  revisedControleIds = new Set(),
  referenceDate = new Date()
) {
  const revisedSet = toStringIdSet(revisedControleIds)

  return [...controles].sort((a, b) => {
    const joursA = getJoursRestants(a.date_controle, referenceDate)
    const joursB = getJoursRestants(b.date_controle, referenceDate)

    const validA = joursA !== null
    const validB = joursB !== null
    if (validA !== validB) return validA ? -1 : 1
    if (!validA && !validB) return (a.titre || '').localeCompare(b.titre || '', 'fr')

    const isPastA = joursA < 0
    const isPastB = joursB < 0
    if (isPastA !== isPastB) return isPastA ? 1 : -1

    if (!isPastA) {
      const alerteA = joursA < 3 && !revisedSet.has(String(a.id))
      const alerteB = joursB < 3 && !revisedSet.has(String(b.id))
      if (alerteA !== alerteB) return alerteA ? -1 : 1
      if (joursA !== joursB) return joursA - joursB
    } else if (joursA !== joursB) {
      return joursB - joursA
    }

    return (a.titre || '').localeCompare(b.titre || '', 'fr')
  })
}

export function separerControles(
  controles,
  revisedControleIds = new Set(),
  referenceDate = new Date()
) {
  const tries = trierControles(controles, revisedControleIds, referenceDate)
  const aVenir = []
  const passes = []

  for (const controle of tries) {
    const jours = getJoursRestants(controle.date_controle, referenceDate)
    if (jours !== null && jours < 0) {
      passes.push(controle)
    } else {
      aVenir.push(controle)
    }
  }

  return { aVenir, passes }
}

export function formatCoefficient(value) {
  const num = Number(value)
  if (Number.isNaN(num)) return String(value ?? '')
  return new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(num)
}
