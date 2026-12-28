# Mission Multiplication — PWA iPad

## Fichiers
- `index.html` : application
- `style.css` : interface responsive
- `app.js` : logique du jeu et sauvegarde locale
- `manifest.webmanifest` : configuration PWA
- `sw.js` : cache hors connexion
- `icon-192.png`, `icon-512.png` : icônes

## Tester
Ouvrir `index.html` dans un navigateur permet de tester le jeu, mais l'installation PWA et le mode hors connexion nécessitent un hébergement HTTPS.

## Publication gratuite avec GitHub Pages
1. Créer un dépôt GitHub public.
2. Envoyer tous les fichiers de ce dossier à la racine du dépôt.
3. Dans Settings > Pages, choisir Deploy from a branch, puis `main` et `/root`.
4. Ouvrir l'adresse HTTPS fournie sur l'iPad.
5. Dans Safari : bouton Partager > Ajouter à l'écran d'accueil.

## Données
Les étoiles, le meilleur score et les calculs réussis sont conservés dans le stockage local du navigateur sur cet appareil. Aucune donnée personnelle n'est collectée et aucun compte n'est nécessaire.

Note : les polices Google sont utilisées si Internet est disponible ; le jeu reste utilisable sans elles.
