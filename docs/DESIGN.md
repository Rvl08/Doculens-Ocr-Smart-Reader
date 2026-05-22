---
name: Doculens — Smart Document Reader
version: 1.0.0
date: 2026-05-19

colors:
  primary: "#1A56DB"
  primary-hover: "#1648C2"
  primary-subtle: "#EFF6FF"
  accent: "#0EA5E9"
  accent-subtle: "#F0F9FF"
  success: "#10B981"
  success-subtle: "#ECFDF5"
  warning: "#F59E0B"
  warning-subtle: "#FFFBEB"
  error: "#EF4444"
  error-subtle: "#FEF2F2"
  surface: "#FFFFFF"
  surface-raised: "#F8FAFC"
  surface-overlay: "#F1F5F9"
  border: "#E2E8F0"
  border-strong: "#CBD5E1"
  text-primary: "#0F172A"
  text-secondary: "#475569"
  text-tertiary: "#94A3B8"
  text-inverse: "#FFFFFF"
  sidebar: "#0F172A"
  sidebar-item-active: "#1E293B"
  sidebar-text: "#94A3B8"
  sidebar-text-active: "#F8FAFC"
  confidence-high: "#10B981"
  confidence-high-bg: "#ECFDF5"
  confidence-medium: "#F59E0B"
  confidence-medium-bg: "#FFFBEB"
  confidence-low: "#EF4444"
  confidence-low-bg: "#FEF2F2"

typography:
  heading-display:
    fontFamily: "Instrument Serif"
    fontWeight: 400
    usage: "Hero headlines and large display text on landing page only"
  heading-sans:
    fontFamily: "Plus Jakarta Sans"
    fontWeight: 600
    usage: "Section headings, card titles, navigation labels"
  body-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.7
  body-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.6
  body-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 12px
    fontWeight: 600
    letterSpacing: 0.06em
    textTransform: uppercase
  mono:
    fontFamily: "JetBrains Mono"
    fontSize: 13px
    usage: "Document numbers, reference codes, currency amounts"

spacing:
  base: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  3xl: 64px
  4xl: 96px

rounded:
  sm: 6px
  md: 10px
  lg: 14px
  xl: 20px
  full: 9999px

shadows:
  sm: "0 1px 3px 0 rgb(0 0 0 / 0.05), 0 1px 2px -1px rgb(0 0 0 / 0.05)"
  md: "0 4px 6px -1px rgb(0 0 0 / 0.07), 0 2px 4px -2px rgb(0 0 0 / 0.05)"
  lg: "0 10px 15px -3px rgb(0 0 0 / 0.07), 0 4px 6px -4px rgb(0 0 0 / 0.05)"
  focus: "0 0 0 3px rgb(26 86 219 / 0.15)"

motion:
  fast: 150ms ease-out
  default: 200ms ease-out
  slow: 300ms ease-in-out
  spring: cubic-bezier(0.34, 1.56, 0.64, 1)
---

# Design System — Doculens
## Smart Document Reader · Enterprise SaaS

---

## Overview & Design Philosophy

Doculens follows a **"Precision Minimalism"** approach — clean, structured, and purposefully efficient. The visual language draws inspiration from best-in-class productivity tools like Linear, Stripe Dashboard, and Notion: high information density without visual clutter, every element earns its place.

**Three core design principles:**

1. **Clarity over Cleverness** — Every element must serve a clear purpose. No decoration without meaning.
2. **Data-Forward** — The content (documents, numbers, fields) is the star. The UI is its frame.
3. **Progressive Disclosure** — Surface information gradually. The upload page does not need to show every option at once.

---

## Colors

### Primary Palette

**Primary Blue — `#1A56DB`**
Used for: Primary CTAs, active links, primary buttons, progress indicators, active navigation states. This is the "action" color — use it only for the most important interaction on each page. Never overuse.

**Accent Sky — `#0EA5E9`**
Used for: Data highlights, category icons, "processing" status badges. A lighter complement to primary for secondary informational elements.

**Success Green — `#10B981`**
Used for: "Approved" status, high-confidence indicators, successful validation, completed uploads.

**Warning Amber — `#F59E0B`**
Used for: Medium-confidence fields, needs-review states, non-critical warnings.

**Error Red — `#EF4444`**
Used for: Low-confidence fields, failed validation, error states, required fields that are empty.

### Surface & Background

**Surface White — `#FFFFFF`**
For: Cards, modals, content panels, forms.

**Surface Raised — `#F8FAFC`**
For: Page backgrounds, upload zones, table zebra-stripe rows.

**Surface Overlay — `#F1F5F9`**
For: Hover states on list items, skeleton loading backgrounds.

**Sidebar Dark — `#0F172A`**
For: Navigation sidebar. High-contrast navy — professional and focused, not pure black.

### Confidence Color System (Product-specific)
This system is unique to Doculens and must be applied consistently across all field indicators, overlays, and badges:
- **High (> 80%):** `#10B981` text / `#ECFDF5` background — AI is very confident
- **Medium (50–80%):** `#F59E0B` text / `#FFFBEB` background — requires attention
- **Low (< 50%):** `#EF4444` text / `#FEF2F2` background — manual review is mandatory

---

## Typography

### Font Stack

**Instrument Serif** — Display / Hero only
An elegant serif with tall characters and a refined editorial personality. Reserved exclusively for hero headlines on the landing page. Creates a premium feel that sets Doculens apart from generic SaaS aesthetics.

```
@import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&display=swap');
```

**Plus Jakarta Sans** — Primary UI Font (weights 300–800)
A modern geometric sans-serif with humanist warmth. Highly legible at all sizes. Used for all UI text: section headings, body copy, labels, buttons, and navigation.

```
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap');
```

**JetBrains Mono** — Data & Code
Used for document numbers, reference codes, and currency amounts where visual distinction and column alignment matter.

```
@import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&display=swap');
```

### Type Scale

| Token | Size | Weight | Usage |
|-------|------|--------|-------|
| `display-xl` | 64px | 400 (Serif) | Hero headline on landing page |
| `display-lg` | 48px | 400 (Serif) | Sub-hero, large section intros |
| `heading-xl` | 36px | 700 (Jakarta) | Page titles |
| `heading-lg` | 28px | 600 (Jakarta) | Section headings |
| `heading-md` | 22px | 600 (Jakarta) | Card titles, panel headers |
| `heading-sm` | 18px | 600 (Jakarta) | Widget titles, subsection labels |
| `body-lg` | 18px | 400 | Long descriptions, landing page paragraphs |
| `body-md` | 15px | 400 | Primary body text in the app |
| `body-sm` | 13px | 400 | Metadata, secondary information |
| `label-md` | 12px | 600 uppercase | Section labels, form field labels |
| `mono` | 13px | 400 / 500 | Document numbers, currency amounts, codes |

---

## Components

### Buttons

**Primary Button**
- Background: `#1A56DB`
- Text: White
- Border radius: 8px
- Padding: 10px 18px
- Hover: `#1648C2` + shadow-md
- Active: `#1240AA` + scale 0.98
- Font: Plus Jakarta Sans 14px weight 600
- Icon size: 16px, gap 6px from text

**Secondary Button**
- Background: White
- Border: 1.5px solid `#E2E8F0`
- Text: `#0F172A`
- Hover: Background `#F8FAFC`, border `#CBD5E1`

**Ghost Button**
- No background, no border
- Text: `#475569`
- Hover: Background `#F1F5F9`

**Destructive Button**
- Background: `#FEF2F2`
- Text: `#EF4444`
- Border: `#FECACA`
- Hover: Background `#FEE2E2`

**Button Sizes**
- `sm`: height 32px, padding 6px 12px, font 13px
- `md`: height 38px, padding 8px 16px, font 14px — default
- `lg`: height 44px, padding 10px 20px, font 15px

### Input Fields

- Height: 38px (md), 44px (lg)
- Border: 1.5px solid `#E2E8F0`
- Border radius: 8px
- Background: White
- Focus: Border `#1A56DB` + box-shadow `0 0 0 3px rgb(26 86 219 / 0.12)`
- Error: Border `#EF4444` + box-shadow `0 0 0 3px rgb(239 68 68 / 0.12)`
- Placeholder color: `#94A3B8`
- Label: 13px, weight 500, color `#374151`, margin-bottom 6px
- Helper text: 12px, `#6B7280`, margin-top 4px

### Cards

**Standard Card**
- Background: White
- Border: 1px solid `#E2E8F0`
- Border radius: 12px
- Shadow: shadow-sm
- Padding: 20px 24px
- Hover (if clickable): Border `#CBD5E1` + shadow-md, 150ms transition

**Document Card** (in document list)
- Horizontal layout
- Left: Document thumbnail 48×60px, radius 6px, border
- Right: Vendor name, date, amount, status badge
- Hover: Background `#F8FAFC` + 3px primary left border accent

**Stat Card** (on dashboard)
- 40px icon circle with subtle color background matching stat type
- Large metric: 28px weight 700
- Label: 13px uppercase letter-spacing

### Status Badges

Format: `icon + text label`, border-radius full, padding 3px 10px.
Color alone is never sufficient — always pair with a text label.

| Status | Background | Text Color | Icon |
|--------|-----------|------------|------|
| Pending Review | `#FFFBEB` | `#B45309` | clock |
| Processing | `#EFF6FF` | `#1D4ED8` | loader (animated) |
| Approved | `#ECFDF5` | `#065F46` | check-circle-2 |
| Failed | `#FEF2F2` | `#991B1B` | alert-circle |
| Free Plan | `#F1F5F9` | `#475569` | — |
| Pro Plan | `#EFF6FF` | `#1D4ED8` | star |
| Business | `#0F172A` | `#F8FAFC` | building-2 |

### Confidence Indicator

Applied to every editable form field showing an AI-extracted value:

**Bar indicator** — rendered below the input field
- Full width, height 3px, border-radius 2px
- High confidence: `#10B981` / Medium: `#F59E0B` / Low: `#EF4444`

**Inline badge** — displayed next to the field label, right-aligned
- 8px colored dot + percentage text, e.g. "92% confident"
- Color matches the confidence level
- Hover tooltip: "AI confidence: 92% — High. This value is likely accurate."

**Input border tint** — applied when confidence is low
- Subtle 3px left border in error red on the input container
- `info` icon at the end of the field; clicking reveals the reason for the low score

### App Navigation Sidebar

- Background: `#0F172A`
- Width: 240px (desktop), collapses to 64px icon-only (tablet)
- Logo area: 56px height, border-bottom `#1E293B`
- Nav item height: 36px, border-radius 8px, horizontal padding 12px
- Active state: `#1E293B` background + white text + 3px `#1A56DB` left accent bar
- Icon size: 18px, color `#94A3B8` default / `#F8FAFC` active
- Label: 14px weight 500, `#94A3B8` default / `#F8FAFC` active
- Section separator: 1px line `#1E293B` with a section label above it
- Bottom: 36px user avatar + name + plan badge + logout icon button

### App Top Bar

- Height: 56px
- Background: White
- Border-bottom: 1px solid `#E2E8F0`
- Left: Page title or breadcrumb trail
- Right: "Upload Documents" primary button + notification bell icon + user avatar

---

## Iconography

Use **Lucide React** exclusively throughout the entire application. Never mix with other icon libraries.

- Default size: 18px for standard UI, 16px for inline text, 20px for standalone action buttons
- Stroke width: 1.5px — never change this
- Color: Inherit from parent, or `#475569` for neutral/decorative icons

**Primary icon mapping:**
- Upload: `upload-cloud`
- Document: `file-text`
- Invoice: `receipt`
- OCR / Extract: `scan-line`
- Approved: `check-circle-2`
- Pending: `clock`
- Failed: `alert-circle`
- Filter: `sliders-horizontal`
- Export / Download: `download`
- CSV: `table-2`
- PDF: `file`
- Settings: `settings-2`
- Logout: `log-out`
- Search: `search`
- Calendar: `calendar`
- Vendor: `building-2`
- Amount: `banknote`
- Edit: `pencil`
- Delete: `trash-2`
- Confidence: `shield-check`
- Notifications: `bell`
- Close / Dismiss: `x`
- Add / New: `plus`
- Retry / Refresh: `rotate-ccw`

---

## Layout Grid

**Landing Page**
- Max content width: 1120px
- Horizontal padding: 24px (mobile) / 48px (tablet) / 80px (desktop)
- Internal grid: 12 columns, 24px gap

**App Layout**
- Sidebar: 240px fixed left
- Content area: fluid, max-width 1280px
- Content padding: 32px (desktop) / 20px (tablet) / 16px (mobile)

**Breakpoints**
- Mobile: 375px–767px
- Tablet: 768px–1023px
- Desktop: 1024px+
- Wide: 1440px+

---

## Motion & Animation

Every animation must be functional, not decorative. Each transition should convey information or guide the user's attention.

| Element | Animation | Duration | Easing |
|---------|-----------|----------|--------|
| Page transition | Fade in + slide up 8px | 200ms | ease-out |
| Modal open | Scale 0.96→1 + fade | 200ms | spring |
| Dropdown open | Fade + slide down 4px | 150ms | ease-out |
| Toast notification | Slide in from right | 300ms | spring |
| Skeleton loading | Pulse shimmer | 1.5s | linear infinite |
| Upload progress bar | Width fill | smooth | linear |
| Confidence bar | Width 0→value on mount | 600ms | ease-out |
| Status badge change | Color crossfade | 300ms | ease |
| Sidebar collapse | Width transition | 200ms | ease-in-out |
| Card hover | Border color + shadow | 150ms | ease-out |
| Dashboard stats | Count-up from 0 | 800ms | ease-out |

All animations must be wrapped in `@media (prefers-reduced-motion: no-preference)`. Fallback is always an instant state change with no motion.

---

## Do's and Don'ts

### Do
- Use primary blue for **one** primary CTA per page — never more
- Maintain at least 40px of white space between major page sections
- Apply the confidence color system consistently — red = danger, amber = attention, green = safe
- Show skeleton loaders (not spinners) for loading states lasting more than 300ms
- Always show the user's name, avatar, and current plan in the sidebar bottom section
- Every form input must have a visible label, helper text, and a clearly styled error state
- Use JetBrains Mono for all document numbers, invoice codes, and currency amounts
- Always show a document thumbnail in list views for fast visual identification
- Every document must always display a status badge — users should identify status within 0.5 seconds

### Don't
- Do not use purple as primary or accent — it is the most overused SaaS color and reads as generic
- Do not use heavy gradients or gradient mesh backgrounds — flat surfaces read as more professional and trustworthy
- Do not let vendor names or filenames overflow without ellipsis truncation
- Do not place more than 3 CTAs within a single viewport
- Do not use bounce, elastic, or overly playful animations on data-critical elements
- Do not use emojis as UI icons — use Lucide SVG icons exclusively
- Do not use font sizes below 12px for any text that contains information
- Do not leave any list without an empty state — every empty list needs an illustration, heading, and a helpful action
- Do not display raw server-side error messages to the user — always translate into friendly, human language

---

## Product-Specific Components

### Upload Drop Zone

The most frequently triggered action — must feel effortless, fast, and pleasant:
- Large card with 2px dashed border `#CBD5E1`, border-radius 16px, generous internal padding
- Background: `#F8FAFC`
- Drag-over state: border becomes 2px solid `#1A56DB`, background becomes `#EFF6FF`, icon scales up 1.1×
- Center content: `upload-cloud` icon 56px in `#1A56DB`, headline text, "browse files" link, accepted formats note
- Per-file progress cards appear below as files are added — each with filename, size, animated progress bar, and status icon

### Document Preview Pane

Split-view layout used exclusively on the review page:
- Left (42%): Document image or PDF with floating zoom control toolbar
- Right (58%): Editable extraction form
- Divider: 1px solid `#E2E8F0`, draggable to resize the split
- Zoom controls: Floating pill toolbar, white 80% opacity background with blur backdrop
- Document background: `#0F172A` dark, so the white document page pops with strong contrast

### Confidence Field

A rich form field component that communicates AI certainty at a glance:
- Field label at top left; confidence badge at top right inline
- Standard input field with the AI-extracted value pre-filled
- 3px confidence bar rendered below the input border
- Hover tooltip on the confidence badge showing a detailed plain-language explanation
- Input border subtly tinted red when confidence is low
- `info` icon at the end of the input; clicking reveals why the field was flagged

### Export Configuration

Full-page layout at `/export`:
- Format selector: large horizontal selectable cards (CSV / Excel / PDF) each with icon, name, and description
- Scope selector: segmented toggle — All Documents / Filter by Date / Select Manually
- Live summary count of documents included in the export
- Pro feature lock: badge overlay + "Upgrade" prompt for non-Pro users on Excel and PDF cards
- Post-export: progress bar animation, then a success state with file size and download button

---

## Page Architecture

```
Landing Page (/)
├── Sticky Navbar (blur on scroll)
├── Hero Section (serif headline + product preview)
├── Trusted By (animated logo marquee)
├── Problem Statement Section
├── Features Section (3-column cards + spotlight feature)
├── How It Works (3-step horizontal flow)
├── Testimonials (3 cards, one highlighted)
├── Pricing Section (3 tiers, Pro highlighted)
├── Final CTA Band (dark background)
└── Footer (4-column)

Auth Pages
├── /auth/login   (split screen: navy left / form right)
└── /auth/register (split screen: primary blue left / form right)

App — requires authentication
├── /dashboard         (stats + recent docs + quick actions)
├── /documents         (list/grid view + filter toolbar)
├── /documents/upload  (3-step upload flow)
├── /documents/:id     (split preview + editable extraction form)
├── /export            (format selection + document scope + download)
└── /settings          (profile / security / billing / notifications)
```

---

## Assets & Imagery

### Visual Approach
No stock photography. Three approved visual types only:
1. **Product screenshots** — actual UI screenshots, lightly enhanced for clarity
2. **Geometric patterns** — subtle dot grid or line grid as background texture (opacity 3–5%)
3. **Oversized Lucide icons** — used as decorative section anchors at 64–80px, color-tinted

### Textures & Patterns
- Dot grid pattern at 4% opacity behind hero section
- No gradient mesh, no blob shapes, no decorative swoosh elements
- Subtle noise overlay at 2% opacity for depth without a plastic or artificial feel

### Logo
- Wordmark: "Doculens" in Plus Jakarta Sans Bold 700
- Mark: Stylized scan / lens geometric shape
- On light backgrounds: `#1A56DB` primary blue
- On dark backgrounds: White `#FFFFFF`

---

## Accessibility

- Minimum contrast ratio: 4.5:1 for all body text. Target 7:1 wherever feasible.
- Focus ring: 3px solid `#1A56DB` with 2px offset — always visible, never removed with `outline: none` without a replacement
- All form inputs must have an associated `<label>` element via the `htmlFor` attribute
- Status badges must not rely on color alone — every badge includes a text label
- Full keyboard navigation required for: sidebar, all modals, all dropdowns, and all forms
- All icon-only buttons must carry an `aria-label` attribute
- A visually hidden skip-to-content link must appear as the first focusable element on every page
- Dynamic state changes (loading complete, errors, notifications) must be announced via `aria-live="polite"`
- All animation blocks must be wrapped in `@media (prefers-reduced-motion: no-preference)` with a graceful no-motion fallback