---
name: cloudflare-ops
description: Cloudflare resource ids and API paths for this repo (Worker, Workers Builds, D1, KV, logs). Use before any Cloudflare MCP call, deploy or build check, or Worker log query.
---

# Cloudflare resources

For the Cloudflare MCP connector; ids are not secrets.

- Worker `poe2-companion` (Workers Builds trigger `644dbf85-0ad6-4214-b4a1-fdf10ec0d620`; build vars and deploy command live there, not in the repo)
- D1 `poe2-shares` `c32f66a9-4cb0-4bbe-bc51-9b9544912a33`
- KV `poe2-cache` `25370931f834485598dc04b4384e9c4e`

The deploy command runs `d1 migrations apply` before `wrangler deploy`.

## API paths

- Latest builds: `GET /accounts/{id}/builds/workers/515e3760beb8433b8eb69c7b35964333/builds` (Worker script tag; the trigger and script-name paths return 404 or an empty list).
- Build detail and logs: `/accounts/{id}/builds/builds/{uuid}` and `/logs`.
- Worker logs: `/workers/observability/telemetry/query`.

Keep each MCP call under 60 s (one status check per call, no long poll loops).
