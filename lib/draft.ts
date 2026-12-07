import type { EstimateMeta, Layer, PaintType, Surface } from "./types";

export const DRAFT_KEY = "paint-estimator-draft-v1";

export type Draft = {
  surfaces: Surface[];
  meta: EstimateMeta;
  share?: { id: string; url: string } | null;
};

export const EMPTY_META: EstimateMeta = {
  name: "",
  client: "",
  address: "",
  preparedBy: "",
  contact: "",
  notes: "",
};

export function uid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/-/g, "").slice(0, 12);
  }
  return Math.random().toString(36).slice(2, 12);
}

export function newLayer(paintTypes: PaintType[] = []): Layer {
  return {
    id: uid(),
    paintTypeId: paintTypes.find((paint) => paint.active)?.id ?? paintTypes[0]?.id ?? "",
    coats: 1,
  };
}

export function newSurface(paintTypes: PaintType[] = []): Surface {
  return {
    id: uid(),
    name: "",
    areaMode: "direct",
    area: 0,
    length: 0,
    width: 0,
    dimensionLabel: "height",
    openings: [],
    layers: [newLayer(paintTypes)],
  };
}

export function loadDraft(): Draft | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Draft;
    if (!parsed || !Array.isArray(parsed.surfaces)) return null;
    return {
      ...parsed,
      meta: { ...EMPTY_META, ...(parsed.meta ?? {}) },
    };
  } catch {
    return null;
  }
}

export function saveDraft(draft: Draft): void {
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Storage may be disabled or full; the calculator still works in memory.
  }
}

export function clearDraft(): void {
  try {
    window.localStorage.removeItem(DRAFT_KEY);
  } catch {
    // Ignore storage failures.
  }
}
