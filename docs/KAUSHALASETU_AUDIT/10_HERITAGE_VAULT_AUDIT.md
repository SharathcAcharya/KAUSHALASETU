# 10 — Digital Heritage Vault Audit

Inspected files: `app/heritage/page.tsx`, `app/heritage/[id]/page.tsx`, `app/api/heritage/route.ts`, `app/api/heritage/[id]/route.ts`, `lib/validators/schemas.ts#L48-L73`, `lib/db/seed-data.ts#L199-L246`.

---

## 1. Data Model & Privacy Architecture
Each heritage record (`HeritageDesignDoc`, `lib/db/collections.ts#L110-L133`) contains:
- `designCode` (`KS-HER-XXXX`), `title`, optional `titleKn`, `craftCategory`, `description`, `photos[]` (`url`, `caption`, optional `isRedacted` field), `attribution`, `approximateYear`, `notebookReference`, `materialsOrDetails`, `tags[]`, `visibility` (`"private" | "public"`), `approvalStatus` (`"draft" | "pending_review" | "approved"`), `containsSensitiveInfo` (boolean), `redactionNotes`, `isArchived`, `isSample`, timestamps.

### Privacy & Non-Invention Safeguards Verified in Code
1. **Default Private & Sensitive Flagged:**
   - Schema (`lib/validators/schemas.ts#L69-L70`) defaults `visibility: "private"` and `containsSensitiveInfo: true`.
   - Creation UI (`app/heritage/page.tsx#L62,L138`) checks `containsSensitiveInfo` by default and submits `visibility: "private"`.
2. **Server-Side Public Leak Prevention:**
   - `POST /api/heritage` (`app/api/heritage/route.ts#L152-L159`): Forces `visibility = "private"` if `containsSensitiveInfo` is true OR if an artisan's profile is not `approved`. Non-admins creating non-sensitive records can at most enter `"pending_review"`.
   - `GET /api/heritage` public scope (`app/api/heritage/route.ts#L63-L65`): Strictly requires `visibility: "public"`, `approvalStatus: "approved"`, `containsSensitiveInfo: false`, `isArchived: false`.
   - `PATCH /api/heritage/[id]` (`app/api/heritage/[id]/route.ts#L122-L131`): Blocks setting `visibility: "public"` or `approvalStatus: "approved"` with HTTP `400 SENSITIVE_DATA_BLOCK` while `containsSensitiveInfo` remains `true`. Checking `containsSensitiveInfo: true` forces `visibility: "private"` and `approvalStatus: "draft"`.
3. **Non-Fabrication Notice:** Field help text (`lib/i18n/kn.ts`, `lib/i18n/en.ts`) explicitly instructs artisans to enter materials/years only when documented in the source notebook.

---

## 2. Identified Vault Gaps & Limitations

| Severity | Finding | Code Reference | Impact |
|---|---|---|---|
| **HIGH** | **No Artisan/Coordinator UI to View or Manage Private/Draft Heritage Records** | `app/heritage/page.tsx#L70-L105` only fetches `GET /api/heritage` (public scope). `app/dashboard/artisan/page.tsx` only links to `/heritage` (`#L389-L391`). `app/dashboard/coordinator/page.tsx#L52-L58` calls `scope=manage` solely to count `heritageCount` without rendering any list. | An artisan or coordinator who uploads a private heritage record immediately loses access to find, edit, mark redacted, or request review for it in the UI! Only admins see `pending_review` items on `/dashboard/admin`. |
| **HIGH** | **No In-App Image Redaction / Cropping Tool or Edit Form** | `HeritageDesignDoc.photos[].isRedacted` exists in schema (`collections.ts#L119`, `schemas.ts#L58`), yet neither `/heritage` nor `/heritage/[id]` renders a redaction toggle per photo, blur/crop tool, or general metadata editor (`PATCH` UI only has admin buttons for `containsSensitiveInfo: false`, `approve`, and `archive`). | Users must redact photos externally before uploading; non-admins cannot edit a submitted record's text/tags via UI. |
| **MEDIUM** | **Single Image Upload in Heritage Form UI** | `app/heritage/page.tsx#L61,L137,L321-L326` only allows uploading 1 `photoUrl`, whereas `heritageCreateSchema` supports `.max(12)` photos (`lib/validators/schemas.ts#L61`). | Multi-page historical notebooks cannot attach multiple pages at creation time. |
| **MEDIUM** | **No Tag Click Filtering in `/heritage` UI** | `GET /api/heritage` supports `?tag=...` (`app/api/heritage/route.ts#L18,L69`), and `app/heritage/[id]/page.tsx#L244-L250` renders `#tag` badges, but tags are non-clickable and `/heritage` has no tag filter UI. | Tag-based archival exploration in the backend is unused in the UI. |
| **MEDIUM** | **Coordinator Broad Access on `heritage/[id]` & Live DB 500** | `app/api/heritage/[id]/route.ts#L62-L64,L106` lets any coordinator view/edit any private heritage record. Live Vercel `/api/heritage` currently returns HTTP `500`. | Privacy isolation between unrelated coordinators is weak; live vault fails to load DB records. |
