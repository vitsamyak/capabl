---
phase: "2"
slug: "onboarding-evidence-ingestion-pipeline"
status: draft
shadcn_initialized: true
preset: "capabl-editorial-enterprise"
created: "2026-12-05"
---

# Phase 2 — UI Design Contract

> Visual & interaction contract for `/onboarding` (8-step wizard) and Settings Integrations (`GitHub` + `Resume` live wiring) under `.planning/research/DESIGN.md`.

---

## Design System

| Property | Value |
|----------|-------|
| Tool | shadcn/ui + Framer Motion (`motion/react`) |
| Preset | Capabl Monochrome Charcoal (`#0B0B0B` / `#111111` / `#171717` / `#1D1D1D`, `#292929` borders) + Warm Champagne (`#C6B99F`) |
| Component library | `src/components/ui/button.tsx`, `src/components/ui/progress.tsx` |
| Icon library | `lucide-react` (`strokeWidth={1.6}`) |
| Font | `Manrope` (headings), `Inter` (body/controls), `JetBrains Mono` (file sizes, step numbers, repo stats) |

---

## Onboarding Screen Architecture (Preserving Stitch 8-Step Flow)

- **Focused Header:** `CAPABL` mark + `Onboarding` badge (`#1D1D1D`, `#292929` border), right-aligned `Step X of 8` counter (`tabular-nums`) and `Save & Exit` secondary button (`Button variant="secondary"`).
- **Progress Header Card (`#171717`, `#292929` border, `rounded-lg`):**
  - Title `Digital Twin Setup` + `% Complete` readout in `#C6B99F` (`tabular-nums`).
  - `ProgressBar` (`#292929` track, `#C6B99F` fill).
  - 8 clickable step cards (`grid-cols-2 sm:grid-cols-4 lg:grid-cols-8`):
    - Completed: `#1D1D1D` surface, `#91A58C` check icon.
    - Active: `#1D1D1D` surface, `border-[#C6B99F]`, `#C6B99F` step indicator.
    - Pending: `#111111` surface, `#292929` border, `#707070` text.
- **8 Steps:**
  1. `Personal Information` — Full Name, Location, Professional Headline
  2. `Education Details` — Institution, Degree & Major, Graduation Year
  3. `Target Career Role` — Selectable target role cards (`Senior Full-Stack Engineer`, `AI / ML Systems Engineer`, `Backend & Distributed Systems`, `Cloud / DevOps Architect`, or custom input)
  4. `Technical Skills` — Multi-select core stack chips (`TypeScript`, `React`, `Node.js`, `Python`, `PostgreSQL`, `Docker`, `Next.js`, `AWS`, plus custom skill add) + cross-reference callout
  5. `Resume Upload` — Drag & drop PDF/DOCX (`<= 10MB`) dropzone with `#292929` dashed border, `#C6B99F` hover border, parsed summary preview
  6. `GitHub Connection` — OAuth connect/sync card showing username, repo count, language tags, and resync/disconnect controls
  7. `Projects & Certificates` — Add project (title, URL, tech stack, summary) and third-party certificate (title, issuer, credential ID) evidence cards
  8. `Generate Digital Twin` — Review checklist of supplied evidence + champagne primary `Generate Digital Twin` CTA running Gemini synthesis & redirecting to `/dashboard` / `/twin`
- **Footer Controls:** `Back` (`Button variant="secondary"`) and `Continue` / `Generate Digital Twin` (`Button variant="default"`).

---

## Copywriting & Empty/Error Contract

| Element | Copy |
|---------|------|
| Primary CTA (Step 8) | `Generate Digital Twin` |
| Save draft CTA | `Save & Exit` |
| Invalid file error | `Upload a valid PDF or DOCX resume under 10MB.` |
| GitHub unconfigured fallback | `GitHub OAuth is not configured in this environment — add your repositories manually or connect once OAuth keys are set.` |
| Non-accreditation notice | `Extracted skills and baseline Twin scores are AI-assisted, evidence-backed evaluations — not formally accredited certifications.` |

---

## Color & Motion Guardrails

- Strictly **zero** bright blue (`#4055FF`), cyan, purple, pill buttons, or neon glows.
- Selected skill chips / role cards use `border-[#C6B99F] bg-[#C6B99F]/10 text-[#F5F3EE]`.
- Step transitions use subtle `motion.div` fade + `6px` vertical slide (`duration: 0.25`).
