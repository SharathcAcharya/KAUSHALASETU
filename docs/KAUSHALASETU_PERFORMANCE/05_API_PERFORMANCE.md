# 05 — API & Server Performance Audit

## Verified Architecture
- **MongoDB Connection Pooling (`lib/db/mongodb.ts`):** Reuses `globalForMongo._mongoClientPromise` with `maxPoolSize: 10`, `serverSelectionTimeoutMS: 6000`, and automatic DNS fallback retry on `querySrv` / `ECONNREFUSED`. Cleans up failed promises on rejection so subsequent requests recover cleanly.
- **Firebase Admin Singleton (`lib/auth/firebase-admin.ts`):** Lazily initializes and caches `adminApp` using CommonJS `nodeRequire` for reliable Vercel serverless resolution.
- **External Packages (`next.config.ts`):** `serverExternalPackages: ["firebase-admin", "mongodb", "cloudinary"]` keeps heavy server SDKs out of bundled serverless chunks.
- **Security & Privacy Preserved:** Authenticated endpoints (`mine=true`, `scope=manage`, `Authorization` bearer requests) and private records remain uncached and protected by server-side RBAC.

## Local TTFB Measurements (`next start`)
- `/` Desktop: `13ms` | Mobile: `12ms`
- `/artisans` Desktop: `5ms`
- `/heritage` Desktop: `6ms`
- `/register/artisan` Desktop: `24ms`

## Remaining Limitations
- Real-world TTFB on Vercel serverless depends on region proximity between Vercel Functions and MongoDB Atlas cluster; verify cold-start latency via Vercel Speed Insights after deployment.
