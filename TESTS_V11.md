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
