# SGES Frontend

Frontend HTML5, CSS3, JavaScript vanilla et Bootstrap restreint. Il ne contient aucune logique PHP ni connexion directe PostgreSQL.

## Configuration

Servir ce dossier en HTTPS. Configurer `SGES_PATIENT_PORTAL_URL` avec l'URL publique de base du portail PHP historique (sans slash final) et `SGES_API_URL` avec l'URL de l'API si les ecrans API sont utilises, avant le chargement de `assets-config.js`. En local, les URLs sont detectees automatiquement si le site est servi sous un chemin contenant `/frontend/`.

Les URL publiques du portail utilisent `/frontend/...`; `/frontend/public/` reste uniquement le dossier physique du front controller et redirige les anciens liens vers l'URL propre. Le `.htaccess` de ce dossier route les pages MVC et sert les assets PHP sous `/frontend/assets/...`.

`index.html` transmet l'affichage au portail PHP historique afin de conserver l'accueil original, ses images, son diaporama et sa modale de connexion. Il ajoute `portal=1` pour afficher l'accueil au lieu de revenir vers le point d'entree statique. Configurer `FRONTEND_URL` cote backend avec l'URL publique de base du frontend pour que les acces directs a la connexion reviennent vers ce frontend.

L'origine exacte du frontend doit etre ajoutee a `CORS_ALLOWED_ORIGINS` cote backend pour l'API REST, si elle est utilisee.

## Etat de migration

`index.html` ouvre le vrai accueil public CHU Novacare servi par le portail PHP historique, avec ses images et sa modale de connexion unifiee. `connexion.html` renvoie vers cette modale. Le frontend contient aussi les listes paginees d'etablissements, utilisateurs et patients; les autres ecrans MVC restent a migrer.

## Demarrage

Servir ce dossier depuis un serveur statique HTTPS. Le navigateur est redirige vers le portail PHP configure pour le site public; les ecrans API restent connectes via `SgesApi`.
# sges-frontend
