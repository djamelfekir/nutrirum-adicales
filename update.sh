#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

COMPOSE="docker compose -f docker-compose.prod.yml --env-file .env.prod"
BACKUP_DIR="${HOME:-.}/nutrirum-backups"
mkdir -p "$BACKUP_DIR"

on_error() {
  local exit_code=$?
  echo ""
  echo "ERREUR pendant la mise à jour (code $exit_code). État des conteneurs :"
  $COMPOSE ps || true
  echo "Derniers logs de nutrirum-api :"
  $COMPOSE logs --tail 60 backend || true
  exit "$exit_code"
}
trap on_error ERR

# Lecture sûre de POSTGRES_USER / POSTGRES_DB depuis .env.prod
PG_USER="nutrirum"
PG_DB="nutrirum"
if [ -f .env.prod ]; then
  u=$(grep -E '^POSTGRES_USER=' .env.prod | head -n1 | cut -d= -f2- | tr -d '\r"' || true)
  d=$(grep -E '^POSTGRES_DB=' .env.prod | head -n1 | cut -d= -f2- | tr -d '\r"' || true)
  [ -n "$u" ] && PG_USER="$u"
  [ -n "$d" ] && PG_DB="$d"
fi

if [ "${1:-}" != "--after-pull" ]; then
  echo "1/6 Sauvegarde rapide de la base PostgreSQL..."
  $COMPOSE exec -T db pg_dump -U "$PG_USER" "$PG_DB" \
    > "$BACKUP_DIR/backup_$(date +%F_%H-%M).sql" || echo "Info: sauvegarde ignorée si DB non démarrée."

  echo "2/6 Récupération des dernières modifications depuis GitHub..."
  git config core.fileMode false
  if ! git diff --quiet || ! git diff --cached --quiet; then
    echo "Info: modifications locales détectées sur des fichiers suivis -> sauvegarde via git stash (.env.prod non touché)."
    git stash push -m "auto-vps-$(date +%F_%H-%M)"
  fi
  OLD_SCRIPT_HASH=$(sha256sum update.sh | awk '{print $1}')
  git pull --ff-only origin main
  NEW_SCRIPT_HASH=$(sha256sum update.sh | awk '{print $1}')
  if [ "$OLD_SCRIPT_HASH" != "$NEW_SCRIPT_HASH" ]; then
    chmod +x update.sh
    echo "Info: update.sh a été mis à jour — relance avec la nouvelle version..."
    exec bash ./update.sh --after-pull
  fi
fi

echo "3/6 Reconstruction et démarrage des conteneurs (données et SSL préservés)..."
$COMPOSE up -d --build --remove-orphans

echo "4/6 Application automatique des migrations PostgreSQL (idempotentes)..."
for f in backend/db/migrations/*.sql; do
  [ -f "$f" ] || continue
  echo "  -> $f"
  $COMPOSE exec -T db psql -v ON_ERROR_STOP=1 -U "$PG_USER" "$PG_DB" < "$f"
done

echo "5/6 Rechargement de Caddy (évite les erreurs 502 après recréation de conteneur)..."
$COMPOSE restart caddy

echo "6/6 Vérification de santé de l'API backend..."
API_OK=0
for i in $(seq 1 15); do
  if $COMPOSE exec -T backend python -c "import urllib.request; print(urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=3).read().decode())" 2>/dev/null; then
    API_OK=1
    break
  fi
  sleep 2
done

if [ "$API_OK" -eq 0 ]; then
  echo "ERREUR : l'API backend ne répond pas ! Derniers logs de nutrirum-api :"
  $COMPOSE logs --tail 60 backend
  exit 1
fi

docker image prune -f >/dev/null 2>&1 || true

echo "Vérification publique HTTPS (Caddy -> API) :"
curl -fsS --max-time 10 https://api.nutrirum.adicales.com/health || echo "Attention : Caddy n'a pas encore répondu sur /health."
echo ""
echo "Statut des paiements :"
curl -sS --max-time 10 https://api.nutrirum.adicales.com/api/v1/payments/status || true
echo ""
echo "Mise à jour terminée ! Statut des conteneurs :"
$COMPOSE ps
