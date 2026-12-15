#!/usr/bin/env bash
# Update the live dashboard + analytics app only: backup → pull → install → schema → build → restart iqbrisk.
# Quiz funnel (iqbrisk-quiz.service) is not restarted.
# Run on the server:  sudo bash /srv/iqbrisk/app/deploy/deploy-app.sh
set -euo pipefail
. "$(dirname "$0")/lib.sh"

prepare_build ".next-app.tmp"
swap_and_restart "iqbrisk" ".next-app" ".next-app.tmp" 3000
echo "✓ Done (app)"
