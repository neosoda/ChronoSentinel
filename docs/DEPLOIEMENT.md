# Déploiement

Le frontend initial est dans `frontend/`. Le Dockerfile sert uniquement `frontend/index.html` et `frontend/public/` avec nginx sur le port 80. Les documents et données du dépôt ne sont pas copiés dans l'image. Le futur build React/TypeScript pourra remplacer ces fichiers dans la même image et la même application Coolify.

Configuration cible : dépôt GitHub ChronoSentinel, branche `main`, build Dockerfile à la racine, port 80, domaine `https://chrono.techsentinel.fr`, déploiement automatique via l'intégration GitHub Coolify. Le retour arrière consiste à rétablir un commit connu sur `main` avec `git revert` puis à laisser Coolify reconstruire ; vérifier la santé avant et après.

L'identité graphique affichée est une illustration conceptuelle, pas une restitution historique. Les autres illustrations et leurs droits exigent une validation humaine avant publication. La configuration de production et le webhook doivent être vérifiés après création ; ce document ne constitue pas une preuve de déploiement.

## Production sur NEOSERVER

Application Coolify `ChronoSentinel`, projet `MonGithub` / `production`, UUID `eagp1f1upo63flqsafkd893x`. Source GitHub App `techsentinel-fr`, dépôt `neosoda/ChronoSentinel`, branche `main` ; déploiement automatique activé. Dockerfile à la racine, port interne 80, réseau `coolify`.

Le Traefik existant utilise les points d'entrée `web` et `websecure`, contrairement aux valeurs par défaut de Coolify. Les étiquettes personnalisées de cette application utilisent ces noms et `traefik.docker.network=coolify` ; leur gestion automatique est désactivée pour conserver ce réglage. Après toute modification du domaine ou du port, mettre à jour ces étiquettes dans Coolify avant de redéployer. Cloudflare assure le DNS et le HTTPS côté visiteur ; le certificat d'origine est géré par Traefik.

Pour revenir en arrière, créer un commit `git revert` des changements concernés et le pousser sur `main`. Vérifier le journal de déploiement Coolify et le site public. Ne pas exposer les répertoires documentaires dans l'image.
