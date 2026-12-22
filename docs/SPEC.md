# SPEC.md — Organisateur Étudiant (V1)

## 1. Utilisateur cible et problème
- Cible : étudiant débordé qui gère ses cours, ses révisions et ses examens sur téléphone et ordinateur.
- Problème : centraliser un emploi du temps fixe, anticiper les contrôles à venir et planifier des révisions sans chevauchement ni surcharge mentale.

## 2. Fonctionnalités du MVP (V1)
1. **Authentification** : inscription (nom, email, mot de passe), connexion, déconnexion, protection des pages privées.
2. **Matières** : créer, modifier, supprimer des matières (nom unique par étudiant, couleur hexadécimale).
3. **Emploi du temps** : gérer les cours hebdomadaires récurrents (matière, jour de semaine ISO 1=Lundi à 7=Dimanche, heure de début, heure de fin, salle optionnelle).
4. **Contrôles** : gérer les examens à venir (matière, titre, date, coefficient) avec compte à rebours automatique en jours.
5. **Révisions** : planifier des sessions (matière, contrôle associé optionnel, date précise, heure de début, heure de fin, priorité `basse` / `moyenne` / `haute`, statut `prevu` / `termine`).
6. **Citation du jour** : afficher une citation motivante sur le tableau de bord dès l'ouverture.
7. **Tableau de bord et PWA** : vue synthétique du jour (cours du jour, prochains contrôles urgents, révisions prévues, citation), manifeste PWA installable sur mobile avec mise en cache des ressources statiques (et gestion propre si hors ligne).

## 3. Règles métier strictes

### Règle 1 : Détection de conflit horaire
Lors de la création ou modification d'une session de révision :
- Filtrer uniquement les cours de l'étudiant connecté (`etudiant_id`).
- Extraire le jour de semaine ISO (`1 = Lundi`, ..., `7 = Dimanche`) à partir de `date_revision` en heure locale (en convertissant `0` pour dimanche en `7`).
- Comparer uniquement avec les cours de `emplois` ayant ce même `jour_semaine`.
- Il y a conflit dès que :
  `debut_revision < fin_cours ET fin_revision > debut_cours`
- Si un conflit est détecté : bloquer l'enregistrement et afficher un message clair précisant la matière et l'horaire du cours en conflit.
- Une session qui commence exactement à la fin d'un cours (ex. cours 08:00-10:00, révision 10:00-12:00) est autorisée.
- Vérifier aussi côté application qu'un cours ajouté dans `emplois` ne chevauche pas un autre cours du même étudiant le même jour (et signaler le conflit).

### Règle 2 : Suivi de préparation par contrôle
- Chaque session de révision au statut `termine` associée à un `controle_id` additionne sa durée (`heure_fin - heure_debut`) au temps total révisé de ce contrôle.
- Le passage d'une session entre `prevu` et `termine` met immédiatement à jour ce total.

### Règle 3 : Priorité automatique des contrôles
- Un contrôle dont la date est dans moins de 3 jours (0, 1 ou 2 jours restants) et qui ne possède aucune session de révision au statut `termine` remonte automatiquement en tête de liste avec un badge d'alerte (`badge-error`).
- Les contrôles passés sont distingués visuellement ou placés dans une section repliée / en bas de liste.

### Règle 4 : Citation stable sur 24 heures
- La citation du jour reste identique pendant toute la journée calendaire locale (`YYYY-MM-DD`), même après rafraîchissement de la page.
- Implémentation recommandée : choisir de manière déterministe via un index calculé sur la date du jour (ou stocker `{ date, citationId }` dans `localStorage` et renouveler uniquement quand la date change).

## 4. Cas limites à gérer
- `heure_fin <= heure_debut` : refuser le formulaire avec un message clair.
- Suppression d'une matière : avertir l'utilisateur avant suppression (cascade vers ses cours, contrôles et révisions associés).
- Suppression d'un contrôle : conserver les révisions associées (`controle_id` passe à `null`).
- Nouvel utilisateur sans aucune matière : afficher un état vide guidant d'abord vers la création d'une matière avant d'ouvrir un formulaire d'emploi du temps, de contrôle ou de révision.
- Aucun contrôle ou aucune citation disponible : ne pas faire planter l'interface.

## 5. Hors périmètre V1
- Partage d'emploi du temps entre étudiants, messagerie ou fonctions sociales.
- Synchronisation Google Calendar ou import/export externe complexe.
- Notifications push système en arrière-plan.
- Minuteur Pomodoro intégré.
- Calcul de moyennes et bulletins de notes.

## 6. Jalons de livraison
1. **Jalon 1 — Socle & Design** : Vite + Tailwind + DaisyUI (`nord`) + Lucide React + coque de navigation responsive (sans Supabase).
2. **Jalon 2 — Base & Auth** : configuration Supabase, exécution de `docs/SCHEMA.md`, pages Inscription / Connexion, routes protégées.
3. **Jalon 3 — Matières & Emploi du temps** : CRUD complet des matières et de l'emploi du temps hebdomadaire avec détection de chevauchement entre cours.
4. **Jalon 4 — Contrôles** : CRUD des contrôles, compte à rebours, règle d'alerte (< 3 jours sans révision terminée).
5. **Jalon 5 — Révisions & Conflits** : CRUD des révisions reliées aux contrôles, blocage sur conflit horaire, calcul du temps total révisé par contrôle.
6. **Jalon 6 — Dashboard, Citation, PWA & Déploiement** : tableau de bord complet, citation stable 24h, manifeste/service worker PWA, déploiement sur Vercel et `README.md`.