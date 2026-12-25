#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

COMPOSE="docker compose -f docker-compose.prod.yml --env-file .env.prod"
BACKUP_DIR="${HOME:-.}/nutrirum-backups"
mkdir -p "$BACKUP_DIR"

echo "1/4 Sauvegarde rapide de la base PostgreSQL..."
$COMPOSE exec -T db pg_dump -U "${POSTGRES_USER:-nutrirum}" "${POSTGRES_DB:-nutrirum}" \
  > "$BACKUP_DIR/backup_$(date +%F_%H-%M).sql" || echo "Info: sauvegarde ignorée si DB non démarrée."

echo "2/4 Récupération des dernières modifications depuis GitHub..."
git pull origin main

echo "3/4 Reconstruction et redémarrage (données et SSL préservés)..."
$COMPOSE up -d --build

echo "4/4 Nettoyage des anciennes images Docker..."
docker image prune -f

echo "Mise à jour terminée ! Statut :"
$COMPOSE ps
