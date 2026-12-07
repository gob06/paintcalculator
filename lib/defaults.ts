import type { AppSettings, PaintType } from "./types";

export const DISCLAIMER =
  "Actual consumption depends on the paint brand, surface porosity, texture, and application method. Estimates assume a reasonably prepared surface.";

/** Prices are PLACEHOLDERS. The admin is expected to replace them with real prices. */
export const PLACEHOLDER_PRICE_NOTE =
  "Placeholder price — replace with your current supplier price.";

export const DEFAULT_CAN_SIZES = [4, 16];

export const DEFAULT_SETTINGS: AppSettings = {
  wastagePercent: 10,
  canSizes: DEFAULT_CAN_SIZES,
  currency: "PHP",
};

export function defaultPaintTypes(): PaintType[] {
  return [
    {
      id: "interior-wall",
      name: "Interior wall paint (water-based)",
      rateLitersPerSqm: 0.1,
      note: "Typical 0.08–0.12 L/sqm per coat. " + PLACEHOLDER_PRICE_NOTE,
      active: true,
      sortOrder: 0,
      prices: { "4": 750, "16": 2600 },
    },
    {
      id: "exterior",
      name: "Exterior paint (water-based)",
      rateLitersPerSqm: 0.125,
      note: "Typical 0.10–0.15 L/sqm per coat. " + PLACEHOLDER_PRICE_NOTE,
      active: true,
      sortOrder: 1,
      prices: { "4": 850, "16": 2900 },
    },
    {
      id: "concrete-primer",
      name: "Concrete primer / sealer",
      rateLitersPerSqm: 0.1,
      note: "Typical 0.08–0.12 L/sqm per coat. " + PLACEHOLDER_PRICE_NOTE,
      active: true,
      sortOrder: 2,
      prices: { "4": 700, "16": 2500 },
    },
    {
      id: "enamel",
      name: "Enamel paint",
      rateLitersPerSqm: 0.08,
      note: "Typical 0.06–0.10 L/sqm per coat. " + PLACEHOLDER_PRICE_NOTE,
      active: true,
      sortOrder: 3,
      prices: { "4": 900, "16": 3200 },
    },
  ];
}
