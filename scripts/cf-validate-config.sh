#!/usr/bin/env bash

set -euo pipefail

if [[ $# -lt 1 ]]; then
  echo "Usage: $0 <wrangler-config-path>" >&2
  exit 1
fi

CONFIG_PATH="$1"

if [[ ! -f "${CONFIG_PATH}" ]]; then
  echo "❌ Wrangler config not found: ${CONFIG_PATH}" >&2
  exit 1
fi

require_binding() {
  local section_pattern="$1"
  local binding_pattern="$2"
  local description="$3"

  if ! rg -q "${section_pattern}" "${CONFIG_PATH}"; then
    echo "❌ Missing ${description} section in ${CONFIG_PATH}" >&2
    exit 1
  fi

  if ! rg -q "${binding_pattern}" "${CONFIG_PATH}"; then
    echo "❌ Missing ${description} binding in ${CONFIG_PATH}" >&2
    exit 1
  fi
}

require_binding '"d1_databases"[[:space:]]*:' '"binding"[[:space:]]*:[[:space:]]*"DB"' "D1"
require_binding '"r2_buckets"[[:space:]]*:' '"binding"[[:space:]]*:[[:space:]]*"IMAGES"' "R2"

if rg -q '"kv_namespaces"[[:space:]]*:' "${CONFIG_PATH}"; then
  require_binding '"kv_namespaces"[[:space:]]*:' '"binding"[[:space:]]*:[[:space:]]*"CACHE"' "KV (CACHE)"
fi

if ! rg -q '"NEXT_PUBLIC_SITE_URL"[[:space:]]*:[[:space:]]*"https?://[^"]+"' "${CONFIG_PATH}"; then
  echo "❌ Missing NEXT_PUBLIC_SITE_URL in ${CONFIG_PATH}" >&2
  exit 1
fi

if rg -q '"NEXT_PUBLIC_SITE_URL"[[:space:]]*:[[:space:]]*"https?://(localhost|127\.0\.0\.1|0\.0\.0\.0|example\.com)(:[0-9]+)?/?"' "${CONFIG_PATH}"; then
  echo "❌ NEXT_PUBLIC_SITE_URL points to a local or placeholder host in ${CONFIG_PATH}" >&2
  exit 1
fi

echo "==> validated Cloudflare bindings in ${CONFIG_PATH}"
