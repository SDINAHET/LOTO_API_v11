# Déploiement VPS V11.0.8 — configuration Spring Boot privée

La V11 ne doit pas remplacer les identifiants des bases existantes par ceux du `.env` de développement. La configuration serveur utilise désormais `.vps/application-vps.properties` (monté en lecture seule). Les fichiers `.vps/mongodb.conf`, `.vps/postgres.conf` et `.vps/ai.conf` sont réservés aux conteneurs correspondants ; ils ne sont pas la configuration du backend. Aucun de ces fichiers ne doit être publié. Docker Compose avec prise en charge de `env_file.format: raw` est nécessaire (Compose 2.30+).

## Migration depuis V10/V11 sur le VPS existant

Les conteneurs PostgreSQL et MongoDB doivent être démarrés et utiliser les répertoires existants. Ne pas faire `down -v`, ne pas changer les mots de passe ni exécuter des scripts d'initialisation. Vérifier `/data/docker/postgres/PG_VERSION` et `/data/docker/mongodb/WiredTiger` avant tout démarrage si les conteneurs sont arrêtés.

Le fichier local `docker-compose_serveur.v10-local.yml` doit provenir de la configuration V10 **qui fonctionnait avec ces mêmes bases**. Si celui du dépôt V10 correspond à votre ancienne configuration, l'import est possible avec :

```bash
git fetch --no-tags https://github.com/SDINAHET/LOTO_API_v10.git main
(umask 077; git show FETCH_HEAD:docker-compose_serveur.yml > docker-compose_serveur.v10-local.yml)
```

Si le fichier a déjà été sauvegardé, ne pas l'écraser. Puis :

```bash
python3 scripts/prepare-vps-config.py
```

Le script importe la clé JWT existante depuis le fichier local `.env` (option `--jwt-env-file .env.production` si nécessaire), ou la demande sans affichage. Il vérifie le nombre de tirages MongoDB et exécute SELECT 1 dans PostgreSQL, avant de créer `.vps` avec permissions privées. Il n'écrit pas dans les bases et ne lance aucun conteneur. En cas d'échec d'identifiants, retrouver les identifiants réels de l'installation historique puis relancer avec `--manual`. Ne pas réinitialiser les mots de passe, ni fournir les secrets dans un ticket.

```bash
docker compose --env-file /dev/null -f docker-compose_serveur.yml config --quiet
docker compose --env-file /dev/null -f docker-compose_serveur.yml up -d --build --no-deps backend frontend
```

Attendre la disponibilité de Spring Boot, puis vérifier :

```bash
curl -fsS --max-time 40 http://127.0.0.1:8082/api/historique/last6
curl -fsS -o /dev/null -w 'HTTP %{http_code}\n' --max-time 40 http://127.0.0.1:8082/dernier-tirage
```

Vérifier ensuite les URL publiques, la connexion utilisateur et le scraping existant. Ne pas supprimer `.vps` lors des mises à jour. Pour une relance ultérieure de l'ensemble, vérifier les volumes puis utiliser `docker compose --env-file /dev/null -f docker-compose_serveur.yml up -d --pull never`. Cela peut recréer les services dont la configuration a changé ; la première migration ne touche qu'au backend/frontend.

Si `.vps` existe déjà, le script refuse de l'écraser. Sauvegarder le dossier de manière privée avant une nouvelle migration. La création d'une base neuve / la rotation des identifiants relèvent d'une procédure distincte.
