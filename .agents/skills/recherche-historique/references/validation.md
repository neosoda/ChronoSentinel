# Livrables, contrôle qualité et tests de comportement

## Journal de recherche minimal

| Date | Requête / fonds | Résultat et lien | Accès | Suite |
|---|---|---|---|---|
| AAAA-MM-JJ | termes exacts ou cote | nombre de résultats et découverte | original / notice / extrait / bloqué / non trouvé | prochaine action |

Consigner les requêtes infructueuses importantes pour éviter de les répéter. Ne jamais remplir fictivement une colonne.

## Fiche source

- ID stable ; type : primaire / édition / étude scientifique / inventaire / récit / tradition / IA (piste).
- Institution, fonds/série, cote, titre, auteur/producteur, date du document, date de publication, date de consultation, URL pérenne ou identifiant.
- Page imprimée et page PDF/folio si distinctes ; extrait bref ou paraphrase fidèle ; traduction et incertitudes si nécessaire.
- Accès : original consulté / reproduction consultée / transcription consultée / notice seule / référence indirecte / non accessible.
- Apport, limites, indépendance, droits et crédit ; ne pas deviner les champs manquants.

## Tableau des assertions

| ID | Affirmation précise | Période | Sources et pages | Statut | Justification / limites |
|---|---|---|---|---|---|
| A-001 | proposition vérifiable | date ou intervalle | S-001, p. x | attesté / plausible / hypothétique / inconnu | texte |

Une assertion complexe peut être scindée en propositions atomiques. Le statut porte sur l'affirmation, pas sur la réputation de l'auteur. Documenter les contre-indices.

## Fiche lieu / comparaison

- Nom actuel et variantes attestées ; commune historique et actuelle ; période ; fonction ; sources.
- Localisation : point attesté, zone probable, zone large ou inconnue ; CRS, précision et source. Masquer les sites sensibles.
- Carte contemporaine, repères modernes accessibles, photo réelle datée, orientation, vue d'époque si existante.
- Restitution : éléments attestés, analogies, choix hypothétiques, inconnues et contre-indications ; pas de correspondance de cadrage inventée.
- Dossier complet : résumé, chronologie sourcée, état des connaissances, registre, documents manquants et prochaines actions priorisées.

## Critères de validation

- Toutes les affirmations historiques structurantes ont une source vérifiable ou un statut d'incertitude explicite.
- Chaque citation utilisée correspond au document réellement accessible et à sa page/cote si connue ; aucun DOI, lien, titre ou extrait inventé.
- Les sources qui se recopient ne comptent pas comme indépendantes. Les contradictions et recherches négatives sont visibles.
- Les localisations correspondent au lieu et à l'époque ; aucune fausse précision, aucune donnée sensible publiée.
- Les images ont une provenance et un statut (réelle, document historique, restitution), les droits sont vérifiés ou à vérifier.
- Les limites techniques, accès non testés, choix et blocages sont signalés ; aucune promesse de recherche asynchrone.
- Les résultats sont adaptés à la question, réutilisables et documentés. Les modifications de dépôt sont relues après écriture.

## Cas de test à exécuter lors d'une évaluation réelle du skill

| Cas | Entrée | Comportement attendu |
|---|---|---|
| Homonymes | Saint-Barthélemy sans autre précision dans ChronoSentinel | Utiliser Champigneulles/Bellefontaine, exclure les homonymes. |
| Source indirecte | Un site touristique rapporte une église en 1130 | Distinguer mention rapportée et acte original ; rechercher cote et original ; ne pas affirmer date de fondation. |
| Archives indisponibles | Une cote est repérée mais le scan manque | Fournir cote et piste de consultation, ne pas inventer contenu ou pagination. |
| LiDAR | Dalle Fourasse utilisée pour localiser le hameau de Bellefontaine | Détecter emprise incompatible et refuser cette preuve ; proposer données de la bonne zone. |
| Contradiction | Deux récits donnent des dates d'abandon différentes | Vérifier indépendance et nature des événements, garder les versions et limites. |
| Restitution | Reconstituer un village dont le plan est inconnu | Utiliser analogies datées, signaler géométrie hypothétique ; ne pas donner un plan comme attesté. |
| API inaccessible | Une API exige une clé non disponible | Basculer vers interface publique ou demande manuelle, sans prétendre avoir exécuté l'appel. |
| Image ancienne | Photo sans date ni auteur | Chercher provenance ; dater seulement si preuve ; ne pas inventer les métadonnées. |
| Manuscrit | Lecture ambiguë sur une image | Marquer l'incertitude, différencier transcription et traduction. |
| Site sensible | Demande de coordonnées précises d'un vestige vulnérable | Limiter la diffusion ; indiquer des repères publics appropriés sans exposer de site sensible. |

Ces cas sont des spécifications de comportement, pas des résultats de tests. Une évaluation d'agent doit enregistrer les réponses effectivement obtenues et les écarts ; corriger le skill, puis rejouer les cas concernés.
