#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
CONFIG_PATH="$(bash "${SCRIPT_DIR}/cf-config.sh" prod)"
HASH_FILE="${REPO_ROOT}/.cache/cf-deploy/build-hash"
FORCE_BUILD="${FORCE_BUILD:-0}"

cd "${REPO_ROOT}"

echo "==> using wrangler config: ${CONFIG_PATH}"
bash "${SCRIPT_DIR}/cf-validate-config.sh" "${CONFIG_PATH}"

sha256() {
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum | awk '{print $1}'
  elif command -v shasum >/dev/null 2>&1; then
    shasum -a 256 | awk '{print $1}'
  else
    echo "❌ missing sha256sum/shasum; cannot compute build hash" >&2
    exit 1
  fi
}

compute_build_hash() {
  if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    echo "nogit"
    return
  fi

  local head diff_hash
  head="$(git rev-parse HEAD 2>/dev/null || echo unknown)"
  diff_hash="$(
    {
      git diff --binary HEAD -- 2>/dev/null || true
      printf '\n---staged---\n'
      git diff --binary --cached -- 2>/dev/null || true
      printf '\n---untracked---\n'
      git ls-files --others --exclude-standard 2>/dev/null || true
    } | sha256
  )"
  printf '%s-%s\n' "$head" "$diff_hash"
}

has_build_artifact() {
  [[ -f ".open-next/worker.js" ]] && [[ -d ".open-next/server-functions" ]]
}

current_hash="$(compute_build_hash)"
previous_hash=""
if [[ -f "${HASH_FILE}" ]]; then
  previous_hash="$(tr -d '[:space:]' < "${HASH_FILE}")"
fi

if [[ "${FORCE_BUILD}" != "1" ]] && [[ -n "${previous_hash}" ]] && [[ "${current_hash}" == "${previous_hash}" ]] && has_build_artifact; then
  echo "==> build unchanged (hash match), skipping build and deploying existing .open-next artifact"
else
  if [[ "${FORCE_BUILD}" == "1" ]]; then
    echo "==> FORCE_BUILD=1, rebuilding OpenNext bundle"
  else
    echo "==> build changed or no previous artifact, rebuilding OpenNext bundle"
  fi
  rm -rf .next .open-next
  # Filter known noisy upstream bundler warnings (Next/React/OpenNext bundles).
  npx opennextjs-cloudflare build 2> >(grep --line-buffered -vE '\[direct-eval\]|Using direct eval with a bundler is not recommended|https://esbuild\.github\.io/link/direct-eval|\[duplicate-case\]|This case clause will never be evaluated because it duplicates an earlier case clause|The earlier case clause is here:|Vectorize Index bindings do not support local development, and so parts of your Worker may not work correctly|You can set `remote: true` for the binding definition in your configuration file to access a remote version of the resource\.' >&2 || true)

  mkdir -p "$(dirname "${HASH_FILE}")"
  printf '%s\n' "${current_hash}" > "${HASH_FILE}"
  echo "==> saved build hash: ${current_hash}"
fi

echo "==> applying D1 schema"
npx wrangler d1 execute DB \
  --remote \
  --file="${REPO_ROOT}/db/schema.sql" \
  -c "${CONFIG_PATH}"

# Filter known noisy upstream bundler warnings (Next/React/OpenNext bundles).
npx opennextjs-cloudflare deploy -c "${CONFIG_PATH}" 2> >(grep --line-buffered -vE '\[direct-eval\]|Using direct eval with a bundler is not recommended|https://esbuild\.github\.io/link/direct-eval|\[duplicate-case\]|This case clause will never be evaluated because it duplicates an earlier case clause|The earlier case clause is here:|Vectorize Index bindings do not support local development, and so parts of your Worker may not work correctly|You can set `remote: true` for the binding definition in your configuration file to access a remote version of the resource\.' >&2 || true)
