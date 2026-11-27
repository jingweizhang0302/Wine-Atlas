#!/bin/bash
# Full build, then split into the Burgundy and Chablis atlases, then check the split.
set -eo pipefail
cd "$(dirname "$0")"
for i in "" 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41 42 43 44 45 46; do node audit/apply$i.js >/dev/null; done
cp cote-dor-atlas.html audit/atlas.full.html
export HAK0=$(node split/hak.js audit/atlas.full.html 2>/dev/null | tail -1)
node split/split.js audit/atlas.full.html split/out "${CHABLIS_URL:-https://claude.ai/artifact/KFCUYhMYWP3xYMV8p2A7CQ}"
node split/check.js audit/atlas.full.html split/out | tail -3
cp split/out/burgundy.html cote-dor-atlas.html; cp split/out/chablis.html chablis-atlas.html
