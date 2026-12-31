# SGES Frontend

Frontend HTML5, CSS3, JavaScript vanilla et Bootstrap restreint. Il ne contient aucune logique PHP ni connexion directe PostgreSQL.

## Configuration

Servir ce dossier en HTTPS. Le fichier `netlify.toml` publie `dist` et configure un proxy transparent: `/` et `/frontend/...` sont relayes au portail PHP sur Render, tandis que `/api/...` est relaye a l'API. Le navigateur conserve l'adresse Netlify; aucune URL Render n'est chargee comme destination de navigation.

`assets-config.js` utilise l'origine courante comme base API par defaut: les requetes restent sur le domaine Netlify et sont relayees au backend. `SGES_API_URL` ne doit etre defini que pour un deploiement direct cross-origin. En local, l'URL de l'API est detectee automatiquement si le site est servi sous un chemin contenant `/frontend/`.

Les URL publiques du portail utilisent `/frontend/...`; `/frontend/public/` reste uniquement le dossier physique du front controller. Netlify sert les assets statiques depuis `/assets/` et reecrit les anciens chemins `/frontend/assets/...` vers ces fichiers.

L'accueil original, son diaporama et sa modale de connexion sont conserves par le proxy. Netlify ajoute `portal=1` a l'appel serveur vers la racine PHP; le navigateur ne change pas d'adresse. Configurer `FRONTEND_URL` cote backend avec l'origine Netlify pour les retours apres connexion.

Configurer l'origine exacte Netlify dans `CORS_ALLOWED_ORIGINS` et `SGES_FRONTEND_STATIC_URL` cote Render. Aucune variable Netlify `SGES_PATIENT_PORTAL_URL` n'est requise.

## Etat de migration

`index.html` est un secours en cas d'indisponibilite du proxy. L'accueil public CHU Novacare est servi sur la meme origine par le portail PHP historique, avec ses images et sa modale unifiee. `connexion.html` utilise les appels API via le proxy. Le frontend contient aussi les listes paginees d'etablissements, utilisateurs et patients; les autres ecrans MVC restent a migrer.

## Demarrage

Servir ce dossier depuis un serveur statique HTTPS avec les regles de proxy Netlify actives. Le portail PHP historique et l'API sont relayes en arriere-plan; les ecrans API utilisent `SgesApi`.
# sges-frontend
