import { supabase } from '../lib/supabase'

function translateRevisionError(error, fallback) {
  if (error?.code === '23514') {
    return "Informations invalides (vérifiez que l'heure de fin est après l'heure de début, le statut et la priorité)."
  }
  if (error?.code === '23503') {
    return 'La matière ou le contrôle sélectionné est introuvable. Rechargez la page.'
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

const REVISION_SELECT =
  'id, etudiant_id, matiere_id, controle_id, date_revision, heure_debut, heure_fin, statut, priorite, matieres ( id, nom, couleur ), controles ( id, titre, date_controle )'

export async function listRevisions(etudiantId) {
  const { data, error } = await supabase
    .from('revisions')
    .select(REVISION_SELECT)
    .eq('etudiant_id', etudiantId)
    .order('date_revision', { ascending: true })
    .order('heure_debut', { ascending: true })

  if (error) {
    throw new Error(translateRevisionError(error, 'Impossible de charger vos révisions.'))
  }
  return data || []
}

export async function createRevision({
  etudiantId,
  matiereId,
  controleId,
  dateRevision,
  heureDebut,
  heureFin,
  statut = 'prevu',
  priorite = 'moyenne',
}) {
  const { data, error } = await supabase
    .from('revisions')
    .insert({
      etudiant_id: etudiantId,
      matiere_id: Number(matiereId),
      controle_id: controleId ? Number(controleId) : null,
      date_revision: dateRevision,
      heure_debut: heureDebut,
      heure_fin: heureFin,
      statut,
      priorite,
    })
    .select(REVISION_SELECT)
    .single()

  if (error) {
    throw new Error(translateRevisionError(error, 'Impossible de créer cette session de révision.'))
  }
  return data
}

export async function updateRevision({
  id,
  etudiantId,
  matiereId,
  controleId,
  dateRevision,
  heureDebut,
  heureFin,
  statut,
  priorite,
}) {
  const { data, error } = await supabase
    .from('revisions')
    .update({
      matiere_id: Number(matiereId),
      controle_id: controleId ? Number(controleId) : null,
      date_revision: dateRevision,
      heure_debut: heureDebut,
      heure_fin: heureFin,
      statut,
      priorite,
    })
    .eq('id', id)
    .eq('etudiant_id', etudiantId)
    .select(REVISION_SELECT)
    .single()

  if (error) {
    throw new Error(
      translateRevisionError(error, 'Impossible de modifier cette session de révision.')
    )
  }
  return data
}

export async function updateRevisionStatut({ id, etudiantId, statut }) {
  const { data, error } = await supabase
    .from('revisions')
    .update({ statut })
    .eq('id', id)
    .eq('etudiant_id', etudiantId)
    .select(REVISION_SELECT)
    .single()

  if (error) {
    throw new Error(translateRevisionError(error, 'Impossible de mettre à jour le statut.'))
  }
  return data
}

export async function deleteRevision({ id, etudiantId }) {
  const { error } = await supabase
    .from('revisions')
    .delete()
    .eq('id', id)
    .eq('etudiant_id', etudiantId)

  if (error) {
    throw new Error(
      translateRevisionError(error, 'Impossible de supprimer cette session de révision.')
    )
  }
}
