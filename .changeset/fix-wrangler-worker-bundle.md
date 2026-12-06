---
"qiaomu-blog-opensource": patch
---

Fix Cloudflare deployment/runtime issues: add a `server-only` Wrangler alias shim for worker bundling, validate KV namespace binding name (`CACHE`) when present, and remove an invalid `settings(category)` index from schema migration (the project uses `site_settings`).
