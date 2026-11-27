#!/bin/bash
# Whole pipeline: atlas apply steps + split + checks (build-all.sh) -> tab pages (tabs/build.js)
# -> the add-on layer from the 2026-11-25 handoff package (build/build_rel.py).
# Output to publish (repo root): index.html + burgundy.html, chablis.html, wines.html.
set -eo pipefail
cd "$(dirname "$0")"
bash build-all.sh | tail -1
node tabs/build.js | tail -1
for f in index burgundy chablis wines cellar; do cp tabs/out/$f.html build/original/$f.html; done
python3 -I build/build_rel.py
