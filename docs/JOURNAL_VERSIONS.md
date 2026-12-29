# Journal de versions – Loto Tracker

Ce fichier accompagne chaque changement. Le numéro dans VERSION et la version publique dans /version.json sont mis à jour à chaque livraison. Les modifications de code correspondent à des commits Git identifiables. Les dates correspondent aux dates de livraison, pas aux dates de publication de tirage.

| Version | Branche | Date | Modifications | Validation |
|---|---|---|---|---|
| 10 | dépôt LOTO_API_v10 | état de départ | Application Spring Boot, PostgreSQL, MongoDB, frontend JavaScript, pages résultats dynamiques, Docker | Référence fournie par Stéphane |
| 11.0.0 | main | 29/12/2026 | SSR accueil, URLs canoniques, JSON-LD, sitemap résultats réels, RSS, robots, llms.txt, tests SEO et guide | 479 fichiers vérifiés, JS/syntaxe OK, Maven indisponible |
| 11.0.1 | main | 29/12/2026 | .env public sans secrets, script .env.local privé, variables de production séparées, journal intégré et version.json | Vérifications statiques et script de configuration |

| 11.0.2 | main | 29/12/2026 | Correction CI : Testcontainers 1.21.4 (Docker API moderne), retrait du transport docker-java 3.3.6 forcé, YAML Matrix corrigé, audits exploratoires manuels, schéma de base CI isolé et exécution réelle de Maven verify. Tests locaux XML/YAML validés ; résultat CI encore en attente. |

| 11.0.3 | main | 29/12/2026 | Fixtures MongoDB uniquement CI ; tests Playwright et route API actualisés | 11.0.2 : 182 tests Maven réussis ; JS/YAML valides ; E2E à confirmer |

| 11.0.4 | main | 29/12/2026 | Test d'historique avec fixture MongoDB, véritable 404 canonique, fixture Playwright à minuit Paris | 11.0.3 : 182/182 Maven, 212/213 Failsafe ; nouvelle CI à confirmer |

| 11.0.5 | main | 29/12/2026 | Ubuntu 24.04 LTS pour Playwright 1.59.0, job frontend indépendant | 11.0.4 : 395/395 Java, intégration Docker OK ; navigateur à confirmer |

| 11.0.6 | main | 29/12/2026 | Scheduling conditionnel, CI sans imports automatiques, contrôle fixture API | 11.0.5 : Chromium OK, 14/18 Playwright ; nouvelle CI à confirmer |

| 11.0.7 | main | 29/12/2026 | Test de scheduling isolé des variables globales CI, défaut production vérifié | CI à confirmer |

| 11.0.8 | main | 29/12/2026 | Configuration VPS dans application-vps.properties ; migration contrôlée des identifiants V10 ; aucun changement de données | Tests statiques et tests Python avec Docker simulé ; validation réelle VPS/CI à confirmer |

| 11.0.9 | main | 29/12/2026 | Interface compacte : un seul détail/modal par carte, suppression du résumé visible redondant, URL SEO préservées | Syntaxe JS, 12 assertions locales ; Playwright à confirmer en CI |

| 11.1.0-feat2.1 | feat2 | 29/12/2026 | Carte de démonstration retirée ; résultats élargis ; météo conservée | Tests statiques JS/HTML/CSS ; CI navigateur à confirmer |

## Politique de versions
- main : versions de référence à tester avant déploiement.
- feat/* : travaux et essais, ne jamais les fusionner automatiquement vers main.
- 11.0.x : corrections et maintenance de V11.
- 11.x.0 : nouvelles fonctionnalités et interfaces.
- Chaque livraison : VERSION, version.json, CHANGELOG.md, JOURNAL_VERSIONS.md, tests et archive si demandée.

## Configuration publique / privée
Le .env suivi est une configuration d'apprentissage sans clé JWT, mots de passe réels ni coordonnées de production. Il permet de créer un fichier local privé avec `python3 scripts/init-local-env.py`. Depuis 11.0.8, le serveur utilise `.vps/application-vps.properties` et des fichiers privés réservés aux conteneurs de bases ; voir [migration VPS](VPS_PROPERTIES_V11.md). Importer les identifiants existants, sans changer les mots de passe ni la clé JWT. Ne jamais déposer ces fichiers privés sur GitHub.
