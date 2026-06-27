#!/usr/bin/env bash
# Push server secrets from supabase/functions/.env to the linked Supabase
# project. Skips blanks, comments, and runtime-injected SUPABASE_* vars.
#
# Run from the backend/ directory (paths are relative to it).
# Usage:  (cd backend && bash scripts/set-supabase-secrets.sh [path/to/.env])
set -euo pipefail

ENV_FILE="${1:-supabase/functions/.env}"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "Env file not found: $ENV_FILE (copy supabase/functions/.env.example first)" >&2
  exit 1
fi

skip_re='^(SUPABASE_URL|SUPABASE_SERVICE_ROLE_KEY|SUPABASE_ANON_KEY)$'
pairs=()

while IFS= read -r line || [[ -n "$line" ]]; do
  line="${line#"${line%%[![:space:]]*}"}"   # ltrim
  [[ -z "$line" || "$line" == \#* ]] && continue
  [[ "$line" != *=* ]] && continue
  name="${line%%=*}"
  value="${line#*=}"
  name="$(echo -n "$name" | xargs)"
  value="${value%\"}"; value="${value#\"}"
  value="${value%\'}"; value="${value#\'}"
  [[ -z "$value" ]] && continue
  if [[ "$name" =~ $skip_re ]]; then
    echo "skip   $name (runtime-provided)"
    continue
  fi
  pairs+=("$name=$value")
  echo "set    $name"
done < "$ENV_FILE"

if [[ ${#pairs[@]} -eq 0 ]]; then
  echo "Nothing to push (all values blank or skipped)."
  exit 0
fi

supabase secrets set "${pairs[@]}"
