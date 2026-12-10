#!/usr/bin/env bash
# Démarre le backend Django et le frontend React (macOS / Linux).
set -e
RACINE="$(cd "$(dirname "$0")" && pwd)"
PY=$(command -v python3 || command -v python || true)
[ -z "$PY" ] && { echo "Python 3.10+ est requis : https://www.python.org/downloads/"; exit 1; }
command -v npm >/dev/null || { echo "Node.js 18+ est requis : https://nodejs.org/"; exit 1; }

cd "$RACINE/backend-djezzy-main"
[ -d venv ] || { echo "[1/4] Création de l'environnement Python…"; "$PY" -m venv venv; }
# shellcheck disable=SC1091
source venv/bin/activate
echo "[2/4] Installation des dépendances Python…"
python -m pip install --disable-pip-version-check -q -r requirements.txt
echo "[3/4] Préparation de la base de données…"
python manage.py init_projet
python manage.py runserver 127.0.0.1:8000 &
BACK=$!
trap 'kill $BACK 2>/dev/null' EXIT INT TERM

cd "$RACINE/frontend_djezzy-main"
[ -d node_modules ] || { echo "[4/4] Installation des dépendances du frontend…"; npm install --no-audit --no-fund; }
echo
echo "Backend  : http://127.0.0.1:8000"
echo "Frontend : http://localhost:3000"
echo "Ctrl+C pour tout arrêter."
npm start
