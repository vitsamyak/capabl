/**
 * Shared Motion Configuration & Timing Tokens
 * Standardized exclusively on `motion/react` (no GSAP or parallel animation engines).
 */

export const MOTION_EASE = {
  editorial: [0.22, 1, 0.36, 1] as const,
  crisp: [0.2, 0, 0, 1] as const,
  gentleOut: [0, 0, 0.2, 1] as const,
} as const;

export const MOTION_DURATION = {
  instant: 0.12,
  fast: 0.18,
  normal: 0.28,
  slow: 0.42,
} as const;

export const MOTION_SPRING = {
  indicator: {
    type: "spring" as const,
    stiffness: 420,
    damping: 34,
    mass: 0.85,
  },
  tactile: {
    type: "spring" as const,
    stiffness: 500,
    damping: 36,
  },
} as const;

export const MOTION_VIEWPORT = {
  once: true,
  amount: 0.15,
} as const;
