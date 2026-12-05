---
name: SkillTwin
colors:
  surface: '#131313'
  surface-dim: '#131313'
  surface-bright: '#3a3939'
  surface-container-lowest: '#0e0e0e'
  surface-container-low: '#1c1b1b'
  surface-container: '#201f1f'
  surface-container-high: '#2a2a2a'
  surface-container-highest: '#353534'
  on-surface: '#e5e2e1'
  on-surface-variant: '#c5c5d9'
  inverse-surface: '#e5e2e1'
  inverse-on-surface: '#313030'
  outline: '#8f8fa2'
  outline-variant: '#444656'
  surface-tint: '#bcc2ff'
  primary: '#bcc2ff'
  on-primary: '#00169d'
  primary-container: '#4055ff'
  on-primary-container: '#edecff'
  inverse-primary: '#2f45f2'
  secondary: '#c1c1ff'
  on-secondary: '#1702a6'
  secondary-container: '#3631bd'
  on-secondary-container: '#b1b1ff'
  tertiary: '#ffb59a'
  on-tertiary: '#5b1b00'
  tertiary-container: '#be4200'
  on-tertiary-container: '#ffe9e2'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#dfe0ff'
  primary-fixed-dim: '#bcc2ff'
  on-primary-fixed: '#000a64'
  on-primary-fixed-variant: '#0022da'
  secondary-fixed: '#e2dfff'
  secondary-fixed-dim: '#c1c1ff'
  on-secondary-fixed: '#0a006b'
  on-secondary-fixed-variant: '#332eba'
  tertiary-fixed: '#ffdbce'
  tertiary-fixed-dim: '#ffb59a'
  on-tertiary-fixed: '#380d00'
  on-tertiary-fixed-variant: '#802a00'
  background: '#131313'
  on-background: '#e5e2e1'
  surface-variant: '#353534'
typography:
  headline-lg:
    fontFamily: Manrope
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Manrope
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 36px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Manrope
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.015em
  headline-sm:
    fontFamily: Manrope
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 26px
    letterSpacing: -0.01em
  title-lg:
    fontFamily: Manrope
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
  title-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
  body-lg:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 22px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  label-lg:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 14px
    letterSpacing: 0.04em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1rem
  margin: 1.5rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style
This design system powers SkillTwin, an AI-powered professional digital twin platform built for knowledge workers, executives, and technical specialists who want to capture, synthesize, and scale their expertise. The interface evokes a sense of quiet intelligence, precision, and high-trust control—balancing the depth of an analytical command center with the effortless clarity of a modern consumer-grade SaaS product.

The visual style is **Corporate / Modern Dark Minimalism** with **Low-Contrast Outlines**. It pairs an obsidian-dark canvas (`#080808`) with layered charcoal surfaces (`#111111`, `#151515`, `#1B1B1B`), crisp 1px hairlines (`rgba(255, 255, 255, 0.08)`), and electric cobalt accents (`#4055FF`). Rather than relying on heavy drop shadows or decorative gradients, hierarchy is achieved through tonal surface stepping, generous breathing room, and high-contrast typography.

## Colors
The palette is anchored by an ultra-deep obsidian canvas (`#080808`) that minimizes eye strain during extended analytical sessions while making data visualizations and interactive controls pop.

- **Surfaces & Neutrals:**
  - **Main Background (`#080808`):** The foundational app canvas.
  - **Sidebar Background (`#111111`):** Anchors the persistent left navigation rail.
  - **Card Background (`#151515`):** Primary container surface for KPIs, charts, and activity feeds.
  - **Secondary Surface (`#1B1B1B`):** Elevated interactive states, hover fills, and nested input/chip backgrounds.
  - **Borders (`rgba(255, 255, 255, 0.08)`):** Subtle 1px structural hairlines that define boundaries without visual clutter.
- **Accents:**
  - **Primary Accent (`#4055FF`):** Reserved for primary CTAs, active navigation states, and key progress indicators.
  - **Secondary Accent (`#7777FF`):** Used for hover states on primary actions, secondary data series, and subtle focus rings.
- **Text:**
  - **Primary Text (`#FFFFFF`):** High-contrast headings, metric values, and active labels.
  - **Secondary Text (`#929292`):** Supporting descriptions, timestamps, table headers, and inactive navigation items.
- **Semantic Status:**
  - **Success (`#22C55E`):** Positive skill growth, completed syncs, and optimal twin health.
  - **Warning (`#F59E0B`):** Approaching usage limits, pending calibrations, or moderate confidence scores.
  - **Danger (`#EF4444`):** Critical alerts, failed integrations, and destructive actions.

## Typography
The typographic system pairs **Manrope** for display headings and key metrics with **Inter** for UI controls, body copy, and dense data tables. Manrope’s geometric warmth gives greetings, KPI numbers, and section headers an authoritative yet approachable presence, while Inter’s tall x-height and tabular-numeral support ensure crisp legibility at small sizes.

- **Numeric Alignment:** Always apply `font-variant-numeric: tabular-nums` to metric readouts, percentages, word counts, and table columns so numbers align vertically and don't jitter during live updates.
- **Responsive Scaling:** On mobile viewports (`< 768px`), `headline-lg` steps down to `headline-lg-mobile` (28px) to preserve above-the-fold density without awkward wrapping.

## Layout & Spacing
The layout uses a **12-column fluid grid** paired with a fixed-width collapsible left navigation sidebar (`240px` expanded, `72px` collapsed) and a top utility bar (`64px` height). Content stretches fluidly within the main workspace, bounded by a maximum container width of `1440px` on ultra-wide displays to maintain comfortable reading and scanning lines.

- **Spacing Rhythm:** Built on a strict `4px` (`0.25rem`) base unit. Standard card padding is `space-lg` (`1.5rem`), internal element gaps use `space-md` (`1rem`), and tight metadata pairings use `space-sm` (`0.5rem`) or `space-xs` (`0.25rem`).
- **Breakpoints & Reflow:**
  - **Desktop (`>= 1200px`):** Persistent sidebar, 12-column main grid (typically split 8/4 between primary feeds/KPIs and secondary usage/source widgets).
  - **Tablet (`768px - 1199px`):** Sidebar collapses to icon-only rail; 12-column grid stacks secondary widgets below the primary workspace.
  - **Mobile (`< 768px`):** Sidebar becomes a slide-over drawer; outer `margin` tightens to `1rem`, and all multi-column card grids collapse to a single-column stack.

## Elevation & Depth
In a dark-mode environment, traditional drop shadows lose their effectiveness. Instead, this design system communicates hierarchy through **tonal surface stepping** and **low-contrast 1px outlines**:

- **Level 0 (Canvas):** `#080808` — The base application background.
- **Level 1 (Navigation & Primary Cards):** `#111111` (Sidebar) and `#151515` (Cards), separated from the canvas by a crisp `1px solid rgba(255, 255, 255, 0.08)` border.
- **Level 2 (Interactive & Nested Surfaces):** `#1B1B1B` — Used for search inputs, segmented control tracks, hover states, and nested list items.
- **Level 3 (Overlays & Popovers):** `#1B1B1B` with a `1px solid rgba(255, 255, 255, 0.12)` border and a subtle ambient shadow (`0 12px 32px rgba(0, 0, 0, 0.6)`) to lift dropdowns, tooltips, and modals cleanly above the dashboard.

## Shapes
The shape language is **Rounded (`2`)**, softening the technical precision of the dark SaaS interface without feeling overly playful.

- **Standard Controls (`0.5rem` / `8px`):** Inputs, dropdown menus, and small icon containers.
- **Cards & Containers (`1rem` / `16px`):** Dashboard cards, metric tiles, and modal dialogs (`rounded-lg`).
- **Hero & Promotional Banners (`1.5rem` / `24px`):** Featured upgrade banners or large spotlight containers (`rounded-xl`).
- **Pills (`9999px`):** Primary action buttons, filter chips, status badges, and segmented control indicators use full pill rounding to create clear visual contrast against rectangular data cards.

## Components
All interactive components should feature smooth, subtle CSS transitions (`transition: all 150ms cubic-bezier(0.4, 0, 0.2, 1)`) for hover, focus, and active states.

- **Buttons:**
  - *Primary:* Pill-shaped (`9999px`), `#4055FF` fill, `#FFFFFF` text, `Manrope` 600 weight. Hover shifts to `#7777FF` with a subtle glow (`0 0 16px rgba(64, 85, 255, 0.35)`).
  - *Secondary / Ghost:* Pill-shaped, `#1B1B1B` fill (or transparent for ghost) with `1px solid rgba(255, 255, 255, 0.08)` border. Hover brightens border to `rgba(255, 255, 255, 0.2)`.
- **Navigation Sidebar:** Compact vertical rail (`#111111`) with grouped sections (`label-sm` uppercase headers in `#929292`). Active items use a `#1B1B1B` pill background with `#FFFFFF` text and a `#4055FF` icon accent.
- **Cards:** `#151515` background, `1rem` (`16px`) border radius, `1px solid rgba(255, 255, 255, 0.08)` border, and `1.5rem` (`24px`) internal padding. Interactive cards (like KPI tiles) include a subtle top-right arrow icon that translates `2px` diagonally on hover.
- **Chips & Segmented Controls:** Segmented filters sit inside a `#1B1B1B` pill track; the active tab is highlighted with `#4055FF` and `#FFFFFF` text. Status chips use 10% opacity semantic backgrounds (e.g., `rgba(34, 197, 94, 0.12)`) paired with full-saturation semantic text (`#22C55E`).
- **Input Fields:** `#111111` or `#1B1B1B` background, `0.5rem` radius (or pill-shaped for global search), `1px solid rgba(255, 255, 255, 0.08)` border. Focus state transitions border to `#4055FF`.
- **Lists & Data Tables:** Clean horizontal rows separated by `1px solid rgba(255, 255, 255, 0.06)` dividers. Include circular `36px` thumbnails/avatars, tabular numeric columns, and inline micro-progress rings.
- **Checkboxes & Radio Buttons:** `18px` controls with `1px solid rgba(255, 255, 255, 0.2)` borders on `#151515` surface; checked states fill with `#4055FF` and crisp `#FFFFFF` indicators.
- **Progress Rings & Gauges:** Segmented arc gauges and circular progress rings use `#1B1B1B` for the inactive track and `#4055FF` (or semantic `#22C55E` / `#F59E0B` / `#EF4444`) for the active arc, with centered `Manrope` bold percentage readouts.