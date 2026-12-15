# Chantiers SBE

Application de gestion de chantier (version ordinateur et téléphone) : demandes, visites et rapports de visite, documents et réserves, planning et plan de charge des techniciens, agenda, tâches et commandes.

Site statique (HTML, CSS, JavaScript) : aucune installation, aucun serveur.

## Ouvrir l'application
- En ligne (GitHub Pages) : `https://mircedric13105-del.github.io/Chantiers-sbe/`
- Affichage ordinateur forcé : ajouter `#version-ordinateur` à l'adresse
- Affichage téléphone forcé : ajouter `#version-telephone` à l'adresse

## Données
- `js/config.js` vide : version hors ligne, données gardées dans le navigateur de l'appareil.
- `js/config.js` rempli (Supabase) : connexion par e-mail et mot de passe, données partagées entre PC et téléphones.

## Mise en place de Supabase (une seule fois)
1. Créer un projet sur supabase.com (région Paris).
2. SQL Editor → coller `supabase-installation.sql` → Run.
3. Authentication → Users → Add user : créer les comptes (conducteur, techniciens).
4. Authentication → Sign In / Providers → désactiver « Allow new users to sign up ».
5. Renseigner `url` et `key` (clé anon public) dans `js/config.js`.

## Fichiers
| Fichier | Rôle |
|---|---|
| `index.html` | Page d'entrée et écran de connexion |
| `css/style.css` | Mise en forme |
| `js/app.js` | Fonctionnement de l'application |
| `js/en-ligne.js` | Liaison avec Supabase (connexion, données, photos) |
| `js/config.js` | Adresse et clé publique Supabase |
| `lib/` | pdf.js (Mozilla, Apache 2.0) et supabase-js (MIT) |
| `supabase-installation.sql` | Création de la base et des droits d'accès |
