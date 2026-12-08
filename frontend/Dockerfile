# ChronoSentinel — image statique alternative de l'application frontend/ (Vite → nginx).
# L'image de production servie par Coolify est construite depuis le Dockerfile racine
# (application Fastify + client Vite de main). Celle-ci ne sert que le build statique
# de frontend/ si l'on souhaite déployer uniquement le musée sans serveur :
#   docker build -f frontend/Dockerfile -t chronosentinel-static .
# (nécessite que frontend/ et data/ soient présents dans le contexte de build).
FROM node:22-alpine AS build
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
COPY data/ ./data/
RUN npm run build

FROM nginx:1.27-alpine
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/ /usr/share/nginx/html/
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1/ >/dev/null 2>&1 || exit 1
