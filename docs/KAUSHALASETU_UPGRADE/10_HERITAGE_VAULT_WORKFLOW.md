# Phase F — Digital Heritage Vault Workflow (`10_HERITAGE_VAULT_WORKFLOW.md`)

## 1. Privacy-First Preservation Model
- **Default Private & Sensitive:** New records created via [app/heritage/page.tsx](file:///d:/Projects/KAUSHALASETU/app/heritage/page.tsx) and [app/api/heritage/route.ts](file:///d:/Projects/KAUSHALASETU/app/api/heritage/route.ts) default to `visibility: "private"`, `containsSensitiveInfo: true`, and `approvalStatus: "draft"`.
- **Multi-Image Notebook Capture:** Supports uploading up to `12` photographs or scanned notebook pages (`folder="heritage"`) per record with individual removal.
- **No Fabricated History:** UI helper text explicitly reminds contributors to leave `approximateYear` and `materialsOrDetails` blank when unknown in original notebooks.
- **Watermarking Disclaimer:** We do NOT claim watermarking prevents copying; access protection relies on private-by-default server authorization and explicit redaction before publication.

## 2. Owner, Coordinator & Admin Lifecycle
1. **Create Draft:** Artisan, coordinator, or admin saves a private record (`My Private & Draft Records` tab in `/heritage` and `ನನ್ನ ಪರಂಪರೆ ದಾಖಲೆಗಳು` section in `/dashboard/artisan`).
2. **Edit & Redact:** On [app/heritage/[id]/page.tsx](file:///d:/Projects/KAUSHALASETU/app/heritage/[id]/page.tsx), owner, assigned coordinator (`canAccessManagedHeritage()`), or admin can update text, materials, photos, and redaction notes. Once customer names/rates are removed/redacted, owner marks `containsSensitiveInfo: false` (**Mark Redacted (Safe)**) and clicks **Submit for Review** (`approvalStatus: "pending_review"`).
3. **Admin Moderation:** Admins review `pending_review` entries, can record `adminFeedback` (returning to `draft` and notifying the creator), or click **Approve for Public Vault** (`visibility: "public"`, `approvalStatus: "approved"`), notifying the creator and recording an `auditTrail` entry (`created`, `edited`, `marked_redacted`, `submitted_for_review`, `approved`, `archived`).
4. **Strict Public Isolation:** `GET /api/heritage` public queries strictly enforce `{ visibility: "public", approvalStatus: "approved", containsSensitiveInfo: false, isArchived: false }`.
