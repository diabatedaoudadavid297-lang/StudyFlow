import { fetchWithCache, getCacheKey, invalidateCache, readCache } from '../lib/cache'
import { supabase } from '../lib/supabase'

function translateEmploiError(error, fallback) {
  if (error?.code === '23514') {
    return "Les informations du cours sont invalides (vérifiez le jour et que l'heure de fin est après l'heure de début)."
  }
  if (error?.code === '23503') {
    return 'La matière sélectionnée est introuvable. Rechargez la page.'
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

const EMPLOI_SELECT =
  'id, matiere_id, jour_semaine, heure_debut, heure_fin, salle, matieres ( id, nom, couleur )'

export function getCachedEmplois(etudiantId) {
  if (!etudiantId) return null
  return readCache(getCacheKey('emplois', etudiantId))
}

export async function listEmplois(etudiantId, options = {}) {
  const key = getCacheKey('emplois', etudiantId)
  return fetchWithCache(
    key,
    async () => {
      const { data, error } = await supabase
        .from('emplois')
        .select(EMPLOI_SELECT)
        .eq('etudiant_id', etudiantId)
        .order('jour_semaine', { ascending: true })
        .order('heure_debut', { ascending: true })

      if (error) {
        throw new Error(translateEmploiError(error, "Impossible de charger l'emploi du temps."))
      }
      return data || []
    },
    options
  )
}

export async function createEmploi({
  etudiantId,
  matiereId,
  jourSemaine,
  heureDebut,
  heureFin,
  salle,
}) {
  const cleanSalle = salle ? salle.trim() : ''
  const { data, error } = await supabase
    .from('emplois')
    .insert({
      etudiant_id: etudiantId,
      matiere_id: Number(matiereId),
      jour_semaine: Number(jourSemaine),
      heure_debut: heureDebut,
      heure_fin: heureFin,
      salle: cleanSalle || null,
    })
    .select(EMPLOI_SELECT)
    .single()

  if (error) {
    throw new Error(translateEmploiError(error, "Impossible d'ajouter ce cours."))
  }
  invalidateCache(getCacheKey('emplois', etudiantId))
  return data
}

export async function updateEmploi({
  id,
  etudiantId,
  matiereId,
  jourSemaine,
  heureDebut,
  heureFin,
  salle,
}) {
  const cleanSalle = salle ? salle.trim() : ''
  const { data, error } = await supabase
    .from('emplois')
    .update({
      matiere_id: Number(matiereId),
      jour_semaine: Number(jourSemaine),
      heure_debut: heureDebut,
      heure_fin: heureFin,
      salle: cleanSalle || null,
    })
    .eq('id', id)
    .eq('etudiant_id', etudiantId)
    .select(EMPLOI_SELECT)
    .single()

  if (error) {
    throw new Error(translateEmploiError(error, 'Impossible de modifier ce cours.'))
  }
  invalidateCache(getCacheKey('emplois', etudiantId))
  return data
}

export async function deleteEmploi({ id, etudiantId }) {
  const { error } = await supabase
    .from('emplois')
    .delete()
    .eq('id', id)
    .eq('etudiant_id', etudiantId)

  if (error) {
    throw new Error(translateEmploiError(error, 'Impossible de supprimer ce cours.'))
  }
  invalidateCache(getCacheKey('emplois', etudiantId))
}
