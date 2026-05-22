# Doculens — Claude System Instructions

These instructions are binding for Anthropic Claude models in this workspace. Adhere to them strictly to maintain quality, security, and project alignment.

---

## 1. Code Style & Standards
- **Syntax:** Always use semicolons (`;`).
- **Strings:** Use double quotes (`"`) for strings unless single quotes or backticks are syntactically required (e.g., in templates).
- **Comments:** Write all code comments, docstrings, and log messages in **English**.
- **Completeness:** Never write placeholders, `// TODO`, `...`, or empty stubs. Write fully functional, clean, and complete code.
- **Clean Code:** Adhere to functional programming principles where applicable. Keep components/functions single-purpose, modular, and self-documenting.

---

## 2. Architectural Boundaries
- **Frontend (apps/web):** Next.js 15 configured for **pure static export** (`output: "export"`).
  - **Forbidden:** No getServerSideProps, Server Actions, Route Handlers, or dynamic SSR Node.js APIs in page/component files.
  - All data fetching must be client-side via React Query (TanStack Query v5) invoking the backend API.
- **Backend (apps/api):** Hono.js running strictly on **Cloudflare Workers**.
- **Infrastructure:** Use Cloudflare-native services exclusively:
  - **Database:** Cloudflare D1 (SQLite) accessed via binding (`c.env.DB`).
  - **File Storage:** Cloudflare R2 Bucket accessed via binding (`c.env.BUCKET`).
  - **Caching/Sessions:** Cloudflare KV Namespace accessed via binding (`c.env.KV`).
  - **Async Workloads:** Cloudflare Queues accessed via binding (`c.env.OCR_QUEUE`).

---

## 3. Monorepo & Shared Types
- **Workspace:** Managing packages using `pnpm` workspaces.
- **Shared Code:** Define all shared TypeScript types, interfaces, API response formats, and Zod validation schemas inside `packages/shared`.
- **Zero Redundancy:** Do not duplicate database schemas or API contracts in `apps/web` or `apps/api`. Import them from `@doculens/shared`.

---

## 4. TDD & Automated Testing Rules
- **Workflow:** Implement Test-Driven Development (TDD). Write unit and integration tests (`.test.ts` or `.test.tsx`) **BEFORE** writing feature code.
- **Execution:** After completing a feature, **always** run the test runner (`vitest` for Workers/React) to verify the implementation.
- **Reporting:** You must explicitly report successful test runs and passing statuses to the user before completing a task.

---

## 5. Security & Robustness
- **D1 Database:** Always use parameterized SQLite queries. **Never** concatenate strings to construct SQL queries.
- **Input Validation:** Validate all incoming payloads (API requests, Queue payloads, and forms) using Zod.
- **Authentication:** Enforce strict JWT signature checking, session expiry via KV, and proper token security.
- **Secrets:** Never commit secrets (API keys, JWT secrets) to source control. Access them strictly through Cloudflare environment variables or secret bindings.
- **Error Handling:** Gracefully catch and log errors. Ensure production error responses do not leak internal stack traces (use custom `AppError` mapping).
