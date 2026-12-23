import { fetchWithCache, getCacheKey, invalidateCache, readCache } from '../lib/cache'
import { supabase } from '../lib/supabase'

function translateMatiereError(error, fallback) {
  if (error?.code === '23505') {
    return 'Une matière portant ce nom existe déjà dans votre liste.'
  }
  if (error?.code === '23514') {
    return 'Le nom de la matière ne peut pas être vide.'
  }
  if (error?.code === '42501') {
    return "Vous n'avez pas l'autorisation d'effectuer cette action."
  }
  const message = (error?.message || '').toLowerCase()
  if (message.includes('failed to fetch') || message.includes('network')) {
    return 'Impossible de contacter le serveur. Vérifiez votre connexion internet.'
  }
  return fallback
}

const MATIERE_SELECT = 'id, nom, couleur'

export function getCachedMatieres(etudiantId) {
  if (!etudiantId) return null
  return readCache(getCacheKey('matieres', etudiantId))
}

export async function listMatieres(etudiantId, options = {}) {
  const key = getCacheKey('matieres', etudiantId)
  return fetchWithCache(
    key,
    async () => {
      const { data, error } = await supabase
        .from('matieres')
        .select(MATIERE_SELECT)
        .eq('etudiant_id', etudiantId)
        .order('nom', { ascending: true })

      if (error) {
        throw new Error(translateMatiereError(error, 'Impossible de charger vos matières.'))
      }
      return data || []
    },
    options
  )
}

export async function createMatiere({ etudiantId, nom, couleur }) {
  const cleanNom = nom.trim()
  const { data, error } = await supabase
    .from('matieres')
    .insert({
      etudiant_id: etudiantId,
      nom: cleanNom,
      couleur,
    })
    .select(MATIERE_SELECT)
    .single()

  if (error) {
    throw new Error(translateMatiereError(error, 'Impossible de créer la matière.'))
  }
  invalidateCache(getCacheKey('matieres', etudiantId))
  return data
}

export async function updateMatiere({ id, etudiantId, nom, couleur }) {
  const cleanNom = nom.trim()
  const { data, error } = await supabase
    .from('matieres')
    .update({
      nom: cleanNom,
      couleur,
    })
    .eq('id', id)
    .eq('etudiant_id', etudiantId)
    .select(MATIERE_SELECT)
    .single()

  if (error) {
    throw new Error(translateMatiereError(error, 'Impossible de modifier la matière.'))
  }
  invalidateCache([
    getCacheKey('matieres', etudiantId),
    getCacheKey('emplois', etudiantId),
    getCacheKey('controles', etudiantId),
    getCacheKey('revisions', etudiantId),
  ])
  return data
}

export async function deleteMatiere({ id, etudiantId }) {
  const { error } = await supabase
    .from('matieres')
    .delete()
    .eq('id', id)
    .eq('etudiant_id', etudiantId)

  if (error) {
    throw new Error(translateMatiereError(error, 'Impossible de supprimer la matière.'))
  }
  invalidateCache([
    getCacheKey('matieres', etudiantId),
    getCacheKey('emplois', etudiantId),
    getCacheKey('controles', etudiantId),
    getCacheKey('revisions', etudiantId),
  ])
}
