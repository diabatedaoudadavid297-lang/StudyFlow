import { fetchWithCache, getCacheKey, invalidateCache, readCache } from '../lib/cache'
import { supabase } from '../lib/supabase'

function translateControleError(error, fallback) {
  if (error?.code === '23514') {
    return 'Informations invalides (le titre ne doit pas être vide et le coefficient doit être supérieur à 0).'
  }
  if (error?.code === '23503') {
    return 'La matière sélectionnée est introuvable. Rechargez la page.'
  }
  if (error?.code === '22003') {
    return 'Le coefficient doit être compris entre 0,01 et 99,99.'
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

const CONTROLE_SELECT =
  'id, matiere_id, titre, date_controle, coefficient, matieres ( id, nom, couleur )'

export function getCachedControles(etudiantId) {
  if (!etudiantId) return null
  return readCache(getCacheKey('controles', etudiantId))
}

export async function listControles(etudiantId, options = {}) {
  const key = getCacheKey('controles', etudiantId)
  return fetchWithCache(
    key,
    async () => {
      const { data, error } = await supabase
        .from('controles')
        .select(CONTROLE_SELECT)
        .eq('etudiant_id', etudiantId)
        .order('date_controle', { ascending: true })

      if (error) {
        throw new Error(translateControleError(error, 'Impossible de charger vos contrôles.'))
      }
      return data || []
    },
    options
  )
}

export async function createControle({
  etudiantId,
  matiereId,
  titre,
  dateControle,
  coefficient,
}) {
  const { data, error } = await supabase
    .from('controles')
    .insert({
      etudiant_id: etudiantId,
      matiere_id: Number(matiereId),
      titre: titre.trim(),
      date_controle: dateControle,
      coefficient: Number(coefficient),
    })
    .select(CONTROLE_SELECT)
    .single()

  if (error) {
    throw new Error(translateControleError(error, 'Impossible de créer ce contrôle.'))
  }
  invalidateCache(getCacheKey('controles', etudiantId))
  return data
}

export async function updateControle({
  id,
  etudiantId,
  matiereId,
  titre,
  dateControle,
  coefficient,
}) {
  const { data, error } = await supabase
    .from('controles')
    .update({
      matiere_id: Number(matiereId),
      titre: titre.trim(),
      date_controle: dateControle,
      coefficient: Number(coefficient),
    })
    .eq('id', id)
    .eq('etudiant_id', etudiantId)
    .select(CONTROLE_SELECT)
    .single()

  if (error) {
    throw new Error(translateControleError(error, 'Impossible de modifier ce contrôle.'))
  }
  invalidateCache([getCacheKey('controles', etudiantId), getCacheKey('revisions', etudiantId)])
  return data
}

export async function deleteControle({ id, etudiantId }) {
  const { error } = await supabase
    .from('controles')
    .delete()
    .eq('id', id)
    .eq('etudiant_id', etudiantId)

  if (error) {
    throw new Error(translateControleError(error, 'Impossible de supprimer ce contrôle.'))
  }
  invalidateCache([getCacheKey('controles', etudiantId), getCacheKey('revisions', etudiantId)])
}
