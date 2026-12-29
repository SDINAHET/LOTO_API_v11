# Résultats de validation V11
- OK : analyse syntaxique Node.js de index.js et layout.js.
- OK : analyse syntaxique Python du contrôle HTTP.
- OK : JSON-LD statique valide en JSON, liens HTML, présence H1/canonical, contrat noindex, suppression EventCompleted, données de comptes/tickets retirées.
- Tests JUnit ajoutés / adaptés ; compilation et intégration non exécutées : le téléchargement Maven 3.9.9 a échoué dans l'environnement.
- Pas de contrôle de fonctionnement de Spring Boot, PostgreSQL, MongoDB, Nginx ou de Google Search Console dans cet environnement. À vérifier en staging avant mise en production.

## V11.1-beta.1
- OK : quatre tests Node de validation des combinaisons, comparaison et dates.
- OK : syntaxe JavaScript des fichiers nouveaux et modifiés ; structure HTML des deux accueils (IDs préservés, H1, canonical, liens).
- Smoke navigateur prévu : binaire Chromium manquant dans cet environnement (tentative de démarrage échouée). Le test local avec fixtures est livré dans scripts/tests/dashboard-v11-browser.cjs.
- Pas de contrôle visuel réel, ni de test intégration Spring/DB/Nginx effectué ici.

## 11.1.0-beta.2 : diagnostic GitHub Actions
Avant correction : 182 tests, 180 réussis et 2 erreurs Docker API 1.32 < 1.40. Les quatre tests SeoV11Test passent. Correction CI : Testcontainers 1.21.4 (Docker API moderne), retrait du transport docker-java 3.3.6 forcé, YAML Matrix corrigé, audits exploratoires manuels, schéma de base CI isolé et exécution réelle de Maven verify. Tests locaux XML/YAML validés ; résultat CI encore en attente.


## 11.1.0-beta.3 : validation navigateur
- GitHub Actions 11.1.0-beta.2 : [Maven Build + Unit Tests](https://github.com/SDINAHET/LOTO_API_v11/actions/runs/52544584201) réussis ; 182 tests, 0 échec, 0 erreur, 0 ignoré.
- Les tests UI attendent désormais les cartes, numéros et liens du tirage synthétique (MongoDB CI), les statistiques et l'ouverture explicite de la carte sur feat. Vérification réelle de GET /api/historique/last6.
- Node.js --check et YAML : OK. Exécution de cette nouvelle suite et intégration à confirmer avant production.


## 11.1.0-beta.4 : correction de l'ultime échec Failsafe constaté
- [CI 11.1.0-beta.3](https://github.com/SDINAHET/LOTO_API_v11/actions/runs/52545706137) : 182/182 tests Maven ; 212/213 Failsafe ; 1 échec, 0 erreur, 0 ignoré. HistoriqueControllerIT.shouldGetDrawByDate réclamait HTTP 200 pour /tirage/2026-03-02 dans une base sans cette donnée ; le contrôleur renvoie volontairement 404 pour le passé absent.
- Le test crée et supprime désormais un document Historique6Detail synthétique et vérifie le contenu SEO ; le test 404 couvre également la vraie route. Le fixture navigateur utilise le jour civil Europe/Paris (2024-01-05T23:00Z = 2024-01-06 00:00 CET) et vérifie GET /tirage/2024-01-06.
- Vérification Node.js et conversion horaire OK ; exécution Java locale indisponible (Maven absent), nouvelle CI requise.


## 11.1.0-beta.5 : compatibilité OS Playwright
- [CI 11.1.0-beta.4](https://github.com/SDINAHET/LOTO_API_v11/actions/runs/52548510140) : 182 tests Surefire et 213 tests Failsafe réussis, aucune erreur ni test ignoré ; job Docker Compose terminé avec succès.
- Job frontend arrêté à l'installation Chromium : Playwright 1.59.0 refusait Ubuntu 26.04. Aucun test navigateur n'a été exécuté.
- Fix ciblé : runs-on: ubuntu-24.04 pour le job frontend, qui dispose de sa propre stack Docker et peut démarrer en parallèle, sans suppression ni tolérance d'échec des checks.
- Nouvelle exécution GitHub Actions nécessaire pour confirmer le résultat.


## 11.1.0-beta.6 : stabilité des données navigateur
- [CI 11.1.0-beta.5](https://github.com/SDINAHET/LOTO_API_v11/actions/runs/52566763955) : Chromium installé sur Ubuntu 24.04 ; 14/18 Playwright. Les quatre échecs concernent la fixture 06/01/2024 : après insertion reconnue par MongoDB, le scraper initial appelle deleteAll et recharge les données FDJ ; GET /api/historique/last6 renvoie donc les tirages de décembre 2026.
- La planification est désormais conditionnelle, true par défaut. CI principale et docker-compose.ci.yml fixent APP_SCHEDULING_ENABLED=false. Pas de modification des routes, assertions ou données de production. Deux tests de configuration vérifient le paramètre, et une vérification HTTP confirme la fixture avant les tests navigateur.
- Exécution réelle à confirmer sur GitHub Actions.


## 11.1.0-beta.7 : test conditionnel indépendant du runner
Le test de configuration utilise un contexte minimal sans les sources système/environnement : le cas défaut actif et le cas explicitement désactivé sont ainsi testés de façon reproductible malgré APP_SCHEDULING_ENABLED=false dans la CI.
