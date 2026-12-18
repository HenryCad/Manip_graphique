# Clair — Manip graphique

Application web pour transformer le fond blanc d’une image JPG ou PNG en transparence et augmenter sa résolution. Le traitement est entièrement effectué dans le navigateur : les images ne sont envoyées à aucun serveur.

## Fonctionnalités

- Import par sélection ou glisser-déposer de fichiers JPG, JPEG et PNG.
- Suppression du fond blanc avec tolérance réglable pour absorber le bruit de compression.
- Douceur des contours et préservation des couleurs pour limiter les halos blancs.
- Aperçu de l’original, du résultat ou d’une comparaison interactive sur damier.
- Agrandissement manuel 1×, 2× ou 4× avec lissage haute qualité.
- Mode Auto qui choisit automatiquement le facteur 4× ou 2× le plus adapté aux dimensions et aux limites mémoire.
- Export en PNG afin de conserver la transparence.
- Interface responsive, utilisable au clavier et traitement dans un Web Worker.

## Démarrage

Prérequis : Node.js 22.12 ou supérieur.

```bash
npm install
npm run dev
```

L’adresse locale affichée par Vite permet d’ouvrir l’application.

## Vérifications

```bash
npm run test
npm run typecheck
npm run build
```

## Fonctionnement

1. L’image est décodée dans un canvas pour obtenir ses pixels RGBA.
2. Un Web Worker calcule la transparence à partir de la distance de chaque pixel au blanc. La tolérance supprime les blancs proches et la douceur règle la progressivité de la transition.
3. L’option de préservation des couleurs retire la contribution du blanc dans les pixels partiellement transparents.
4. Le mode Auto choisit 4× si les limites le permettent, sinon 2×, sinon 1× pour conserver la résolution originale. Le canvas de sortie applique ensuite l’agrandissement avec un lissage haute qualité.
5. Le résultat est encodé en PNG et téléchargé localement.

## Limites

- Fichier source : 20 Mo maximum.
- Image source : 12 mégapixels maximum.
- Image de sortie : 24 mégapixels et 12 000 pixels par dimension maximum.

Ces limites évitent de saturer la mémoire du navigateur pendant les agrandissements 4×.

## Déploiement

```bash
npm run build
```

Le dossier `dist/` contient un site statique déployable sur tout hébergeur de fichiers statiques.
