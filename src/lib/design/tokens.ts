/**
 * Centralized CAPABL Design System Tokens
 * Identity: Editorial Intelligence & Precision Developer Craft
 */

export const CAPABL_COLORS = {
  // Surfaces (obsidian -> matte charcoal elevation steps)
  canvas: "#0B0B0B",
  sidebar: "#111111",
  surface: "#171717",
  surfaceElevated: "#1D1D1D",
  surfaceInteractive: "#222222",

  // Borders & specular hairlines
  borderSubtle: "#292929",
  borderStrong: "#383838",
  borderHairline: "rgba(245, 243, 238, 0.06)",
  borderChampagne: "rgba(198, 185, 159, 0.34)",

  // Ink hierarchy (WCAG AA compliant across all surfaces)
  textPrimary: "#F5F3EE",
  textSecondary: "#999999",
  textMuted: "#8E8C86",

  // Warm champagne primary accent
  champagne: "#C6B99F",
  champagneHover: "#D5C9B2",
  champagneTint: "rgba(198, 185, 159, 0.09)",

  // Restrained semantic states
  success: "#91A58C",
  successTint: "rgba(145, 165, 140, 0.12)",
  warning: "#C6A56B",
  warningTint: "rgba(198, 165, 107, 0.12)",
  danger: "#C77D75",
  dangerTint: "rgba(199, 125, 117, 0.12)",
} as const;

export const CAPABL_SPACING = {
  tight: "0.5rem", // 8px
  related: "0.75rem", // 12px
  standard: "1rem", // 16px
  cardPaddingCompact: "1rem", // 16px
  cardPaddingDefault: "1.25rem", // 20px
  cardPaddingRelaxed: "1.5rem", // 24px
  sectionGap: "1.5rem", // 24px
  pageGap: "2rem", // 32px
} as const;

export const CAPABL_SURFACES = {
  canvas: "bg-[#0B0B0B] text-[#F5F3EE]",
  rail: "bg-[#111111] border-[#292929]",
  card: "capabl-surface-card rounded-xl border border-[#292929] bg-[#171717]",
  elevated:
    "capabl-surface-elevated rounded-xl border border-[#323232] bg-[#1D1D1D]",
  featured:
    "capabl-surface-featured rounded-xl border border-[#C6B99F]/30 bg-[#171717]",
} as const;

export const CAPABL_TYPE_SCALE = {
  displayXl: "clamp(2.5rem, 4.6vw, 4.125rem)",
  displayLg: "clamp(1.95rem, 3.4vw, 3.125rem)",
  h1: "clamp(1.625rem, 2.2vw, 2.2rem)",
  h2: "clamp(1.3125rem, 1.75vw, 1.72rem)",
  h3: "clamp(1.0625rem, 1.25vw, 1.25rem)",
  h4: "clamp(0.95rem, 1.05vw, 1.0625rem)",
  h5: "0.875rem",
  bodyLarge: "clamp(1rem, 1.1vw, 1.125rem)",
  body: "0.9375rem",
  bodySmall: "0.8125rem",
  label: "0.75rem",
  caption: "0.6875rem",
  tech: "0.78125rem",
  button: "0.875rem",
} as const;

export const CAPABL_TYPOGRAPHY = {
  displayXl:
    "font-display text-[length:var(--type-display-xl)] font-bold tracking-[-0.015em] leading-[1.14] text-[#F5F3EE]",
  displayHero:
    "font-display text-[length:var(--type-display-lg)] font-bold tracking-[-0.012em] leading-[1.18] text-[#F5F3EE]",
  pageTitle:
    "font-display text-[length:var(--type-h1)] font-semibold tracking-[-0.012em] leading-[1.22] text-[#F5F3EE]",
  sectionTitle:
    "font-display text-[length:var(--type-h2)] font-semibold tracking-[-0.01em] leading-[1.28] text-[#F5F3EE]",
  subsectionTitle:
    "font-display text-[length:var(--type-h3)] font-semibold tracking-[-0.006em] leading-[1.36] text-[#F5F3EE]",
  cardTitle:
    "font-display text-[length:var(--type-h4)] font-semibold tracking-[-0.004em] leading-[1.42] text-[#F5F3EE]",
  editorialAccent:
    "font-editorial font-medium leading-[1.2] tracking-[-0.005em] text-[#C6B99F]",
  bodyLarge: "font-sans text-[length:var(--type-body-lg)] leading-[1.66] text-[#D8D4CC]",
  bodyProse: "font-sans text-[length:var(--type-body)] leading-[1.66] text-[#D8D4CC]",
  bodyUi: "font-sans text-sm leading-[1.55] text-[#999999]",
  bodySmall: "font-sans text-[length:var(--type-body-sm)] leading-[1.52] text-[#999999]",
  eyebrow:
    "font-display text-[11px] font-semibold uppercase tracking-[0.08em] leading-[1.4] text-[#C6B99F]",
  eyebrowMuted:
    "font-display text-[11px] font-medium uppercase tracking-[0.08em] leading-[1.4] text-[#8E8C86]",
  caption:
    "font-mono text-[11px] leading-[1.45] tracking-[0.06em] text-[#8E8C86]",
  metricLarge:
    "font-display text-3xl font-semibold tracking-[-0.012em] leading-[1.15] tabular-nums text-[#F5F3EE]",
  metricMedium:
    "font-display text-2xl font-semibold tracking-[-0.01em] leading-[1.18] tabular-nums text-[#F5F3EE]",
  codeInline:
    "font-mono text-[12.5px] leading-[1.55] tabular-nums text-[#F5F3EE]",
  codeBlock:
    "font-mono text-[13px] leading-[1.62] tabular-nums text-[#F5F3EE]",
  buttonLabel:
    "font-display text-sm font-semibold tracking-normal leading-[1.25]",
} as const;

export const CAPABL_ELEVATION = {
  cardShadow:
    "0 12px 32px -20px rgba(0, 0, 0, 0.78), inset 0 1px 0 rgba(245, 243, 238, 0.05)",
  elevatedShadow:
    "0 18px 40px -22px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(245, 243, 238, 0.07)",
  popoverShadow:
    "0 20px 44px -16px rgba(0, 0, 0, 0.88), 0 0 0 1px rgba(41, 41, 41, 0.9)",
} as const;

export const CAPABL_ICON_TOKENS = {
  strokeWidth: 1.6,
  sizes: {
    xs: 14,
    sm: 16,
    md: 18,
    lg: 20,
    xl: 24,
  },
} as const;
