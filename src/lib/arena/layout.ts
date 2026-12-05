export interface ArenaPanelLayout {
  left: number;
  center: number;
  right: number;
}

export const DEFAULT_ARENA_LAYOUT: ArenaPanelLayout = {
  left: 30,
  center: 40,
  right: 30,
};

export const ARENA_LAYOUT_STORAGE_KEY = "capabl_arena_panel_layout_v1";

export const MIN_LEFT_PCT = 18;
export const MAX_LEFT_PCT = 48;
export const MIN_RIGHT_PCT = 18;
export const MAX_RIGHT_PCT = 48;
export const MIN_CENTER_PCT = 28;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function isDefaultArenaLayout(layout: ArenaPanelLayout): boolean {
  return (
    Math.abs(layout.left - DEFAULT_ARENA_LAYOUT.left) < 0.25 &&
    Math.abs(layout.center - DEFAULT_ARENA_LAYOUT.center) < 0.25 &&
    Math.abs(layout.right - DEFAULT_ARENA_LAYOUT.right) < 0.25
  );
}

export function clampArenaLayout(
  raw: Partial<ArenaPanelLayout> | null | undefined
): ArenaPanelLayout {
  if (
    !raw ||
    typeof raw.left !== "number" ||
    typeof raw.right !== "number" ||
    !Number.isFinite(raw.left) ||
    !Number.isFinite(raw.right)
  ) {
    return { ...DEFAULT_ARENA_LAYOUT };
  }

  let left = clamp(raw.left, MIN_LEFT_PCT, MAX_LEFT_PCT);
  let right = clamp(raw.right, MIN_RIGHT_PCT, MAX_RIGHT_PCT);

  const maxCombinedSides = 100 - MIN_CENTER_PCT;
  if (left + right > maxCombinedSides) {
    const excess = left + right - maxCombinedSides;
    const leftSlack = Math.max(0, left - MIN_LEFT_PCT);
    const rightSlack = Math.max(0, right - MIN_RIGHT_PCT);
    const totalSlack = leftSlack + rightSlack;

    if (totalSlack > 0) {
      left -= (excess * leftSlack) / totalSlack;
      right -= (excess * rightSlack) / totalSlack;
    } else {
      left = MIN_LEFT_PCT;
      right = MIN_RIGHT_PCT;
    }
  }

  left = round2(clamp(left, MIN_LEFT_PCT, MAX_LEFT_PCT));
  right = round2(clamp(right, MIN_RIGHT_PCT, MAX_RIGHT_PCT));
  const center = round2(Math.max(MIN_CENTER_PCT, 100 - left - right));

  return { left, center, right };
}

export function resizeLeftSplit(
  startLayout: ArenaPanelLayout,
  deltaPct: number
): ArenaPanelLayout {
  const right = round2(clamp(startLayout.right, MIN_RIGHT_PCT, MAX_RIGHT_PCT));
  const maxLeft = Math.min(MAX_LEFT_PCT, 100 - right - MIN_CENTER_PCT);
  const left = round2(clamp(startLayout.left + deltaPct, MIN_LEFT_PCT, maxLeft));
  const center = round2(100 - left - right);
  return { left, center, right };
}

export function resizeRightSplit(
  startLayout: ArenaPanelLayout,
  deltaPct: number
): ArenaPanelLayout {
  const left = round2(clamp(startLayout.left, MIN_LEFT_PCT, MAX_LEFT_PCT));
  const maxRight = Math.min(MAX_RIGHT_PCT, 100 - left - MIN_CENTER_PCT);
  const right = round2(
    clamp(startLayout.right - deltaPct, MIN_RIGHT_PCT, maxRight)
  );
  const center = round2(100 - left - right);
  return { left, center, right };
}

export function stepLeftSplit(
  layout: ArenaPanelLayout,
  stepPct: number
): ArenaPanelLayout {
  return resizeLeftSplit(layout, stepPct);
}

export function stepRightSplit(
  layout: ArenaPanelLayout,
  stepPct: number
): ArenaPanelLayout {
  return resizeRightSplit(layout, stepPct);
}

// External store cache for SSR-safe useSyncExternalStore without useEffect setState
let cachedRawJson: string | null | undefined = undefined;
let cachedParsedLayout: ArenaPanelLayout = DEFAULT_ARENA_LAYOUT;
const layoutListeners = new Set<() => void>();

function notifyLayoutListeners() {
  for (const listener of layoutListeners) {
    listener();
  }
}

export function loadStoredArenaLayout(): ArenaPanelLayout {
  if (typeof window === "undefined") return DEFAULT_ARENA_LAYOUT;
  try {
    const raw = window.localStorage.getItem(ARENA_LAYOUT_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_ARENA_LAYOUT };
    return clampArenaLayout(JSON.parse(raw) as Partial<ArenaPanelLayout>);
  } catch {
    return { ...DEFAULT_ARENA_LAYOUT };
  }
}

export function saveStoredArenaLayout(layout: ArenaPanelLayout): ArenaPanelLayout {
  const clamped = clampArenaLayout(layout);
  const serialized = JSON.stringify(clamped);
  cachedRawJson = serialized;
  cachedParsedLayout = clamped;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(ARENA_LAYOUT_STORAGE_KEY, serialized);
    } catch {
      // Ignore storage quota / privacy errors
    }
  }
  notifyLayoutListeners();
  return clamped;
}

export function clearStoredArenaLayout(): ArenaPanelLayout {
  const next = { ...DEFAULT_ARENA_LAYOUT };
  cachedRawJson = null;
  cachedParsedLayout = next;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(ARENA_LAYOUT_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  notifyLayoutListeners();
  return next;
}

export function subscribeArenaLayout(listener: () => void): () => void {
  layoutListeners.add(listener);
  if (typeof window !== "undefined") {
    const onStorage = (e: StorageEvent) => {
      if (e.key === ARENA_LAYOUT_STORAGE_KEY) {
        cachedRawJson = undefined;
        listener();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      layoutListeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  }
  return () => {
    layoutListeners.delete(listener);
  };
}

export function getArenaLayoutSnapshot(): ArenaPanelLayout {
  if (typeof window === "undefined") return DEFAULT_ARENA_LAYOUT;
  try {
    const raw = window.localStorage.getItem(ARENA_LAYOUT_STORAGE_KEY);
    if (raw === cachedRawJson) {
      return cachedParsedLayout;
    }
    cachedRawJson = raw;
    if (!raw) {
      cachedParsedLayout = DEFAULT_ARENA_LAYOUT;
      return cachedParsedLayout;
    }
    cachedParsedLayout = clampArenaLayout(
      JSON.parse(raw) as Partial<ArenaPanelLayout>
    );
    return cachedParsedLayout;
  } catch {
    return DEFAULT_ARENA_LAYOUT;
  }
}

export function getServerArenaLayoutSnapshot(): ArenaPanelLayout {
  return DEFAULT_ARENA_LAYOUT;
}
