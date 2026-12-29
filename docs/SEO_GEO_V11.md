# Loto Tracker V11 — SEO / GEO
## Objectif
Rendre les données déjà présentes dans le backend découvrables dès le premier HTML, pour les utilisateurs et robots. Pas de garantie de position dans Google, d'affichage de snippet ou de citation par une IA. Pas de création massive de pages répétitives ni de soumission automatique à Google.

## Architecture
- Accueil SSR Spring/Thymeleaf : route `/`, 6 résultats issus de la base, liens HTML, résumé, description. `static/index.html` reste disponible en secours, avec liens crawlables et chargement API.
- Hub permanent `/dernier-tirage` : titre et description dynamiques, numéros et chance en texte, lien vers la page datée dès disponibilité des détails.
- Archive `/tirage/YYYY-MM-DD` : canonical auto-référent, H1 renseigné, méta-description issue des valeurs DB, URL stable. Navigation sur les dates réellement présentes en base. Anciennes URL de date redirigées 301. Aliases relatifs (aujourd'hui/hier/prochain) redirigés temporairement.
- Dates passées inconnues : 404. Dates futures régulières dans 31 jours : page en attente, noindex/follow, non incluse au sitemap. Une date exceptionnelle présente en base est reconnue.
- Sitemap XML index et trois sous-sitemaps : URL canoniques uniques, résultats publiés, sans dates artificielles. Limite 50 000 dans le sitemap de tirages (prévoir un découpage si dépassée).
- JSON-LD WebSite/WebPage, relations isPartOf/hasPart, BreadcrumbList sur la page datée ; retrait du type Event et de l'ancien EventCompleted non valide. Ne pas inventer d'heure de publication, d'organisateur, ni de prix. Open Graph et Twitter avec image de tirage existante.
- RSS `/resultats.xml` : six derniers résultats disposant d'une page détaillée, sans fausse date de publication.
- `robots.txt` : robots de recherche non bloqués pour les pages publiques ; blocages de robots d'entraînement conservés. Le fichier ne protège pas de l'accès non autorisé. `llms.txt` est une convention facultative et non un facteur de classement Google garanti.
- Mention de site indépendant, lien vers FDJ pour la vérification. Pas de prédiction garantie.
- Pas de changement de l'algorithme de traitement des tirages.

## Déploiement de test, avant la production
1. Conserver la sauvegarde du code, reverse proxy, base PostgreSQL/MongoDB et variables d'environnement sur le VPS. Ne pas recréer les volumes ni réinitialiser la base.
2. Le .env public ne contient aucun secret. Exécuter `python3 scripts/init-local-env.py` pour créer .env.local privé ; pour le VPS, copier .env.production.example en .env.production privé et renseigner vos paramètres existants. Générer une nouvelle clé JWT via `openssl rand -hex 48` seulement si vous acceptez la rotation. La rotation déconnectera les sessions existantes. Vérifier également tous les identifiants de base de données des Compose existants. Aucun ancien secret ne doit être publié.
3. Compiler et tester : `./mvnw -B test`, puis `./mvnw -B verify` avec les bases et services appropriés. En local/test, injecter une clé JWT de test distincte.
4. Si Apache/Traefik route actuellement l'accueil vers le conteneur front, il faut acheminer **l'URL exacte /** ainsi que les routes SEO vers Spring Boot. La V11 fournit l'override optionnel suivant :
   ```bash
   docker compose --env-file .env.local -f docker-compose.yml -f docker-compose.seo.yml config
   docker compose --env-file .env.local -f docker-compose.yml -f docker-compose.seo.yml up -d --build
   ```
   Pour la variante serveur, utiliser `docker compose --env-file .env.production -f docker-compose_serveur.yml -f docker-compose.seo.yml up -d --build` après validation de vos volumes, réseau monitoring_shared, variables, proxy TLS et routes existantes. Ne pas exécuter aveuglément en production. L'override Nginx route l'accueil, tirages, sitemap, RSS, robots, llms, images OG et API ; les autres pages restent statiques.
5. Le CSP de l'accueil SSR autorise uniquement les domaines tiers déjà utilisés pour carte et météo, sans autoriser de scripts inline. Tester les fonctions d'origine (modal, recherche date, carte, connexion, tickets, historique). Le fallback statique est volontairement conservé.
6. Lancer `python3 scripts/seo-smoke.py http://localhost:5500` sur staging. Une erreur 404 sur un résultat réel doit être vérifiée côté source DB. Ne pas publier si une régression est constatée.
7. Après déploiement, exécuter le même contrôle sur https://loto-tracker.fr.

## Google après mise en production
- Soumettre une fois https://loto-tracker.fr/sitemap.xml dans Search Console.
- Inspecter `/`, `/dernier-tirage` et le dernier vrai `/tirage/YYYY-MM-DD`, vérifier HTML exploré, URL canonique Google, indexabilité, accès sans JavaScript. Demander indexation sur les URL principales, sans répétition abusive.
- Vérifier les données structurées sur https://validator.schema.org/ ; utiliser le Rich Results Test pour les types pris en charge. WebPage n'implique pas de résultat enrichi.
- Comparer impressions, clics, CTR, positions moyennes et requêtes sur 28 jours et 90 jours, distinguer requêtes de marque / génériques.
- Core Web Vitals : LCP, INP, CLS à mesurer sur mobile ; optimiser les images historiques volumineuses et les scripts après mesure, sans altérer les fonctionnalités. Tester Lighthouse.
- Pour chaque nouveau tirage, vérifier la mise à jour des trois surfaces (accueil, /dernier-tirage, /tirage/date) et du sitemap, puis les données structurées.
- Ne pas utiliser l'API Google Indexing pour les pages de résultats de Loto : elle n'est pas prévue à cet usage. Aucun hack d'indexation, aucune garantie de délai.

## Limitations
Le ZIP exclut les dossiers de diplôme et de maquette, rapports, bases SQLite utilisateurs/tickets et pièces historiques non nécessaires à l'application, ainsi que les fichiers d’environnement privés. Le code de migration est conservé. Les secrets précédemment présents dans les sources ne doivent plus être utilisés. La compilation Maven n'a pas pu être effectuée dans l'environnement de préparation (téléchargement Maven indisponible). Les tests Java joints doivent être exécutés sur CI ou staging. Aucune mise en production n'est effectuée automatiquement.

Les CSV init/data des comptes, tickets et gains sont fournis vides, sans données personnelles. Le script init/05-db-init-sql.sh est destructif (TRUNCATE) : ne jamais lancer sur la base de production existante.
