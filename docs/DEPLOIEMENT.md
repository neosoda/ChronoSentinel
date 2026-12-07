# Déploiement

Le frontend initial est dans `frontend/`. Le Dockerfile sert uniquement `frontend/index.html` et `frontend/public/` avec nginx sur le port 80. Les documents et données du dépôt ne sont pas copiés dans l'image. Le futur build React/TypeScript pourra remplacer ces fichiers dans la même image et la même application Coolify.

Configuration cible : dépôt GitHub ChronoSentinel, branche `main`, build Dockerfile à la racine, port 80, domaine `https://chrono.techsentinel.fr`, déploiement automatique via l'intégration GitHub Coolify. Le retour arrière consiste à rétablir un commit connu sur `main` avec `git revert` puis à laisser Coolify reconstruire ; vérifier la santé avant et après.

L'identité graphique affichée est une illustration conceptuelle, pas une restitution historique. Les autres illustrations et leurs droits exigent une validation humaine avant publication. La configuration de production et le webhook doivent être vérifiés après création ; ce document ne constitue pas une preuve de déploiement.
