#!/usr/bin/env bash
set -euo pipefail

# Safely restores Path B curated catalog data (ProblemSource, Problem, ProblemTopic,
# AssessmentChallenge) into a freshly migrated target PostgreSQL database (e.g. Neon DIRECT_URL),
# preserving 0 user/test accounts and refusing to overwrite populated databases.

DUMP_FILE="${1:-backups/capabl_path_b_catalog_20261212.dump}"
TARGET_URL="${DIRECT_URL:-${NEON_DIRECT_URL:-}}"

if [[ -z "$TARGET_URL" ]]; then
  echo "ERROR: Set DIRECT_URL (unpooled Neon connection string) before running this script." >&2
  exit 1
fi

if [[ ! -f "$DUMP_FILE" ]]; then
  echo "ERROR: Catalog dump file not found: $DUMP_FILE" >&2
  exit 1
fi

TARGET_NO_SCHEMA="${TARGET_URL%%\?*}"

echo "1. Applying Prisma schema migrations..."
DATABASE_URL="$TARGET_URL" DIRECT_URL="$TARGET_URL" npx prisma migrate deploy

echo "2. Checking target database safety invariants..."
EXISTING_COUNTS=$(psql "$TARGET_NO_SCHEMA" -t -A -c 'SELECT (SELECT COUNT(*) FROM "User"), (SELECT COUNT(*) FROM "Problem"), (SELECT COUNT(*) FROM "AssessmentChallenge");')
IFS='|' read -r USER_CNT PROBLEM_CNT CHALLENGE_CNT <<< "$EXISTING_COUNTS"

if [[ "${USER_CNT:-0}" -gt 0 || "${PROBLEM_CNT:-0}" -gt 0 || "${CHALLENGE_CNT:-0}" -gt 0 ]]; then
  echo "ABORT: Target database is NOT empty (User=$USER_CNT, Problem=$PROBLEM_CNT, AssessmentChallenge=$CHALLENGE_CNT)." >&2
  echo "Refusing to overwrite existing production data." >&2
  exit 1
fi

echo "3. Restoring Path B curated catalog (no test users/twins/submissions)..."
pg_restore --data-only --no-owner --no-acl --single-transaction --dbname="$TARGET_NO_SCHEMA" "$DUMP_FILE"

echo "4. Verifying restored catalog counts and integrity..."
psql "$TARGET_NO_SCHEMA" -c '
SELECT
  (SELECT COUNT(*) FROM "User") AS users,
  (SELECT COUNT(*) FROM "DigitalTwin") AS twins,
  (SELECT COUNT(*) FROM "ProblemSource") AS problem_sources,
  (SELECT COUNT(*) FROM "Problem") AS total_problems,
  (SELECT COUNT(*) FROM "Problem" WHERE "isRunnable" = true) AS runnable_problems,
  (SELECT COUNT(*) FROM "Problem" WHERE "isRunnable" = true AND difficulty = '\''Easy'\'') AS easy_runnable,
  (SELECT COUNT(*) FROM "Problem" WHERE "isRunnable" = true AND difficulty = '\''Medium'\'') AS medium_runnable,
  (SELECT COUNT(*) FROM "Problem" WHERE "metadataOnly" = true) AS metadata_only,
  (SELECT COUNT(*) FROM "ProblemTopic") AS problem_topics,
  (SELECT COUNT(*) FROM "AssessmentChallenge") AS challenges;
'
