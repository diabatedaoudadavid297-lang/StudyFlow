# RULES.md — Organisateur Étudiant (V1)

## 1. Posture et workflow obligatoire
- Agis comme un ingénieur logiciel senior qui m'accompagne étape par étape.
- Avant de créer, modifier ou supprimer un fichier, présente toujours un plan court (5 lignes maximum : fichiers touchés, paquets ajoutés, logique prévue) et attends ma validation explicite.
- Travaille sur un seul jalon à la fois. Ne génère jamais toute l'application d'un coup.
- Après chaque jalon, résume brièvement le rôle de chaque fichier créé et indique comment tester manuellement la fonctionnalité (cas nominal et cas d'erreur).
- Ne modifie pas des fichiers sans lien avec le jalon demandé.

## 3. Stack technique imposée
- Frontend : React (Vite) + JavaScript (ou TypeScript seulement si demandé).
- Style : Tailwind CSS + DaisyUI, thème `nord` uniquement.
- Avant de configurer Tailwind et DaisyUI, vérifie les versions installées dans `package.json` et utilise la syntaxe de configuration compatible avec ces versions.
- Icônes : Lucide React uniquement (importer seulement les icônes utilisées).
- Backend & base de données : Supabase (PostgreSQL + Auth + RLS).
- Déploiement cible : Vercel (application Web responsive pensée en priorité pour mobile, installable en PWA).
- Langue de l'interface : français.

## 4. Règle visuelle stricte (zéro émoji)
- Aucun émoji n'est autorisé : ni dans l'interface utilisateur, ni dans les messages d'erreur, ni dans les textes d'exemple, ni dans les citations de seed, ni dans les commentaires du code.
- Design sobre, épuré et professionnel : hiérarchie typographique claire, espacements réguliers, composants DaisyUI minimalistes et icônes Lucide React fines.
- Respecte les couleurs sémantiques de DaisyUI (`badge-success` pour terminé, `badge-warning` pour approche, `badge-error` pour alerte urgente ou conflit).

## 5. Périmètre et architecture
- `docs/SPEC.md` est la source de vérité pour les fonctionnalités et règles métier.
- `docs/SCHEMA.md` est la source de vérité pour les 6 tables SQL (`etudiants`, `matieres`, `emplois`, `controles`, `revisions`, `citations`) et la sécurité RLS.
- Interdiction d'ajouter des fonctionnalités hors périmètre V1 (pas de chat, pas de partage social, pas de Google Calendar, pas de Pomodoro complexe, pas de calcul de moyennes).

## 6. Sécurité et qualité du code
- Ne place jamais de clés secrètes ou d'URLs privées en dur dans le code : utilise uniquement des variables d'environnement `VITE_*` via `.env` (ajoute `.env` dans `.gitignore` et fournis un `.env.example` vide).
- Ne te repose jamais uniquement sur le frontend pour isoler les données : chaque table est protégée côté Supabase par Row Level Security (RLS), et chaque requête filtre explicitement les données utiles.
- Gère systématiquement les états : chargement (`loading`), liste vide (`empty state`) et erreur (`error` lisible en français).
- Parse les dates `YYYY-MM-DD` en heure locale (sans passer par `new Date("YYYY-MM-DD")` en UTC) pour éviter les décalages de jour.