#!/usr/bin/env bash
# tooling/check-corpus-checksum.sh — runs in `next build`'s prebuild + on every CI job.
# See ARCHITECTURE.md §6.3.2 [G2 locked].
#
# Compares the SHA-256 of normalize(corpus) against the pinned value in
# data/quran-corpus.sha256.txt. Drift fails the build.

set -euo pipefail

cd "$(dirname "$0")/.."

CORPUS=data/quran-tanzil-uthmani.json
EXPECTED_FILE=data/quran-corpus.sha256.txt

if [ ! -f "$CORPUS" ]; then
  echo "check-corpus: $CORPUS missing. Run: npm run install-tanzil"
  exit 1
fi
if [ ! -f "$EXPECTED_FILE" ]; then
  echo "check-corpus: $EXPECTED_FILE missing. Run: npm run install-tanzil"
  exit 1
fi

EXPECTED="$(cat "$EXPECTED_FILE")"
ACTUAL="$(node tooling/normalize-corpus.mjs "$CORPUS" | sha256sum | awk '{print $1}')"

if [ "$EXPECTED" != "$ACTUAL" ]; then
  echo "check-corpus: CHECKSUM MISMATCH"
  echo "  expected: $EXPECTED"
  echo "  actual:   $ACTUAL"
  echo
  echo "If this is a deliberate corpus update, re-run tooling/install-tanzil.sh"
  echo "and commit BOTH data/quran-tanzil-uthmani.json AND data/quran-corpus.sha256.txt."
  exit 1
fi

echo "check-corpus: ok ($EXPECTED)"
