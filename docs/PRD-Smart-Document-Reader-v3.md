# Product Requirements Document (PRD)
## Smart Document Reader — Doculens
**Version:** 3.0.0
**Date:** May 19, 2026
**Status:** Final
**Changes from v2:** Frontend corrected to Next.js (static/edge, frontend-only) per original stack requirement. React + Vite removed. Architecture rationale updated.

---

## Table of Contents
1. [Executive Summary](#1-executive-summary)
2. [Final Technical Stack](#2-final-technical-stack)
3. [Architecture Decision & Rationale](#3-architecture-decision--rationale)
4. [Project Structure & Monorepo](#4-project-structure--monorepo)
5. [Target Users & Personas](#5-target-users--personas)
6. [Business Model & Pricing](#6-business-model--pricing)
7. [Features & Functional Specifications](#7-features--functional-specifications)
8. [Database Schema (Cloudflare D1)](#8-database-schema-cloudflare-d1)
9. [API Specification (Hono.js Routes)](#9-api-specification-honojsroutes)
10. [Upload & OCR Flow](#10-upload--ocr-flow)
11. [UI/UX Flow](#11-uiux-flow)
12. [Environment Variables](#12-environment-variables)
13. [Non-Functional Requirements](#13-non-functional-requirements)
14. [Security & Privacy](#14-security--privacy)
15. [Roadmap & Priorities](#15-roadmap--priorities)
16. [Risks & Mitigation](#16-risks--mitigation)

---

## 1. Executive Summary

**Doculens** is a web-based SaaS platform that enables users — from individuals to enterprise finance teams — to upload, extract, review, and export data from financial documents (receipts, invoices, bank statements, delivery notes) automatically using AI OCR.

### Final Stack at a Glance

| Layer | Technology | Hosting |
|-------|-----------|---------|
| Frontend | **Next.js 15** (static/edge, frontend-only) | Cloudflare Pages |
| Backend API | **Hono.js** | Cloudflare Workers |
| Database | **Cloudflare D1** (SQLite) | Cloudflare Edge |
| File Storage | **Cloudflare R2** | Cloudflare Edge |
| Async Jobs | **Cloudflare Queues** | Cloudflare Edge |
| Cache / Session | **Cloudflare KV** | Cloudflare Edge |
| AI OCR | Configurable provider | External (HTTP) |

---

## 2. Final Technical Stack

### 2.1 Stack Decision Summary

```
┌─────────────────────────────────────────────────────────────────────┐
│                        BROWSER (User)                               │
│        Next.js 15 — Static/Edge Pages, Client-side React           │
│        All API calls via fetch() to CF Workers                      │
└──────────────────────────┬──────────────────────────────────────────┘
                           │ Static assets from CDN
                           │ (HTML / JS / CSS / Images)
┌──────────────────────────▼──────────────────────────────────────────┐
│                    CLOUDFLARE PAGES                                 │
│        Next.js 15 — output: 'export' (static) or                   │
│        @cloudflare/next-on-pages (edge-rendered, no Node.js APIs)  │
│                                                                     │
│  ⚠️  NO Server Actions · NO Route Handlers · NO getServerSideProps  │
│  ✅  App Router for routing · React components · Client hooks       │
│  ✅  React Query / SWR for data fetching to CF Workers API          │
└──────────────────────────┬──────────────────────────────────────────┘
                           │ REST API calls (fetch)
                           │ Authorization: Bearer <jwt>
                           │ CORS permitted from Pages domain
┌──────────────────────────▼──────────────────────────────────────────┐
│                    CLOUDFLARE WORKERS                               │
│                    Hono.js REST API                                 │
│                                                                     │
│  Routes:      /api/auth, /api/documents, /api/export, /api/user    │
│  Middleware:  JWT auth · CORS · rate limiting · Zod validation     │
│  Bindings:    D1 · R2 · Queues · KV — accessed directly            │
└──────┬──────────┬──────────┬──────────┬───────────────────────────-┘
       │          │          │          │
  D1 binding  R2 binding  Queue     KV binding
       │          │       binding        │
┌──────▼──┐  ┌────▼───┐  ┌────▼────┐  ┌────▼────┐
│   D1    │  │   R2   │  │ Queues  │  │   KV    │
│ SQLite  │  │ Files  │  │ OCR Job │  │Sessions │
│Database │  │Storage │  │  Queue  │  │RateLimit│
└─────────┘  └───┬────┘  └────┬────┘  └─────────┘
                 │             │ dequeue
                 │        ┌────▼──────────────────┐
                 │        │  Queue Consumer Worker │
                 └────────┤  1. GET file from R2   │
                  read    │  2. Call AI OCR API    │
                  file    │  3. Parse JSON result  │
                          │  4. INSERT to D1       │
                          │  5. UPDATE doc status  │
                          └──────────┬─────────────┘
                                     │ HTTP POST (base64 + prompt)
                          ┌──────────▼─────────────┐
                          │  External AI OCR API   │
                          │  OCR_BASE_URL          │
                          │  OCR_MODEL_NAME        │
                          │  OCR_API_KEY           │
                          │  OCR_PROVIDER          │
                          └────────────────────────┘
```

### 2.2 How Next.js Runs on Cloudflare Pages

**Option A — Static Export (`output: 'export'`):**
```js
// next.config.js
const nextConfig = {
  output: 'export',      // Build to static HTML/JS/CSS
  trailingSlash: true,
  images: { unoptimized: true },
}
```
- Produces a pure static `out/` directory
- Deployed to CF Pages as static assets — zero adapter needed
- All pages are client-rendered (CSR), data fetched via React Query/SWR
- Limitation: No dynamic routes that depend on server-side data at build time
- **Recommended for MVP** — simplest path, zero friction

**Option B — Edge Runtime via `@cloudflare/next-on-pages`:**
```js
// next.config.js
import { setupDevPlatform } from '@cloudflare/next-on-pages/next-dev'
if (process.env.NODE_ENV === 'development') await setupDevPlatform()

const nextConfig = {
  // No output: 'export' — pages render at edge
}
```
- Pages render at Cloudflare edge on request (not Node.js)
- Enables edge-rendered pages (not SSR in Node.js sense)
- **Important constraints:** No Node.js built-ins (fs, path, crypto) in page files, no Route Handlers used as API (that's Hono's job), runtime must be `export const runtime = 'edge'`
- **Recommended for Phase 2** when SEO and dynamic meta tags matter

**Decision for MVP:** Start with **Option A (static export)**. Migrate to Option B when SEO requirements arise.

---

## 3. Architecture Decision & Rationale

### 3.1 Why Next.js for Frontend?

Given the available choices (Next.js, SolidJS, Nuxt.js, SvelteKit):

| Criteria | Next.js ✅ | SvelteKit | SolidJS | Nuxt.js |
|----------|-----------|-----------|---------|---------|
| Already familiar | ✅ Yes | No | No | No |
| CF Pages support | ✅ Yes (adapter) | ✅ Native | ✅ Native | ✅ Nitro adapter |
| Ecosystem size | ✅ Largest | Good | Small | Good |
| UI library support | ✅ Excellent (shadcn, Radix) | Good | Limited | Good |
| Learning overhead | ✅ Zero (already known) | Medium | High | Medium |
| CF adapter stability | ⚠️ Improving | ✅ Stable | ✅ Stable | ⚠️ Nitro |

**Verdict:** Since the primary learning goal is the **Cloudflare backend ecosystem** (Workers, D1, R2, Queues, KV) — not a new frontend framework — Next.js is the right choice. It eliminates frontend learning overhead and lets focus remain on the CF-native backend architecture.

### 3.2 Why Separated Architecture (Not Next.js Fullstack)?

**Reason 1 — Clean CF Learning:**
Running Hono.js on CF Workers teaches Workers bindings, KV, Queue consumers, and D1 in their native environment. Embedding API logic inside Next.js would bypass this learning.

**Reason 2 — No Adapter Friction on the Critical Path:**
Next.js fullstack on CF requires `@cloudflare/next-on-pages` for both UI and API. Using Next.js as static-only removes all adapter complexity from the most critical layer (the API).

**Reason 3 — Independent Scalability:**
The Hono.js Worker auto-scales on Cloudflare's edge independently of the frontend. This is the correct production pattern for high-traffic document processing.

**Reason 4 — API Reusability:**
The Hono.js Worker API can be consumed by a mobile app, a third-party integration, or the Business plan's public API access — without any changes.

**Reason 5 — Cleaner Separation of Concerns:**
Frontend owns UI state. Backend owns business logic, data validation, and security. Neither bleeds into the other.

### 3.3 Why Hono.js for CF Workers Backend?

| Criteria | Hono.js ✅ | Itty Router | Vanilla Workers |
|----------|-----------|-------------|-----------------|
| TypeScript-first | ✅ Native | Partial | Manual |
| Middleware system | ✅ Express-like | Limited | Manual |
| Input validation | ✅ Zod integration | Manual | Manual |
| CF Workers native | ✅ Designed for it | ✅ | ✅ |
| Learning curve | ✅ Low (like Express) | Low | Medium |
| Ecosystem | ✅ Active | Small | N/A |
| Bundle size | ✅ ~14KB | ~3KB | 0KB |

Hono's API syntax is nearly identical to Express.js, making it the lowest-friction choice for developers familiar with Node.js web frameworks.

### 3.4 Why Cloudflare Full Stack?

- **Single vendor:** One dashboard, one billing, native integration between all services
- **Edge-native:** All services run close to users — globally low latency
- **Zero egress fee:** R2 → Workers → D1 data transfer has no cost
- **Cost-efficient free tier:** Workers 100k req/day free, D1 5GB free, R2 10GB free, Pages unlimited bandwidth
- **CF Workers cold start:** < 5ms (V8 isolates, not containers — no cold start problem)

### 3.5 Why Cloudflare R2 for File Storage?

- Native CF binding — no HTTP overhead between Worker and R2
- S3-compatible API — easy migration if needed
- Zero egress fee between CF services
- Presigned URLs allow browser-direct upload without proxying through Worker
- Cost: $0.015/GB/month storage, $0 egress within CF

### 3.6 AI OCR — Configurable Provider Strategy

**Approach:** Abstract the OCR layer behind 4 environment variables. The system works with any OpenAI-compatible vision API.

```env
OCR_PROVIDER=openai           # Display name (for UI/logging)
OCR_BASE_URL=https://api.openai.com/v1
OCR_MODEL_NAME=gpt-4o
OCR_API_KEY=sk-...
```

**Provider Evaluation Matrix (for reference when selecting):**

| Provider | Accuracy | Cost | Speed | Indonesian Language | Structured JSON |
|----------|---------|------|-------|-------------------|-----------------|
| GPT-4o Vision | ⭐⭐⭐⭐⭐ | $$ | Fast | ✅ Excellent | ✅ Native JSON mode |
| Claude 3.5 Sonnet | ⭐⭐⭐⭐⭐ | $$ | Fast | ✅ Excellent | ✅ Excellent |
| Gemini 1.5 Pro | ⭐⭐⭐⭐ | $ | Fast | ✅ Good | ✅ Good |
| Google Document AI | ⭐⭐⭐⭐ | $ | Very fast | ✅ Good | ⚠️ Needs LLM layer |
| AWS Textract | ⭐⭐⭐ | $ | Fast | ⚠️ Limited | ⚠️ Needs LLM layer |
| Azure Form Recognizer | ⭐⭐⭐⭐ | $$ | Fast | ✅ Good | ✅ Good |

**Recommendation:** Start with **GPT-4o** or **Claude 3.5 Sonnet** — both have the best contextual understanding for multi-language financial documents and native structured JSON output. Pure OCR engines (Textract, Document AI) require an additional LLM structuring layer, adding latency and cost.

---

## 4. Project Structure & Monorepo

```
doculens/
├── apps/
│   ├── web/                              # Next.js 15 (CF Pages — frontend only)
│   │   ├── src/
│   │   │   ├── app/                      # App Router pages (client-rendered)
│   │   │   │   ├── layout.tsx            # Root layout with providers
│   │   │   │   ├── page.tsx              # Landing page (/)
│   │   │   │   ├── auth/
│   │   │   │   │   ├── login/page.tsx
│   │   │   │   │   └── register/page.tsx
│   │   │   │   ├── dashboard/page.tsx
│   │   │   │   ├── documents/
│   │   │   │   │   ├── page.tsx          # Document list
│   │   │   │   │   ├── upload/page.tsx
│   │   │   │   │   └── [id]/page.tsx     # Document review
│   │   │   │   ├── export/page.tsx
│   │   │   │   └── settings/page.tsx
│   │   │   ├── components/
│   │   │   │   ├── ui/                   # shadcn/ui base components
│   │   │   │   ├── upload/               # UploadZone, FileCard, ProgressBar
│   │   │   │   ├── review/               # ConfidenceField, DocumentPreview
│   │   │   │   ├── documents/            # DocumentTable, DocumentCard, Filters
│   │   │   │   └── export/               # FormatSelector, ExportModal
│   │   │   ├── hooks/
│   │   │   │   ├── useDocuments.ts       # React Query hooks for documents
│   │   │   │   ├── useUpload.ts          # Upload state + presigned URL flow
│   │   │   │   └── useAuth.ts            # Auth state + token management
│   │   │   ├── lib/
│   │   │   │   ├── api.ts                # Typed fetch wrapper → CF Workers
│   │   │   │   ├── auth.ts               # JWT storage (httpOnly cookie)
│   │   │   │   └── utils.ts              # Formatters, helpers
│   │   │   └── providers.tsx             # React Query + Auth providers
│   │   ├── next.config.js                # output: 'export' for MVP
│   │   ├── .env.local                    # NEXT_PUBLIC_API_URL=...
│   │   └── package.json
│   │
│   └── api/                              # Hono.js (CF Workers — backend only)
│       ├── src/
│       │   ├── index.ts                  # Entry: app setup + queue consumer export
│       │   ├── routes/
│       │   │   ├── auth.ts               # /api/auth/*
│       │   │   ├── documents.ts          # /api/documents/*
│       │   │   ├── extractions.ts        # /api/documents/:id/extraction
│       │   │   ├── export.ts             # /api/export/*
│       │   │   └── user.ts               # /api/user/*
│       │   ├── middleware/
│       │   │   ├── auth.ts               # JWT verification middleware
│       │   │   ├── cors.ts               # CORS (allow CF Pages origin)
│       │   │   └── rateLimit.ts          # KV-based rate limiting
│       │   ├── services/
│       │   │   ├── ocr.ts                # AI OCR integration (configurable)
│       │   │   ├── storage.ts            # R2 operations
│       │   │   └── export.ts             # CSV / Excel / PDF generation
│       │   ├── queue/
│       │   │   └── ocrConsumer.ts        # CF Queue consumer handler
│       │   ├── db/
│       │   │   ├── migrations/           # SQL migration files
│       │   │   │   └── 0001_initial.sql
│       │   │   └── queries.ts            # Typed D1 query helpers
│       │   └── types.ts                  # Shared TS types (Env, Variables)
│       ├── wrangler.toml                 # CF Workers config + bindings
│       └── package.json
│
├── packages/
│   └── shared/                           # Types shared between web and api
│       ├── src/types.ts
│       └── package.json
│
├── package.json                          # Monorepo root (pnpm workspaces)
└── pnpm-workspace.yaml
```

### 4.1 next.config.js (MVP — Static Export)

```js
/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',           // Static HTML/JS/CSS — no server needed
  trailingSlash: true,        // Required for CF Pages routing
  images: {
    unoptimized: true,        // No Next.js image optimization in static mode
  },
  // All pages are 'use client' — data fetched client-side via React Query
}

export default nextConfig
```

### 4.2 wrangler.toml (CF Workers API)

```toml
name = "doculens-api"
main = "src/index.ts"
compatibility_date = "2025-05-01"
compatibility_flags = ["nodejs_compat"]

# D1 Database
[[d1_databases]]
binding = "DB"
database_name = "doculens-db"
database_id = "REPLACE_WITH_ACTUAL_ID"

# R2 Bucket
[[r2_buckets]]
binding = "BUCKET"
bucket_name = "doculens-files"

# KV Namespace (sessions + rate limiting)
[[kv_namespaces]]
binding = "KV"
id = "REPLACE_WITH_ACTUAL_ID"

# Queue Producer
[[queues.producers]]
binding = "OCR_QUEUE"
queue = "doculens-ocr-queue"

# Queue Consumer
[[queues.consumers]]
queue = "doculens-ocr-queue"
max_batch_size = 5
max_batch_timeout = 30
max_retries = 3

# Non-secret variables
[vars]
ENVIRONMENT = "production"
CORS_ORIGIN = "https://doculens.pages.dev"

# Secrets (set via: wrangler secret put SECRET_NAME)
# JWT_SECRET
# OCR_BASE_URL
# OCR_MODEL_NAME
# OCR_API_KEY
# OCR_PROVIDER
```

### 4.3 Frontend API Client

```typescript
// apps/web/src/lib/api.ts
const API_URL = process.env.NEXT_PUBLIC_API_URL!  // https://doculens-api.workers.dev

type ApiResponse<T> = {
  success: boolean
  data: T
  meta?: { page: number; limit: number; total: number }
  error?: { code: string; message: string }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const token = localStorage.getItem('doculens_token')  // or from cookie

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  return res.json()
}

export const api = {
  get: <T>(path: string) => apiFetch<T>(path),
  post: <T>(path: string, body: unknown) =>
    apiFetch<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) =>
    apiFetch<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
  delete: <T>(path: string) =>
    apiFetch<T>(path, { method: 'DELETE' }),
}
```

---

## 5. Target Users & Personas

### Persona 1 — Individual / Freelancer
- **Need:** Track monthly expenses, compile receipts for tax reporting
- **Pain point:** Photographing receipts but never organizing them, losing them when needed
- **Expectation:** Upload from phone, auto-saved and organized immediately

### Persona 2 — SMB Owner
- **Need:** Reconcile supplier invoices, monitor operational expenses
- **Pain point:** Admin team enters data incorrectly, end-of-month reconciliation is chaotic
- **Expectation:** Multi-upload, quick review, export to Excel for reporting

### Persona 3 — Finance Team Staff
- **Need:** Process hundreds of invoices and bank statements per month
- **Pain point:** High document volume, requires clear audit trail
- **Expectation:** Advanced filters, bulk export, role-based access

---

## 6. Business Model & Pricing

| Feature | Free | Pro ($9/mo) | Business ($29/mo) |
|---------|------|------------|------------------|
| Documents/month | 10 | 200 | Unlimited |
| File size limit | 10 MB | 50 MB | Unlimited |
| Multi-upload | 3 files | 10 files | 50 files |
| Export CSV | ✅ | ✅ | ✅ |
| Export Excel | ❌ | ✅ | ✅ |
| Export PDF | ❌ | ✅ | ✅ |
| Storage | 500 MB | 5 GB | 50 GB |
| Public API access | ❌ | ❌ | ✅ |
| Team members | 1 | 1 | 5 |
| Priority support | ❌ | ❌ | ✅ |
| Accounting integrations | ❌ | ❌ | Roadmap |

---

## 7. Features & Functional Specifications

### 7.1 Feature 1 — Document Upload

**Supported formats:** JPG, JPEG, PNG, WEBP, HEIC, PDF (single and multi-page)

**Upload flow via Presigned URL:**
```
1.  Browser → POST /api/documents/presign  { filename, fileType, fileSize }
2.  Worker: check plan monthly limit in D1
3.  Worker: validate file type is allowed
4.  Worker: generate R2 presigned URL
5.  Worker: INSERT document record to D1 (status: 'pending_upload')
6.  Worker → Browser: { presignedUrl, documentId }
7.  Browser → R2: PUT presignedUrl with raw file binary (bypasses Worker)
8.  Browser → POST /api/documents/confirm  { documentId }
9.  Worker: UPDATE document status → 'uploaded'
10. Worker: publish message to OCR Queue { documentId, r2Key, userId }
11. Worker → Browser: { status: 'processing' }
12. Browser: poll GET /api/documents/:id every 3s until status changes
```

**Plan limit enforcement:**
```
Free:     max 10 documents/month, max 10 MB/file, max 3 files/batch
Pro:      max 200 documents/month, max 50 MB/file, max 10 files/batch
Business: unlimited documents, unlimited file size, max 50 files/batch
```

### 7.2 Feature 2 — AI OCR Extraction (Async)

**Queue Consumer flow:**
```
1.  Dequeue message: { documentId, r2Key, userId }
2.  UPDATE documents SET status = 'processing' WHERE id = documentId
3.  GET file binary from R2: env.BUCKET.get(r2Key)
4.  Convert ArrayBuffer to base64 string
5.  POST to AI OCR endpoint with base64 image + structured JSON prompt
6.  Parse JSON response, extract fields + confidence scores
7.  INSERT into extractions table
8.  INSERT line_items (if present)
9.  UPDATE documents SET status = 'pending_review'
10. On failure: increment retry_count, UPDATE status = 'failed' if retry_count >= 3
```

**Extracted fields:**

| Field | Type | Notes |
|-------|------|-------|
| `vendor_name` | string | Store or company name |
| `document_date` | date ISO 8601 | Date on the document |
| `document_type` | enum | receipt / invoice / bank_statement / delivery_note / other |
| `document_number` | string | Invoice or receipt number |
| `currency` | string ISO 4217 | IDR, USD, SGD, etc. |
| `subtotal` | decimal | Pre-tax total |
| `tax_amount` | decimal | Total tax (VAT/PPN) |
| `total_amount` | decimal | Grand total |
| `payment_method` | string | Cash, Transfer, Credit Card, etc. |
| `line_items` | array | name, qty, unit_price, total per item |

**Confidence scoring:** Each field carries a `confidence` float (0.0–1.0):
- > 0.80 → High (green) — AI is very confident
- 0.50–0.80 → Medium (amber) — review suggested
- < 0.50 → Low (red) — review mandatory

**OCR prompt schema:**
```json
{
  "vendor_name": { "value": "string|null", "confidence": 0.0 },
  "document_date": { "value": "YYYY-MM-DD|null", "confidence": 0.0 },
  "document_type": { "value": "receipt|invoice|bank_statement|delivery_note|other", "confidence": 0.0 },
  "document_number": { "value": "string|null", "confidence": 0.0 },
  "currency": { "value": "ISO4217|null", "confidence": 0.0 },
  "subtotal": { "value": "number|null", "confidence": 0.0 },
  "tax_amount": { "value": "number|null", "confidence": 0.0 },
  "total_amount": { "value": "number|null", "confidence": 0.0 },
  "payment_method": { "value": "string|null", "confidence": 0.0 },
  "line_items": [
    { "name": "string", "quantity": 0, "unit_price": 0, "total": 0, "confidence": 0.0 }
  ],
  "low_confidence_areas": [
    { "description": "string", "reason": "string" }
  ],
  "language_detected": "id|en|other"
}
```

### 7.3 Feature 3 — Review & Correction

- Split view: document preview (left 42%) + editable form (right 58%)
- Every field shows a confidence indicator (color bar + percentage badge)
- Low-confidence fields are auto-focused (scroll to first flagged field on load)
- Confidence overlay: colored rectangles drawn over low-confidence areas on the document preview
- Auto-save draft to D1 every 30 seconds
- "Reset to AI result" — undo all manual corrections
- "Approve" — finalizes the document, changes status to 'approved'

**Document status lifecycle:**
```
pending_upload → uploaded → processing → pending_review → approved
                                    ↓
                                  failed → (manual retry available)
```

### 7.4 Feature 4 — Confidence Validation

**Field level:**
- Colored badge next to each label (🔴🟡🟢 dot + percentage)
- Tooltip on hover: reason for low confidence in plain language
- Summary banner: "3 fields need your review" at top of form

**Document area level:**
- Colored overlay rectangles on document preview image (canvas layer)
- Low confidence areas: 2px red border + subtle red fill
- Hover over overlay: tooltip shows field name + reason
- Clicking overlay scrolls form to corresponding field

### 7.5 Feature 5 — Documents List, Storage & Filters

**Available filters:**
- Date range (document date)
- Vendor name (autocomplete from existing data)
- Document type (receipt / invoice / bank_statement / delivery_note)
- Currency
- Status (all / pending_review / approved / failed)
- Amount range (min / max)

**Search:** Full-text on vendor_name, document_number, notes — 300ms debounce

**Views:** List view (table) and Grid view (cards), toggleable

**Actions per document:** View/Review, Edit approved, Download original, Export individual, Soft delete

**Bulk actions:** Select multiple → Export bulk / Delete bulk

**Pagination:** 20 per page default, options for 50/100

### 7.6 Feature 6 — Export

**Formats and contents:**

**CSV:**
- One row per document, flat structure
- Columns: vendor_name, document_date, document_type, document_number, currency, subtotal, tax_amount, total_amount, payment_method, status, upload_date
- Line items flattened to separate columns OR exported as a companion `line_items.csv`
- UTF-8 BOM encoding for Excel compatibility

**Excel (.xlsx):**
- Sheet 1: Summary (one row per document, all columns, auto-filter enabled)
- Sheet 2: Line Items (detailed per item with document_id as foreign key)
- Sheet 3: Monthly Stats (total per vendor, total per month)
- Styled header row (bold, background color)
- Auto-width columns

**PDF:**
- Professional report template
- Header: Doculens logo + export date + user name
- Summary table of all documents
- Footer: page X of Y
- Supports single-document export (receipt-style) and bulk report

**Export scope:** All (with active filters) / Bulk selected / Single document

---

## 8. Database Schema (Cloudflare D1)

```sql
-- ═══════════════════════════════════════
-- USERS
-- ═══════════════════════════════════════
CREATE TABLE users (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  email       TEXT UNIQUE NOT NULL,
  name        TEXT,
  avatar_url  TEXT,
  password_hash TEXT,           -- NULL if OAuth only
  email_verified INTEGER DEFAULT 0,
  plan        TEXT DEFAULT 'free'
              CHECK(plan IN ('free', 'pro', 'business')),
  created_at  TEXT DEFAULT (datetime('now')),
  updated_at  TEXT DEFAULT (datetime('now'))
);

-- ═══════════════════════════════════════
-- SESSIONS (audit only — active tokens in KV)
-- ═══════════════════════════════════════
CREATE TABLE sessions (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at  TEXT NOT NULL,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- ═══════════════════════════════════════
-- SUBSCRIPTIONS
-- ═══════════════════════════════════════
CREATE TABLE subscriptions (
  id                     TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  user_id                TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan                   TEXT NOT NULL,
  status                 TEXT DEFAULT 'active'
                         CHECK(status IN ('active', 'cancelled', 'expired')),
  current_period_start   TEXT,
  current_period_end     TEXT,
  external_subscription_id TEXT,   -- Stripe or payment gateway ID
  created_at             TEXT DEFAULT (datetime('now'))
);

-- ═══════════════════════════════════════
-- DOCUMENTS
-- ═══════════════════════════════════════
CREATE TABLE documents (
  id                TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  user_id           TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  original_filename TEXT NOT NULL,
  file_type         TEXT NOT NULL,       -- MIME type: 'image/jpeg', 'application/pdf'
  file_size         INTEGER NOT NULL,    -- bytes
  r2_key            TEXT NOT NULL UNIQUE,
  thumbnail_r2_key  TEXT,
  status            TEXT DEFAULT 'pending_upload'
                    CHECK(status IN (
                      'pending_upload', 'uploaded', 'processing',
                      'pending_review', 'approved', 'failed', 'deleted'
                    )),
  retry_count       INTEGER DEFAULT 0,
  error_message     TEXT,
  created_at        TEXT DEFAULT (datetime('now')),
  updated_at        TEXT DEFAULT (datetime('now')),
  deleted_at        TEXT               -- soft delete
);

-- ═══════════════════════════════════════
-- EXTRACTIONS
-- ═══════════════════════════════════════
CREATE TABLE extractions (
  id                           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  document_id                  TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,

  -- Raw AI output stored for audit
  ai_result_json               TEXT,

  -- Extracted + human-corrected fields
  vendor_name                  TEXT,
  vendor_name_confidence       REAL,
  document_date                TEXT,    -- ISO 8601: YYYY-MM-DD
  document_date_confidence     REAL,
  document_type                TEXT
                               CHECK(document_type IN (
                                 'receipt','invoice','bank_statement','delivery_note','other'
                               )),
  document_type_confidence     REAL,
  document_number              TEXT,
  document_number_confidence   REAL,
  currency                     TEXT DEFAULT 'IDR',
  currency_confidence          REAL,
  subtotal                     REAL,
  subtotal_confidence          REAL,
  tax_amount                   REAL,
  tax_amount_confidence        REAL,
  total_amount                 REAL,
  total_amount_confidence      REAL,
  payment_method               TEXT,
  payment_method_confidence    REAL,
  notes                        TEXT,
  language_detected            TEXT DEFAULT 'id',
  low_confidence_areas_json    TEXT,   -- JSON array of { description, reason }

  -- Review metadata
  is_manually_reviewed         INTEGER DEFAULT 0,
  reviewed_at                  TEXT,
  reviewed_by                  TEXT REFERENCES users(id),
  processing_started_at        TEXT,
  processing_completed_at      TEXT,

  created_at                   TEXT DEFAULT (datetime('now')),
  updated_at                   TEXT DEFAULT (datetime('now'))
);

-- ═══════════════════════════════════════
-- LINE ITEMS
-- ═══════════════════════════════════════
CREATE TABLE line_items (
  id            TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  extraction_id TEXT NOT NULL REFERENCES extractions(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  description   TEXT,
  quantity      REAL DEFAULT 1,
  unit          TEXT,
  unit_price    REAL,
  total         REAL,
  confidence    REAL DEFAULT 1.0,
  sort_order    INTEGER DEFAULT 0
);

-- ═══════════════════════════════════════
-- USAGE TRACKING (plan limit enforcement)
-- ═══════════════════════════════════════
CREATE TABLE usage_tracking (
  id                    TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  user_id               TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  period                TEXT NOT NULL,   -- 'YYYY-MM'
  documents_processed   INTEGER DEFAULT 0,
  storage_used_bytes    INTEGER DEFAULT 0,
  UNIQUE(user_id, period)
);

-- ═══════════════════════════════════════
-- AUDIT LOGS
-- ═══════════════════════════════════════
CREATE TABLE audit_logs (
  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  user_id      TEXT REFERENCES users(id),
  document_id  TEXT REFERENCES documents(id),
  action       TEXT NOT NULL,
  -- actions: upload · ocr_started · ocr_completed · ocr_failed
  --          reviewed · approved · exported · deleted · restored
  metadata_json TEXT,
  ip_address   TEXT,
  user_agent   TEXT,
  created_at   TEXT DEFAULT (datetime('now'))
);

-- ═══════════════════════════════════════
-- INDEXES
-- ═══════════════════════════════════════
CREATE INDEX idx_documents_user_id       ON documents(user_id);
CREATE INDEX idx_documents_status        ON documents(status);
CREATE INDEX idx_documents_created_at    ON documents(created_at);
CREATE INDEX idx_documents_deleted_at    ON documents(deleted_at);
CREATE INDEX idx_extractions_document_id ON extractions(document_id);
CREATE INDEX idx_extractions_vendor_name ON extractions(vendor_name);
CREATE INDEX idx_extractions_doc_date    ON extractions(document_date);
CREATE INDEX idx_extractions_doc_type    ON extractions(document_type);
CREATE INDEX idx_line_items_extraction   ON line_items(extraction_id);
CREATE INDEX idx_usage_user_period       ON usage_tracking(user_id, period);
CREATE INDEX idx_audit_user_id          ON audit_logs(user_id);
CREATE INDEX idx_audit_document_id      ON audit_logs(document_id);
```

---

## 9. API Specification (Hono.js Routes)

### Base URLs
- Development: `http://localhost:8787`
- Production: `https://doculens-api.workers.dev`

### Authentication Header
```
Authorization: Bearer <jwt_token>
```

### All Endpoints

#### Auth — `/api/auth`
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/register` | No | Create new account |
| POST | `/api/auth/login` | No | Login, returns JWT |
| POST | `/api/auth/logout` | Yes | Invalidate session in KV |
| GET | `/api/auth/me` | Yes | Get current user info |
| POST | `/api/auth/refresh` | Yes | Refresh JWT token |

#### Documents — `/api/documents`
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/documents` | Yes | List documents (filter + pagination) |
| GET | `/api/documents/:id` | Yes | Get single document detail |
| POST | `/api/documents/presign` | Yes | Generate R2 presigned upload URL |
| POST | `/api/documents/confirm` | Yes | Confirm upload, trigger OCR queue |
| DELETE | `/api/documents/:id` | Yes | Soft delete document |
| POST | `/api/documents/:id/restore` | Yes | Restore from trash |
| POST | `/api/documents/:id/retry` | Yes | Retry failed OCR processing |

#### Extractions — `/api/documents/:id/extraction`
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/documents/:id/extraction` | Yes | Get extraction result + line items |
| PUT | `/api/documents/:id/extraction` | Yes | Save human corrections |
| POST | `/api/documents/:id/approve` | Yes | Approve document (status → approved) |

#### Export — `/api/export`
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/export/csv` | Yes | Generate and return CSV |
| POST | `/api/export/excel` | Yes | Generate and return Excel .xlsx |
| POST | `/api/export/pdf` | Yes | Generate and return PDF report |

Export request body:
```json
{
  "document_ids": ["id1", "id2"],   // optional; omit to export all matching filters
  "filters": {
    "date_from": "2026-01-01",
    "date_to": "2026-05-31",
    "document_type": "invoice",
    "vendor_name": "Indomaret",
    "status": "approved"
  },
  "options": {
    "date_format": "DD/MM/YYYY",
    "currency_format": "code",      // "code" | "symbol"
    "include_confidence": false,
    "include_line_items": true
  }
}
```

#### User — `/api/user`
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/user/profile` | Yes | Get user profile |
| PUT | `/api/user/profile` | Yes | Update profile |
| GET | `/api/user/usage` | Yes | Get monthly usage stats |
| GET | `/api/user/subscription` | Yes | Get subscription info |
| DELETE | `/api/user/account` | Yes | Delete account (GDPR) |

### Standard Response Format
```json
{
  "success": true,
  "data": { },
  "meta": {
    "page": 1,
    "per_page": 20,
    "total": 145,
    "total_pages": 8
  }
}
```

Error response:
```json
{
  "success": false,
  "error": {
    "code": "LIMIT_EXCEEDED",
    "message": "Your Free plan allows 10 documents per month. Upgrade for unlimited."
  }
}
```

---

## 10. Upload & OCR Flow

### 10.1 Upload Sequence
```
Browser                 CF Workers (Hono)           D1              R2           CF Queue
  │                           │                      │               │                │
  │─ POST /presign ──────────>│                      │               │                │
  │                           │─ Check plan limit ──>│               │                │
  │                           │<─ OK ────────────────│               │                │
  │                           │─ INSERT document ───>│               │                │
  │                           │─ Generate presign ───────────────────>│                │
  │<── { presignedUrl, id } ──│                      │               │                │
  │                           │                      │               │                │
  │─ PUT presignedUrl (file) ─────────────────────────────────────────>│                │
  │<── 200 OK ─────────────────────────────────────────────────────────│                │
  │                           │                      │               │                │
  │─ POST /confirm ──────────>│                      │               │                │
  │                           │─ UPDATE → uploaded ─>│               │                │
  │                           │─ Queue.send(job) ──────────────────────────────────────>│
  │<── { status: processing } │                      │               │                │
  │                           │                      │               │                │
  │─ GET /documents/:id ─────>│  (poll every 3s)     │               │                │
```

### 10.2 OCR Processing Sequence (Async)
```
CF Queue        Consumer Worker                 R2           AI OCR API          D1
   │                  │                          │                │                │
   │─ dequeue job ───>│                          │                │                │
   │                  │─ UPDATE → processing ───────────────────────────────────── >│
   │                  │─ BUCKET.get(r2Key) ──────>│                │                │
   │                  │<── ArrayBuffer ───────────│                │                │
   │                  │─ POST base64 + prompt ──────────────────── >│                │
   │                  │<── JSON extraction result ──────────────────│                │
   │                  │─ INSERT extractions ────────────────────────────────────── >│
   │                  │─ INSERT line_items ─────────────────────────────────────── >│
   │                  │─ UPDATE → pending_review ───────────────────────────────── >│
   │                  │─ message.ack() ──────────│                │                │
```

---

## 11. UI/UX Flow

### Page Routes
```
/                       Landing page (public)
/auth/login             Login
/auth/register          Register
/auth/forgot-password   Password reset

/dashboard              Overview + recent activity (protected)
/documents              Documents list + filter (protected)
/documents/upload       Upload flow — 3 steps (protected)
/documents/:id          Document detail + review form (protected)
/export                 Export manager (protected)
/settings               Account settings (protected)
/settings/billing       Subscription + billing (protected)
```

### Design Principles
- Mobile-responsive — upload and review comfortable on phone and tablet
- Skeleton loaders (not spinners) for all loading states > 300ms
- Optimistic UI updates where appropriate, with rollback on error
- Status badge always visible on every document — users identify status in < 0.5s
- Empty states on every list — helpful illustration + message + action
- All form inputs have label, helper text, and error state

---

## 12. Environment Variables

### CF Workers Secrets (set via `wrangler secret put`)
```bash
wrangler secret put JWT_SECRET        # Random 256-bit secret for JWT signing
wrangler secret put OCR_BASE_URL      # e.g. https://api.openai.com/v1
wrangler secret put OCR_MODEL_NAME    # e.g. gpt-4o
wrangler secret put OCR_API_KEY       # Provider API key
wrangler secret put OCR_PROVIDER      # e.g. openai (display name only)
```

### CF Workers Vars (in wrangler.toml `[vars]`)
```toml
ENVIRONMENT = "production"
CORS_ORIGIN = "https://doculens.pages.dev"
```

### Next.js Frontend (.env.local)
```bash
NEXT_PUBLIC_API_URL=https://doculens-api.workers.dev
```

---

## 13. Non-Functional Requirements

| Metric | Target |
|--------|--------|
| API response time (non-OCR) | < 300ms p95 |
| OCR processing | < 15s p50, < 30s p95 |
| Upload presign generation | < 500ms |
| Export CSV (100 docs) | < 5s |
| Export Excel (100 docs) | < 10s |
| Workers cold start | < 5ms (V8 isolates) |
| Uptime SLA | 99.9% |
| Page load (LCP) | < 2.5s |

---

## 14. Security & Privacy

### Authentication
- Password hashing: PBKDF2 via Web Crypto API (100,000 iterations, SHA-256) — bcrypt not available in CF Workers
- Token: JWT HS256, 7-day expiry
- Active session: stored in CF KV with TTL, enabling server-side invalidation on logout
- Rate limit: 100 req/min per user via KV counter (sliding window)
- CORS: only CF Pages domain permitted

### Data Security
- R2 bucket is private — files only accessible via presigned URLs (15-minute expiry)
- All D1 queries use parameterized statements — no raw string interpolation
- File MIME type validated server-side (not just extension)
- R2 key format: `{userId}/{documentId}/original.{ext}` — strict tenant isolation
- All queries filtered by `user_id` — no cross-tenant data access possible

### Privacy & Compliance
- Soft delete: data moves to trash, permanently deleted after 30 days
- Account deletion: all user data deleted within 30 days of request (GDPR Article 17)
- Data export: users can export all their data on request (GDPR Article 20)
- Audit logs: retained 90 days for forensic purposes
- AI provider: contract must prohibit use of user data for model training

---

## 15. Roadmap & Priorities

### Phase 1 — MVP (6 weeks)
- [ ] Authentication (register, login, JWT, logout)
- [ ] Document upload (presigned URL → R2 → confirm → queue)
- [ ] AI OCR async processing (Queue Consumer Worker)
- [ ] Review & correction form (split view + confidence indicators)
- [ ] Document list + basic filters (status, date, vendor)
- [ ] Export CSV
- [ ] Plan limit enforcement (Free: 10 docs/month)
- [ ] Deploy: CF Workers (API) + CF Pages (Next.js static)

### Phase 2 — Growth (3 months post-MVP)
- [ ] Export Excel + PDF
- [ ] Document area confidence overlay on preview image
- [ ] Advanced filters (amount range, full-text search)
- [ ] Email notifications (document processed, pending review digest)
- [ ] Analytics dashboard (spending by vendor, monthly trend chart)
- [ ] Dark mode
- [ ] Mobile UX improvements

### Phase 3 — Scale (6 months post-MVP)
- [ ] Auto-categorization / tagging per transaction
- [ ] Xero integration (direct export)
- [ ] QuickBooks integration
- [ ] Public API (Business plan)
- [ ] Team collaboration (multi-user per organization)
- [ ] Custom extraction templates (for recurring vendors)
- [ ] Next.js migration from static export → edge-rendered (`@cloudflare/next-on-pages`)

---

## 16. Risks & Mitigation

| Risk | Probability | Impact | Mitigation |
|------|------------|--------|-----------|
| AI OCR inaccurate on blurry/low-quality documents | High | High | Human review mandatory; confidence indicators; retry with different prompt |
| AI OCR API cost spikes at scale | Medium | High | Rate limit per user; cost monitoring per request; cache results |
| D1 write contention under high concurrency | Medium | Medium | Queue serializes OCR writes; strict indexing; pagination |
| R2 presigned URL misuse | Low | Medium | 15-minute URL expiry; two-step confirm validation |
| OCR provider downtime | Low | High | Queue retry (3×); provider swappable via env vars in minutes |
| Next.js static export limitations (dynamic routing) | Medium | Low | Known constraint; migrate to edge-rendered in Phase 3 |
| `@cloudflare/next-on-pages` adapter instability | Medium | Medium | Deferred to Phase 3; MVP uses zero-adapter static export |
| User approves without reviewing flagged fields | High | Medium | UI nudge on low-confidence fields; cannot approve without acknowledging warnings |

---

*PRD v3.0 — Stack: Next.js 15 (static export, CF Pages) + Hono.js (CF Workers) + D1 + R2 + Queues + KV*
*Frontend corrected from React+Vite to Next.js per original stack requirement.*
