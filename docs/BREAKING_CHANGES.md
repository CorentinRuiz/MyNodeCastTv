# Breaking Changes

Ce document liste les changements qui modifient le comportement attendu de l'application ou les habitudes d'utilisation.

## 2026-05-07 - Refonte des pages Movies et Series

### Contexte

Les pages `Movies` et `Series` ont quitté le format de simple grille de posters pour adopter une navigation plus éditoriale, plus proche d'une surface de browsing premium.

### Nouveau comportement

Les deux pages affichent désormais un contenu mis en avant en haut de page, avec visuel large, métadonnées principales et actions rapides.

La fiche d'une série a aussi été revue. Elle ne s'ouvre plus comme une simple continuation discrète de la grille, mais comme une vraie vue de détail intégrée à la page, avec header dédié et liste de saisons/épisodes retravaillée.

Le bouton `Favorites` du haut agit toujours comme un filtre, mais son état actif a maintenant une apparence dédiée dans le thème.

### Point important

Le contenu mis en avant en haut de page est choisi dynamiquement à partir des résultats courants. Il peut donc changer selon la source, la catégorie, la recherche ou le filtre favoris.

Sur `Series`, l'ouverture d'une fiche masque désormais les blocs de mise en avant et de résumé pour laisser place à la vue de détail.

### Impact utilisateur

Les habitudes de navigation changent visuellement sur `Movies` et `Series`. L'utilisateur ne tombe plus immédiatement sur une grille brute : la page présente d'abord un contenu vedette et des informations de contexte.

Sur `Series`, la lecture des épisodes passe davantage par une fiche dédiée, plus proche d'un panneau de consultation que d'un simple clic dans une carte.

### Fichiers concernés

- `public/index.html` : nouvelle structure de page pour les surfaces `Movies` et `Series`.
- `public/js/pages/MoviesPage.js` : hero dynamique, résumé de contexte et gestion des favoris dans la surface browse.
- `public/js/pages/SeriesPage.js` : hero dynamique, nouvelle logique d'ouverture/fermeture de la fiche série et favoris.
- `public/css/main.css` : nouveaux styles browse, hero, cartes, fiche série et états actifs des boutons.

## 2026-05-07 - Suppression de la page TV Guide

### Contexte

La page dédiée `TV Guide` a été retirée de l'interface utilisateur pour simplifier la navigation principale.

### Nouveau comportement

L'entrée `TV Guide` n'apparaît plus dans la barre de navigation et la page guide n'est plus accessible comme écran autonome.

### Point important

Cette suppression concerne uniquement la surface visible du guide. Le moteur EPG n'a pas été supprimé du projet.

Les données EPG restent utilisées en arrière-plan pour `Live TV`, notamment pour les informations de programme en cours, les overlays et les éléments de contexte liés au direct.

### Impact utilisateur

Les utilisateurs ne peuvent plus ouvrir un écran grille horaire séparé pour parcourir la programmation.

En revanche, les informations EPG utiles au visionnage live continuent d'être exploitées là où elles ont un impact direct sur l'expérience.

### Fichiers concernés

- `public/index.html` : suppression du lien de navigation et du markup de la page guide.
- `public/js/app.js` : retrait de l'enregistrement de `GuidePage`.
- `public/js/pages/Guide.js` : suppression du contrôleur de page.
- `public/js/components/EpgGuide.js` : sécurisation du composant pour fonctionner sans interface guide attachée au DOM.

## 2026-05-06 - Regroupement des films et séries par version

### Contexte

La recherche et l'affichage des films et séries ont été améliorés. Précédemment, chaque qualité, langue ou provenance (ex: 4K, Netflix, VOSTFR) d'un même contenu s'affichait comme une entrée séparée dans les listes. 

### Nouveau comportement

Les films et séries partageant le même titre de base (et la même année) sont désormais regroupés sous une seule et même affiche. Le système nettoie intelligemment les tags (ex: `HDR`, `HEVC`, `VF`, `1080P`) pour identifier l'œuvre principale.
Si plusieurs versions sont disponibles, un indicateur visuel affiche le nombre de variantes sur l'affiche. Au clic sur la lecture, une boîte de dialogue permet de choisir la version souhaitée.

### Point important

Le système se base sur une liste de mots-clés et expressions régulières, ainsi que sur l'année de sortie extraite du titre, afin de ne pas regrouper par erreur deux films différents (comme un film original et son reboot).

### Impact utilisateur

L'affichage est beaucoup plus clair. Les utilisateurs devront s'habituer à cliquer sur un contenu pour voir ses déclinaisons au lieu de les voir listées. Les favoris ajoutent ou retirent désormais toutes les versions d'un même groupe en une seule action.

### Fichiers concernés

- `public/js/contentVariants.js` : nouvelle logique de parsing et de regroupement des titres.
- `public/js/pages/MoviesPage.js` & `public/js/pages/SeriesPage.js` : application du regroupement à l'affichage et gestion du multisélection.
- `public/css/main.css` : styles pour le badge des variantes et la boîte de dialogue de choix.

## 2026-05-05 - Lecteur VOD type streaming service

### Contexte

Le lecteur films/séries de `WatchPage` a été revu pour offrir une expérience plus proche d'un lecteur de plateforme de streaming, sans remplacer le moteur de lecture existant. Le live TV n'est pas concerné par cette refonte.

### Nouveau comportement

Le lecteur films/séries affiche maintenant une interface plein écran plus immersive avec overlay sombre, bouton central, contrôles plus lisibles, barre de progression visuelle, menus sous-titres/options retravaillés et panneau d'épisodes accessible directement depuis le lecteur pour les séries.

La durée totale des films et épisodes est récupérée via `/api/probe` quand le navigateur ne peut pas la déduire du flux HLS transcodé. Le temps courant et le temps total sont affichés autour de la barre de progression.

Le clic sur la barre de progression utilise la durée complète du média. Pour les flux transcodés, un clic hors du buffer courant redémarre une session FFmpeg au timestamp demandé avec `seekOffset`.

### Changements de navigation et contrôles

- Clic sur la barre de progression : seek vers le timestamp correspondant.
- Double-clic à gauche/droite de la vidéo : recul/avance de 10 secondes.
- Touche `e` sur une série : ouvre ou ferme le panneau des épisodes.
- Touche `Escape` : ferme d'abord le panneau d'épisodes s'il est ouvert, puis quitte le plein écran ou revient à la page précédente.

### Point important

Sur les contenus transcodés, seek dans la barre peut provoquer un court chargement, car la session HLS est redémarrée côté backend au nouveau timestamp. Ce comportement est attendu pour contourner la limite des playlists HLS générées progressivement.

Le serveur doit être redémarré après déploiement, car la génération FFmpeg des sessions de transcodage a changé : `-ss` est maintenant placé avant `-i` pour accélérer le seek VOD.

### Impact utilisateur

L'usage du lecteur VOD change visuellement et fonctionnellement. La barre de progression représente maintenant la durée complète du média, même si le flux transcodé local ne contient pas encore tous les segments.

Les utilisateurs doivent faire un hard refresh du navigateur après mise à jour pour charger le nouveau JavaScript et le nouveau CSS.

### Fichiers concernés

- `public/js/pages/WatchPage.js` : nouvelle UX du lecteur, durée totale, panneau épisodes, seek sur barre et redémarrage de session transcodée.
- `public/css/main.css` : styles du lecteur VOD type streaming service.
- `server/routes/probe.js` : ajout de la durée `ffprobe` dans la réponse `/api/probe`.
- `server/services/transcodeSession.js` : seek FFmpeg plus rapide avec `-ss` placé avant l'input.

## 2026-05-05 - Filtre de sélection par mots-clés

### Contexte

Dans `Settings -> Content`, l'interface permettait déjà de cocher ou décocher manuellement les groupes de chaînes, films et séries à charger. Un filtre par mots-clés a été ajouté pour automatiser cette sélection.

### Nouveau comportement

Le bloc **Keyword selection** permet de sélectionner uniquement les groupes ou catégories qui correspondent aux mots-clés saisis. Tous les autres éléments sont décochés localement.

La modification n'est pas appliquée immédiatement côté serveur. Il faut cliquer sur **Save Changes** pour persister la sélection.

### Syntaxe des mots-clés

- `FR` : sélectionne les noms qui contiennent `FR`.
- `/NETFLIX` : sélectionne les noms qui commencent par `NETFLIX`.
- `NETFLIX/` : sélectionne les noms qui finissent par `NETFLIX`.
- `/FR/` : sélectionne le mot exact `FR`.

Exemples :

```text
/FR/, /FRENCH/
```

```text
/NETFLIX, /FR/
```

### Point important

La syntaxe simple `FR` reste une recherche large. Elle peut donc sélectionner `FREE`, car `FREE` contient `FR`. Pour éviter ce cas, utiliser `/FR/`.

### Impact utilisateur

Après application du filtre, l'utilisateur doit contrôler rapidement la liste avant de sauvegarder. Le filtre agit comme une sélection de masse : il peut décocher beaucoup de groupes ou catégories en une seule action.

### Fichiers concernés

- `public/index.html` : ajout du bloc d'interface.
- `public/js/components/SourceManager.js` : ajout du parsing des mots-clés et de la sélection automatique.
- `public/css/main.css` : styles du bloc de sélection par mots-clés.
