# syntax=docker/dockerfile:1
# ChronoSentinel — image de production (Fastify + client Vite), utilisateur non root.
# Port 80 (compatible avec l’application Coolify existante) : Docker autorise les ports < 1024
# aux utilisateurs non root (net.ipv4.ip_unprivileged_port_start=0 par défaut).

FROM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=secret,id=ca,required=false NODE_EXTRA_CA_CERTS=/run/secrets/ca npm ci --no-audit --no-fund
COPY tsconfig.json vite.config.ts index.html ./
COPY src ./src
COPY server ./server
COPY shared ./shared
COPY public ./public
COPY data/seed/corpus.json ./data/seed/corpus.json
# Filigrane des seules restitutions IA publiées, depuis les originaux, au build.
RUN apk add --no-cache python3 py3-pillow font-dejavu
COPY scripts/restitutions-web.py ./scripts/restitutions-web.py
COPY prototype/media/bellefontaine.webp prototype/media/fourasse.webp ./prototype/media/
COPY resources/reconstitutions/lot-complementaire-2026-12-12/ ./resources/reconstitutions/lot-complementaire-2026-12-12/
COPY resources/reconstitutions/lot-huit-2026-12-12/ ./resources/reconstitutions/lot-huit-2026-12-12/
COPY resources/reconstitutions/paleolithique-superieur/ ./resources/reconstitutions/paleolithique-superieur/
RUN python3 -I scripts/restitutions-web.py --self-test && python3 -I scripts/restitutions-web.py && npm run build

FROM node:26-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=secret,id=ca,required=false NODE_EXTRA_CA_CERTS=/run/secrets/ca npm ci --omit=dev --no-audit --no-fund && npm cache clean --force

FROM node:26-alpine
ENV NODE_ENV=production PORT=80 HOST=0.0.0.0 DATA_DIR=/data SEED_FILE=/app/data/seed/corpus.json WEB_DIR=/app/dist/web
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/data/seed/corpus.json ./data/seed/corpus.json
COPY package.json ./
RUN mkdir -p /data && chown node:node /data
USER node
VOLUME ["/data"]
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/api/health" >/dev/null || exit 1
CMD ["node", "dist/server/index.mjs"]
