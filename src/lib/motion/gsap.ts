"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

let scrollTriggerRegistered = false;

/**
 * Registers GSAP ScrollTrigger once on the client.
 * Safe to invoke inside effects and SSR environments.
 */
export function ensureGsapScrollTrigger(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  if (!scrollTriggerRegistered) {
    gsap.registerPlugin(ScrollTrigger);
    scrollTriggerRegistered = true;
  }
  return true;
}

/**
 * Re-computes ScrollTrigger positions after route transitions or layout shifts.
 */
export function refreshScrollTriggers(): void {
  if (!ensureGsapScrollTrigger()) return;
  try {
    ScrollTrigger.refresh();
  } catch {
    // No-op during test teardown or detached document
  }
}

export { gsap, ScrollTrigger };
