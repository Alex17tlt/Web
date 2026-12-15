#!/usr/bin/env bash
# Update the live quiz funnel only: backup → pull → install → schema → build → restart iqbrisk-quiz.
# Dashboard + analytics (iqbrisk.service) is not restarted.
# Run on the server:  sudo bash /srv/iqbrisk/app/deploy/deploy-quiz.sh
set -euo pipefail
. "$(dirname "$0")/lib.sh"

# Matches NEXT_ASSET_PREFIX in deploy/systemd/iqbrisk-quiz.service.
APP_URL_VAL="$(sudo -u iqbrisk -H bash -c 'set -a; . /etc/iqbrisk/iqbrisk.env; set +a; printf %s "${APP_URL:-}"')"
QUIZ_ASSET_PREFIX="${APP_URL_VAL%/}/_quiz"

prepare_build ".next-quiz.tmp" "$QUIZ_ASSET_PREFIX"
swap_and_restart "iqbrisk-quiz" ".next-quiz" ".next-quiz.tmp" 3001
echo "✓ Done (quiz)"
