MISSION MULTIPLICATION — VERSION 2.1 — CORRECTIF

Application web progressive (PWA) gratuite pour iPad.

CORRECTIFS V2.1
- Réactivation du bouton « Apprendre les tables » : ouverture directe du mode apprentissage.
- Correction du filtre « Aujourd’hui » dans l’historique.
- Cache PWA renouvelé pour forcer le chargement du correctif.

FONCTIONNALITÉS V2 CONSERVÉES
- Évaluation avec une ou plusieurs tables choisies avant de commencer.
- Correction détaillée à la fin : calcul, réponse donnée et bonne réponse.
- Historique de tous les calculs, réussis ou ratés, avec filtres par date, table et résultat.
- Révision ciblée des calculs incorrects à la fin d'une évaluation.

INSTALLATION / MISE À JOUR
1. Décompresser cette archive.
2. Dans le dépôt GitHub mission-multiplication, remplacer les fichiers existants par le contenu du dossier mission-multiplication.
3. Conserver les fichiers à la racine du dépôt (index.html, app.js, style.css, etc.).
4. Attendre la publication GitHub Pages puis rouvrir l'application sur l'iPad.
5. Si l'ancienne version reste affichée, fermer l'application depuis le sélecteur d'apps, puis la relancer. Le cache du service worker a été incrémenté en V2.

Les données sont enregistrées localement dans le navigateur de l'appareil. Les étoiles, le meilleur score et les bonnes réponses précédentes utilisent la clé de stockage V1 existante. L'historique détaillé commence avec les calculs effectués en V2 : les réponses individuelles passées ne peuvent pas être reconstituées si elles n'étaient pas enregistrées par la V1.
