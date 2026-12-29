# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]
- Upcoming features and improvements.

## [2.0.0] - 2025-03-17
### Added
- Implemented full authentication and authorization system using JWT.
- Integrated Swagger for API documentation.
- Added user management endpoints (register, login, update, delete).
- Implemented ticket management endpoints (create, read, update, delete).
- Added historical results storage in MongoDB.
- Implemented automated results scraping.
- Created a CI/CD pipeline with Docker and GitHub Actions.

## [1.0.0] - 2024-12-10
### Initial Release
- Set up the Spring Boot project.
- Integrated SQLite and MongoDB for hybrid database storage.
- Implemented core API endpoints for authentication and user management.
- Basic frontend integration for testing purposes.


## V11 — SEO / GEO
- Rendu serveur de l'accueil, liens crawlables, sitemap canonique, pages de tirages enrichies.
- Redirections 301 des alias datés, 404 historique absent, noindex futur.
- JSON-LD WebPage/WebSite/BreadcrumbList, RSS et llms.txt.
- Override frontend SEO, validation HTTP et tests de régression.
- Configuration JWT externalisée ; exclusion des secrets et bases privées.
- Consulter docs/SEO_GEO_V11.md avant tout déploiement.

## 11.0.1 – configuration publique et journal de version (29/12/2026)
- Publication de .env public de développement, uniquement paramètres non secrets.
- Création privée de .env.local par script (clé JWT aléatoire).
- Configuration serveur via .env.production ignoré, modèle .env.production.example.
- VERSION, /version.json et journal des évolutions depuis V10.

## 11.0.2 — correction CI
- Correction CI : Testcontainers 1.21.4 (Docker API moderne), retrait du transport docker-java 3.3.6 forcé, YAML Matrix corrigé, audits exploratoires manuels, schéma de base CI isolé et exécution réelle de Maven verify. Tests locaux XML/YAML validés ; résultat CI encore en attente.

## 11.0.3 – Tests navigateur reproductibles (29/12/2026)
- Le build Maven et les 182 tests de 11.0.2 sont validés sur GitHub Actions.
- Jeu de données synthétique injecté uniquement dans la base MongoDB éphémère de la CI ; tests HTTP réels, sans simulation du backend.
- Playwright : sélecteurs stables, attente des résultats réels, ouverture de la carte à la demande, vérification du consentement cookies et route API publique.
- Syntaxe JS/YAML validée ; exécution complète GitHub Actions à confirmer.

## 11.0.4 – Historique et intégration déterministe (29/12/2026)
- Diagnostic GitHub Actions : 182/182 tests Maven, 212/213 tests Failsafe. Le seul échec est HistoriqueControllerIT.shouldGetDrawByDate (404 sur un tirage passé non inséré).
- Insertion d'un tirage synthétique dans le test lui-même et suppression en finally ; assertions du modèle SEO et du statut 200. Le vrai chemin canonique sans tirage reste testé en 404.
- Jeu de données Playwright à minuit Europe/Paris pour respecter la recherche MongoDB exacte ; test HTTP de la page canonique ajouté.
- Aucun changement des contrôleurs de production, aucun test ignoré. Nouvelle CI à confirmer.

## 11.0.5 – Runner Playwright compatible (29/12/2026)
- CI 11.0.4 : 182/182 tests Surefire et 213/213 tests Failsafe validés, Docker Compose et smoke tests HTTP réussis.
- Playwright 1.59.0 ne peut pas installer Chromium sur Ubuntu 26.04, désormais sélectionné par ubuntu-latest.
- Runner du job frontend fixé sur ubuntu-24.04 ; versions npm et navigateurs conservées.
- Le job frontend démarre sa propre stack Docker et ne dépend d'aucun résultat/artifact de job précédent : exécution indépendante pour obtenir les résultats navigateur même si un autre job échoue. Tous les jobs restent bloquants.
- Nouvelle CI à confirmer.

## 11.0.6 – Isolation des tâches planifiées en CI (29/12/2026)
- Ubuntu 24.04 : installation Chromium validée et 18 tests navigateur exécutés. 14 réussis, 4 échoués : le scraping initial remplace les fixtures MongoDB par les résultats récents FDJ.
- Déplacer @EnableScheduling dans une configuration conditionnelle app.scheduling.enabled (true par défaut, production inchangée).
- APP_SCHEDULING_ENABLED=false uniquement dans la CI principale et son override Docker Compose ; les services restent disponibles pour les appels directs et leurs tests.
- Deux tests unitaires vérifient activation par défaut et désactivation explicite ; contrôle HTTP avec jq avant Playwright pour valider la fixture.
- Tests existants conservés, nouvelle CI à confirmer.

## 11.0.7 – Test du comportement par défaut (29/12/2026)
- Le test de configuration isolé n'hérite pas de APP_SCHEDULING_ENABLED=false du runner : vérification réelle du défaut production (true) et du paramètre false explicite.
- Aucun changement des contrôleurs ni des tests navigateur. CI à confirmer.

## 11.0.8 — Rétablissement configuration VPS (29/12/2026)
- Spring Boot charge `.vps/application-vps.properties` monté en lecture seule ; le Compose serveur ne consomme plus les identifiants du `.env` de développement.
- Migration des paramètres V10 et de la clé JWT existante avec vérification non destructive de MongoDB et PostgreSQL avant écriture locale privée.
- Les répertoires persistants, ports et réseaux de production sont conservés. Le script ne redémarre ni ne modifie les bases.
- Aucun secret réel publié. Test statique/Python ; validation VPS et CI à confirmer.

## 11.0.9 — Accueil compact et détails unifiés (29/12/2026)
- Un seul lien « Détail du tirage » par carte, y compris les résultats de recherche ; ouvre la fenêtre complète existante en JavaScript et conserve l'URL datée sans JavaScript ou en nouvel onglet.
- Suppression du résumé visible redondant ; le lien Dernier tirage est déplacé dans le pied de page, les métadonnées et le JSON-LD restent alimentés par le résultat réel.
- Compte à rebours compact, grille responsive, boules plus lisibles, état de chargement/erreur explicite et retour du focus après fermeture du détail.
- Rendu statique et Thymeleaf cohérents. Test Playwright enrichi ; syntaxe JS et assertions locales validées. Validation navigateur réelle en CI à confirmer.

## 11.1.0-feat2.1 — Accueil sans carte de démonstration (29/12/2026)
- Branche `feat2` indépendante de `main` 11.0.9 : carte de droite et variante mobile retirées de l'accueil statique et Thymeleaf.
- Suppression du chargement Leaflet, des requêtes Overpass et de la géolocalisation associés à cette carte ; panneau météo Bretagne à gauche conservé.
- Grille à deux colonnes de structure (navigation + contenu), trois cartes de résultats par rangée sur grand écran, responsive sur les autres écrans.
- Tests adaptés pour vérifier la disparition de la carte sur ordinateur, mobile et HTML serveur, et préserver l'historique et la météo. Aucune modification API, SEO, bases ou configuration VPS.
