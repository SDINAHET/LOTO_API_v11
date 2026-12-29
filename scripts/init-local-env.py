#!/usr/bin/env python3
"""Create private local environment once. Never modify public .env."""
from pathlib import Path
import os
import secrets
base = Path(__file__).resolve().parents[1]
src = base / ".env"
dest = base / ".env.local"
text = src.read_text(encoding="utf-8").replace("JWT_SECRET=\n", "JWT_SECRET=" + secrets.token_hex(48) + "\n", 1)
try:
    fd = os.open(dest, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
except FileExistsError:
    print("Le fichier .env.local existe déjà ; conservé.")
else:
    with os.fdopen(fd, "w", encoding="utf-8") as file:
        file.write(text)
    print(".env.local créé, non suivi par Git (permissions 0600).")
