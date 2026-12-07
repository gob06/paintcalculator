import { describe, expect, it } from "vitest";
import {
  calculateEstimate,
  coveragePerLiter,
  optimizeCans,
  surfaceArea,
} from "../lib/calc";
import { DEFAULT_SETTINGS, defaultPaintTypes } from "../lib/defaults";
import type { EstimateInput, PaintType, Surface } from "../lib/types";

function config(
  overrides: Partial<{
    wastagePercent: number;
    canSizes: number[];
    paintTypes: PaintType[];
  }> = {},
) {
  return {
    wastagePercent: overrides.wastagePercent ?? DEFAULT_SETTINGS.wastagePercent,
    canSizes: overrides.canSizes ?? DEFAULT_SETTINGS.canSizes,
    paintTypes: overrides.paintTypes ?? defaultPaintTypes(),
  };
}

function surface(overrides: Partial<Surface> = {}): Surface {
  return {
    id: "s1",
    name: "Living room walls",
    areaMode: "direct",
    area: 100,
    length: 0,
    width: 0,
    dimensionLabel: "height",
    openings: [],
    layers: [{ id: "l1", paintTypeId: "interior-wall", coats: 1 }],
    ...overrides,
  };
}

function input(surfaces: Surface[]): EstimateInput {
  return { surfaces };
}

describe("sample check from the specification", () => {
  it("100 sqm × 1 coat × 0.10 L/sqm = 10 L, and 10% wastage = 11 L", () => {
    const result = calculateEstimate(input([surface()]), config());

    expect(result.surfaces[0].netArea).toBe(100);
    expect(result.materials).toHaveLength(1);
    expect(result.materials[0].paintName).toBe("Interior wall paint (water-based)");
    expect(result.materials[0].litersNeeded).toBe(10);
    expect(result.materials[0].wastageLiters).toBe(1);
    expect(result.materials[0].litersToPrepare).toBe(11);
  });
});

describe("surface area", () => {
  it("deducts doors and windows from dimensions mode", () => {
    const result = surfaceArea(
      surface({
        areaMode: "dimensions",
        length: 5,
        width: 4,
        openings: [
          { id: "o1", kind: "door", width: 1, height: 2, quantity: 1 },
          { id: "o2", kind: "window", width: 0.8, height: 1.2, quantity: 2 },
        ],
      }),
    );

    expect(result.grossArea).toBe(20);
    expect(result.openingsArea).toBe(3.92);
    expect(result.netArea).toBe(16.08);
    expect(result.openingsExceedGross).toBe(false);
  });

  it("clamps the net area at zero and warns when openings exceed gross", () => {
    const area = surfaceArea(
      surface({
        areaMode: "dimensions",
        length: 2,
        width: 2,
        openings: [{ id: "o1", kind: "door", width: 3, height: 2, quantity: 1 }],
      }),
    );

    expect(area.netArea).toBe(0);
    expect(area.openingsExceedGross).toBe(true);
    const result = calculateEstimate(
      input([
        surface({
          areaMode: "dimensions",
          length: 2,
          width: 2,
          openings: [{ id: "o1", kind: "door", width: 3, height: 2, quantity: 1 }],
        }),
      ]),
      config(),
    );
    expect(result.warnings.some((warning) => warning.message.includes("Openings exceed"))).toBe(true);
  });
});

describe("multi-layer totals", () => {
  it("totals litres per paint type across surfaces and layers", () => {
    const result = calculateEstimate(
      input([
        surface({
          id: "s1",
          area: 100,
          layers: [
            { id: "l1", paintTypeId: "interior-wall", coats: 2 },
            { id: "l2", paintTypeId: "concrete-primer", coats: 1 },
          ],
        }),
        surface({
          id: "s2",
          name: "Bedroom ceiling",
          area: 50,
          layers: [
            { id: "l3", paintTypeId: "enamel", coats: 1 },
            { id: "l4", paintTypeId: "interior-wall", coats: 1 },
          ],
        }),
      ]),
      config({ wastagePercent: 0 }),
    );

    const byName = new Map(result.materials.map((material) => [material.paintName, material]));
    expect(byName.get("Interior wall paint (water-based)")?.litersNeeded).toBe(25);
    expect(byName.get("Concrete primer / sealer")?.litersNeeded).toBe(10);
    expect(byName.get("Enamel paint")?.litersNeeded).toBe(4);
    expect(result.totalLitersNeeded).toBe(39);
    expect(result.surfaces[0].layers[0].liters).toBe(20);
  });
});

describe("wastage", () => {
  it("applies wastage once per paint type", () => {
    const result = calculateEstimate(
      input([surface({ area: 200, layers: [{ id: "l1", paintTypeId: "interior-wall", coats: 1 }] })]),
      config({ wastagePercent: 25 }),
    );

    expect(result.materials[0].litersNeeded).toBe(20);
    expect(result.materials[0].wastageLiters).toBe(5);
    expect(result.materials[0].litersToPrepare).toBe(25);
  });

  it("gives the quick-guide coverage for one litre", () => {
    expect(coveragePerLiter(0.1)).toBe(10);
    expect(coveragePerLiter(0.125)).toBe(8);
  });
});

describe("can optimisation", () => {
  it("chooses a larger pail when it is cheaper per litre", () => {
    const solution = optimizeCans(12, [4, 16], { "4": 900, "16": 2400 });
    expect(solution.cans).toEqual([
      { size: 16, count: 1, pricePerCan: 2400, cost: 2400 },
    ]);
    expect(solution.litersPurchased).toBe(16);
    expect(solution.leftoverLiters).toBe(4);
    expect(solution.cost).toBe(2400);
  });

  it("finds the cheapest mixed combination", () => {
    const solution = optimizeCans(20, [4, 16], { "4": 900, "16": 2400 });
    expect(solution.cans.map((can) => [can.size, can.count])).toEqual([
      [4, 1],
      [16, 1],
    ]);
    expect(solution.cost).toBe(3300);
    expect(solution.leftoverLiters).toBe(0);
  });

  it("breaks equal-cost ties with fewer cans", () => {
    const solution = optimizeCans(8, [4, 8], { "4": 1000, "8": 2000 });
    expect(solution.cans).toEqual([
      { size: 8, count: 1, pricePerCan: 2000, cost: 2000 },
    ]);
  });

  it("breaks remaining ties with less excess paint", () => {
    const solution = optimizeCans(8, [3, 5], { "3": 100, "5": 100 });
    expect(solution.cans.map((can) => [can.size, can.count])).toEqual([
      [3, 1],
      [5, 1],
    ]);
    expect(solution.leftoverLiters).toBe(0);
  });

  it("excludes sizes with no price and flags them", () => {
    const solution = optimizeCans(20, [4, 16], { "4": 900 });
    expect(solution.missingPrices).toEqual([16]);
    expect(solution.cans.map((can) => [can.size, can.count])).toEqual([[4, 5]]);
    expect(solution.cost).toBe(4500);
  });

  it("marks a paint type as unsellable when no size is priced", () => {
    const solution = optimizeCans(10, [4, 16], {});
    expect(solution.unsellable).toBe(true);
    expect(solution.cans).toEqual([]);
  });
});
