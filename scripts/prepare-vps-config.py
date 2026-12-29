#!/usr/bin/env python3
"""Import the existing VPS configuration without changing databases or printing secrets."""
import argparse
import getpass
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent.parent


def run(args, data=None):
    return subprocess.run(args, input=data, text=True, capture_output=True, cwd=ROOT, timeout=60)


def compose_config(path, env_file):
    result = run(["docker", "compose", "--env-file", str(env_file), "-f", str(path),
                  "config", "--format", "json"])
    if result.returncode:
        raise ValueError("Impossible de lire la configuration Compose ; vérifier le fichier et Docker.")
    return json.loads(result.stdout)


def get_jwt(env_file):
    # Use Compose's actual dotenv parser, rather than sourcing shell code.
    if env_file.is_file():
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "jwt.yml"
            path.write_text('services:\n  config:\n    image: scratch\n    environment:\n'
                            '      JWT_SECRET: "${JWT_SECRET:-}"\n')
            try:
                secret = compose_config(path, env_file)["services"]["config"]["environment"]["JWT_SECRET"]
                if secret and len(secret.encode()) >= 32:
                    return secret
            except (ValueError, KeyError, TypeError):
                pass
    secret = getpass.getpass("Clé JWT actuelle (ne pas la communiquer) : ")
    if len(secret.encode()) < 32:
        raise ValueError("Clé JWT manquante ou trop courte (32 octets minimum).")
    return secret


def load_legacy(path):
    services = compose_config(path, Path("/dev/null"))["services"]
    backend = services["backend"]["environment"]
    mongo = services["mongodb"]["environment"]
    pg = services["postgres"]["environment"]
    return {
        "mongo_uri": backend["SPRING_DATA_MONGODB_URI"],
        "mongo_user": mongo["MONGO_INITDB_ROOT_USERNAME"],
        "mongo_password": mongo["MONGO_INITDB_ROOT_PASSWORD"],
        "pg_url": backend["SPRING_DATASOURCE_URL"],
        "pg_user": backend["SPRING_DATASOURCE_USERNAME"],
        "pg_password": backend["SPRING_DATASOURCE_PASSWORD"],
        "pg_init_user": pg["POSTGRES_USER"],
        "pg_init_password": pg["POSTGRES_PASSWORD"],
    }


def manual_config():
    mongo_user = input("Utilisateur MongoDB existant [mongo] : ").strip() or "mongo"
    mongo_password = getpass.getpass("Mot de passe MongoDB existant : ")
    pg_user = input("Utilisateur PostgreSQL existant [postgres] : ").strip() or "postgres"
    pg_password = getpass.getpass("Mot de passe PostgreSQL existant : ")
    if not mongo_password or not pg_password:
        raise ValueError("Les mots de passe existants sont nécessaires.")
    uri = f"mongodb://{quote(mongo_user, safe='')}:{quote(mongo_password, safe='')}@mongodb:27017/lotodb?authSource=admin"
    return dict(mongo_uri=uri, mongo_user=mongo_user, mongo_password=mongo_password,
                pg_url="jdbc:postgresql://postgres:5432/lotodb", pg_user=pg_user,
                pg_password=pg_password, pg_init_user=pg_user, pg_init_password=pg_password)


def mongo_count(project, uri):
    # URI is passed on stdin, not on the command line.
    js = ("const uri = require('fs').readFileSync(0,'utf8');"
          "const db = connect(uri).getSiblingDB('lotodb');"
          "print('LOTO_COUNT=' + db.historique.countDocuments({}));")
    result = run(["docker", "exec", "-i", f"{project}-mongodb-1",
                  "mongosh", "--nodb", "--quiet", "--eval", js], uri)
    match = re.search(r"LOTO_COUNT=(\d+)", result.stdout)
    if result.returncode or not match:
        raise ValueError("Authentification MongoDB refusée ou conteneur indisponible. "
                         "Vérifier les anciens identifiants ; option --manual.")
    return int(match.group(1))


def pg_check(project, user, password):
    if "\n" in password or "\r" in password:
        raise ValueError("Mot de passe PostgreSQL multiligne non pris en charge.")
    result = run(["docker", "exec", "-i", f"{project}-postgres-1", "sh", "-c",
                  'IFS= read -r PGPASSWORD; export PGPASSWORD; '
                  'exec psql -w -h postgres -U "$1" -d lotodb -tAc "SELECT 1"',
                  "check", user], password + "\n")
    if result.returncode or result.stdout.strip() != "1":
        raise ValueError("Authentification PostgreSQL refusée ou conteneur indisponible. "
                         "Vérifier les anciens identifiants ; option --manual.")


def java_value(value):
    value = str(value).replace("\\", "\\\\").replace("\n", "\\n").replace("\r", "\\r").replace("\t", "\\t")
    if value.startswith(" "):
        value = "\\" + value
    return value


def raw_env(values):
    if any("\n" in str(v) or "\r" in str(v) for v in values.values()):
        raise ValueError("Les secrets multilignes ne sont pas pris en charge.")
    return "".join(f"{k}={v}\n" for k, v in values.items())


def write_config(target, cfg, jwt):
    if target.exists():
        raise ValueError(f"{target.name} existe déjà ; le sauvegarder avant toute nouvelle migration.")
    props = {
        "spring.data.mongodb.uri": cfg["mongo_uri"],
        "spring.datasource.url": cfg["pg_url"],
        "spring.datasource.username": cfg["pg_user"],
        "spring.datasource.password": cfg["pg_password"],
        "JWT_SECRET": jwt,
        "app.jwtSecret": jwt,
        "jwt.secret": jwt,
    }
    files = {
        "application-vps.properties": "".join(f"{k}={java_value(v)}\n" for k, v in props.items()),
        "mongodb.conf": raw_env({"MONGO_INITDB_ROOT_USERNAME": cfg["mongo_user"],
                                 "MONGO_INITDB_ROOT_PASSWORD": cfg["mongo_password"]}),
        "postgres.conf": raw_env({"POSTGRES_USER": cfg["pg_init_user"],
                                  "POSTGRES_PASSWORD": cfg["pg_init_password"]}),
        "ai.conf": raw_env({"MONGO_URI": cfg["mongo_uri"]}),
    }
    # Files and directory are private; no secrets are copied into src/ or Git.
    with tempfile.TemporaryDirectory(dir=target.parent, prefix=".vps-setup-") as tmp:
        stage = Path(tmp) / "config"
        stage.mkdir(mode=0o700)
        for name, content in files.items():
            fd = os.open(stage / name, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
            with os.fdopen(fd, "w") as out:
                out.write(content)
        stage.rename(target)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--legacy-compose", type=Path, default=ROOT / "docker-compose_serveur.v10-local.yml")
    parser.add_argument("--jwt-env-file", type=Path, default=ROOT / ".env")
    parser.add_argument("--project-name", default="loto_api_prod")
    parser.add_argument("--manual", action="store_true", help="Saisir les identifiants existants sans les afficher")
    args = parser.parse_args()
    target = ROOT / ".vps"
    if target.exists():
        raise ValueError(".vps existe déjà ; sauvegarder ce répertoire privé avant de recommencer.")
    cfg = manual_config() if args.manual else load_legacy(args.legacy_compose.resolve())
    jwt = get_jwt(args.jwt_env_file.resolve())
    count = mongo_count(args.project_name, cfg["mongo_uri"])
    if count == 0:
        raise ValueError("Aucun tirage dans lotodb.historique : arrêt pour éviter une mauvaise base.")
    # Validate root credentials separately before using them as container initialization settings.
    root_uri = ("mongodb://" + quote(cfg["mongo_user"], safe="") + ":" +
                quote(cfg["mongo_password"], safe="") + "@mongodb:27017/lotodb?authSource=admin")
    mongo_count(args.project_name, root_uri)
    pg_check(args.project_name, cfg["pg_user"], cfg["pg_password"])
    pg_check(args.project_name, cfg["pg_init_user"], cfg["pg_init_password"])
    write_config(target, cfg, jwt)
    print(f"MongoDB : {count} tirages ; PostgreSQL : connexion OK.")
    print("Configuration privée .vps créée. Aucun conteneur ni donnée modifié.")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, KeyError, subprocess.TimeoutExpired) as exc:
        # Never log Docker responses, URIs or credential values.
        if isinstance(exc, ValueError):
            print(str(exc), file=__import__("sys").stderr)
        else:
            print("Migration interrompue : vérifier Docker, les fichiers et les conteneurs existants.", file=__import__("sys").stderr)
        raise SystemExit(1)
