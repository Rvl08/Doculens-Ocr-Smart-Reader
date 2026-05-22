---
name: Precision Minimalism
colors:
  surface: '#faf8ff'
  surface-dim: '#d2d9f4'
  surface-bright: '#faf8ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f3ff'
  surface-container: '#eaedff'
  surface-container-high: '#e2e7ff'
  surface-container-highest: '#dae2fd'
  on-surface: '#131b2e'
  on-surface-variant: '#434654'
  inverse-surface: '#283044'
  inverse-on-surface: '#eef0ff'
  outline: '#737686'
  outline-variant: '#c3c5d7'
  surface-tint: '#1353d8'
  primary: '#003fb1'
  on-primary: '#ffffff'
  primary-container: '#1a56db'
  on-primary-container: '#d4dcff'
  inverse-primary: '#b5c4ff'
  secondary: '#006591'
  on-secondary: '#ffffff'
  secondary-container: '#39b8fd'
  on-secondary-container: '#004666'
  tertiary: '#005438'
  on-tertiary: '#ffffff'
  tertiary-container: '#006f4b'
  on-tertiary-container: '#68f5b8'
  error: '#EF4444'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dbe1ff'
  primary-fixed-dim: '#b5c4ff'
  on-primary-fixed: '#00174d'
  on-primary-fixed-variant: '#003dab'
  secondary-fixed: '#c9e6ff'
  secondary-fixed-dim: '#89ceff'
  on-secondary-fixed: '#001e2f'
  on-secondary-fixed-variant: '#004c6e'
  tertiary-fixed: '#6ffbbe'
  tertiary-fixed-dim: '#4edea3'
  on-tertiary-fixed: '#002113'
  on-tertiary-fixed-variant: '#005236'
  background: '#faf8ff'
  on-background: '#131b2e'
  surface-variant: '#dae2fd'
  primary-hover: '#1648C2'
  primary-subtle: '#EFF6FF'
  success: '#10B981'
  success-subtle: '#ECFDF5'
  warning: '#F59E0B'
  warning-subtle: '#FFFBEB'
  error-subtle: '#FEF2F2'
  surface-raised: '#F8FAFC'
  surface-overlay: '#F1F5F9'
  border: '#E2E8F0'
  border-strong: '#CBD5E1'
  sidebar-bg: '#0F172A'
  sidebar-item-active: '#1E293B'
typography:
  display-xl:
    fontFamily: Instrument Serif
    fontSize: 64px
    fontWeight: '400'
    lineHeight: '1.1'
  display-lg:
    fontFamily: Instrument Serif
    fontSize: 48px
    fontWeight: '400'
    lineHeight: '1.2'
  heading-xl:
    fontFamily: Plus Jakarta Sans
    fontSize: 36px
    fontWeight: '700'
    lineHeight: '1.3'
  heading-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: '600'
    lineHeight: '1.3'
  heading-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 22px
    fontWeight: '600'
    lineHeight: '1.4'
  heading-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '600'
    lineHeight: '1.4'
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '400'
    lineHeight: '1.7'
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 15px
    fontWeight: '400'
    lineHeight: '1.6'
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 13px
    fontWeight: '400'
    lineHeight: '1.5'
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '600'
    lineHeight: '1'
    letterSpacing: 0.06em
  mono:
    fontFamily: JetBrains Mono
    fontSize: 13px
    fontWeight: '400'
    lineHeight: '1.5'
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  3xl: 64px
  sidebar-width: 240px
  max-content-width: 1120px
---

## Brand & Style

The design system is anchored in **Precision Minimalism**—a philosophy that prioritizes data density, structural clarity, and professional efficiency. Inspired by elite productivity tools, the UI acts as a neutral, high-quality frame for document content and AI-extracted data. 

The aesthetic is "data-forward," utilizing whitespace as a functional tool to separate complex information layers. It avoids decorative "fluff" like gradients or organic shapes, instead favoring sharp geometric layouts, subtle dot-grid textures (4% opacity), and a sophisticated mix of editorial serifs with technical sans-serifs. The emotional response is one of reliability, intelligence, and absolute control.

**Design Movements:**
- **Minimalism:** Heavy focus on whitespace and systematic alignment.
- **Corporate / Modern:** High-contrast navy sidebars and structured surfaces.
- **Technical:** Monospaced data points and functional status indicators.

## Colors

The palette is strategically divided between action, status, and structure.

- **Primary Blue (#1A56DB):** Reserved exclusively for "the" most important action on a screen. 
- **Confidence System:** A specialized tier used for AI validation. **High (>80%)** uses Success Green, **Medium (50-80%)** uses Warning Amber, and **Low (<50%)** uses Error Red. Each level must pair the text color with its respective subtle background tint for badges.
- **Neutral / Sidebar:** A deep Navy (#0F172A) is used for the primary navigation to provide a professional, high-contrast anchor against the white content area.
- **Surfaces:** Use `#FFFFFF` for primary cards and modals. Use `#F8FAFC` (Surface Raised) for page backgrounds and zebra-striping to create subtle hierarchy without heavy lines.

## Typography

The typography system uses three distinct families to manage information hierarchy:
1. **Instrument Serif:** Reserved for high-level "Display" roles on landing pages. It provides a premium, editorial feel.
2. **Plus Jakarta Sans:** The primary UI workhorse. It is used for all functional text, navigation, and headings within the application.
3. **JetBrains Mono:** Strictly for data-critical strings—document numbers, currency amounts, and reference codes. This ensures tabular alignment and a technical "audited" look.

**Mobile Scaling:** For mobile devices, `display-xl` should scale down to `36px` (equivalent to heading-xl) to maintain readability.

## Layout & Spacing

The layout utilizes a **Fixed Grid** approach for internal content to maintain readability, paired with a persistent navigation sidebar.

- **App Shell:** A 240px fixed left sidebar. The main content area is fluid but constrained to a `max-width` of 1120px for optimal line lengths.
- **Spacing Rhythm:** Based on a 4px baseline. Default internal card padding is 24px (`lg`), while page-level margins are 32px (`xl`) on desktop.
- **Breakpoints:**
  - **Desktop (1024px+):** Full 240px sidebar + 32px padding.
  - **Tablet (768px-1023px):** Sidebar collapses to 64px (icons only) + 20px padding.
  - **Mobile (375px-767px):** Mobile-first stack + 16px horizontal padding.

## Elevation & Depth

Hierarchy is established through **Tonal Layers** and subtle **Ambient Shadows** rather than heavy borders or dark drop-shadows.

- **Surfaces:** Use `#F8FAFC` for the lowest background tier. Content sits on top of this on `#FFFFFF` cards.
- **Shadows:** 
  - `sm`: A very faint 2-layer shadow for static cards.
  - `md`: Used for hover states on buttons and clickable cards.
  - `focus`: A 3px tinted glow (`rgba(26, 86, 219, 0.15)`) for active inputs.
- **Interactivity:** Clickable elements (like Document Cards) use a `150ms` transition that shifts border color from `border` to `border-strong` while increasing the shadow depth.

## Shapes

The system uses a variable but disciplined rounding system to distinguish between functional UI and layout containers.

- **Functional Elements (Buttons/Inputs):** 8px radius (approximated by `rounded-md` in this system) to feel approachable but precise.
- **Containers (Cards/Modals):** 12px radius (`rounded-lg`) to create a softer, more modern framing.
- **Small Details (Thumbnails/Badges):** 6px radius or "Full" (Pill) for status badges to make them instantly recognizable as distinct from data fields.

## Components

### Buttons
- **Primary:** Background `#1A56DB`, White text, 8px radius. 
- **Destructive:** Light red background (`#FEF2F2`) with red text (`#EF4444`). Avoid solid red backgrounds unless for critical confirmation.
- **Sizes:** Medium (38px height) is the default.

### Input Fields
- **Standard State:** 1.5px border (`#E2E8F0`), 8px radius.
- **Confidence Integration:** Every AI-driven field includes a 3px colored height-bar at the very bottom of the input container to indicate data certainty (Green/Amber/Red).

### Cards & Lists
- **Document Card:** Horizontal layout with a 48x60px thumbnail on the left. On hover, apply a 3px primary blue left border accent to signify selection.
- **Stat Cards:** Use a 40px circular background behind a Lucide icon, tinted with the metric's functional color.

### Status Badges
- **Constraint:** Must always be `rounded-full` (pill) and contain both an icon and a text label. Never use color alone to communicate status.

### Iconography (Lucide React)
- **Stroke Width:** Fixed at 1.5px.
- **Sizing:** 18px for standard UI, 16px for inline text.
- **Key Mappings:** `upload-cloud` for uploads, `shield-check` for confidence, and `scan-line` for OCR processing.