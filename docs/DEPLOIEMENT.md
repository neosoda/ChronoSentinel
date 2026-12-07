# Déploiement

## Image Docker (racine du dépôt)

Le `Dockerfile` racine construit l'application React/TypeScript (`frontend/`, Vite) avec
`node:22-alpine`, copie les contenus versionnés (`data/` → `frontend/public/data/` via
`npm run build`), puis sert le `dist/` avec `nginx:1.27-alpine` et la configuration
`frontend/nginx.conf` (SPA `try_files … /index.html`, en-têtes de sécurité + CSP
compatible tuiles cartographiques externes et futur moteur MapLibre, gzip, cache des
assets hachés, `index.html` en no-cache). Healthcheck HTTP sur `/`. Port exposé : **80**.

Les documents et données sources du dépôt (`docs/`, `prototype/`, `assets/`) ne sont pas
copiés dans l'image (`.dockerignore`) ; seuls les contenus applicatifs le sont.

## Configuration cible Coolify

Dépôt GitHub ChronoSentinel, branche déployée (`main` après validation, ou la branche
fonctionnelle pour un test), build Dockerfile à la racine, port **80**, domaine
`https://chrono.techsentinel.fr`, déploiement automatique via l'intégration GitHub
Coolify. Le retour arrière consiste à rétablir un commit connu avec `git revert` puis à
laisser Coolify reconstruire ; vérifier le healthcheck avant et après.

Note : le conteneur nginx démarre en root (master) pour bind le port 80, avec des workers
`nginx` non privilégiés (directive `user nginx;` du paquet) ; aucun secret n'est embarqué.

## Historique

Jusqu'au commit `1810f3d`, l'image servait uniquement la page d'attente statique
(`frontend/index.html` + `frontend/public/`). Depuis la branche `feat/app-react-v1`, la
même image embarque l'application complète ; la configuration Coolify (port 80, domaine)
reste inchangée.

L'identité graphique affichée est une illustration conceptuelle, pas une restitution
historique. Les autres illustrations et leurs droits exigent une validation humaine avant
publication. La configuration de production et le webhook doivent être vérifiés après
création ; ce document ne constitue pas une preuve de déploiement.
