# Modernisation V11.1 beta 1

Branche de travail indépendante de main. Elle conserve l'architecture SEO de V11.0.1, le code Spring Boot existant et les fonctionnalités comptes/tickets/administration. Le design vise un site de résultats et d'outils de consultation, pas l'incitation au jeu.

## Nouvelle expérience
- Accueil sombre par défaut, thème clair possible (préférence uniquement dans le navigateur).
- Dernier résultat SSR visible immédiatement, cinq boules et Chance distincte ; si API temporairement indisponible, la valeur déjà affichée reste visible.
- Actualisation à la demande, copie du résultat, lien stable vers la page de résultat.
- Calendrier habituel et compte à rebours approximatif (heure indicative, exceptions possibles).
- Six résultats récents, recherche 7/30 jours, liens HTML crawlables (SEO).
- Comparaison locale : cinq numéros uniques 1–49, Chance 1–10. Aucun gain calculé, aucune donnée envoyée au serveur.
- Carte de démonstration disponible à la demande, pour éviter son coût réseau au démarrage.
- Les statistiques historiques et le système de tickets existants demeurent accessibles. Aucun changement de leurs algorithmes.

## Code concerné
- index.html (fallback statique), templates/home-seo.html (Thymeleaf SSR).
- assets/css/dashboard-v11.css (styles limités à l'accueil).
- assets/js/dashboard-v11.js (préférence visuelle, comparaison, copie, raccourcis).
- assets/js/index.js (contrôle des résultats, événements, refresh et carte différée).
- VERSION, version.json, CHANGELOG.md, JOURNAL_VERSIONS.md.
- Tests scripts/tests/dashboard-v11.test.js et dashboard-v11-browser.cjs.

## Vérification
```bash
node --test scripts/tests/dashboard-v11.test.js
npm ci
npx playwright install chromium
node scripts/tests/dashboard-v11-browser.cjs
```
Le smoke navigateur utilise des données de test artificielles et bloque les requêtes vers l'extérieur. À réaliser sur une machine disposant de Chromium. Les tests Node et les vérifications statiques HTML ont réussi ; le binaire navigateur est absent de l'environnement de préparation. Le rendu visuel réel et les tests Spring Boot ne sont donc pas confirmés.

Tester également via `docker compose --env-file .env.local -f docker-compose.yml -f docker-compose.seo.yml up -d --build` puis `python3 scripts/seo-smoke.py http://localhost:5500`. Sur staging : tester les comptes, les tickets, l'avance du compte à rebours, le modal de détail, la carte, le thème, le format mobile, la conservation de la page /dernier-tirage et les performances Lighthouse.

## Prochaines étapes envisageables
- Tests visuels multi-résolutions et navigation clavier complète.
- Historique filtrable, export CSV des résultats, vérification de plusieurs tickets.
- Statistiques de fréquence descriptives (sans promesse de prédiction).
- Mode clair réellement commun à toutes les pages et optimisation des images selon Lighthouse.
- Aucune mise en production ni fusion automatique de la branche.
