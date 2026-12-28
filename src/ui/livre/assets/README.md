# Matières du livre de l'accueil

Aucun de ces fichiers n'est un document historique.

| Fichiers | Origine |
|---|---|
| `livre.glb` | Reliure, fermoirs et loupe modelés dans Blender pour L'Index Noir (dépôt `neosoda/Indexnoir`, `tools/blender/grimoire.py`). Table, bougeoir, livres empilés et textures retirés ; compression meshopt retirée, car son décodeur WebAssembly demanderait d'élargir la CSP. |
| `papier*.webp`, `tranche*.webp` | Textures calculées par les scripts de L'Index Noir. |
| `couverture*.webp`, `dos.webp`, `plan.webp`, `fenetre.webp` | Calculées par `scripts/livre/textures.mjs`. Le contour doré et le plan suivent les géométries du dépôt : limite communale IGN Admin Express (Licence Ouverte 2.0), canal, ruisseaux, étangs et repères © contributeurs OpenStreetMap (ODbL). |
| `portrait*.webp` | Rendu de la scène, livre fermé, par `scripts/livre/portrait.mjs`. À refaire après tout changement de la scène ou des textures. |

```
PW_CHROMIUM_PATH=/chemin/vers/chromium node scripts/livre/textures.mjs
npm run build && npm start
node scripts/livre/portrait.mjs http://127.0.0.1:8080
```
