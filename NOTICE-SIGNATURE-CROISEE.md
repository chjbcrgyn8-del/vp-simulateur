# VP Predict · page « signature croisée » (19 décembre 2026)

Fichiers ajoutés : `signature-croisee.html`, `signature-croisee.css`, `signature-croisee.js` (affichage),
`signature-croisee-moteur.js` (simulation et lecture), `tests/signature_croisee.js`.
Aucun fichier existant modifié. La page reprend l'en-tête et les styles du simulateur presse (même pack CSS,
puis `vp-refonte-a.css`), avec des classes préfixées `sgc-`.

Statut : **page de relecture**. Elle n'est reliée à aucun menu ni à aucune autre page, et porte `noindex`.
Elle sert à faire valider le principe par l'expert plasturgie partenaire avant toute intégration dans
`presse.html`.

Ce qu'elle montre :
1. Une presse simulée avec les sept mesures suivies et les trois indicateurs résultants
   (rebond de la vis, pic de pression au seuil, viscosité apparente).
2. Trois scénarios de dérive. Une fois lancé, le scénario fait bouger plusieurs valeurs en cascade.
3. La lecture de la signature croisée : pour chaque scénario, décompte des variations attendues déjà observées
   et des variations contraires ; quand un scénario est entièrement observé, sa mesure d'origine est proposée.

Sources et limites :
- Sens des variations et rôles : matrice de signature croisée de l'expert plasturgie partenaire, version de
  travail du 15 décembre 2026, scénarios 1, 3 et 5 sur 14. À valider sur site.
- Variation technique et tolérance processus des sept mesures : même document de travail.
- Illustratif, choix Vella Partners : valeurs nominales, amplitudes, retards entre mesures, bruit, règle de
  tendance et plages des trois indicateurs. La page l'affiche.
- Les décomptes « n sur m » ne sont pas des probabilités. L'outil propose, le régleur vérifie et décide.

Test : `node tests/signature_croisee.js` (300 tirages par scénario, repos et retour à la référence compris).
Vérifié dans Chromium à 390 px et 1280 px : aucune erreur de script, pas de défilement horizontal.

Reste à faire après validation : sens du matelas à confirmer, autres scénarios de la matrice, lien depuis
le simulateur presse, version anglaise.
