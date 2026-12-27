# SGES Frontend

Frontend HTML5, CSS3, JavaScript vanilla et Bootstrap restreint. Il ne contient aucune logique PHP ni connexion directe PostgreSQL.

## Configuration

Servir ce dossier en HTTPS et configurer `SGES_CONFIG.API_URL` dans `assets-config.js` avec l'origine publique du backend (sans slash final). Laisser la valeur vide bloque explicitement les appels tant que l'API n'est pas configuree.

L'origine exacte du frontend doit aussi etre ajoutee a `CORS_ALLOWED_ORIGINS` cote backend. Pour des domaines differents, configurer `COOKIE_SAMESITE=None` cote API et conserver HTTPS.

## Etat de migration

Le frontend contient la connexion du personnel et les listes paginees d'etablissements, utilisateurs et patients. Les autres ecrans du MVC historique restent a migrer; ce frontend n'est donc pas encore l'equivalent fonctionnel complet du portail.

## Demarrage

Servir ce dossier depuis un serveur statique HTTPS. Le navigateur communique uniquement avec l'API distante via `SgesApi`.
# sges-frontend
