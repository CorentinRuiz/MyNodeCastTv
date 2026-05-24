# Android TV Wrapper

Cette option est le meilleur compromis pour utiliser l'instance CocoTv+ auto-hébergée depuis Android TV :

- le serveur Node/Express continue d’héberger toute l’app,
- l’app Android TV fournit un shell natif léger avec `WebView`,
- la navigation télécommande repose sur le nouveau mode web `?tv=1`.

## Etat actuel

Le wrapper Android TV fonctionne déjà en local sur l’émulateur et charge l’instance web du serveur.

La partie la plus importante du travail en cours concerne l’ergonomie télécommande :

- le focus doit rester prévisible entre le menu, les pages de contenu et les lecteurs,
- les overlays et menus contextuels doivent reprendre la main quand ils sont visibles,
- le lecteur `Live TV` et le lecteur `VOD` doivent pouvoir réafficher leurs contrôles au DPAD même après auto-masquage.

## Ce qui a été ajouté

- `public/js/tvMode.js` : activation d’un mode TV pour focus visible, éléments custom focusables et bouton retour.
- `android-tv-wrapper/` : projet Android TV minimal.
- `public/login.html` : adaptation du login pour la télécommande et le focus visible en mode TV.
- `public/js/components/VideoPlayer.js` : reprise du focus et réactivation des contrôles côté `Live TV`.
- `public/js/pages/WatchPage.js` : reprise du focus et maintien des contrôles côté films/séries.
- `public/css/main.css` : états de focus TV plus lisibles et styles dédiés aux surfaces télécommande.

## Ergonomie TV déjà faite

- Le menu principal reste atteignable au focus et reprend la main quand on revient à gauche depuis une page.
- Les menus contextuels, les modales et les overlays sont traités comme des surfaces prioritaires, pour éviter que les flèches agissent derrière.
- Les surfaces `Home`, `Movies`, `Series`, `Settings`, `Live TV` et `Watch` ont des règles de focus plus explicites que le comportement desktop.
- Les boutons importants des lecteurs sont focusables au DPAD, avec réactivation des contrôles quand le lecteur reprend le focus.
- La page de login supporte le mode TV avec un focus visible plus net sur les champs et les boutons.

## URL de l’app

Par défaut, le wrapper charge :

```text
http://10.0.2.2:3000/?tv=1
```

Cette URL est prévue pour l’émulateur Android. Pour une vraie Android TV, il faut fournir l’URL de ton serveur au build.

Exemple :

```bash
cd android-tv-wrapper
./gradlew assembleDebug -PtvServerUrl=http://192.168.1.50:3000/?tv=1
```

Exemple avec HTTPS :

```bash
cd android-tv-wrapper
./gradlew assembleDebug -PtvServerUrl=https://tv.example.com/?tv=1
```

## Recommandations serveur

- privilégier `HTTPS` si l’instance est exposée hors réseau local,
- garder `Force Backend Proxy` disponible pour les flux CORS compliqués,
- créer un compte `viewer` dédié TV si tu veux limiter les réglages accessibles.

## Comportement de l’app

- plein écran Android TV,
- cookies/session conservés par le `WebView`,
- bouton retour Android relié au frontend :
  - ferme d’abord overlays, panneaux et fullscreen,
  - revient à l’écran précédent logique,
  - quitte l’app seulement si rien n’est encore consommable côté UI.
- le bouton retour logiciel du navigateur/app peut aussi être utilisé comme fallback, mais la logique principale reste pilotée par la télécommande et le scope de focus courant.

## Limites actuelles

- la navigation télécommande a encore besoin de retouches fines selon les écrans et les états de lecteur,
- la saisie texte sur Android TV reste moins agréable qu’un clavier classique,
- la qualité de lecture dépend toujours des codecs navigateur/WebView et du pipeline de transcodage côté serveur,
- pour un usage 100% “set-top box premium”, une vraie app native avec ExoPlayer resterait supérieure.
