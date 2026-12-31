# SGES Frontend

Frontend HTML5, CSS3, JavaScript vanilla et Bootstrap restreint. Il ne contient aucune logique PHP ni connexion directe PostgreSQL.

## Configuration

Servir ce dossier en HTTPS. Le fichier `netlify.toml` publie `dist`; il ne contient aucune regle proxy ni redirection vers Render.

Dans Netlify, definir `SGES_API_URL=https://sges-backend-bkqp.onrender.com` (origine HTTPS seule, sans `/api`). Le build valide cette URL et genere `api-config.js`; `assets-config.js` la fournit a `SgesApi`. Les appels ajoutent `/api/v1/...` et sont envoyes directement du navigateur a Render. Aucun secret backend n'est injecte. En local, l'API est detectee automatiquement si le frontend est servi sous un chemin contenant `/frontend/`.

Les CSS, JavaScript, images et autres assets restent servis depuis Netlify.

Dans Render, definir `CORS_ALLOWED_ORIGINS=https://novacare-s.netlify.app`, `APP_ENV=production` et `COOKIE_SAMESITE=None`. Le backend repond uniquement a l'origine autorisee, aux preflights OPTIONS et aux credentials necessaires; les cookies restent HttpOnly et Secure. Les navigateurs bloquant les cookies tiers peuvent empecher la session cross-site.

Le backend REST actuel couvre l'authentification du personnel et les etablissements, utilisateurs et patients. Le portail historique (accueil, comptes patients, Google, rendez-vous et paiements) reste en PHP MVC et n'est pas disponible sur le frontend statique tant que sa migration vers API n'est pas realisee.

## Etat de migration

`index.html` est la page statique servie a la racine Netlify. `connexion.html` et les ecrans API charges utilisent l'origine backend configuree directement; seuls les modules effectivement exposes par REST sont disponibles.

## Demarrage

Servir ce dossier depuis un serveur statique HTTPS. Configurer `SGES_API_URL` pour le build Netlify; les ecrans API utilisent `SgesApi` pour appeler directement le backend.
# sges-frontend
