# SGES Frontend

Frontend HTML5, CSS3, JavaScript vanilla et Bootstrap restreint. Il ne contient aucune logique PHP ni connexion directe PostgreSQL.

## Configuration

Servir ce dossier en HTTPS. Le fichier `netlify.toml` publie `dist`; il ne contient aucune regle proxy ni redirection vers Render.

Dans Netlify, definir `SGES_API_URL=https://sges-backend-bkqp.onrender.com` (origine HTTPS seule, sans `/api`). Le build valide cette URL et genere `api-config.js`; `assets-config.js` la fournit a `SgesApi`. Les appels ajoutent `/api/v1/...` et sont envoyes directement du navigateur a Render. Aucun secret backend n'est injecte. En local, l'API est detectee automatiquement si le frontend est servi sous un chemin contenant `/frontend/`.

`index.html` est un accueil public statique: son rendu, ses informations, le logo, les styles et le diaporama ne font aucun appel API. Les cinq images originales du diaporama (`img_1.jpg`, `img_2png.png`, `img_3.png`, `img_4.jpg`, `imgs_5.jpg`) sont dans `images/` et publiees par Netlify avec le reste des assets. Aucun proxy ni redirect API Netlify n'est configure.

La page `connexion.html` affiche le formulaire professionnel avant ses appels API. Les actions d'authentification utilisent ensuite directement l'API; une erreur reseau ou CORS est affichee dans le formulaire et les appels expirent apres 15 secondes.

Dans Render, definir `CORS_ALLOWED_ORIGINS=https://novacare-s.netlify.app`, `APP_ENV=production` et `COOKIE_SAMESITE=None`. Le backend repond uniquement a l'origine autorisee, aux preflights OPTIONS et aux credentials necessaires; les cookies restent HttpOnly et Secure. Les navigateurs bloquant les cookies tiers peuvent empecher la session cross-site.

Le backend REST actuel couvre l'authentification du personnel et les etablissements, utilisateurs et patients. Les comptes patients, Google, rendez-vous, paiements et examens ne sont pas encore migres vers l'API; ils ne sont donc pas proposes comme actions fonctionnelles dans l'accueil statique.

## Etat de migration

`index.html` est la page statique servie a la racine Netlify et n'attend pas le backend. `connexion.html` et les ecrans API charges utilisent l'origine backend configuree directement; seuls les modules effectivement exposes par REST sont disponibles.

## Demarrage

Servir ce dossier depuis un serveur statique HTTPS. Configurer `SGES_API_URL` pour le build Netlify; les ecrans API utilisent `SgesApi` pour appeler directement le backend.
# sges-frontend
