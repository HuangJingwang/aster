# Aster Interactions Worker (Cloudflare Workers + D1)

Free serverless like & view counter backing Aster's static Next.js site (`https://www.asterh.me`).

- **Zero server cost**: runs on Cloudflare Workers Free Plan (100k req/day) + D1 Free Plan.
- **Privacy-friendly rate limiting**: hashes visitor IPs daily with SHA-256 (`day:ip`) — raw IPs are never stored.
- **Endpoints**:
  - `GET /health`
  - `GET /likes/:targetType/:targetId` -> `{ count, clicksToday, remainingToday, rateLimited }`
  - `POST /likes/:targetType/:targetId` -> `{ count, clicksToday, remainingToday, rateLimited }`
  - `POST /views/:targetType/:targetId` -> `{ count }`

## One-time Deployment

```bash
cd workers/interactions-worker
npx wrangler login
npx wrangler d1 create aster-interactions-db
# Paste returned database_id into wrangler.toml
npx wrangler d1 execute aster-interactions-db --remote --file=./schema.sql
npx wrangler deploy
```

Then configure the Worker URL on Vercel (`NEXT_PUBLIC_INTERACTION_BASE_URL=https://aster-interactions.<subdomain>.workers.dev`) or update `DEFAULT_INTERACTION_BASE_URL` in `apps/web/src/lib/interaction-client.ts`.
