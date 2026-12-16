#!/usr/bin/env bash
# Nightly SQLite backup. Takes a consistent snapshot with VACUUM INTO (safe while the app runs),
# keeps 14 days locally, and optionally copies to another machine.
# Cron (as the deploy user):  15 3 * * * /opt/reys/deploy/backup.sh >> /var/log/reys-backup.log 2>&1
set -euo pipefail
cd "$(dirname "$0")"

BACKUP_DIR="${BACKUP_DIR:-$PWD/backups}"
KEEP_DAYS="${KEEP_DAYS:-14}"
# Optional off-VM copy, e.g. REMOTE=backup@nas.lan:/volume1/reys
REMOTE="${REMOTE:-}"

mkdir -p "$BACKUP_DIR"
stamp="$(date +%Y-%m-%d_%H%M)"
name="reys-$stamp.db"

docker compose exec -T app node -e "
  const { createClient } = require('@libsql/client');
  const c = createClient({ url: 'file:/data/reys.db' });
  c.execute(\"VACUUM INTO '/data/$name'\").then(() => c.close());
"
docker compose cp "app:/data/$name" "$BACKUP_DIR/$name"
docker compose exec -T app rm -f "/data/$name"
gzip -f "$BACKUP_DIR/$name"

find "$BACKUP_DIR" -name 'reys-*.db.gz' -mtime +"$KEEP_DAYS" -delete

if [ -n "$REMOTE" ]; then
  rsync -a "$BACKUP_DIR/$name.gz" "$REMOTE/"
fi
echo "✓ Backup $BACKUP_DIR/$name.gz"
