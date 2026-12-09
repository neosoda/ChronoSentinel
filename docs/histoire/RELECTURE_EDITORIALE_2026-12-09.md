# Relecture éditoriale du 9 décembre 2026

Base : 9f0ea5d9c83f3996fae54b5bffefddd8b7a4edb1. Périmètre : application racine (production), données éditoriales et corpus livré, dossiers historiques et inventaires cartographiques consultés. Proposition à relire avant fusion (main est déployé automatiquement).

## Intégration proposée
- 4 fiches nouvelles : ancienne cartonnerie sans géométrie (A05), et trois lieux-dits cadastraux contemporains (La Ville, Côte Saint-Evre, Pièce de la Bellefontaine). Les trois polygones reprennent exactement les données cadastrales versionnées ; ils ne sont pas des emprises historiques.
- 8 fiches existantes enrichies ; 11 notices documentaires, 7 récits, 5 jalons. Les sources R17–R20, R27–R28, A05 étaient déjà enregistrées mais peu exploitées dans les fiches publiques.
- Les archives de 1887 sont un témoignage de 1888, non une localisation de l'église. Les plans PL_1/PL_2 ne sont pas géoréférencés. Le projet de cuivre de 1598 ne prouve aucune installation. Les bronzes et l'atelier médiéval restent décrits selon les limites des sources.
- Trois zones cadastrales ajoutées ; aucun nouveau point arbitraire ni emprise sensible. Les fiches et dates enrichissent la carte et la frise existantes. Aucun scan ou média IA ajouté au public.

## Contrôles et suites
- Comparaison de la curation et du corpus livré ; 1011 références simples contrôlées par script, identifiants uniques. Corpus mis à jour avec les mêmes ajouts et liens inverses que la curation. Le générateur TypeScript, Zod, le build et les tests e2e n'ont pas été exécutés ici : accès Git local impossible. Exécuter npm ci, npm run seed, npm run validate:data, npm run typecheck, npm run lint, npm test, npm run build et npm run test:e2e avant fusion ; committer le corpus régénéré si nécessaire. Revue humaine des textes avant publication.
- Les cartes postales 01889/01891 sont seulement cataloguées : droits et notices originales à contrôler. Les plans originaux 1832/1888, cadastre et panorama doivent être examinés, géoréférencés lorsque pertinent et publiés seulement après validation des droits ; les versions IA ne sont pas des preuves.
- Le volume /data n'est remplacé automatiquement par un seed plus récent que si l'historique admin est vide. En cas d'éditions locales, sauvegarder et préparer un import différentiel ; ne pas écraser le volume.
- Les illustrations IA et les deux fiches à vérifier restent hors publication. Les rapports Gemini bruts ne constituent pas des sources historiques validées. Le MNT local Fourasse ne couvre pas Bellefontaine.
