# Déploiement (Docker / Coolify)

**Aucun déploiement public n'a été effectué.** Toute mise en ligne sur chrono.techsentinel.fr nécessite l'accord explicite de Neo.

## Image

`Dockerfile` multi-étapes : build (Vite + esbuild), dépendances de production seules, image finale `node:22-alpine` exécutée en utilisateur `node` (non root), volume `/data`, port 8080, `HEALTHCHECK` sur `/api/health`. Taille mesurée : environ 370 Mo.

```bash
docker build -t chronosentinel .
docker run -d --name chronosentinel -p 8080:8080 \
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
| `PORT` / `HOST` | `8080` / `0.0.0.0` | Écoute. |
| `DATA_DIR` | `/data` | Corpus, journal, téléversements. |
| `LOG` | activé | `false` pour couper les journaux HTTP. |

## Coolify

1. Nouvelle ressource « Docker Compose » ou « Dockerfile » depuis le dépôt privé.
2. Domaine `https://chrono.techsentinel.fr`, port 8080.
3. Variable secrète `ADMIN_PASSWORD_HASH` ; volume persistant monté sur `/data`.
4. Vérifier après déploiement : `/api/health`, page d'accueil, `/admin` (connexion), affichage des tuiles IGN, en-têtes CSP.
5. Retour arrière : redéployer l'image du commit précédent (SHA) ; les données du volume sont conservées.

## Sécurité en production

- HTTPS obligatoire (cookie `Secure`).
- CSP : scripts uniquement depuis le site ; images et connexions limitées à data.geopf.fr, tile.openstreetmap.org, vtiles/www.openhistoricalmap.org, s3.amazonaws.com, cadastre.data.gouv.fr, upload.wikimedia.org.
- Aucun secret dans le dépôt ni dans le client ; `.env` ignoré par Git (`.env.example` fourni).
- `npm audit` : 0 vulnérabilité au 2026-12-07.
- Sauvegarde régulière du volume `/data`.
