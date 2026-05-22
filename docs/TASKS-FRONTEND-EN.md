# Implementation Tasks — Doculens Frontend (Web)
**Scope:** Phase 1 MVP · Next.js 15 + Cloudflare Pages
**Testing:** TDD with Vitest — write tests BEFORE implementation
**Generated from:** PRD-Smart-Document-Reader-v3.md
**Date:** May 19, 2026

> **TDD Rule:** For every task marked with 🧪, write the test file first, watch it fail (red), then implement until it passes (green), then refactor (clean).

---

## Overview
- **Total tasks:** 62
- **Stack:** Next.js 15 (static export) · React 18 · TypeScript · Tailwind CSS
- **Test framework:** Vitest + React Testing Library
- **Data fetching:** TanStack Query (React Query) v5
- **Design system:** As defined in `DESIGN.md`

---

## Section A — Project Setup & Configuration

### A1. Initialize Project

- [x] **SETUP-01** Create Next.js 15 project inside `apps/web/`
  - Run: `pnpm create next-app apps/web --typescript --tailwind --app --no-src-dir`
  - When prompted: App Router ✅ · src directory ❌ · import alias `@/*` ✅
  - Acceptance: `pnpm dev` starts on `localhost:3000` without errors

- [x] **SETUP-02** Configure `next.config.js` for static export (MVP mode)
  ```js
  const nextConfig = {
    output: 'export',
    trailingSlash: true,
    images: { unoptimized: true },
  }
  export default nextConfig
  ```
  - Acceptance: `pnpm build` generates a static `out/` directory

- [x] **SETUP-03** Configure TypeScript strict mode
  - Set `"strict": true` in `tsconfig.json`
  - Acceptance: `tsc --noEmit` passes with zero errors

- [x] **SETUP-04** Configure Tailwind CSS with design system tokens
  - Add custom colors from `DESIGN.md` to `tailwind.config.ts`
  - Add custom fonts: `Plus Jakarta Sans`, `Instrument Serif`, `JetBrains Mono`
  - Add custom border-radius, box-shadow tokens
  - Acceptance: `bg-primary` class applies `#1A56DB`

- [x] **SETUP-05** Configure Google Fonts in `app/layout.tsx`
  ```tsx
  // Import Plus Jakarta Sans (300–800) + Instrument Serif + JetBrains Mono
  import { Plus_Jakarta_Sans, Instrument_Serif, JetBrains_Mono } from 'next/font/google'
  ```
  - Acceptance: Fonts load correctly in browser devtools Network tab

### A2. Install & Configure Dependencies

> **What to install and how:**

```bash
# Inside apps/web/
pnpm add @tanstack/react-query          # Server state management
pnpm add @tanstack/react-query-devtools # Dev tools (dev only)
pnpm add axios                          # HTTP client (or use native fetch)
pnpm add react-hook-form                # Form state management
pnpm add @hookform/resolvers zod        # Zod validation integration
pnpm add lucide-react                   # Icon library (Lucide)
pnpm add clsx tailwind-merge            # Conditional class utilities
pnpm add js-cookie                      # Cookie management for JWT token

# Dev dependencies
pnpm add -D vitest                      # Test runner
pnpm add -D @vitejs/plugin-react        # React plugin for Vitest
pnpm add -D @testing-library/react      # Component testing utilities
pnpm add -D @testing-library/jest-dom   # DOM matchers for tests
pnpm add -D @testing-library/user-event # Simulate user interactions
pnpm add -D jsdom                       # DOM environment for tests
pnpm add -D @types/js-cookie            # TypeScript types
```

- [x] **SETUP-06** Configure Vitest for React/Next.js environment
  - Create `vitest.config.ts`:
  ```ts
  import { defineConfig } from 'vitest/config'
  import react from '@vitejs/plugin-react'
  import path from 'path'

  export default defineConfig({
    plugins: [react()],
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: ['./vitest.setup.ts'],
    },
    resolve: {
      alias: { '@': path.resolve(__dirname, './app') },
    },
  })
  ```
  - Create `vitest.setup.ts` importing `@testing-library/jest-dom`
  - Acceptance: `pnpm test` runs without configuration errors

- [x] **SETUP-07** Create environment variables file
  ```bash
  # apps/web/.env.local
  NEXT_PUBLIC_API_URL=http://localhost:8787
  ```
  - Acceptance: `process.env.NEXT_PUBLIC_API_URL` resolves correctly in browser

- [x] **SETUP-08** Set up Cloudflare Pages deployment configuration
  - Create `apps/web/.cloudflare/` or root-level `wrangler.toml` for Pages
  - Build command: `pnpm build`
  - Output directory: `out`
  - Acceptance: Manual upload of `out/` to CF Pages displays the site correctly

---

## Section B — API Client & Auth Layer

### B1. API Client
- [x] **API-01** Create typed API client in `lib/api.ts`
  - Base URL from `NEXT_PUBLIC_API_URL`
  - `apiFetch<T>(path, options)` — wraps `fetch`, attaches JWT from cookie
  - Typed response: `ApiResponse<T>` with `success`, `data`, `meta`, `error`
  - Exports: `api.get<T>()`, `api.post<T>()`, `api.put<T>()`, `api.delete<T>()`
  - On 401 response: clear token cookie + redirect to `/auth/login`
  - On network error: throw with `NETWORK_ERROR` code

- [x] **TEST-API-01** 🧪 Write API client tests
  - Test file: `lib/api.test.ts`
  - Mock `fetch` using `vi.stubGlobal('fetch', vi.fn())`
  - Test: Successful GET request → returns parsed `data` field
  - Test: JWT token is attached to `Authorization` header when cookie exists
  - Test: 401 response → clears cookie (mock `js-cookie`)
  - Test: Network error → throws with `NETWORK_ERROR`

### B2. Auth State Management
- [x] **API-02** Create auth context and hook in `lib/auth.ts`
  - `useAuth()` hook providing: `user`, `isAuthenticated`, `isLoading`, `login()`, `logout()`
  - `login(token, user)` — saves JWT to cookie, updates state
  - `logout()` — clears cookie, calls `/api/auth/logout`, redirects to `/auth/login`
  - Token stored in cookie: `doculens_token`, `SameSite: Strict`, `Secure`

- [x] **TEST-API-02** 🧪 Write auth hook tests
  - Test: `isAuthenticated` is false when no cookie exists
  - Test: `login()` saves token to cookie
  - Test: `logout()` removes token from cookie
  - Test: `user` is null before login, populated after

### B3. React Query Setup
- [x] **API-03** Create React Query provider in `app/providers.tsx`
  - Wrap app with `QueryClientProvider`
  - Configure: `staleTime: 30_000`, `retry: 1`
  - Include `ReactQueryDevtools` in development only
  - Acceptance: React Query devtools panel visible in dev mode

---

## Section C — Shared UI Components

> Build all components following `DESIGN.md` specifications strictly.

- [x] **UI-01** Create `Button` component (`components/ui/Button.tsx`)
  - Props: `variant` (primary/secondary/ghost/destructive), `size` (sm/md/lg), `isLoading`, `icon`, `children`
  - Loading state: spinner replaces text, button disabled
  - Acceptance: All 4 variants render with correct colors from design system

- [x] **TEST-UI-01** 🧪 Write Button component tests
  - Test: Primary variant has correct background color class
  - Test: `isLoading={true}` → spinner visible, text hidden, button disabled
  - Test: `onClick` fires when clicked and not loading
  - Test: Disabled state prevents click events

- [x] **UI-02** Create `Input` component (`components/ui/Input.tsx`)
  - Props: `label`, `error`, `helperText`, `icon` (left), `rightElement`
  - Focus state: primary blue ring
  - Error state: red border + error message below
  - Acceptance: Error message visible when `error` prop is set

- [x] **UI-03** Create `Badge` component (`components/ui/Badge.tsx`)
  - Status badges: pending_review, processing, approved, failed, free, pro, business
  - Each includes icon + text
  - Acceptance: All 7 status types render with correct colors

- [x] **TEST-UI-03** 🧪 Write Badge tests
  - Test: `approved` badge shows green colors and check icon
  - Test: `failed` badge shows red colors and alert icon
  - Test: `processing` badge shows spinner animation class

- [x] **UI-04** Create `Card` component (`components/ui/Card.tsx`)
  - Props: `padding`, `hoverable`, `onClick`
  - Hoverable: border darkens + shadow increases on hover (150ms)

- [x] **UI-05** Create `Skeleton` component (`components/ui/Skeleton.tsx`)
  - Shimmer animation via CSS `animate-pulse`
  - Props: `width`, `height`, `className`
  - Variants: text line, paragraph block, thumbnail rectangle, circular

- [x] **UI-06** Create `ConfidenceBar` component (`components/ui/ConfidenceBar.tsx`)
  - Props: `value` (0.0–1.0), `showBadge`, `fieldName`
  - Bar: 3px height, color based on confidence level
  - Badge: dot + percentage text, colored by level
  - Tooltip on hover: plain-language explanation
  - Acceptance: >0.8 = green, 0.5–0.8 = amber, <0.5 = red

- [x] **TEST-UI-06** 🧪 Write ConfidenceBar tests
  - Test: `value=0.9` → green bar and badge
  - Test: `value=0.6` → amber bar and badge
  - Test: `value=0.3` → red bar and badge
  - Test: Percentage displayed correctly (e.g. `0.87` → "87%")

- [x] **UI-07** Create `EmptyState` component (`components/ui/EmptyState.tsx`)
  - Props: `icon`, `title`, `description`, `action` (optional button config)
  - Variants: no-documents, no-results, all-processed, no-exports, failed

- [x] **UI-08** Create `Sidebar` component (`components/layout/Sidebar.tsx`)
  - Dark navy background `#0F172A`
  - Nav items with Lucide icons + labels
  - Active state: `#1E293B` bg + 3px primary left border
  - Bottom: user avatar, name, plan badge, logout button
  - Collapses to icon-only at tablet width

- [x] **UI-09** Create `TopBar` component (`components/layout/TopBar.tsx`)
  - Props: `title`, `actions` (optional buttons)
  - Right: "Upload Documents" primary button + notification icon

- [x] **UI-10** Create `AppLayout` component (`components/layout/AppLayout.tsx`)
  - Combines Sidebar + TopBar + content area
  - Redirects to `/auth/login` if not authenticated
  - Acceptance: Unauthenticated user is redirected immediately

---

## Section D — Landing Page (`/`)

- [x] **PAGE-01** Build landing page root layout
  - Sticky navbar with blur-backdrop on scroll
  - Logo (wordmark) left, nav links center, CTA buttons right
  - Scroll event listener adds border + shadow after 80px

- [x] **PAGE-02** Build Hero Section
  - Instrument Serif 64px italic headline
  - Subheadline in Plus Jakarta Sans 20px
  - Two CTA buttons: "Start Free" (primary) + "See how it works" (outline)
  - Trust signal: avatar cluster + user count text
  - Product screenshot in browser chrome mockup with float animation

- [x] **PAGE-03** Build Features Section (3-column cards + spotlight)
  - Three feature cards with icons, titles, and descriptions
  - "Review & Confidence" spotlight card (full-width)

- [x] **PAGE-04** Build "How It Works" section (3-step flow)
  - Step numbers, icons, titles, descriptions
  - Connected by dashed line

- [x] **PAGE-05** Build Pricing Section
  - Three tier cards: Free, Pro (highlighted), Business
  - Feature checklist per tier
  - CTA button per tier

- [x] **PAGE-06** Build Footer
  - 4-column layout
  - Social links, product links, company links, legal links

---

## Section E — Auth Pages

### E1. Login Page (`/auth/login`)
- [x] **AUTH-01** Build login page split-screen layout
  - Left panel (40%): dark navy, rotating feature highlights, testimonial
  - Right panel (60%): white, form content

- [x] **AUTH-02** Build login form
  - Email and password fields using `Input` component + React Hook Form
  - Zod validation schema: `email` required valid format, `password` required
  - "Forgot password?" link aligned right
  - Password toggle show/hide (Lucide `eye` / `eye-off`)
  - "Sign in" primary button full-width
  - Google SSO button (UI only for MVP)

- [x] **AUTH-03** Wire login form to API
  - On submit: `POST /api/auth/login` via `api.post()`
  - On success: call `auth.login(token, user)` → redirect to `/dashboard`
  - On 401: show inline error banner "Invalid email or password"
  - Loading state: button spinner while request in-flight

- [x] **TEST-AUTH-01** 🧪 Write login page tests
  - Test: Empty form submission → shows validation errors for both fields
  - Test: Invalid email format → shows "Invalid email" error
  - Test: API success → `login()` is called with token and user
  - Test: API 401 → error banner is visible
  - Test: Submit button shows loading state while request in-flight

### E2. Register Page (`/auth/register`)
- [x] **AUTH-04** Build register page split-screen layout
  - Left panel: primary blue background, checklist of benefits
  - Right panel: white, form content

- [x] **AUTH-05** Build register form
  - Fields: Full Name, Email, Password, Confirm Password
  - Zod schema: name min 2 chars, email valid, password min 8 with strength requirements, confirmPassword must match
  - Real-time password strength indicator (4 segments)
  - Requirement pills: "8+ chars", "1 number", "1 uppercase" — turn green when met
  - "Create account" primary button full-width

- [x] **AUTH-06** Wire register form to API
  - On submit: `POST /api/auth/register`
  - On 201: show success state (animated checkmark + "Check your email")
  - On 409: show "Email already registered" inline error
  - Loading state on button

- [x] **TEST-AUTH-02** 🧪 Write register page tests
  - Test: Passwords not matching → shows "Passwords do not match" error
  - Test: Weak password → strength bar shows low level
  - Test: Strong password → all 3 requirement pills turn green
  - Test: Duplicate email → 409 error displayed inline
  - Test: Successful registration → success state visible

---

## Section F — Dashboard Page (`/dashboard`)

- [x] **DASH-01** Build dashboard page with `AppLayout`
  - Page title: "Dashboard" with greeting

- [x] **DASH-02** Build stats row (4 stat cards)
  - Total Documents, Pending Review, Approved, Storage Used
  - Count-up animation on mount (0 → value over 800ms)
  - Fetch data from `GET /api/user/usage` + `GET /api/documents`

- [x] **DASH-03** Build "Recent Documents" table
  - 5 most recent documents from `GET /api/documents?limit=5`
  - Columns: thumbnail, filename/vendor, type badge, date, amount, status badge
  - Row hover with action icons: view, download, delete
  - "View all →" link to `/documents`

- [x] **DASH-04** Build "Quick Actions" card (4 action buttons)
  - Upload Files → navigates to `/documents/upload`
  - Export All → navigates to `/export`
  - Filter Documents → navigates to `/documents`
  - View Settings → navigates to `/settings`

- [x] **DASH-05** Build "Processing Queue" card
  - Poll `GET /api/documents?status=processing` every 5 seconds
  - Show animated spinner + filename + estimated time for each
  - Empty state: green check "All documents processed!"

- [x] **DASH-06** Build empty state for new users (0 documents)
  - Large upload icon, heading, description, "Upload now" CTA

- [x] **TEST-DASH-01** 🧪 Write dashboard component tests
  - Test: Stats cards display correct numbers from API response
  - Test: Empty state visible when documents array is empty
  - Test: Stat count-up animation starts at 0
  - Test: Processing queue shows correct number of in-progress documents

---

## Section G — Documents List Page (`/documents`)

- [x] **LIST-01** Build documents list page layout
  - Page header with title + "Upload Documents" CTA
  - Filter toolbar
  - Document table OR card grid
  - Pagination

- [x] **LIST-02** Build filter toolbar
  - Search input with debounce (300ms)
  - Filter chips: Status, Date Range, Document Type
  - Active filter chip styling (primary blue)
  - "Clear all filters" link when filters active

- [x] **LIST-03** Build document table (list view)
  - Columns: checkbox, document thumbnail + name, vendor, date, type badge, amount (JetBrains Mono), status badge, actions
  - Sortable columns (click header)
  - Row hover: `#F1F5F9` background + action icons
  - Skeleton rows while loading (5 shimmer rows)

- [x] **LIST-04** Build document card grid (grid view)
  - 4 columns desktop, 2 tablet, 1 mobile
  - Card: thumbnail, vendor, date, amount, status badge, 3 action icons
  - Hover: border + shadow lift

- [x] **LIST-05** Build view toggle (list / grid)
  - Store preference in `localStorage`
  - Default: list view

- [x] **LIST-06** Build bulk action floating bar
  - Appears when 1+ checkboxes selected
  - Shows: "{N} selected" + "Export selected" + "Delete selected"
  - Slides up from bottom with spring animation

- [x] **LIST-07** Build pagination
  - "Showing 1–20 of 47 documents"
  - Page number buttons, previous/next arrows
  - Per-page selector: 20/50/100

- [x] **LIST-08** Wire list page to `GET /api/documents`
  - Use React Query with filter state as query key (re-fetches on filter change)
  - URL sync: update `?page=`, `?status=`, `?search=` in URL on filter change

- [x] **TEST-LIST-01** 🧪 Write documents list tests
  - Test: Renders skeleton rows while loading
  - Test: Renders document rows when data is loaded
  - Test: Empty state visible when API returns empty array
  - Test: Filter change triggers new API request
  - Test: Search input debounces before triggering API call
  - Test: Checkbox selection shows bulk action bar
  - Test: "Clear all filters" resets all filter state

---

## Section H — Upload Page (`/documents/upload`)

- [x] **UPL-01** Build upload page with 3-step stepper UI
  - Step indicators: "Select Files" → "Processing" → "Complete"
  - Active step: filled primary circle + bold label

- [x] **UPL-02** Build DropZone component (`components/upload/DropZone.tsx`)
  - Drag-and-drop zone with dashed border
  - Drag-over state: solid primary border + blue background
  - Click to open file picker (input type="file" hidden)
  - Accept: `.jpg,.jpeg,.png,.webp,.heic,.pdf`
  - File validation: MIME type check + plan size limit check
  - Displays error if invalid file type

- [x] **TEST-UPL-01** 🧪 Write DropZone component tests
  - Test: Drag-over adds correct CSS classes to zone
  - Test: Invalid file type shows error message
  - Test: File exceeding size limit shows "File too large" error
  - Test: Valid file added → appears in file list

- [x] **UPL-03** Build FileCard component (`components/upload/FileCard.tsx`)
  - Shows: file type icon, filename, file size, status (ready/uploading/done/error)
  - Upload state: animated progress bar with percentage
  - Success state: green check icon
  - Error state: red X + "Retry" button
  - Remove button (×) on far right

- [x] **UPL-04** Implement upload flow in `hooks/useUpload.ts`
  - Step 1: Call `POST /api/documents/presign` for each file
  - Step 2: `PUT presignedUrl` with raw file (direct to R2)
  - Step 3: Call `POST /api/documents/confirm` for each file
  - Track per-file progress state: idle → uploading → confirming → done | error
  - Expose: `files`, `addFiles`, `removeFile`, `uploadAll`, `status`

- [x] **TEST-UPL-02** 🧪 Write useUpload hook tests
  - Mock `api.post` and native `fetch` (for R2 PUT)
  - Test: `addFiles` adds files to state
  - Test: `uploadAll` calls presign → R2 PUT → confirm for each file
  - Test: Failed presign → file status set to `error`
  - Test: Failed R2 PUT → file status set to `error`
  - Test: All files successful → overall status is `complete`

- [x] **UPL-05** Build upload processing step (Step 2)
  - Shows file cards with progress bars for each uploading file
  - Auto-advances to Step 3 when all files are done/errored

- [x] **UPL-06** Build upload complete step (Step 3)
  - Success files: green check + "Pending Review" status
  - Failed files: red X + individual "Retry" button
  - CTAs: "Review Documents" (→ first pending_review doc) + "Upload more" (reset to Step 1)

---

## Section I — Document Review Page (`/documents/:id`)

- [x] **REV-01** Build review page with custom split layout
  - No standard padding — full-width split
  - Custom topbar: back link, filename, approve button

- [x] **REV-02** Build DocumentPreview pane (left 42%)
  - Dark `#0F172A` background
  - Image preview centered with white drop shadow
  - Zoom controls (− / % / +), fit-to-width, page indicator for PDFs
  - Canvas overlay layer for confidence annotations

- [x] **REV-03** Build confidence overlay rendering
  - Receive `low_confidence_areas` from extraction data
  - Draw colored border rectangles over document image using HTML Canvas
  - Red for low confidence, amber for medium
  - Hover tooltip on each rectangle: field name + reason

- [x] **REV-04** Build extraction form (right 58%)
  - Fetch extraction: `GET /api/documents/:id/extraction`
  - Status banner: flagged field count or "All fields verified"
  - All fields wrapped in `ConfidenceField` component

- [x] **UI-REV-01** Create `ConfidenceField` component
  - Wraps any input with: label, confidence badge, input, confidence bar
  - Low confidence: red left border on input + info tooltip
  - Clicking info icon shows reason for low confidence

- [x] **REV-05** Build line items editable table
  - Inline-editable cells (click to activate input)
  - "Add item" row at bottom (dashed style)
  - Delete row button (trash icon, red on hover)
  - Auto-sum: show "Items Total" below table
  - Warning if items total ≠ extracted total_amount (±1% tolerance)

- [x] **REV-06** Build sticky bottom action bar
  - "Reset to AI result" ghost button
  - "Save draft" secondary button
  - "Approve document" primary green button
  - Auto-save: call `PUT /api/documents/:id/extraction` every 30s if form is dirty
  - "Draft saved X seconds ago" indicator

- [x] **TEST-REV-01** 🧪 Write review page tests
  - Test: Extraction data pre-fills all form fields
  - Test: Low confidence field (< 0.5) shows red confidence bar
  - Test: High confidence field (> 0.8) shows green bar
  - Test: Editing a field marks form as dirty (triggers auto-save)
  - Test: "Reset to AI result" reverts all fields to original AI values
  - Test: Approve button calls `POST /api/documents/:id/approve`
  - Test: After approval, user is redirected to `/documents`

- [x] **REV-07** Wire approve action
  - `POST /api/documents/:id/approve`
  - On success: show toast "Document approved!" → navigate to `/documents`
  - Approve button is amber/warning colored if low-confidence fields unreviewed

- [x] **TEST-REV-02** 🧪 Write approve action tests
  - Test: Approve calls correct API endpoint
  - Test: Success → toast message displayed
  - Test: API error → error message displayed, no redirect

---

## Section J — Export Page (`/export`)

- [x] **EXP-01** Build export page layout (two-column 60/40)

- [x] **EXP-02** Build document selection panel (left 60%)
  - Segmented toggle: All / Filter by Date / Select Manually
  - Date range picker when "Filter by date" active
  - Compact document list with checkboxes when "Select manually" active
  - Dynamic summary card: count, date range, total value

- [x] **EXP-03** Build export configuration panel (right 40%)
  - Format selector cards: CSV (always available), Excel (Pro+), PDF (Pro+)
  - Pro feature lock overlay on Excel/PDF for Free users
  - Date format preference dropdown
  - Currency format toggle
  - "Export N Documents as CSV" full-width primary button

- [x] **EXP-04** Implement CSV export trigger
  - On click: `POST /api/export/csv` with selection + options
  - Show progress bar animation (simulated 1.5s)
  - On response: trigger browser download using `URL.createObjectURL(blob)`
  - On success: show success state (green check + file size + "Download again")

- [x] **TEST-EXP-01** 🧪 Write export page tests
  - Test: Format selector — clicking CSV card selects it (primary border)
  - Test: Excel card shows "Pro" lock badge for Free plan users
  - Test: Export button label shows correct document count
  - Test: After successful export, success state is visible
  - Test: Download is triggered (mock `URL.createObjectURL`)

---

## Section K — Settings Page (`/settings`)

- [x] **SET-01** Build settings page with secondary sidebar navigation
  - Settings nav: Profile, Security, Notifications, Billing & Plan
  - Active item: primary blue text + left border

- [x] **SET-02** Build Profile settings tab
  - Avatar upload circle (display only for MVP)
  - Full Name, Display Email (read-only), Language dropdown
  - "Save changes" primary button
  - Wire to `PUT /api/user/profile`

- [x] **SET-03** Build Billing & Plan tab
  - Current plan card with plan name, billing period, renewal date
  - Usage progress bars: Documents used / Storage used
  - Fetch from `GET /api/user/usage`
  - "Upgrade" CTA for Free users

- [x] **TEST-SET-01** 🧪 Write settings page tests
  - Test: Profile form pre-fills with current user data
  - Test: Name field update → calls PUT /api/user/profile
  - Test: Usage bar displays correct percentage (used/limit)
  - Test: Free plan shows "Upgrade" button

---

## Section L — Global Concerns

- [x] **GLOBAL-01** Create `Toast` notification system (`components/ui/Toast.tsx`)
  - Global toast context + hook: `useToast()`
  - `toast.success()`, `toast.error()`, `toast.info()`
  - Slides in from right, auto-dismisses after 4s
  - Positioned: fixed bottom-right

- [x] **GLOBAL-02** Implement route protection
  - HOC or wrapper: redirect to `/auth/login` if no valid token
  - Apply to: `/dashboard`, `/documents/*`, `/export`, `/settings`

- [x] **GLOBAL-03** Create `ConfirmDialog` component
  - Used for: delete document, bulk delete, account deletion
  - Props: `title`, `description`, `confirmLabel`, `onConfirm`, `isDestructive`

- [x] **GLOBAL-04** Build 404 page (`app/not-found.tsx`)
  - Large "404" in Instrument Serif (decorative)
  - `file-search` icon in primary blue
  - Heading, subtext, CTA buttons

- [x] **GLOBAL-05** Add page-level loading states
  - Skeleton layouts for: dashboard, documents list, review page

- [x] **TEST-GLOBAL-01** 🧪 Write global component tests
  - Test: `toast.success()` → toast appears with green styling
  - Test: Toast auto-dismisses after 4 seconds
  - Test: `ConfirmDialog` calls `onConfirm` when confirm button clicked
  - Test: `ConfirmDialog` does NOT call `onConfirm` when cancelled

---

## Section M — Deployment

- [x] **DEPLOY-01** Build production static export
  - Run: `pnpm build`
  - Verify: `out/` directory generated with no build errors
  - Set `NEXT_PUBLIC_API_URL` to production Workers URL

- [x] **DEPLOY-02** Deploy to Cloudflare Pages
  - Connect Git repo to CF Pages project
  - Build command: `pnpm --filter web build`
  - Output directory: `apps/web/out`
  - Set environment variable: `NEXT_PUBLIC_API_URL=https://doculens-api.workers.dev`
  - Acceptance: Site is live at `https://doculens.pages.dev`

- [x] **DEPLOY-03** Verify CORS between Pages and Workers
  - Open browser console on deployed Pages URL
  - Make a login request
  - Acceptance: No CORS errors in browser console

- [x] **DEPLOY-04** Add `_redirects` file for client-side routing
  - Create `apps/web/public/_redirects`:
    ```
    /* /index.html 200
    ```
  - Acceptance: Direct URL navigation to `/documents` works (no 404)

---

## Coverage Summary

| PRD Section | Requirements | Tasks Generated |
|-------------|-------------|----------------|
| Project Setup | 8 items | 8 tasks (SETUP-01–08) |
| API Client & Auth Layer | 3 items | 6 tasks + 2 test tasks |
| Shared UI Components | 10 components | 10 tasks + 3 test tasks |
| Landing Page | 6 sections | 6 tasks |
| Auth Pages (login/register) | 2 pages | 6 tasks + 2 test tasks |
| Dashboard | 6 sections | 6 tasks + 1 test task |
| Documents List | 8 features | 8 tasks + 1 test task |
| Upload Flow | 6 steps | 6 tasks + 2 test tasks |
| Document Review | 7 features | 8 tasks + 2 test tasks |
| Export | 4 features | 4 tasks + 1 test task |
| Settings | 3 tabs | 3 tasks + 1 test task |
| Global Concerns | 5 items | 5 tasks + 1 test task |
| Deployment | 4 items | 4 tasks |
| **Total** | **66 requirements** | **69 tasks** |

All Phase 1 MVP frontend requirements covered: ✅
