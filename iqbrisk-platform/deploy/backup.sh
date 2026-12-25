#!/usr/bin/env bash
# SQLite snapshot (safe while the app runs). Keeps 7 days and at most 10 snapshots locally.
# BACKUP_MIN_AGE_MIN=N: skip if the newest snapshot is younger than N minutes (used by deploys).
set -euo pipefail
# sudo from /root leaves this process in a directory iqbrisk cannot re-enter, and find then fails.
cd /
DB="${DATABASE_PATH:-/var/lib/iqbrisk/app.db}"
DIR=/var/backups/iqbrisk
[ -f "$DB" ] || { echo "No database yet, skipping backup"; exit 0; }

if [ -n "${BACKUP_MIN_AGE_MIN:-}" ] && [ -n "$(find "$DIR" -name 'app-*.db.gz' -mmin "-$BACKUP_MIN_AGE_MIN" -print -quit)" ]; then
  echo "Recent backup exists (<${BACKUP_MIN_AGE_MIN} min), skipping"
  exit 0
fi

STAMP=$(date -u +%Y%m%d-%H%M%S)
sqlite3 "$DB" ".backup '$DIR/app-$STAMP.db'"
gzip "$DIR/app-$STAMP.db"
find "$DIR" -name 'app-*.db.gz' -mtime +7 -delete
ls -1t "$DIR"/app-*.db.gz | tail -n +11 | xargs -r rm -f --
echo "Backup: $DIR/app-$STAMP.db.gz"
