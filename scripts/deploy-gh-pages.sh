#!/usr/bin/env bash
set -euo pipefail

ROOT="$(git rev-parse --show-toplevel)"
DOCS_DIR="$ROOT"
BUILD_DIR="$DOCS_DIR/build"
DISTRIBUTION_INPUT="${MAGLANE_DISTRIBUTION_REPO:-${MAGPIE_DISTRIBUTION_REPO:-}}"
if [ -z "$DISTRIBUTION_INPUT" ]; then
  DISTRIBUTION_INPUT="$ROOT/../maglane"
  if [ ! -e "$DISTRIBUTION_INPUT/.git" ]; then
    DISTRIBUTION_INPUT="$ROOT/../magpie"
  fi
fi

cd "$DOCS_DIR"

# Optional build settings, such as CLOUDFLARE_BEACON_TOKEN, from an untracked
# .env (see .env.example). Its values are exported, never printed.
if [ -f "$DOCS_DIR/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  . "$DOCS_DIR/.env"
  set +a
fi

npm run build

if ! distribution_repo="$(git -C "$DISTRIBUTION_INPUT" rev-parse --show-toplevel 2>/dev/null)"; then
  echo "Distribution repository not found: $DISTRIBUTION_INPUT" >&2
  echo "Clone maglane-io/maglane beside this repository or set MAGLANE_DISTRIBUTION_REPO." >&2
  exit 1
fi

publisher="$distribution_repo/scripts/publish-pages-artifact.sh"
if [ ! -f "$publisher" ]; then
  echo "Pages publisher not found: $publisher" >&2
  exit 1
fi

bash "$publisher" "$BUILD_DIR" docs "Deploy documentation"
