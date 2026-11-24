#!/usr/bin/env bash
# Update the live app: backup → pull → install → schema → build → restart.
# Run on the server:  sudo bash /srv/iqbrisk/app/deploy/deploy.sh
set -euo pipefail
[ "$(id -u)" -eq 0 ] || { echo "Run with sudo"; exit 1; }

as_app() {
  sudo -u iqbrisk -H bash -c "set -euo pipefail; set -a; . /etc/iqbrisk/iqbrisk.env; set +a; cd /srv/iqbrisk/app; $1"
}

echo "→ Backup";  as_app "bash deploy/backup.sh"
echo "→ Pull";    as_app "git -C /srv/iqbrisk/repo pull --ff-only"
echo "→ Install"; as_app "npm ci --include=dev --no-audit --no-fund"
echo "→ Schema";  as_app "npm run db:push"
echo "→ Build";   as_app "npm run build"

if systemctl is-enabled --quiet iqbrisk 2>/dev/null; then
  echo "→ Restart"
  systemctl restart iqbrisk
  for _ in $(seq 1 15); do curl -fsS http://127.0.0.1:3000/api/health && echo && break; sleep 2; done
fi
echo "✓ Done"