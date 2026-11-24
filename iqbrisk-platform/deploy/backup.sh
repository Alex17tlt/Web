#!/usr/bin/env bash
# SQLite snapshot (safe while the app runs). Keeps 14 days locally.
set -euo pipefail
DB="${DATABASE_PATH:-/var/lib/iqbrisk/app.db}"
DIR=/var/backups/iqbrisk
[ -f "$DB" ] || { echo "No database yet, skipping backup"; exit 0; }

STAMP=$(date -u +%Y%m%d-%H%M%S)
sqlite3 "$DB" ".backup '$DIR/app-$STAMP.db'"
gzip "$DIR/app-$STAMP.db"
find "$DIR" -name 'app-*.db.gz' -mtime +14 -delete
echo "Backup: $DIR/app-$STAMP.db.gz"

# Off-server copy (Part 5): uncomment once rclone is configured
# rclone copy "$DIR/app-$STAMP.db.gz" offsite:iqbrisk-backups/