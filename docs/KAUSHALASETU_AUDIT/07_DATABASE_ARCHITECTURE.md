# 07 — Database Architecture

- **Engine:** MongoDB Atlas (`mongodb` Node driver `^7.10.0`), database name `kaushalasetu` (`process.env.MONGODB_DB || "kaushalasetu"`, `lib/db/mongodb.ts#L52`).
- **Connection Pooling & DNS Fallback:** Global singleton `_mongoClientPromise` (`maxPoolSize: 10`, `serverSelectionTimeoutMS: 6000`), automatically falling back to `dns.setServers(["8.8.8.8", "1.1.1.1"])` on `querySrv` / `ECONNREFUSED` (`lib/db/mongodb.ts#L12-L32`) — verified necessary and working in local Windows network testing.
- **Actual Collections Verified in Atlas (`kaushalasetu`):** **10 collections** total (`ensureIndexes()` defines indexes for all 10 in `lib/db/collections.ts#L222-L266`).

---

## 1. Collection Inventory, Observed Live Counts & Indexes

| Collection | Live Docs | Sample Docs | Defined & Verified Indexes | Usage Status |
|---|---|---|---|---|
| `users` | `3` | `0` | `_id_`, `firebaseUid_1` (unique), `email_1` | Active (`users` created/updated in `/api/auth/session` & `/api/auth/register/customer`) |
| `artisans` | `6` | `4` | `_id_`, `userId_1`, `district_1_visibility_1_approvalStatus_1`, `craftCategories_1`, `name_text_nameKn_text_skills_text_location_text` | Active (4 seeded + 2 non-sample records) |
| `craftCategories` | `5` | `0` | `_id_`, `slug_1` (unique) | Active (read by `/api/categories`) |
| `heritageDesigns` | `2` | `2` | `_id_`, `designCode_1` (unique), `visibility_1_approvalStatus_1_isArchived_1`, `tags_1` | Active schema + samples (`0` non-sample docs) |
| `products` | `1` | `0` | `_id_`, `artisanId_1_isActive_1_createdAt_-1` | Active (`1` non-sample product verified) |
| `enquiries` | `0` | `0` | `_id_`, `artisanId_1_status_1_createdAt_-1`, `customerId_1_createdAt_-1` | Active routes & UI (`0` records in DB) |
| `orders` | `0` | `0` | `_id_`, `orderNumber_1` (unique), `artisanId_1_status_1` | Active routes & UI (`0` records in DB) |
| `services` | `0` | `0` | `_id_`, `artisanId_1_categorySlug_1_isActive_1` | **BACKEND ONLY** (schema/index only; UI/API embed `servicesOffered[]` on `artisans`) |
| `reviews` | `0` | `0` | `_id_`, `artisanId_1_createdAt_-1` | **BACKEND ONLY** (no API/UI exists) |
| `notifications` | `0` | `0` | `_id_`, `userId_1_isRead_1_createdAt_-1` | **BACKEND ONLY** (written best-effort in `POST /api/enquiries`, never read) |

---

## 2. Schema Observations & Index Risks
1. **Unindexed Queries:** `orders` misses an index on `customerId` (queried by `CustomerDashboardPage` via `GET /api/orders`); `artisans.managedByCoordinatorId` is unindexed; `artisans.userId` is non-unique (multiple documents per `userId` only prevented by application logic in `app/api/artisans/route.ts#L196`); `heritageDesigns.createdBy` and `heritageDesigns.artisanId` lack indexes.
2. **Code Collision Risk:** `designCode` (`KS-HER-XXXX`, `app/api/heritage/route.ts#L132-L133`), `referenceCode` (`KS-ENQ-XXXXX`, `app/api/enquiries/route.ts#L107`), and `orderNumber` (`KS-ORD-YYYY-XXXX`, `app/api/orders/route.ts#L98`) use `Math.random()` 4–5 digit suffixes without collision retry; `designCode` and `orderNumber` have unique indexes so a collision causes HTTP `500`.
3. **Referential Integrity:** MongoDB is schemaless at the DB tier; `artisanId`, `customerId`, `enquiryId`, and `userId` are application-level `ObjectId` references without transaction or cascade deletion. `ensureIndexes()` caches `indexesInitialized = true` in module memory (`lib/db/collections.ts#L238-L266`).

---

## 3. Entity-Relationship Diagram (Mermaid)

```mermaid
erDiagram
  USERS ||--o| ARTISANS : "has profile (userId)"
  USERS ||--o{ ENQUIRIES : "submits (customerId)"
  USERS ||--o{ ORDERS : "tracks (customerId - omitted by artisan UI)"
  USERS ||--o{ HERITAGE_DESIGNS : "creates (createdBy)"
  USERS ||--o{ NOTIFICATIONS : "receives (userId)"
  USERS ||--o{ REVIEWS : "writes (customerId)"
  ARTISANS ||--o{ PRODUCTS : "lists (artisanId)"
  ARTISANS ||--o{ SERVICES : "offers (artisanId - unused)"
  ARTISANS ||--o{ HERITAGE_DESIGNS : "attributed (artisanId)"
  ARTISANS ||--o{ ENQUIRIES : "receives (artisanId)"
  ARTISANS ||--o{ ORDERS : "fulfills (artisanId)"
  ARTISANS ||--o{ REVIEWS : "reviewed (artisanId)"
  ENQUIRIES ||--o| ORDERS : "converts to (enquiryId - unlinked in UI)"
  ORDERS ||--o| REVIEWS : "verified by (orderId - unused)"
  CRAFT_CATEGORIES ||--o{ ARTISANS : "categorizes (slug)"

  USERS {
    ObjectId _id
    string firebaseUid
    string email
    string role
    string accountType
    boolean registrationCompleted
  }
  ARTISANS {
    ObjectId _id
    ObjectId userId
    ObjectId managedByCoordinatorId
    string district
    string approvalStatus
    string visibility
  }
  HERITAGE_DESIGNS {
    ObjectId _id
    string designCode
    ObjectId createdBy
    ObjectId artisanId
    string visibility
    string approvalStatus
    boolean containsSensitiveInfo
    boolean isArchived
  }
  ENQUIRIES {
    ObjectId _id
    string referenceCode
    ObjectId customerId
    ObjectId artisanId
    string status
  }
  ORDERS {
    ObjectId _id
    string orderNumber
    ObjectId enquiryId
    ObjectId customerId
    ObjectId artisanId
    string status
  }
```
