# Implementation Tasks — Doculens Backend (API)
**Scope:** Phase 1 MVP · Cloudflare Workers + Hono.js
**Testing:** TDD with Vitest — write tests BEFORE implementation
**Generated from:** PRD-Smart-Document-Reader-v3.md
**Date:** May 19, 2026

> **TDD Rule:** For every task marked with 🧪, write the test file first, watch it fail (red), then implement until it passes (green), then refactor (clean).

---

## Overview
- **Total tasks:** 68
- **Stack:** Hono.js · Cloudflare Workers · D1 · R2 · Queues · KV
- **Test framework:** Vitest + `@cloudflare/vitest-pool-workers`
- **Language:** TypeScript (strict mode)

---

## Section A — Project Setup & Configuration

### A1. Initialize Project
- [x] **SETUP-01** Create monorepo root with pnpm workspaces
  - Create `pnpm-workspace.yaml` listing `apps/*` and `packages/*`
  - Create root `package.json` with workspace scripts
  - Acceptance: `pnpm install` runs without errors from root

- [x] **SETUP-02** Scaffold Hono.js project inside `apps/api/`
  - Run: `pnpm create hono apps/api` → select `cloudflare-workers`
  - Acceptance: `apps/api/src/index.ts` exists with a basic Hono app

- [x] **SETUP-03** Configure TypeScript strict mode
  - Set `"strict": true` in `tsconfig.json`
  - Set `"target": "ES2022"`, `"module": "ESNext"`
  - Acceptance: `tsc --noEmit` passes with zero errors

- [x] **SETUP-04** Configure `wrangler.toml` with all bindings
  - Add D1 binding: `DB`
  - Add R2 binding: `BUCKET`
  - Add KV binding: `KV`
  - Add Queue producer binding: `OCR_QUEUE`
  - Add Queue consumer config with `max_retries = 3`
  - Add `[vars]` for `ENVIRONMENT` and `CORS_ORIGIN`
  - Acceptance: `wrangler dev` starts without binding errors

- [x] **SETUP-05** Define global TypeScript types
  - Create `src/types.ts` with `Env` type (all bindings + secrets)
  - Create `Variables` type for Hono context state (`userId`, `userPlan`)
  - Type the main Hono app: `new Hono<{ Bindings: Env; Variables: Variables }>()`
  - Acceptance: All route files import and use `Env` without `any`

### A2. Install & Configure Dependencies

> **What to install and how:**

```bash
# Inside apps/api/
pnpm add hono                          # Core framework
pnpm add @hono/zod-validator zod       # Input validation
pnpm add xlsx                          # Excel export generation

# Dev dependencies
pnpm add -D vitest                                    # Test runner
pnpm add -D @cloudflare/vitest-pool-workers           # CF Workers test environment
pnpm add -D @cloudflare/workers-types                 # TypeScript types for CF bindings
pnpm add -D wrangler                                  # CF CLI
pnpm add -D typescript                                # TypeScript compiler
```

- [x] **SETUP-06** Configure Vitest for Cloudflare Workers environment
  - Create `vitest.config.ts` using `@cloudflare/vitest-pool-workers`
  - Point `wrangler` config to `wrangler.toml`
  - Acceptance: `pnpm test` runs without configuration errors

  ```ts
  // vitest.config.ts
  import { defineWorkersConfig } from '@cloudflare/vitest-pool-workers/config'

  export default defineWorkersConfig({
    test: {
      poolOptions: {
        workers: {
          wrangler: { configPath: './wrangler.toml' },
        },
      },
    },
  })
  ```

- [x] **SETUP-07** Create D1 database and apply initial migration
  - Run: `wrangler d1 create doculens-db`
  - Copy the generated `database_id` into `wrangler.toml`
  - Create `src/db/migrations/0001_initial.sql` with all tables from PRD schema
  - Run: `wrangler d1 migrations apply doculens-db --local`
  - Acceptance: All 7 tables exist in local D1 (`wrangler d1 execute ... --command "SELECT name FROM sqlite_master WHERE type='table'"`)

- [x] **SETUP-08** Create R2 bucket
  - Run: `wrangler r2 bucket create doculens-files`
  - Acceptance: Bucket appears in `wrangler r2 bucket list`

- [x] **SETUP-09** Create KV namespace
  - Run: `wrangler kv namespace create SESSIONS`
  - Copy the generated `id` into `wrangler.toml`
  - Acceptance: `wrangler kv key list --binding KV` returns empty array

- [x] **SETUP-10** Create Cloudflare Queue
  - Run: `wrangler queues create doculens-ocr-queue`
  - Acceptance: Queue appears in CF dashboard and `wrangler.toml` consumer config works

- [x] **SETUP-11** Set secrets via Wrangler CLI
  ```bash
  wrangler secret put JWT_SECRET        # Generate with: openssl rand -base64 32
  wrangler secret put OCR_BASE_URL      # e.g. https://api.openai.com/v1
  wrangler secret put OCR_MODEL_NAME    # e.g. gpt-4o
  wrangler secret put OCR_API_KEY       # Your provider API key
  wrangler secret put OCR_PROVIDER      # e.g. openai
  ```
  - Acceptance: `wrangler secret list` shows all 5 secrets

---

## Section B — Database Layer

### B1. Schema & Migrations
- [x] **DB-01** Write full D1 schema SQL migration
  - Tables: `users`, `sessions`, `subscriptions`, `documents`, `extractions`, `line_items`, `usage_tracking`, `audit_logs`
  - Include all CHECK constraints, REFERENCES, DEFAULT values
  - Include all indexes from PRD
  - Acceptance: Migration applies cleanly with zero SQL errors

- [x] **DB-02** Create typed query helper functions in `src/db/queries.ts`
  - `getUserByEmail(db, email): Promise<User | null>`
  - `getUserById(db, id): Promise<User | null>`
  - `insertUser(db, data): Promise<void>`
  - `getDocumentById(db, id, userId): Promise<Document | null>`
  - `listDocuments(db, userId, filters, pagination): Promise<{ results: Document[], total: number }>`
  - `insertDocument(db, data): Promise<void>`
  - `updateDocumentStatus(db, id, status): Promise<void>`
  - `getExtractionByDocumentId(db, documentId): Promise<Extraction | null>`
  - `insertExtraction(db, data): Promise<void>`
  - `updateExtraction(db, id, data): Promise<void>`
  - `getUsage(db, userId, period): Promise<UsageTracking | null>`
  - `incrementUsage(db, userId, period): Promise<void>`
  - `insertAuditLog(db, data): Promise<void>`
  - Acceptance: All functions use parameterized queries, return typed results

### B2. 🧪 Database Query Tests
- [x] **TEST-DB-01** Write unit tests for all query helper functions
  - Test file: `src/db/queries.test.ts`
  - Use `@cloudflare/vitest-pool-workers` to access real local D1
  - Test: `getUserByEmail` returns null for non-existent email
  - Test: `insertUser` then `getUserByEmail` returns correct user
  - Test: `listDocuments` returns only documents belonging to the requesting user
  - Test: `listDocuments` with status filter returns only matching documents
  - Test: `incrementUsage` inserts new row if period doesn't exist
  - Test: `incrementUsage` increments existing count correctly
  - Acceptance: All tests pass on `pnpm test`

---

## Section C — Middleware

### C1. CORS Middleware
- [x] **MW-01** Implement CORS middleware in `src/middleware/cors.ts`
  - Allow origin from `CORS_ORIGIN` env var + `http://localhost:3000` for dev
  - Allow headers: `Content-Type`, `Authorization`
  - Allow methods: `GET POST PUT PATCH DELETE OPTIONS`
  - Handle preflight `OPTIONS` requests
  - Acceptance: Preflight request returns 200 with correct headers

- [x] **TEST-MW-01** 🧪 Write CORS middleware tests
  - Test: OPTIONS request returns 200 with `Access-Control-Allow-Origin` header
  - Test: Request from allowed origin passes through
  - Test: Request from unknown origin is rejected

### C2. Authentication Middleware
- [x] **MW-02** Implement JWT auth middleware in `src/middleware/auth.ts`
  - Extract `Bearer` token from `Authorization` header
  - Verify JWT using `hono/jwt` `verify()` with `JWT_SECRET`
  - Check session existence in KV (`session:{userId}` key)
  - Set `userId` and `userPlan` in context via `c.set()`
  - Return 401 with `UNAUTHORIZED` code if token missing
  - Return 401 with `INVALID_TOKEN` code if verification fails
  - Return 401 with `SESSION_EXPIRED` code if not in KV

- [x] **TEST-MW-02** 🧪 Write auth middleware tests
  - Test file: `src/middleware/auth.test.ts`
  - Test: Missing Authorization header → 401 `UNAUTHORIZED`
  - Test: Malformed token → 401 `INVALID_TOKEN`
  - Test: Expired JWT → 401 `INVALID_TOKEN`
  - Test: Valid JWT but no KV session → 401 `SESSION_EXPIRED`
  - Test: Valid JWT + KV session → context has `userId` and `userPlan`

### C3. Rate Limit Middleware
- [x] **MW-03** Implement KV-based rate limiter in `src/middleware/rateLimit.ts`
  - Factory function: `rateLimit(maxRequests: number, windowSeconds: number)`
  - Key pattern: `ratelimit:{userId}:{windowBucket}`
  - Window bucket: `Math.floor(Date.now() / (windowSeconds * 1000))`
  - Increment counter in KV with TTL = windowSeconds
  - Return 429 with `RATE_LIMITED` code if limit exceeded
  - Include `Retry-After` header in 429 response

- [x] **TEST-MW-03** 🧪 Write rate limiter tests
  - Test: First N requests pass through (within limit)
  - Test: Request N+1 returns 429 with `RATE_LIMITED`
  - Test: After window resets, counter starts fresh

---

## Section D — Authentication Routes

### D1. Password Utilities
- [x] **AUTH-01** Implement password hashing using Web Crypto API
  - Create `src/lib/crypto.ts`
  - `hashPassword(password: string): Promise<string>`
    - Use PBKDF2, 100,000 iterations, SHA-256
    - Store as `{saltHex}:{hashHex}`
  - `verifyPassword(password: string, stored: string): Promise<boolean>`
  - Acceptance: Hash is deterministic given same salt, different salts produce different hashes

- [x] **TEST-AUTH-01** 🧪 Write crypto utility tests
  - Test: `hashPassword` returns a string in `salt:hash` format
  - Test: `verifyPassword` returns true for correct password
  - Test: `verifyPassword` returns false for incorrect password
  - Test: Two calls to `hashPassword` with same input produce different hashes (different salts)

### D2. JWT Utilities
- [x] **AUTH-02** Implement JWT sign/verify helpers in `src/lib/jwt.ts`
  - `signToken(payload: JwtPayload, secret: string): Promise<string>`
    - Include: `sub` (userId), `email`, `plan`, `exp` (7 days)
  - `verifyToken(token: string, secret: string): Promise<JwtPayload>`
  - Acceptance: Token signed and verified correctly with matching secret

- [x] **TEST-AUTH-02** 🧪 Write JWT utility tests
  - Test: `signToken` returns a valid JWT string (3 parts separated by `.`)
  - Test: `verifyToken` returns correct payload for valid token
  - Test: `verifyToken` throws for tampered token
  - Test: `verifyToken` throws for expired token

### D3. Auth Route Handlers
- [x] **AUTH-03** Implement `POST /api/auth/register`
  - Validate body with Zod: `{ email, password (min 8), name }`
  - Check email uniqueness via `getUserByEmail`
  - Hash password with `hashPassword`
  - Insert user to D1
  - Return 201 with `{ id, email, name }`
  - Return 409 `EMAIL_EXISTS` if duplicate

- [x] **TEST-AUTH-03** 🧪 Write register endpoint tests
  - Test: Valid payload → 201 with user data (no password_hash in response)
  - Test: Missing email → 422 validation error
  - Test: Password < 8 chars → 422 validation error
  - Test: Duplicate email → 409 `EMAIL_EXISTS`

- [x] **AUTH-04** Implement `POST /api/auth/login`
  - Validate body: `{ email, password }`
  - Fetch user by email
  - Verify password with `verifyPassword`
  - Sign JWT with `signToken`
  - Store session in KV: `session:{userId}` with 7-day TTL
  - Return 200 with `{ token, user: { id, email, name, plan } }`
  - Return 401 `INVALID_CREDENTIALS` if wrong email/password

- [x] **TEST-AUTH-04** 🧪 Write login endpoint tests
  - Test: Valid credentials → 200 with JWT token
  - Test: Wrong password → 401 `INVALID_CREDENTIALS`
  - Test: Non-existent email → 401 `INVALID_CREDENTIALS`
  - Test: Token payload contains correct `sub`, `email`, `plan`
  - Test: KV session is created after login

- [x] **AUTH-05** Implement `POST /api/auth/logout`
  - Requires auth middleware
  - Delete session from KV: `KV.delete('session:{userId}')`
  - Return 200 `{ message: 'Logged out' }`

- [x] **TEST-AUTH-05** 🧪 Write logout endpoint tests
  - Test: Valid token → 200, KV session deleted
  - Test: No token → 401

- [x] **AUTH-06** Implement `GET /api/auth/me`
  - Requires auth middleware
  - Fetch user from D1 by `userId` from context
  - Return `{ id, email, name, plan, created_at }`

- [x] **TEST-AUTH-06** 🧪 Write /me endpoint tests
  - Test: Valid token → 200 with user data
  - Test: Deleted user (token still valid) → 404


---

## Section E — Document Routes

### E1. Presign & Confirm
- [x] **DOC-01** Implement `POST /api/documents/presign`
  - Requires auth middleware + rate limit (20/min)
  - Validate body: `{ filename, fileType, fileSize }`
  - Validate `fileType` is in allowed MIME types list
  - Check monthly usage limit based on `userPlan` from context
  - Generate `documentId` with `crypto.randomUUID()`
  - Construct `r2Key`: `{userId}/{documentId}/original.{ext}`
  - Insert document record to D1 with status `pending_upload`
  - Generate presigned URL using R2 binding
  - Return `{ documentId, presignedUrl, r2Key }`
  - Return 429 `LIMIT_EXCEEDED` if monthly limit reached

- [x] **TEST-DOC-01** 🧪 Write presign endpoint tests
  - Test: Valid payload + free plan under limit → 200 with presignedUrl
  - Test: Invalid MIME type → 422
  - Test: Free plan at limit (10 docs) → 429 `LIMIT_EXCEEDED`
  - Test: documentId is a valid UUID
  - Test: r2Key follows `{userId}/{docId}/original.{ext}` pattern
  - Test: D1 document record inserted with status `pending_upload`

- [x] **DOC-02** Implement `POST /api/documents/confirm`
  - Requires auth middleware
  - Validate body: `{ documentId }`
  - Fetch document from D1, verify it belongs to `userId` and status is `pending_upload`
  - Update status to `uploaded`
  - Publish message to OCR Queue: `{ documentId, r2Key, userId, fileType }`
  - Increment usage counter in `usage_tracking`
  - Insert audit log: action `upload`
  - Return `{ documentId, status: 'processing' }`
  - Return 404 if document not found or not owned by user

- [x] **TEST-DOC-02** 🧪 Write confirm endpoint tests
  - Test: Valid documentId → 200, status updated to `uploaded`, queue message sent
  - Test: documentId belonging to another user → 404
  - Test: documentId with status != `pending_upload` → 400
  - Test: Usage counter incremented in D1

### E2. List & Detail
- [x] **DOC-03** Implement `GET /api/documents`
  - Requires auth middleware
  - Validate query params: `page`, `limit`, `status`, `date_from`, `date_to`, `vendor_name`, `search`
  - Build dynamic WHERE clause from active filters
  - JOIN with `extractions` for vendor/date/amount
  - Exclude soft-deleted documents (`deleted_at IS NULL`)
  - Return paginated result with `meta: { page, limit, total, total_pages }`

- [x] **TEST-DOC-03** 🧪 Write document list endpoint tests
  - Test: Returns only documents owned by requesting user
  - Test: Status filter returns only matching documents
  - Test: Deleted documents are excluded from results
  - Test: Pagination returns correct page slice
  - Test: `meta.total` reflects total count, not just current page count
  - Test: date_from / date_to filters work correctly

- [x] **DOC-04** Implement `GET /api/documents/:id`
  - Requires auth middleware
  - Validate `:id` param is valid UUID
  - Fetch document + extraction JOIN
  - Verify ownership
  - Return full document + extraction fields

- [x] **TEST-DOC-04** 🧪 Write document detail endpoint tests
  - Test: Own document → 200 with full data
  - Test: Another user's document → 404
  - Test: Non-existent ID → 404
  - Test: Invalid UUID format → 422

### E3. Delete & Restore
- [x] **DOC-05** Implement `DELETE /api/documents/:id`
  - Requires auth middleware
  - Soft delete: `UPDATE documents SET deleted_at = datetime('now'), status = 'deleted'`
  - Verify ownership before deleting
  - Insert audit log: action `deleted`
  - Return 200 `{ message: 'Document deleted' }`

- [x] **TEST-DOC-05** 🧪 Write delete endpoint tests
  - Test: Own document → 200, `deleted_at` set in D1
  - Test: Another user's document → 404
  - Test: Deleted document no longer appears in list

- [x] **DOC-06** Implement `POST /api/documents/:id/restore`
  - Set `deleted_at = NULL`, status back to previous status
  - Insert audit log: action `restored`

- [x] **DOC-07** Implement `POST /api/documents/:id/retry`
  - Requires auth middleware
  - Verify document status is `failed`
  - Reset `retry_count = 0`, `error_message = NULL`
  - Update status to `uploaded`
  - Re-publish message to OCR Queue
  - Return `{ status: 'processing' }`

- [x] **TEST-DOC-07** 🧪 Write retry endpoint tests
  - Test: Failed document → 200, new queue message published
  - Test: Non-failed document → 400 `INVALID_STATUS`

---

## Section F — Extraction Routes

- [x] **EXT-01** Implement `GET /api/documents/:id/extraction`
  - Requires auth middleware
  - Fetch extraction record + line items
  - Verify document ownership
  - Return extraction fields + confidence scores + line_items array

- [x] **TEST-EXT-01** 🧪 Write get extraction tests
  - Test: Returns extraction with all fields and confidence scores
  - Test: Returns `line_items` array (empty if none)
  - Test: Another user's document → 404

- [x] **EXT-02** Implement `PUT /api/documents/:id/extraction`
  - Requires auth middleware
  - Validate body: all extraction fields (all optional — partial update)
  - Update `extractions` table with human-corrected values
  - Set `is_manually_reviewed = 1`, `reviewed_at = datetime('now')`, `reviewed_by = userId`
  - Delete existing `line_items` for this extraction, re-insert new ones
  - Insert audit log: action `reviewed`
  - Return updated extraction

- [x] **TEST-EXT-02** 🧪 Write update extraction tests
  - Test: Partial update only changes provided fields
  - Test: `is_manually_reviewed` is set to 1 after update
  - Test: `line_items` are replaced, not appended
  - Test: `reviewed_by` matches requesting user's ID

- [x] **EXT-03** Implement `POST /api/documents/:id/approve`
  - Requires auth middleware
  - Update document status to `approved`
  - Set `is_manually_reviewed = 1` on extraction if not already
  - Insert audit log: action `approved`
  - Return `{ status: 'approved' }`

- [x] **TEST-EXT-03** 🧪 Write approve endpoint tests
  - Test: Pending review document → 200, status = `approved`
  - Test: Already approved document → 200 (idempotent)
  - Test: Another user's document → 404

---

## Section G — OCR Queue Consumer

- [x] **OCR-01** Implement OCR prompt template in `src/services/ocr.ts`
  - Define `OCR_SYSTEM_PROMPT` constant with full JSON schema instructions
  - Include instructions for: confidence scores, ISO 8601 dates, ISO 4217 currency, language detection
  - Prompt must instruct model to return ONLY valid JSON, no markdown fences

- [x] **OCR-02** Implement `extractDocumentData(env, base64, mimeType)` function
  - POST to `${env.OCR_BASE_URL}/chat/completions`
  - Include `Authorization: Bearer ${env.OCR_API_KEY}` header
  - Build OpenAI-compatible message with image_url content type
  - Parse response: strip markdown fences if present, parse JSON
  - Throw descriptive error if API returns non-200 or empty content
  - Return typed `OcrResult` object

- [x] **TEST-OCR-01** 🧪 Write OCR service unit tests
  - Mock `fetch` to return a controlled AI response
  - Test: Valid response → correctly parsed `OcrResult`
  - Test: Response with markdown fences → JSON stripped and parsed correctly
  - Test: API error (500) → throws with descriptive message
  - Test: Empty content → throws `OCR_EMPTY_RESPONSE` error

- [x] **OCR-03** Implement Queue Consumer Worker in `src/queue/ocrConsumer.ts`
  - Export `ocrQueueConsumer` function matching `ExportedHandlerQueueHandler<Env>` type
  - For each message in batch:
    - UPDATE document status → `processing`
    - GET file from R2 via `env.BUCKET.get(r2Key)`
    - Convert `ArrayBuffer` to base64
    - Call `extractDocumentData(env, base64, fileType)`
    - INSERT into `extractions` table with all fields + confidence scores
    - INSERT into `line_items` table for each item
    - UPDATE document status → `pending_review`
    - Call `message.ack()` on success
    - On error: log error, UPDATE status → `failed` + set `error_message`, call `message.retry()`

- [x] **TEST-OCR-02** 🧪 Write Queue Consumer integration tests
  - Mock R2 `get()` to return a test file buffer
  - Mock OCR API to return a valid extraction result
  - Test: Document status changes from `uploaded` → `processing` → `pending_review`
  - Test: Extraction record is inserted correctly in D1
  - Test: Line items are inserted correctly in D1
  - Test: On OCR API failure → status = `failed`, `error_message` is set
  - Test: `message.ack()` is called on success
  - Test: `message.retry()` is called on failure

- [x] **OCR-04** Register Queue Consumer export in `src/index.ts`
  ```ts
  export default app           // HTTP handler
  export const queue = ocrQueueConsumer  // Queue consumer
  ```

---

## Section H — Export Routes

- [x] **EXP-01** Implement CSV export in `src/services/export.ts`
  - Function: `generateCsv(documents: DocumentWithExtraction[]): string`
  - Columns: vendor_name, document_date, document_type, document_number, currency, subtotal, tax_amount, total_amount, payment_method, status, upload_date
  - Add UTF-8 BOM prefix (`\uFEFF`) for Excel compatibility
  - Escape commas and quotes in values
  - Return CSV string

- [x] **TEST-EXP-01** 🧪 Write CSV generation tests
  - Test: Header row matches expected columns
  - Test: Values with commas are properly quoted
  - Test: Null values become empty strings (not "null")
  - Test: Output starts with UTF-8 BOM
  - Test: N documents → N+1 rows (header + data)

- [x] **EXP-02** Implement `POST /api/export/csv` endpoint
  - Requires auth middleware
  - Validate body: optional `document_ids[]`, optional `filters`, optional `options`
  - Fetch documents from D1 (with filters applied)
  - Generate CSV string
  - Return `Response` with headers:
    - `Content-Type: text/csv; charset=utf-8`
    - `Content-Disposition: attachment; filename="doculens-export-{date}.csv"`

- [x] **TEST-EXP-02** 🧪 Write CSV export endpoint tests
  - Test: No filters → exports all approved documents for user
  - Test: `document_ids` filter → exports only specified documents
  - Test: Response `Content-Type` is `text/csv`
  - Test: Response contains correct `Content-Disposition` header
  - Test: Another user's document IDs → excluded (ownership check)

---

## Section I — User Routes

- [x] **USR-01** Implement `GET /api/user/profile`
  - Return `{ id, email, name, avatar_url, plan, created_at }`

- [x] **USR-02** Implement `PUT /api/user/profile`
  - Validate body: `{ name?, avatar_url? }` (all optional)
  - Update user record in D1
  - Return updated profile

- [x] **USR-03** Implement `GET /api/user/usage`
  - Get current period (`YYYY-MM`)
  - Fetch `usage_tracking` for current user + period
  - Fetch subscription/plan limits
  - Return `{ documents_used, documents_limit, period, plan }`

- [x] **TEST-USR-01** 🧪 Write user routes tests
  - Test: GET /profile returns correct user data without password_hash
  - Test: PUT /profile updates name and returns new value
  - Test: GET /usage returns correct used/limit counts for free plan
  - Test: GET /usage returns `Infinity` or `null` for unlimited plans


---

## Section J — Global Error Handling & App Assembly

- [x] **APP-01** Implement global error handler in `src/index.ts`
  - Catch `AppError` instances → return `{ success: false, error: { code, message } }` with correct status
  - Catch unknown errors → return 500 `INTERNAL_ERROR` without leaking stack trace
  - Log unknown errors to console (Workers `console.error`)

- [x] **APP-02** Implement 404 handler
  - Return `{ success: false, error: { code: 'NOT_FOUND', message: 'Route {method} {path} not found' } }`

- [x] **APP-03** Create `AppError` class in `src/errors.ts`
  ```ts
  export class AppError extends Error {
    constructor(public code: string, message: string, public statusCode = 400) { ... }
  }
  ```
  - Create error factory helpers: `Errors.unauthorized()`, `Errors.notFound()`, `Errors.limitExceeded()`, etc.

- [x] **APP-04** Assemble all routes in `src/index.ts`
  - Apply global middleware: CORS, logger
  - Mount routes: `/api/auth`, `/api/documents`, `/api/export`, `/api/user`
  - Register `onError` and `notFound` handlers
  - Export `default app` and `queue` consumer

- [x] **TEST-APP-01** 🧪 Write global error handler tests
  - Test: `AppError` with 404 status → correct JSON response with code
  - Test: Unknown thrown error → 500 `INTERNAL_ERROR` (no stack trace in body)
  - Test: Unknown route → 404 `NOT_FOUND`

---

## Section K — Deployment

- [ ] **DEPLOY-01** Deploy Cloudflare Queue
  - Run: `wrangler queues create doculens-ocr-queue`

- [ ] **DEPLOY-02** Deploy CF Workers API to production
  - Run: `wrangler deploy`
  - Verify all secrets are set in production
  - Acceptance: `curl https://doculens-api.workers.dev/api/auth/me` returns 401 (not a 500 or network error)

- [ ] **DEPLOY-03** Apply D1 migrations to production
  - Run: `wrangler d1 migrations apply doculens-db`
  - Acceptance: All tables exist in production D1

- [ ] **DEPLOY-04** Verify CORS works from CF Pages domain
  - Test preflight request from browser console on deployed Pages URL
  - Acceptance: No CORS errors in browser console

---

## Coverage Summary

| PRD Section | Requirements | Tasks Generated |
|-------------|-------------|----------------|
| Setup & Config | 11 items | 11 tasks (SETUP-01–11) |
| Database Schema | 2 items | 2 tasks (DB-01–02) |
| Middleware (CORS, Auth, RateLimit) | 3 items | 6 tasks + 3 test tasks |
| Auth Routes (register/login/logout/me) | 4 endpoints | 8 tasks + 4 test tasks |
| Document Routes (presign/confirm/list/detail/delete/retry) | 7 endpoints | 14 tasks + 7 test tasks |
| Extraction Routes (get/update/approve) | 3 endpoints | 6 tasks + 3 test tasks |
| OCR Queue Consumer | 1 consumer | 4 tasks + 2 test tasks |
| Export Route (CSV) | 1 endpoint | 4 tasks + 2 test tasks |
| User Routes (profile/usage) | 3 endpoints | 3 tasks + 1 test task |
| App Assembly & Error Handling | 4 items | 4 tasks + 1 test task |
| Deployment | 4 items | 4 tasks |
| **Total** | **42 requirements** | **68 tasks** |

All Phase 1 MVP backend requirements covered: ✅
