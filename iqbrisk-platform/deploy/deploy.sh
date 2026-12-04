#!/usr/bin/env bash
# Update the live app: backup → pull → install → schema → build → restart.
# Run on the server:  sudo bash /srv/iqbrisk/app/deploy/deploy.sh
set -euo pipefail
[ "$(id -u)" -eq 0 ] || { echo "Run with sudo"; exit 1; }

as_app() {
  sudo -u iqbrisk -H bash -c "set -euo pipefail; set -a; . /etc/iqbrisk/iqbrisk.env; set +a; cd /srv/iqbrisk/app; $1"
}

echo "→ Backup"; as_app "bash deploy/backup.sh"

PREV_HEAD="$(git -C /srv/iqbrisk/repo rev-parse HEAD 2>/dev/null || echo '')"
echo "→ Pull"; as_app "git -C /srv/iqbrisk/repo pull --ff-only"
NEW_HEAD="$(git -C /srv/iqbrisk/repo rev-parse HEAD 2>/dev/null || echo '')"

# Only run npm ci if node_modules is missing or dependencies changed
if [ ! -d "/srv/iqbrisk/app/node_modules" ] || \
   [ -z "$PREV_HEAD" ] || \
   git -C /srv/iqbrisk/repo diff --name-only "$PREV_HEAD" "$NEW_HEAD" 2>/dev/null | grep -E -q 'package(-lock)?\.json'; then
  echo "→ Install"; as_app "npm ci --include=dev --no-audit --no-fund"
else
  echo "→ Install (skipped, dependencies unchanged)"
fi

echo "→ Schema"; as_app "npm run db:push"
echo "→ Build"; as_app "NODE_OPTIONS='--max-old-space-size=1536' npm run build"

if systemctl is-enabled --quiet iqbrisk 2>/dev/null; then
  echo "→ Restart"
  systemctl restart iqbrisk
  for _ in $(seq 1 15); do curl -fsS http://127.0.0.1:3000/api/health && echo && break; sleep 2; done
fi
echo "✓ Done"
