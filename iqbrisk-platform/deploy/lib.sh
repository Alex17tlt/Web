#!/usr/bin/env bash
# Shared helpers for deploy-quiz.sh and deploy-app.sh.

APP_DIR=/srv/iqbrisk/app
REPO_DIR=/srv/iqbrisk/repo

[ "$(id -u)" -eq 0 ] || { echo "Run with sudo"; exit 1; }

CURRENT_STEP="start"
SERVICE_TOUCHED=0
step() { CURRENT_STEP="$1"; echo "→ $1"; }

# Make failures loud: without this, a failed build just ends the script silently
# and the old build (with the old .env) keeps running.
on_exit() {
  local code=$?
  [ "$code" -eq 0 ] && return 0
  echo "" >&2
  echo "✗ DEPLOY FAILED (exit $code) during: $CURRENT_STEP" >&2
  if [ "$SERVICE_TOUCHED" -eq 1 ]; then
    echo "  Service was stopped/started mid-deploy — check: systemctl status <unit>; journalctl -u <unit> -n 50" >&2
  else
    echo "  Service was NOT restarted; the old build is still running with the old .env." >&2
  fi
  rm -rf "$APP_DIR"/.next-*.tmp 2>/dev/null || true
}
trap on_exit EXIT

as_app() {
  sudo -u iqbrisk -H bash -c "set -euo pipefail; set -a; . /etc/iqbrisk/iqbrisk.env; set +a; cd $APP_DIR; $1"
}

# Backup → pull → install if needed → schema → build into a staging dist dir.
# Does not touch the running service's dist dir.
prepare_build() {
  local dist_tmp="$1"
  local asset_prefix="${2:-}"

  step "Backup"
  as_app "BACKUP_MIN_AGE_MIN=360 bash deploy/backup.sh"

  local prev_head new_head
  prev_head="$(git -C "$REPO_DIR" rev-parse HEAD 2>/dev/null || echo '')"
  step "Pull"
  as_app "git -C $REPO_DIR pull --ff-only"
  new_head="$(git -C "$REPO_DIR" rev-parse HEAD 2>/dev/null || echo '')"

  # Only run npm ci if node_modules is missing or dependencies changed
  if [ ! -d "$APP_DIR/node_modules" ] || \
     [ -z "$prev_head" ] || \
     git -C "$REPO_DIR" diff --name-only "$prev_head" "$new_head" 2>/dev/null | grep -E -q 'package(-lock)?\.json'; then
    step "Install"
    as_app "npm ci --include=dev --no-audit --no-fund"
  else
    step "Install (skipped, dependencies unchanged)"
  fi

  step "Schema"
  as_app "npm run db:push"

  step "Build ($dist_tmp)"
  as_app "rm -rf '$dist_tmp'"
  local build_ok=0
  if [ -n "$asset_prefix" ]; then
    as_app "NEXT_DIST_DIR='$dist_tmp' NEXT_ASSET_PREFIX=\"$asset_prefix\" NODE_OPTIONS='--max-old-space-size=1536' npm run build" && build_ok=1
  else
    as_app "NEXT_DIST_DIR='$dist_tmp' NODE_OPTIONS='--max-old-space-size=1536' npm run build" && build_ok=1
  fi
  # Next appends the custom distDir to tsconfig.json during build; keep the checkout clean.
  as_app "git -C $REPO_DIR checkout -- iqbrisk-platform/tsconfig.json"
  [ "$build_ok" -eq 1 ] || exit 1
}

# Swap the staged dist dir into place, restart only $1, and wait for its health endpoint.
swap_and_restart() {
  local unit="$1"
  local dist_target="$2"
  local dist_tmp="$3"
  local port="$4"

  systemctl cat "$unit" >/dev/null 2>&1 || {
    echo "Unit $unit is not installed. Copy deploy/systemd/* to /etc/systemd/system/ first."
    exit 1
  }

  step "Swap $dist_target and restart $unit"
  SERVICE_TOUCHED=1
  systemctl stop "$unit"
  rm -rf "${APP_DIR:?}/$dist_target"
  mv "$APP_DIR/$dist_tmp" "$APP_DIR/$dist_target"
  systemctl start "$unit"

  local ok=0
  for _ in $(seq 1 15); do
    if curl -fsS "http://127.0.0.1:$port/api/health" >/dev/null 2>&1; then
      ok=1
      break
    fi
    sleep 2
  done
  [ "$ok" -eq 1 ] || {
    echo "Health check on 127.0.0.1:$port failed. Check: journalctl -u $unit -n 50"
    exit 1
  }
  echo "✓ Healthy on 127.0.0.1:$port"
}
