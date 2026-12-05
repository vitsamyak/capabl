import { beforeEach, describe, expect, it } from "vitest";
import {
  ARENA_LAYOUT_STORAGE_KEY,
  clearStoredArenaLayout,
  clampArenaLayout,
  DEFAULT_ARENA_LAYOUT,
  getArenaLayoutSnapshot,
  isDefaultArenaLayout,
  loadStoredArenaLayout,
  MAX_LEFT_PCT,
  MAX_RIGHT_PCT,
  MIN_CENTER_PCT,
  MIN_LEFT_PCT,
  MIN_RIGHT_PCT,
  resizeLeftSplit,
  resizeRightSplit,
  saveStoredArenaLayout,
  stepLeftSplit,
  stepRightSplit,
} from "@/lib/arena/layout";

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
    clear: () => map.clear(),
  };
}

describe("Coding Arena 3-panel layout math, constraints, and persistence", () => {
  beforeEach(() => {
    const storage = createMemoryStorage();
    Object.defineProperty(globalThis, "window", {
      value: { localStorage: storage, addEventListener: () => {}, removeEventListener: () => {} },
      configurable: true,
    });
  });

  it("defaults to 30 / 40 / 30 and safely falls back on corrupted input", () => {
    expect(DEFAULT_ARENA_LAYOUT).toEqual({ left: 30, center: 40, right: 30 });
    expect(isDefaultArenaLayout(DEFAULT_ARENA_LAYOUT)).toBe(true);
    expect(clampArenaLayout(null)).toEqual(DEFAULT_ARENA_LAYOUT);
    expect(clampArenaLayout({ left: Number.NaN, right: 20 })).toEqual(
      DEFAULT_ARENA_LAYOUT
    );
  });

  it("enforces strict min/max constraints and always sums to 100%", () => {
    const clamped = clampArenaLayout({ left: 80, right: 80 });
    expect(clamped.left).toBeLessThanOrEqual(MAX_LEFT_PCT);
    expect(clamped.right).toBeLessThanOrEqual(MAX_RIGHT_PCT);
    expect(clamped.center).toBeGreaterThanOrEqual(MIN_CENTER_PCT);
    expect(
      Math.round((clamped.left + clamped.center + clamped.right) * 100) / 100
    ).toBe(100);
  });

  it("resizes left splitter and preserves right width while protecting center min width", () => {
    const expandedLeft = resizeLeftSplit(DEFAULT_ARENA_LAYOUT, 10);
    expect(expandedLeft).toEqual({ left: 40, center: 30, right: 30 });

    const overShrunkLeft = resizeLeftSplit(DEFAULT_ARENA_LAYOUT, -40);
    expect(overShrunkLeft.left).toBe(MIN_LEFT_PCT);
    expect(overShrunkLeft.right).toBe(30);
    expect(overShrunkLeft.center).toBe(52);

    const overExpandedLeft = resizeLeftSplit(DEFAULT_ARENA_LAYOUT, 50);
    expect(overExpandedLeft.center).toBeGreaterThanOrEqual(MIN_CENTER_PCT);
    expect(overExpandedLeft.right).toBe(30);
  });

  it("resizes right splitter smoothly and supports keyboard steppers", () => {
    // Drag right splitter right (+8%) => center grows, right narrows
    const widerEditor = resizeRightSplit(DEFAULT_ARENA_LAYOUT, 8);
    expect(widerEditor).toEqual({ left: 30, center: 48, right: 22 });

    // Keyboard step left/right
    const steppedLeft = stepLeftSplit(DEFAULT_ARENA_LAYOUT, -2);
    expect(steppedLeft).toEqual({ left: 28, center: 42, right: 30 });

    const steppedRight = stepRightSplit(DEFAULT_ARENA_LAYOUT, -2);
    expect(steppedRight).toEqual({ left: 30, center: 38, right: 32 });

    const clampedRightMin = resizeRightSplit(DEFAULT_ARENA_LAYOUT, 50);
    expect(clampedRightMin.right).toBe(MIN_RIGHT_PCT);
  });

  it("persists panel widths in localStorage and resets cleanly", () => {
    const saved = saveStoredArenaLayout({ left: 24, center: 52, right: 24 });
    expect(saved).toEqual({ left: 24, center: 52, right: 24 });
    expect(window.localStorage.getItem(ARENA_LAYOUT_STORAGE_KEY)).toBeTruthy();

    expect(loadStoredArenaLayout()).toEqual({ left: 24, center: 52, right: 24 });
    expect(getArenaLayoutSnapshot()).toEqual({
      left: 24,
      center: 52,
      right: 24,
    });

    const reset = clearStoredArenaLayout();
    expect(reset).toEqual(DEFAULT_ARENA_LAYOUT);
    expect(loadStoredArenaLayout()).toEqual(DEFAULT_ARENA_LAYOUT);
  });
});
