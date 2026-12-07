#!/bin/sh
set -eu

MAX_LINES=400
ROOT=$(cd "$(dirname "$0")/.." && pwd)
cd "$ROOT"

oversized=$(git ls-files 'backend/*.cs' 'desktop/src/*.ts' | while read -r file; do
  lines=$(wc -l < "$file")
  if [ "$lines" -gt "$MAX_LINES" ]; then
    echo "$file : $lines lignes"
  fi
done)

if [ -n "$oversized" ]; then
  echo "Fichiers de plus de $MAX_LINES lignes :" >&2
  echo "$oversized" >&2
  exit 1
fi
