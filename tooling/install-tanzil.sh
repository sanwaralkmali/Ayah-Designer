#!/usr/bin/env bash
# tooling/install-tanzil.sh — one-shot Tanzil Quran-Uthmani install.
#
# R11 (the corpus-install rule, ARCHITECTURE.md §0): bytes-only path.
# No LLM intermediary. The bytes flow:
#   tanzil.net → curl → /tmp/quran-uthmani.txt
#                     → node tanzil-to-json.mjs (deterministic transform)
#                     → data/quran-tanzil-uthmani.json
#                     → node normalize-corpus.mjs (deterministic normalize)
#                     → sha256sum
#                     → data/quran-corpus.sha256.txt
#
# G1 locks two specifics on top of OPEN-QUESTIONS.md Q1:
#   1. --max-time 60 — hanging downloads fail fast.
#   2. One atomic commit — git add both files together; user runs git commit.
#
# Re-run only when intentionally upgrading the corpus version. Both output files
# must be reviewed and committed in the same PR.

set -euo pipefail

cd "$(dirname "$0")/.."   # repo root

if [ -f data/quran-tanzil-uthmani.json ] && [ -f data/quran-corpus.sha256.txt ]; then
  echo "tanzil install: corpus already present at data/quran-tanzil-uthmani.json."
  echo "                Re-run with FORCE=1 to overwrite."
  if [ "${FORCE:-0}" != "1" ]; then
    exit 0
  fi
  echo "tanzil install: FORCE=1 — overwriting existing corpus."
fi

TMPFILE="$(mktemp)"
trap 'rm -f "$TMPFILE"' EXIT

# Tanzil download URL: Hafs Uthmani text-2 with marks (waqf U+06D6/D7/D8 + sajdah
# preserved). The license-agreement parameter `agree=true` is required by Tanzil.
URL="https://tanzil.net/pub/download/index.php?marks=true&sajdah=true&rub-el-hizb=false&quranType=uthmani&outType=txt-2&agree=true"

echo "tanzil install: fetching from tanzil.net (max-time 60s)..."
curl -fsSL --max-time 60 "$URL" -o "$TMPFILE"

# Sanity: file should be ≥ 1 MB (Hafs Uthmani is ~1.5 MB).
SIZE="$(wc -c <"$TMPFILE")"
if [ "$SIZE" -lt 1000000 ]; then
  echo "tanzil install: download too small ($SIZE bytes) — likely a license-form HTML response, not the corpus."
  echo "                Verify the URL still works at: https://tanzil.net/download/"
  exit 1
fi

echo "tanzil install: converting text-2 → JSON..."
node tooling/tanzil-to-json.mjs "$TMPFILE" > data/quran-tanzil-uthmani.json

echo "tanzil install: computing normalized SHA-256..."
node tooling/normalize-corpus.mjs data/quran-tanzil-uthmani.json | sha256sum | awk '{print $1}' > data/quran-corpus.sha256.txt

# Stage atomically. Two commits would create a window where the JSON could exist
# without its checksum (or vice versa) — a state CI can't validate.
git add data/quran-tanzil-uthmani.json data/quran-corpus.sha256.txt 2>/dev/null || true

echo
echo "tanzil install: ok"
echo "  corpus: $(wc -c <data/quran-tanzil-uthmani.json) bytes"
echo "  sha256: $(cat data/quran-corpus.sha256.txt)"
echo
echo "Both files staged. Now run:"
echo "  git commit -m 'data: install Tanzil Uthmani corpus + checksum'"
