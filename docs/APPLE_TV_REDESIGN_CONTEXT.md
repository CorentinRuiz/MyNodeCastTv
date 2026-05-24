# Contexte : Refonte UI/UX & Rebranding (Apple TV+ Style)

Ce document résume les changements majeurs apportés à l'application pour la transformer en **CocoTv+**, avec une Direction Artistique fortement inspirée de tvOS 17 / Apple TV+. Ce fichier peut être fourni à l'agent IA lors d'une prochaine session pour lui donner tout le contexte des modifications frontend récentes.

## 1. Rebranding Global
- **Ancien nom :** NodeCast TV
- **Nouveau nom :** CocoTv+
- **Fichiers modifiés :** `package.json`, `public/index.html`, `public/login.html`, `server/index.js`, `public/js/app.js`.
- **Logo :** Le gros logo SVG a été supprimé au profit d'un logo textuel minimaliste et typographique (`<span style="color: #fff;">Coco</span><span style="color: #86868b;">Tv+</span>`).

## 2. Refonte Structurelle (Layout)
L'application est passée d'un site web classique (barre de navigation en haut) à une application de streaming moderne.
- **Holo Sidebar :** La `.navbar` a été transformée en une barre latérale gauche (Sidebar). 
  - Réduite par défaut (n'affichant que les icônes).
  - S'étend au survol (révélant le texte et le logo) avec un fond translucide (Glassmorphism : `backdrop-filter: blur(40px)`).
- **Mode Fullscreen (Cinématique) :** Sur les pages Live TV (`page-live`) et Lecteur VOD (`page-watch`), une classe CSS `.fullscreen-mode` est injectée sur le `<body>`. Cette classe masque complètement la Sidebar (`transform: translateX(-100%)`) pour laisser la vidéo prendre 100% de la largeur de l'écran.

## 3. Direction Artistique (Palette & Typographie)
- **Palette "Space Black" :** Finis les accents violets/indigo. 
  - Fond primaire : `#000000` (Noir OLED absolu).
  - Surfaces/Cartes : `#1d1d1f` (Gris Apple).
  - Accent / Focus : `#ffffff` (Blanc pur).
  - Texte secondaire : `#86868b`.
- **Typographie :** Utilisation d'un empilement de polices natif Apple (`-apple-system, BlinkMacSystemFont, 'Inter', 'SF Pro Text'`) avec un interlettrage légèrement réduit (`letter-spacing: -0.015em`) pour mimer la densité de *SF Pro*.

## 4. Composants & Effets
- **Icônes SF Symbols :** Le fichier `public/js/icons.js` a été entièrement réécrit. Toutes les icônes Material Design (SVG pleins) ont été remplacées par des icônes filaires (outline) avec un contour fin (`stroke-width="1.75"`), renforçant l'aspect premium.
- **Hero Banner :** La page d'accueil (`HomePage.js`) intègre désormais un grand composant `Hero Banner`. Il affiche la toile de fond (backdrop) d'un film récent en très grand avec un dégradé sombre en bas, mettant en valeur le titre et les boutons d'action.
- **Survol Spatial (Spatial Navigation) :** Les affiches de films/séries (`.dashboard-card`) ont des bords plus arrondis (`14px`). Au survol, elles grandissent (`scale(1.03)`), se soulèvent (`translateY(-8px)`) et projettent une ombre dense (`--shadow-focus`), simulant l'interaction de tvOS.

## 5. Fonctionnalité Précédente : Regroupement des Versions
Avant le redesign, un système de regroupement des contenus a été implémenté (`public/js/contentVariants.js`). 
- Les titres de films/séries sont nettoyés (ex: retrait de `HDR`, `1080p`, `VF`).
- Si deux médias partagent le même titre de base **et la même année**, ils sont regroupés sous une seule affiche.
- Au clic, une modale permet de choisir la variante souhaitée. 
- Les favoris ajoutent/suppriment désormais toutes les variantes d'un groupe en une seule action.