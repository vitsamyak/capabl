import type { Variants } from "motion/react";
import { MOTION_DURATION, MOTION_EASE } from "./tokens";

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      duration: MOTION_DURATION.normal,
      ease: MOTION_EASE.editorial,
    },
  },
};

export const fadeSlideUp: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: MOTION_DURATION.normal,
      ease: MOTION_EASE.editorial,
    },
  },
};

export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.04,
      delayChildren: 0.02,
    },
  },
};

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: MOTION_DURATION.normal,
      ease: MOTION_EASE.editorial,
    },
  },
};

export const accordionReveal: Variants = {
  collapsed: { opacity: 0, height: 0 },
  expanded: {
    opacity: 1,
    height: "auto",
    transition: {
      duration: MOTION_DURATION.fast,
      ease: MOTION_EASE.editorial,
    },
  },
};

export const popoverPanel: Variants = {
  hidden: { opacity: 0, y: 4, scale: 0.985 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: MOTION_DURATION.instant,
      ease: MOTION_EASE.crisp,
    },
  },
  exit: {
    opacity: 0,
    y: 2,
    scale: 0.99,
    transition: {
      duration: MOTION_DURATION.instant,
      ease: MOTION_EASE.crisp,
    },
  },
};
