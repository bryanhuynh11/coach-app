#!/usr/bin/env bash
# Build the static app (reads .env.local for Supabase settings) and copy it into the portfolio repo.
set -euo pipefail
cd "$(dirname "$0")/.."
DEST="${1:-../bryanhuynh11.github.io/coach}"
npm run build
rm -rf "$DEST"
cp -R out "$DEST"
echo
echo "Copied to $DEST. To publish:"
echo "  cd $(dirname "$DEST") && git add coach && git commit -m 'Update coach app' && git push"
