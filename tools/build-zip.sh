#!/usr/bin/env bash
# Build the upload ZIP for the add-on stores (AMO, Chrome Web Store).
# Usage: tools/build-zip.sh
set -euo pipefail

cd "$(dirname "$0")/.."

version=$(node -p "require('./manifest.json').version")
out="dist/better-youtube-v${version}.zip"

rm -f "$out"
mkdir -p dist

# Only runtime files ship. manifest.json must sit at the ZIP root, so pass the
# paths themselves instead of zipping the repo folder.
zip -rq -9 -X "$out" manifest.json content icons popup

echo "Built $out"
unzip -l "$out"
