import { fetchWithCache, getCacheKey, readCache } from '../lib/cache'
import { formatLocalDateISO } from '../lib/dates'
import { supabase } from '../lib/supabase'

const CITATIONS_KEY = getCacheKey('citations', 'global')

/**
 * Calcule un index deterministe sur 24h a partir de la date locale "YYYY-MM-DD".
 */
export function getDeterministicQuoteIndex(length, dateISO) {
  if (!Number.isInteger(length) || length <= 0) return -1
  if (typeof dateISO !== 'string' || !dateISO) return 0

  let hash = 0
  for (let i = 0; i < dateISO.length; i += 1) {
    hash = (hash * 31 + dateISO.charCodeAt(i)) >>> 0
  }
  return hash % length
}

export function choisirCitationDuJour(citations, referenceDate = new Date()) {
  if (!Array.isArray(citations) || citations.length === 0) return null
  const dateISO =
    typeof referenceDate === 'string' ? referenceDate : formatLocalDateISO(referenceDate)
  const sorted = [...citations].sort((a, b) => Number(a.id) - Number(b.id))
  const index = getDeterministicQuoteIndex(sorted.length, dateISO)
  return sorted[index] ?? null
}

export function getCachedCitations() {
  return readCache(CITATIONS_KEY)
}

export async function listCitations(options = {}) {
  return fetchWithCache(
    CITATIONS_KEY,
    async () => {
      const { data, error } = await supabase
        .from('citations')
        .select('id, texte, auteur')
        .order('id', { ascending: true })

      if (error) {
        const message = (error?.message || '').toLowerCase()
        if (message.includes('failed to fetch') || message.includes('network')) {
          throw new Error('Impossible de charger la citation du jour (problème réseau).')
        }
        throw new Error('Impossible de charger la citation du jour.')
      }
      return data || []
    },
    options
  )
}
