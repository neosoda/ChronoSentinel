# Déploiement (Docker / Coolify)

**En production depuis le 2026-12-08** (fusion autorisée par Neo). **`main` est déployée automatiquement par Coolify** (voir « Production sur NEOSERVER »). Fusionner sur `main` = mettre en ligne. La page d'attente historique reste dans `frontend/` mais n'est plus utilisée par le Dockerfile.

Avant la première mise en ligne de l'application, dans Coolify :
1. ajouter la variable secrète `ADMIN_PASSWORD_HASH` (sinon l'administration reste désactivée, le site public fonctionne) ;
2. ajouter un stockage persistant monté sur `/data` (sinon corpus modifié, historique et téléversements sont perdus à chaque redéploiement) ;
3. vérifier que le health check Coolify vise le port 80 et `/api/health`.

## Image

`Dockerfile` multi-étapes : build (Vite + esbuild), dépendances de production seules, image finale `node:22-alpine` exécutée en utilisateur `node` (non root), volume `/data`, port 80 (identique à la page d'attente, donc aux étiquettes Traefik existantes), `HEALTHCHECK` sur `/api/health`. Taille mesurée : environ 370 Mo.

```bash
docker build -t chronosentinel .
docker run -d --name chronosentinel -p 8080:80 \
  -e ADMIN_PASSWORD_HASH='scrypt$…' -v chronosentinel-data:/data chronosentinel
```

Dans un environnement à proxy HTTPS avec autorité de certification interne, le build accepte un secret optionnel :
`docker build --secret id=ca,src=/chemin/ca.crt --build-arg HTTPS_PROXY=… .` (inutile sur Coolify standard).

## Variables

| Variable | Défaut | Rôle |
|---|---|---|
| `ADMIN_PASSWORD_HASH` | (vide = administration désactivée) | Empreinte scrypt (`npm run hash-password`). |
| `COOKIE_SECURE` | `true` en production | `false` seulement en local sans HTTPS. |
| `TRUST_PROXY` | `1` | Nombre de mandataires inverses (Traefik de Coolify = 1) ; sert à la limitation des connexions par IP. |
| `PORT` / `HOST` | `80` dans l'image (`8080` hors Docker) / `0.0.0.0` | Écoute. |
| `DATA_DIR` | `/data` | Corpus, journal, téléversements. |
| `LOG` | activé | `false` pour couper les journaux HTTP. |

## Coolify

1. Application existante (Dockerfile à la racine, branche `main`, port 80).
2. Domaine `https://chrono.techsentinel.fr`.
3. Variable secrète `ADMIN_PASSWORD_HASH` ; volume persistant monté sur `/data`.
4. Vérifier après déploiement : `/api/health`, page d'accueil, `/admin` (connexion), affichage des tuiles IGN, en-têtes CSP.
5. Retour arrière : redéployer l'image du commit précédent (SHA) ; les données du volume sont conservées.

## Sécurité en production

- HTTPS obligatoire (cookie `Secure`).
- CSP : scripts uniquement depuis le site ; images et connexions limitées à data.geopf.fr, tile.openstreetmap.org, vtiles/www.openhistoricalmap.org, s3.amazonaws.com, cadastre.data.gouv.fr, upload.wikimedia.org.
- Aucun secret dans le dépôt ni dans le client ; `.env` ignoré par Git (`.env.example` fourni).
- `npm audit` : 0 vulnérabilité au 2026-12-07.
- Sauvegarde régulière du volume `/data`.

## Production sur NEOSERVER

Application Coolify `ChronoSentinel`, projet `MonGithub` / `production`, UUID `eagp1f1upo63flqsafkd893x`. Source GitHub App `techsentinel-fr`, dépôt `neosoda/ChronoSentinel`, branche `main` ; déploiement automatique activé. Dockerfile à la racine, port interne 80, réseau `coolify`.

Le Traefik existant utilise les points d'entrée `web` et `websecure`, contrairement aux valeurs par défaut de Coolify. Les étiquettes personnalisées de cette application utilisent ces noms et `traefik.docker.network=coolify` ; leur gestion automatique est désactivée pour conserver ce réglage. Après toute modification du domaine ou du port, mettre à jour ces étiquettes dans Coolify avant de redéployer. Cloudflare assure le DNS et le HTTPS côté visiteur ; le certificat d'origine est géré par Traefik.

Pour revenir en arrière, créer un commit `git revert` des changements concernés et le pousser sur `main`. Vérifier le journal de déploiement Coolify et le site public. Ne pas exposer les répertoires documentaires dans l'image.

## Application statique alternative (`frontend/`)

L'application muséale modulaire de `frontend/` (voir [APPLICATION.md](APPLICATION.md)) se construit
et se teste indépendamment (`cd frontend && npm ci && npm run build`). Elle n'est **pas** servie par
l'image de production ci-dessus : une image statique dédiée est fournie via `frontend/Dockerfile`
(`docker build -f frontend/Dockerfile .`, port 80, nginx + CSP), à n'utiliser que si l'on choisit de
déployer le musée statique sans le serveur d'administration.
