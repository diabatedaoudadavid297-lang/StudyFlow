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

export async function listMatieres(etudiantId) {
  const { data, error } = await supabase
    .from('matieres')
    .select('id, etudiant_id, nom, couleur')
    .eq('etudiant_id', etudiantId)
    .order('nom', { ascending: true })

  if (error) {
    throw new Error(translateMatiereError(error, 'Impossible de charger vos matières.'))
  }
  return data || []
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
    .select('id, etudiant_id, nom, couleur')
    .single()

  if (error) {
    throw new Error(translateMatiereError(error, 'Impossible de créer la matière.'))
  }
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
    .select('id, etudiant_id, nom, couleur')
    .single()

  if (error) {
    throw new Error(translateMatiereError(error, 'Impossible de modifier la matière.'))
  }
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
}
