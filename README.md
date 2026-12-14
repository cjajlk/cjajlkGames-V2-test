# CJAJLK Games · Hub V2 de test

Hub web de l’écosystème CJajlkGames (jeux, applications et boutique), déployé via GitHub Pages.

## Aperçu

Le projet regroupe :
- un hub principal de navigation,
- des jeux web (notamment Attrape et Breaker),
- des applications externes liées au hub,
- des ressources partagées (assets, scripts, styles),
- une documentation d’architecture.

## Arborescence principale

- `v2/index.html` : entrée du Hub V2.
- `index.html` : ancienne entrée, conservée à la racine.
- `assets/` : styles globaux, scripts et médias communs.
- `games/attrape/` : jeu Attrape.
- `games/breaker/` : jeu Breaker.
- `shop/` : boutique CJ.
- `core/` : modules communs (compte, moteur).
- `docs/` : documentation technique.

## Exécution locale

Projet statique HTML/CSS/JS : aucun build requis.

### Méthode recommandée (VS Code)
1. Ouvrir le dossier du projet.
2. Démarrer un serveur local (ex. Live Server).
3. Ouvrir `/v2/` pour le Hub V2.

## Déploiement

Le dépôt est prévu pour GitHub Pages.

- [Hub V2 de test](https://cjajlk.github.io/cjajlkGames-V2-test/v2/)
- [Breaker Nocturne](games/breaker/README.md) et d’autres jeux sont accessibles depuis le Hub.
- Applications liées depuis la section Applications (ex. Focus Chronicles, Relaxation App)

## Profil, CJ et temps de jeu

Les jeux compatibles réutilisent le pseudo commun. Le temps actif par jeu est visible dans **Profil → Mes aventures**. Le moteur commun attribue 1 CJ pour 10 minutes actives ; les CJ se dépensent dans le Hub et restent distincts des monnaies propres aux jeux. Les données actuelles restent dans le stockage local du navigateur.

## Architecture

![Schéma de l’architecture](docs/architecture.svg)

Documentation détaillée : [docs/architecture.md](docs/architecture.md)

## Objectif

Maintenir une base stable, claire et évolutive pour l’ensemble de l’écosystème CJajlkGames.

## Cœur de basalte

[Présentation et guide](games/coeur-de-basalte/README.md) · [Jouer en ligne](https://cjajlk.github.io/cjajlkGames-V2-test/games/coeur-de-basalte/) · deux chapitres de prospection et de réflexion, sur PC, tablette et mobile.

## Mesure d’audience (facultative)

Le réglage **Confidentialité · Mesure d’audience** est en bas du Hub. Aucun envoi sans accord, sans cookie du compteur, et aucun envoi si le navigateur signale Global Privacy Control ou Do Not Track. Cette mesure ne communique pas avec le profil, les sauvegardes ni les CJ.

Un chargement de page accepté produit au plus un événement `visit` par document ; un clic d’ouverture de jeu produit un événement `open` et le code du jeu. Les résultats ne représentent ni des personnes uniques ni des parties terminées. Les seuls totaux journaliers sont accessibles au propriétaire dans Cloudflare D1 (UE), avec purge quotidienne à 90 jours. Aucun calcul rétroactif. Pour stopper la collecte côté serveur, remettre `AUDIENCE_MODE` en mode pilote ; les jeux et le Hub restent utilisables.
