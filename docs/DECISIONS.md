# Décisions techniques

| ID | Date | Décision | Raison | Alternatives écartées |
|---|---|---|---|---|
| D-01 | 2026-12-07 | Serveur Fastify minimal dans le même conteneur que le client | L'administration privée (brouillons, notes privées, téléversements, validation) ne peut pas être sécurisée dans un site purement statique. | CMS externe (dépendance lourde), Git comme back-office (pas d'interface pour un non-développeur). |
| D-02 | 2026-12-07 | Stockage JSON fichier + journal `history.jsonl`, pas de base de données | Volume faible (dizaines à milliers d'entités), sauvegarde = copie d'un dossier, export/import trivial, lisible. | SQLite/PostgreSQL : à reconsidérer au-delà de quelques Mo de corpus ou en multi-utilisateurs. |
| D-03 | 2026-12-07 | Schéma Zod partagé client/serveur | Une seule définition, validation identique à l'import, à l'API et au build du corpus. | JSON Schema séparé. |
| D-04 | 2026-12-07 | Filtrage public côté serveur (`toPublicCorpus`) | Le visiteur ne reçoit jamais les brouillons, notes privées ni géométries sensibles, même en inspectant le réseau. | Filtrage côté client (fuite). |
| D-05 | 2026-12-07 | Tuiles demandées directement par le navigateur aux services publics | Aucun téléchargement massif, respect des conditions d'usage, aucune infrastructure de tuiles. | Proxy/cache serveur (charge, droits). |
| D-06 | 2026-12-07 | Géoplateforme IGN comme fournisseur principal (WMTS, sans clé) | Licence Ouverte, couches historiques (Cassini, état-major, 1950, orthophotos) testées sur Champigneulles. | Google Maps (licence, extraction interdite), fournisseurs payants. |
| D-07 | 2026-12-07 | Repli OSM puis rendu hors ligne | La carte reste utilisable (limite communale, lieux, liste) si l'IGN est indisponible. | Aucun repli. |
| D-08 | 2026-12-07 | Pas de libellés MapLibre (texte) sur la carte | Évite un serveur de polices externe ; noms dans l'infobulle, la liste accessible et la fiche. | Glyphes distants (dépendance et CSP élargie). |
| D-09 | 2026-12-07 | Statut historique porté par la forme des symboles | Lisible sans la couleur (accessibilité). | Code couleur seul. |
| D-10 | 2026-12-07 | Localisations archéologiques sensibles : lieu-dit cadastral public ou masquage | Respect des règles de protection ; aucune coordonnée fine publiée. | Points précis. |
| D-11 | 2026-12-07 | Publication uniquement depuis « Validé » ; restitutions et images IA en « À vérifier » | Revue humaine bloquante (AGENTS.md). | Publication directe. |
| D-12 | 2026-12-07 | Session en mémoire, mot de passe unique (empreinte scrypt en variable d'environnement) | Un administrateur, un conteneur ; aucun secret dans le dépôt. Un redémarrage déconnecte. | Comptes multiples, OAuth (hors besoin V1). |
| D-13 | 2026-12-07 | Relief 3D par tuiles Terrarium (AWS Open Data) | Gratuit, sans clé, CORS ; ambiance seulement (précision 10–30 m), le LiDAR HD IGN reste la référence visuelle en ombrage. | MNT LiDAR converti localement (téléchargement massif, hors V1). |
| D-14 | 2026-12-07 | Tests locaux (Vitest, Playwright desktop + mobile), pas de GitHub Actions | Règle du projet (pas de quotas Actions par défaut). | CI distante. |
| D-15 | 2026-12-07 | Aucune donnée Google extraite ; Street View uniquement en lien sortant | Conditions d'utilisation Google. | Intégration Street View (clé payante, licence). |
| D-16 | 2026-12-08 | Mandataires de confiance par plages d'adresses (`loopback,linklocal,uniquelocal`) | Fastify 5.12 ignore le comptage de sauts (`trustProxy: 1` ne faisait plus confiance à personne) : toutes les connexions semblaient venir de Traefik, d'où une limite de connexion partagée par tous les visiteurs. | Faire confiance à tout `X-Forwarded-For` (falsifiable). |
| D-17 | 2026-12-08 | Pré-compression Brotli/gzip au build et cache `immutable` des fichiers fingerprintés | Le bundle MapLibre dépasse 1 Mo non compressé ; aucun coût CPU par requête, aucune dépendance (`@fastify/static` `preCompressed`). | `@fastify/compress` à la volée (CPU), compression laissée à Traefik (non garantie). |
