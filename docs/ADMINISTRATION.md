# Guide d'administration

L'espace privé est à l'adresse `/admin`. Il n'est lié nulle part dans l'interface publique.

## Connexion

1. Générer l'empreinte du mot de passe (12 caractères minimum, long de préférence) :
   `npm run hash-password -- 'votre phrase de passe'`
2. Placer la valeur obtenue dans la variable `ADMIN_PASSWORD_HASH` du conteneur (Coolify : variables d'environnement, marquée secrète). Le mot de passe en clair n'est stocké nulle part.
3. Se connecter sur `/admin`. Cinq tentatives par minute au maximum ; la session dure 8 heures et se perd au redémarrage du conteneur.

## Circuit éditorial

`Brouillon → Recherche en cours → À vérifier → Validé → Publié`. Le serveur refuse la publication d'un élément qui n'est pas « Validé ». Seuls les éléments publiés sont visibles du public, et seules leurs références vers d'autres éléments publiés sont transmises.

Règles du projet à respecter avant de valider :
- chaque affirmation a ses sources et ses limites ; distinguer attesté, plausible, hypothétique et inconnu ;
- une image IA est un média `reconstitution_ia` (case « générée par IA »), jamais une photo contemporaine ; revue humaine historique et artistique obligatoire ;
- aucune date ni coordonnée inventée : laisser vide et documenter le manque ;
- sites archéologiques sensibles : diffusion « Généralisée » (zone publique, par exemple le lieu-dit cadastral) ou « Masquée » ;
- la maison forestière est un repère moderne, pas l'emplacement de la chapelle ; la dalle LiDAR de la Fourasse ne sert jamais pour Bellefontaine.

## Créer ou modifier un lieu

1. « Lieux » → « Créer » (ou cliquer sur un lieu existant).
2. Renseigner nom, catégorie, historicité, précision et certitude de l'emplacement, méthode de localisation, diffusion, résumé, histoire, notes privées.
3. Géométrie : « Point » puis clic sur la carte ; « Ligne » ou « Polygone / zone » puis clics et « Terminer » ; « Déplacer les sommets » pour corriger par glisser-déposer ; « Effacer » pour supprimer. Le fond de l'éditeur est au choix (plan, orthophoto, cartes anciennes).
4. « Édition avancée (JSON) » pour les champs structurés : dates, variantes de noms, ancrage actuel, comparaisons, références (sources, affirmations, médias…), `publicGeometry`.
5. « Enregistrer ». Une erreur de schéma ou une référence introuvable est affichée et rien n'est écrit.

## Médias et documents

Dans « Médias » ou « Documents », le champ fichier accepte JPEG, PNG, WebP et PDF (20 Mo maximum, type vérifié par signature binaire). L'URL `/media/uploads/…` est remplie automatiquement. Renseigner titre, texte alternatif, date réelle (ou vide), auteur, licence, lieux liés.

Les fichiers téléversés sont servis par une URL non devinable (UUID) mais ne sont pas protégés par mot de passe : ne pas y déposer de document confidentiel.

Les deux illustrations IA du corpus (`ia-bellefontaine-1350`, `ia-fourasse`, statut « À vérifier ») ne sont volontairement pas servies par le site. Après revue humaine, téléverser le fichier validé (originaux dans `prototype/media/`) et remplacer l'URL du média avant de le valider.

## Notes et dossiers de recherche

« Notes de recherche (privées) » : le champ « Dossier » regroupe les notes. Elles ne sont jamais diffusées, ni dans l'API publique ni dans l'export public.

## Import et export

« Import et export » :
- exports : corpus complet (JSON, contient les éléments privés), lieux complets (GeoJSON pour QGIS), corpus public et lieux publics ;
- import : choisir un fichier JSON du corpus (fusion par identifiant ou remplacement complet) ou une FeatureCollection GeoJSON en WGS84 (propriétés `id`, `name`, `category` ; un identifiant existant met à jour la géométrie, sinon un brouillon est créé). L'import est toujours simulé et validé avant le bouton « Appliquer l'import ».

## Historique et contrôles

- « Historique des modifications » : journal complet (date, action, élément) ; chaque fiche a aussi son historique. Le fichier `history.jsonl` conserve les états avant/après.
- « Contrôles d'intégrité » : références orphelines, incohérences de médias IA, lieux publiés sans source.

## Sauvegarde

Sauvegarder le volume `/data` (corpus, journal, téléversements). Restaurer = remettre ces fichiers et redémarrer. Un export JSON régulier depuis l'administration est une sauvegarde complémentaire.
