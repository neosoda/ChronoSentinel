---
name: relecture-editoriale
description: Relecture des contenus historiques, de l'interface et de la documentation de ChronoSentinel sans perte de preuve ni jargon superflu.
---
# Relecture éditoriale

Lire `docs/CHARTE_EDITORIALE.md`, `AGENTS.md` et le dossier historique concerné. Pour toute vérification de fait, charger le skill `recherche-historique`.

1. Repérer les défauts dans leur contexte : répétitions, phrases creuses, titres redondants, jargon, statistiques décoratives et promesses non tenues.
2. Corriger le texte et, si nécessaire, le composant qui l'affiche. Préserver la voix, les termes historiques, les sources et les niveaux de preuve. Ne pas toucher aux transcriptions ou citations.
3. Vérifier les changements par ID et champ, puis régénérer et valider le corpus. Préserver les contrats, statuts, droits et localisations.
4. Mettre à jour les tests liés aux libellés ; exécuter typecheck, lint, tests, build et Playwright. Comparer les écrans réels desktop/mobile et contrôler l'accessibilité.
5. Relire le diff indépendamment de la première rédaction. Corriger les régressions. Deux passes sans défaut significatif et contrôles réussis sont nécessaires pour déclarer le lot terminé ; documenter les blocages sinon.

Méthodes de référence : [Humanizer](https://github.com/blader/humanizer), [Professional Skills](https://github.com/Kaos599/professional-skills). La qualité rédactionnelle prime sur toute tentative de détection de l'origine IA.
