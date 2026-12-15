#!/usr/bin/env bash
# Wipe the test database and start again with empty tables.
# Run on the server:  sudo bash /srv/iqbrisk/app/deploy/reset-db.sh
set -euo pipefail
[ "$(id -u)" -eq 0 ] || { echo "Run with sudo"; exit 1; }

echo "→ Stop"
systemctl stop iqbrisk iqbrisk-quiz

STAMP=$(date -u +%Y%m%d-%H%M%S)
DEST=/var/lib/iqbrisk/rehearsal/$STAMP
install -d -o iqbrisk -g iqbrisk -m 750 "$DEST"

echo "→ Move old database to $DEST"
shopt -s nullglob
files=(/var/lib/iqbrisk/app.db*)
if [ ${#files[@]} -eq 0 ]; then
  echo "  (no database file yet)"
else
  mv "${files[@]}" "$DEST/"
fi

echo "→ Create empty database"
sudo -u iqbrisk -H bash -c 'set -euo pipefail; set -a; . /etc/iqbrisk/iqbrisk.env; set +a; cd /srv/iqbrisk/app && npm run db:push'

echo "→ Start"
systemctl start iqbrisk iqbrisk-quiz
ok=0
for _ in $(seq 1 15); do
  if curl -fsS http://127.0.0.1:3000/api/health && curl -fsS http://127.0.0.1:3001/api/health; then
    echo
    ok=1
    break
  fi
  sleep 2
done
[ "$ok" -eq 1 ] || { echo "Services did not become healthy. Check: journalctl -u iqbrisk -u iqbrisk-quiz -n 50"; exit 1; }
echo "✓ Fresh database. Old copy: $DEST"
