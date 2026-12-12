# CAPABL Design Tokens Reference (Phase 1 Foundation)

**Source Files:**
- TypeScript tokens: [src/lib/design/tokens.ts](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/lib/design/tokens.ts)
- Motion tokens & variants: [src/lib/motion/tokens.ts](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/lib/motion/tokens.ts), [src/lib/motion/variants.ts](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/lib/motion/variants.ts)
- CSS theme & utilities: [src/app/globals.css](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/app/globals.css)

---

## 1. Color & Elevation Tokens

| Token | Value | Purpose |
|---|---|---|
| `CAPABL_COLORS.canvas` | `#0B0B0B` | Primary page canvas |
| `CAPABL_COLORS.sidebar` | `#111111` | Navigation rail & utility headers |
| `CAPABL_COLORS.surface` | `#171717` | Standard card surface |
| `CAPABL_COLORS.surfaceElevated` | `#1D1D1D` | Popovers, nested tracks, tooltips |
| `CAPABL_COLORS.surfaceInteractive` | `#222222` | Interactive hover surface |
| `CAPABL_COLORS.borderSubtle` | `#292929` | 1px card & section border |
| `CAPABL_COLORS.borderStrong` | `#383838` | Focus/hover structural border |
| `CAPABL_COLORS.borderHairline` | `rgba(245, 243, 238, 0.06)` | Top specular rim shadow |
| `CAPABL_COLORS.textPrimary` | `#F5F3EE` | Warm ivory headings & primary data |
| `CAPABL_COLORS.textSecondary` | `#999999` | Supporting descriptions & labels |
| `CAPABL_COLORS.textMuted` | `#8E8C86` | WCAG AA (`>=5.01:1`) muted metadata |
| `CAPABL_COLORS.champagne` | `#C6B99F` | Brand accent, primary CTA, active rail |
| `CAPABL_COLORS.champagneHover` | `#D5C9B2` | Hover state for primary CTA |
| `CAPABL_COLORS.success` | `#91A58C` | Verified proof & passing checks |
| `CAPABL_COLORS.warning` | `#C6A56B` | Weak topics & moderate caution |
| `CAPABL_COLORS.danger` | `#C77D75` | Error alerts & destructive actions |

### Surface CSS Utility Classes
- `.capabl-surface-card` — `#171717` surface with subtle shadow & `inset 0 1px 0` top hairline rim.
- `.capabl-surface-elevated` — `#1D1D1D` surface for modals, tooltips, and highlighted sub-cards.
- `.capabl-surface-featured` — `#171717` with restrained `rgba(198,185,159,0.07)` radial top sheen and `30%` champagne border.

---

## 2. Typography Tokens & Components

Import from `@/components/ui/Typography` or `@/components/ui/SectionHeading`:
- `DisplayTitle` (`.type-display`) — Hero H1 (`Manrope` `700`, `-0.03em`, `1.06` line-height)
- `PageTitle` (`.type-page-title`) — Standardized workspace H1 (`28px`, `Manrope` `600`, `-0.025em`)
- `SectionTitle` (`.type-section-title`) — Card/Section H2 (`18px–20px`, `Manrope` `600`, `-0.015em`)
- `BodyText` (`.type-prose` / `ui` / `sm`) — `15px` prose (`1.67` line-height), `14px` UI, `13px` secondary
- `EyebrowLabel` (`.type-eyebrow`) — `11px` uppercase (`0.08em` tracking, `#C6B99F` or `#8E8C86`)
- `MetricValue` — `Manrope` `tabular-nums` (`lg`: `30px`, `md`: `24px`)
- `CodeText` (`.type-code`) — `JetBrains Mono` inline chip or block pre

---

## 3. Motion & Reduced-Motion Tokens

- Root wrapper: `<MotionProvider>` (`MotionConfig reducedMotion="user"`) mounted in [src/app/layout.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/app/layout.tsx).
- `MOTION_EASE.editorial` = `[0.22, 1, 0.36, 1]`
- `MOTION_DURATION`: `instant` (`0.12s`), `fast` (`0.18s`), `normal` (`0.28s`), `slow` (`0.42s`)
- `MOTION_SPRING.indicator`: `{ type: "spring", stiffness: 420, damping: 34, mass: 0.85 }`
- Reusable variants: `fadeIn`, `fadeSlideUp`, `staggerContainer`, `staggerItem`, `accordionReveal`, `popoverPanel`.

---

## 4. Iconography Tokens

- **UI Icons (`AppIcon`):** `Lucide` icons standardized at `strokeWidth={1.6}` with sizes `xs=14`, `sm=16`, `md=18`, `lg=20`, `xl=24`.
- **Company & Tech Logos (`BrandIcon`):** Official `simple-icons` vector paths (`github`, `google`, `typescript`, `python`, `go`, `postgresql`, `prisma`, `docker`, `nextjs`, `react`, `gemini`, `codeforces`).
- **CAPABL Logo (`CapablLogo`):** `primary`, `icon`, `monochrome`, `favicon`, `compact` with `dark` and `light` contrast modes.
