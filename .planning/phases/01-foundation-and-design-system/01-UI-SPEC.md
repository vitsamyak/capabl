---
phase: "1"
slug: "foundation-and-design-system"
status: draft
shadcn_initialized: true
preset: "capabl-editorial-enterprise"
created: "2026-12-05"
---

# Phase 1 — UI Design Contract

> Revised 2026-12-05 to **Luxury Editorial Meets Professional Enterprise SaaS**. Master 10-page system lives in `.planning/research/DESIGN.md`.

---

## Design System

| Property | Value |
|----------|-------|
| Tool | shadcn/ui + React Bits (`@react-bits`) + Framer Motion |
| Preset | Capabl Monochrome Charcoal (`#0B0B0B` / `#111111` / `#171717` / `#1D1D1D`) + Warm Champagne (`#C6B99F`) |
| Component library | `@base-ui/react` / Radix via `shadcn/ui` + `@react-bits` |
| Icon library | `lucide-react` (consistent `strokeWidth={1.6}`) |
| Font | `Manrope` (display/KPIs), `Inter` (body/UI), `JetBrains Mono` (code) |

---

## Component Inventory

Enumerated from `src/components/`:
- `src/components/ui/button.tsx` (`Button` with `default` champagne primary, `secondary`/`outline` dark bordered, `ghost`/`link` tertiary, `destructive` muted terracotta)
- `src/components/BlurText.tsx` (`@react-bits/BlurText-TS-TW` — subtle editorial hero text reveal)
- `src/components/layout/AppShell.tsx`, `Sidebar.tsx`, `TopBar.tsx`

---

## Spacing Scale

Declared values (multiples of 4px):

| Token | Value | Usage |
|-------|-------|-------|
| xs | 4px (`0.25rem`) | Icon gaps, tight metadata |
| sm | 8px (`0.5rem`) | Input padding, compact spacing |
| md | 16px (`1rem`) | Grid gutters, internal component gaps |
| lg | 24px (`1.5rem`) | Card padding, outer margin, sidebar section spacing |
| xl | 32px (`2rem`) | Major section breaks |

Exceptions: Fixed sidebar width `240px` (`72px` collapsed tablet), top utility bar height `64px`.

---

## Typography

| Role | Size | Weight | Line Height |
|------|------|--------|-------------|
| Body (`body-md`) | 14px | 400 (`Inter`) | 22px |
| Label (`label-sm`) | 11px | 500 (`Inter`, `0.08em` uppercase) | 14px |
| Heading (`headline-sm` / `headline-md`) | 18px / 24px | 600 / 700 (`Manrope`) | 26px / 32px |
| Display (`headline-lg` / mobile) | 40px / 28px | 700 (`Manrope`, `-0.025em`) | 48px / 36px |

Apply `font-variant-numeric: tabular-nums` on all KPI numbers, scores, and percentages.

---

## Color

| Role | Value | Usage |
|------|-------|-------|
| Dominant (60%) | `#0B0B0B` / `#111111` | Main canvas and sidebar navigation rail |
| Secondary (30%) | `#171717` / `#1D1D1D` (border `#292929`) | Primary cards, secondary surfaces, inputs, hover fills |
| Accent (10%) | `#C6B99F` (text `#0B0B0B` on fill) | Primary CTA fill, active segmented tab, focused input border, active toggle |
| Semantic | `#91A58C` (Success), `#C6A56B` (Warning), `#C77D75` (Danger) | Status pills, validation, destructive confirmation |

Accent reserved strictly for primary CTAs (`Build Your Digital Twin`, `New Assessment`, `Sign In`, `Save Profile`), active tab/toggle states, and restrained progress indicators. No bright blue, cyan, purple, neon glows, or pill CTAs.

---

## Copywriting Contract

| Element | Copy |
|---------|------|
| Brand & Tagline | **CAPABL** — *Turn Potential Into Proof.* |
| Primary CTA (Landing / Shell) | `Build Your Digital Twin` / `New Assessment` |
| Empty state heading | `No verified evidence yet` |
| Empty state body | `Connect GitHub or upload your resume to build your Capabl Digital Twin.` |
| Error state | `Unable to complete request — verify credentials or connection and retry.` |
| Destructive confirmation | `Disconnect GitHub`: `Disconnecting removes repository sync telemetry from future Twin updates.` |
| Non-accreditation notice | `Capabl evaluations are AI-assisted, evidence-backed assessments — not formally accredited certifications.` |

---

## UI Considerations

| Category | Element(s) | Status | Resolution / Reason |
|----------|------------|--------|---------------------|
| loading | Auth submit, Settings save, Shell route transitions | ✅ covered | Subtle spinner inside champagne primary button during async submission |
| error | Auth form, Settings profile/password update | ✅ covered | Inline error banner using `#C77D75` border/text on `#1D1D1D` surface |
| empty | Sidebar Twin bar & dashboard before onboarding | ✅ covered | Render documented empty-state copy directing user to Onboarding |
| responsive | Sidebar navigation across desktop/tablet/mobile | ✅ covered | `240px` expanded (`lg:`), `72px` collapsed rail, slide-over drawer (`< 768px`) |

---

## Registry Safety

| Registry | Blocks Used | Safety Gate |
|----------|-------------|-------------|
| shadcn official | `button` (customized to champagne/charcoal editorial tokens) | verified locally |
| `@react-bits` | `BlurText-TS-TW` (subtle word-reveal on Landing hero headline) | `shadcn view` + React 19 lint fix applied |

---

## Checker Sign-Off

- [x] Dimension 1 Copywriting: PASS
- [x] Dimension 2 Visuals: PASS (updated to Luxury Editorial Enterprise)
- [x] Dimension 3 Color: PASS
- [x] Dimension 4 Typography: PASS
- [x] Dimension 5 Spacing: PASS
- [x] Dimension 6 Registry Safety: PASS
- [x] Dimension 7 Inventory Provenance: PASS

**Approval:** pending Phase 1 visual sign-off
