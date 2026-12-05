---
phase: "1"
slug: "foundation-and-design-system"
status: draft
shadcn_initialized: false
preset: none
created: "2026-12-05"
---

# Phase 1 — UI Design Contract

> Visual and interaction contract for Phase 1 (Landing Page, Authentication, Shared App Shell, and Settings). Master 10-page tokens live in `.planning/research/DESIGN.md`.

---

## Design System

| Property | Value |
|----------|-------|
| Tool | shadcn/ui + React Bits (`@react-bits`) (to be initialized in Plan 01-01) |
| Preset | Capabl Dark Obsidian (`#080808`/`#131313` surfaces + `#4055FF` cobalt accent) |
| Component library | radix (via `shadcn/ui`) + `@react-bits` |
| Icon library | Material Symbols Outlined (`20px`/`24px`, `FILL` 0/1) / Lucide fallback |
| Font | `Manrope` (display/KPIs), `Inter` (body/UI), `JetBrains Mono` (code) |

---

## Component Inventory

Could not enumerate yet: Phase 1 Plan 01-01 has not initialized `package.json` or `components.json` (no application code written yet per GSD-first initialization). Plan 01-01 will initialize `shadcn/ui` and register `"@react-bits": "https://reactbits.dev/r/{name}.json"` in `components.json`.

---

## Spacing Scale

Declared values (multiples of 4px, matching Stitch `DESIGN.md`):

| Token | Value | Usage |
|-------|-------|-------|
| xs | 4px (`0.25rem`) | Icon gaps, tight metadata |
| sm | 8px (`0.5rem`) | Chip padding, form item spacing |
| md | 16px (`1rem`) | Grid gutters, internal component gaps |
| lg | 24px (`1.5rem`) | Card padding, outer margin, sidebar section spacing |
| xl | 32px (`2rem`) | Major section breaks |

Exceptions: Fixed sidebar width `240px` (`72px` collapsed tablet), top utility bar height `64px`.

---

## Typography

| Role | Size | Weight | Line Height |
|------|------|--------|-------------|
| Body (`body-md`) | 14px | 400 (`Inter`) | 20px |
| Label (`label-sm` / `label-lg`) | 11px / 12px | 500 / 600 (`Inter`) | 14px / 16px |
| Heading (`headline-sm` / `headline-md`) | 18px / 24px | 600 / 700 (`Manrope`) | 26px / 32px |
| Display (`headline-lg` / mobile) | 36px / 28px | 700 (`Manrope`) | 44px / 36px |

Apply `font-variant-numeric: tabular-nums` on all KPI numbers, scores, and percentages.

---

## Color

| Role | Value | Usage |
|------|-------|-------|
| Dominant (60%) | `#0e0e0e` / `#080808` / `#131313` | Main canvas and base background |
| Secondary (30%) | `#1c1b1b` / `#201f1f` / `#2a2a2a` | Sidebar rail, cards, inputs, hover fills |
| Accent (10%) | `#4055ff` (hover `#2f45f2` / `#7777ff`, tint `#bcc2ff`) | Primary CTAs, active nav icon/tab, focus borders, progress fills |
| Destructive | `#ef4444` / `#ffb4ab` on `#93000a` | Disconnect / remove / error feedback only |

Accent reserved for: primary pill CTAs (`Get Started`, `Sign In`, `New Assessment`, `Save Profile`), active segmented tab pill, active sidebar icon tint, focus ring (`#4055ff`), and active toggle tracks.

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

Applicable state considerations resolved: 4 covered, 0 backstop, 0 unresolved.

| Category | Element(s) | Status | Resolution / Reason |
|----------|------------|--------|---------------------|
| loading | Auth submit, Settings save, Shell route transitions | ✅ covered | Render cobalt spinner / disabled pill button state during async submission |
| error | Auth form, Settings profile/password update | ✅ covered | Inline error banner using `#93000a` / `#ffb4ab` tokens |
| empty | Sidebar Twin sync bar & public profile before onboarding | ✅ covered | Render documented empty-state copy directing user to Onboarding |
| responsive | Sidebar navigation across desktop/tablet/mobile | ✅ covered | `240px` expanded (`lg:`), `72px` tablet rail, slide-over drawer + backdrop (`< 768px`) |

---

## Registry Safety

| Registry | Blocks Used | Safety Gate |
|----------|-------------|-------------|
| shadcn official | `button`, `input`, `tabs`, `switch`, `dialog`, `dropdown-menu`, `avatar`, `sheet` | not required |
| `@react-bits` | Subtle animated hero text (`BlurText-TS-TW`) for Landing Page | `shadcn view` + diff check before install |

---

## Checker Sign-Off

- [ ] Dimension 1 Copywriting: PASS
- [ ] Dimension 2 Visuals: PASS
- [ ] Dimension 3 Color: PASS
- [ ] Dimension 4 Typography: PASS
- [ ] Dimension 5 Spacing: PASS
- [ ] Dimension 6 Registry Safety: PASS
- [ ] Dimension 7 Inventory Provenance: PASS

**Approval:** pending (Phase 1 pre-execution draft)
