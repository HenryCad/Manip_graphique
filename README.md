# Clair — Manip graphique

Application web et application de bureau Windows pour transformer le fond blanc d’une image JPG ou PNG en transparence et augmenter sa résolution. Le traitement est entièrement local : les images ne sont envoyées à aucun serveur.

## Fonctionnalités

- Import par sélection ou glisser-déposer de fichiers JPG, JPEG et PNG.
- Suppression du fond blanc avec tolérance réglable pour absorber le bruit de compression.
- Douceur des contours et préservation des couleurs pour limiter les halos blancs.
- Aperçu de l’original, du résultat ou d’une comparaison interactive sur damier.
- Agrandissement manuel 1×, 2× ou 4× avec lissage haute qualité.
- Mode Auto qui choisit automatiquement le facteur 4× ou 2× le plus adapté aux dimensions et aux limites mémoire.
- Export en PNG afin de conserver la transparence.
- Application Windows hors ligne avec icône sur le bureau et dans le menu Démarrer.
- Interface responsive, utilisable au clavier et traitement dans un Web Worker.

## Démarrage web

Prérequis : Node.js 22.12 ou supérieur.

```bash
npm install
npm run dev
```

L’adresse locale affichée par Vite permet d’ouvrir l’application.

## Application Windows

### Lancer en mode bureau

```bash
npm install
npm run desktop
```

Cette commande compile l’interface web puis l’ouvre dans Electron, sans serveur local.

### Créer l’installateur Windows x64

```bash
npm run dist:win
```

L’installateur est généré dans `release/` sous le nom `Clair-Setup-1.0.0-x64.exe`. Son assistant crée les raccourcis sur le bureau et dans le menu Démarrer. Node.js n’est pas nécessaire sur l’ordinateur qui utilise l’installateur.

Le workflow GitHub Actions **Windows desktop** compile également l’installateur sur `windows-latest`, teste le lancement du programme packagé et publie le fichier dans l’artifact **Clair-Windows-x64**. Pour l’utiliser, téléchargez cet artifact depuis l’exécution du workflow, ouvrez l’installateur, puis lancez **Clair** depuis le bureau.

La création de l’installateur depuis Linux ou macOS peut nécessiter Wine. Sur Windows, la commande `npm run dist:win` utilise directement les outils NSIS.

L’installateur n’est pas signé avec un certificat commercial : Windows SmartScreen peut donc demander une confirmation. Ne téléchargez que les fichiers produits par le workflow de ce dépôt.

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

La version Electron charge uniquement le fichier `dist/index.html`. L’intégration Node.js est désactivée dans le contenu web, le contexte est isolé et les navigations externes sont bloquées.

## Limites

- Fichier source : 20 Mo maximum.
- Image source : 12 mégapixels maximum.
- Image de sortie : 24 mégapixels et 12 000 pixels par dimension maximum.

Ces limites évitent de saturer la mémoire du navigateur pendant les agrandissements 4×.

## Déploiement web

```bash
npm run build
```

Le dossier `dist/` contient un site statique avec des chemins relatifs, déployable sur tout hébergeur de fichiers statiques ou ouvrable depuis Electron.
