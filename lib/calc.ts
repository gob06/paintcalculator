/**
 * Pure calculation engine. Shared by the browser (live preview) and the API
 * (authoritative recalculation on save). No I/O and no framework imports.
 */
import type {
  CalculationWarning,
  CanBreakdown,
  EstimateInput,
  EstimateResults,
  MaterialResult,
  PaintType,
  Surface,
  SurfaceResult,
} from "./types";

const EPSILON = 1e-9;
/** Can volumes are solved in half-litre units. */
const LITERS_PER_STEP = 0.5;
/** Keep the DP bounded even for unrealistically large areas. */
const MAX_DP_STEPS = 200_000;

export function safeNumber(value: number | undefined | null): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : 0;
}

export function round(value: number, decimals = 3): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export type AreaResult = {
  grossArea: number;
  openingsArea: number;
  netArea: number;
  openingsExceedGross: boolean;
};

export function surfaceArea(surface: Surface): AreaResult {
  const grossArea =
    surface.areaMode === "direct"
      ? safeNumber(surface.area)
      : safeNumber(surface.length) * safeNumber(surface.width);

  const openingsArea = surface.openings.reduce(
    (sum, opening) =>
      sum +
      safeNumber(opening.width) *
        safeNumber(opening.height) *
        safeNumber(opening.quantity),
    0,
  );

  const openingsExceedGross = openingsArea > grossArea + EPSILON;

  return {
    grossArea: round(grossArea),
    openingsArea: round(openingsArea),
    netArea: round(Math.max(0, grossArea - openingsArea)),
    openingsExceedGross,
  };
}

/** Litres of paint for one layer: area × coats × consumption rate. */
export function layerLiters(
  netArea: number,
  coats: number,
  rateLitersPerSqm: number,
): number {
  return safeNumber(netArea) * safeNumber(coats) * safeNumber(rateLitersPerSqm);
}

/** Quick guide: how many square metres one litre covers for one coat. */
export function coveragePerLiter(rateLitersPerSqm: number): number {
  const rate = safeNumber(rateLitersPerSqm);
  return rate === 0 ? 0 : round(1 / rate, 2);
}

export type CanSolution = {
  cans: CanBreakdown[];
  litersPurchased: number;
  leftoverLiters: number;
  cost: number;
  missingPrices: number[];
  unsellable: boolean;
};

function greedySolution(
  requiredLiters: number,
  options: Array<{ size: number; price: number }>,
  missingPrices: number[],
): CanSolution {
  const sorted = [...options].sort(
    (a, b) => a.price / a.size - b.price / b.size,
  );
  const cans: CanBreakdown[] = [];
  let purchased = 0;
  let cost = 0;
  let guard = 0;
  while (purchased < requiredLiters - EPSILON && sorted.length > 0 && guard < 10000) {
    const option = sorted[0];
    purchased += option.size;
    cost += option.price;
    const existing = cans.find((can) => can.size === option.size);
    if (existing) {
      existing.count += 1;
      existing.cost = round(existing.count * option.price, 2);
    } else {
      cans.push({
        size: option.size,
        count: 1,
        pricePerCan: option.price,
        cost: round(option.price, 2),
      });
    }
    guard += 1;
  }
  return {
    cans,
    litersPurchased: round(purchased),
    leftoverLiters: round(Math.max(0, purchased - requiredLiters)),
    cost: round(cost, 2),
    missingPrices,
    unsellable: false,
  };
}

/**
 * Minimum-cost combination of cans covering at least `requiredLiters`.
 * Ties are broken by fewer cans, then by less excess paint.
 */
export function optimizeCans(
  requiredLiters: number,
  canSizes: number[],
  prices: Record<string, number>,
): CanSolution {
  const missingPrices: number[] = [];
  const bySize = new Map<number, number>();

  for (const size of canSizes) {
    if (!Number.isFinite(size) || size <= 0) continue;
    const price = prices[String(size)];
    if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
      missingPrices.push(size);
      continue;
    }
    const current = bySize.get(size);
    if (current === undefined || price < current) bySize.set(size, price);
  }

  const options = Array.from(bySize, ([size, price]) => ({
    size,
    price,
    steps: Math.max(1, Math.round(size / LITERS_PER_STEP)),
  })).sort((a, b) => a.size - b.size);

  if (options.length === 0) {
    return {
      cans: [],
      litersPurchased: 0,
      leftoverLiters: 0,
      cost: 0,
      missingPrices,
      unsellable: true,
    };
  }

  const needed = safeNumber(requiredLiters);
  if (needed === 0) {
    return {
      cans: [],
      litersPurchased: 0,
      leftoverLiters: 0,
      cost: 0,
      missingPrices,
      unsellable: false,
    };
  }

  const target = Math.ceil(needed / LITERS_PER_STEP - EPSILON);
  if (target > MAX_DP_STEPS) {
    return greedySolution(needed, options, missingPrices);
  }

  const maxSteps = Math.max(...options.map((option) => option.steps));
  const capacity = target + maxSteps;
  const costs = new Float64Array(capacity + 1).fill(Number.POSITIVE_INFINITY);
  const counts = new Int32Array(capacity + 1).fill(Number.MAX_SAFE_INTEGER);
  const choice = new Int32Array(capacity + 1).fill(-1);
  costs[0] = 0;
  counts[0] = 0;

  for (let c = 0; c <= capacity; c += 1) {
    if (!Number.isFinite(costs[c])) continue;
    for (let i = 0; i < options.length; i += 1) {
      const next = c + options[i].steps;
      if (next > capacity) continue;
      const candidateCost = costs[c] + options[i].price;
      const candidateCount = counts[c] + 1;
      if (
        candidateCost < costs[next] - EPSILON ||
        (Math.abs(candidateCost - costs[next]) <= EPSILON &&
          candidateCount < counts[next])
      ) {
        costs[next] = candidateCost;
        counts[next] = candidateCount;
        choice[next] = i;
      }
    }
  }

  let best = -1;
  for (let c = target; c <= capacity; c += 1) {
    if (!Number.isFinite(costs[c])) continue;
    if (best === -1) {
      best = c;
      continue;
    }
    const excess = c - target;
    const bestExcess = best - target;
    if (
      costs[c] < costs[best] - EPSILON ||
      (Math.abs(costs[c] - costs[best]) <= EPSILON &&
        (counts[c] < counts[best] ||
          (counts[c] === counts[best] && excess < bestExcess)))
    ) {
      best = c;
    }
  }

  if (best === -1) {
    return {
      cans: [],
      litersPurchased: 0,
      leftoverLiters: 0,
      cost: 0,
      missingPrices,
      unsellable: true,
    };
  }

  const countsByOption = new Array<number>(options.length).fill(0);
  let cursor = best;
  while (cursor > 0 && choice[cursor] >= 0) {
    const index = choice[cursor];
    countsByOption[index] += 1;
    cursor -= options[index].steps;
  }

  const cans: CanBreakdown[] = [];
  let litersPurchased = 0;
  let cost = 0;
  for (let i = 0; i < options.length; i += 1) {
    if (countsByOption[i] === 0) continue;
    const { size, price } = options[i];
    cans.push({
      size,
      count: countsByOption[i],
      pricePerCan: price,
      cost: round(countsByOption[i] * price, 2),
    });
    litersPurchased += size * countsByOption[i];
    cost += price * countsByOption[i];
  }

  return {
    cans,
    litersPurchased: round(litersPurchased),
    leftoverLiters: round(Math.max(0, litersPurchased - needed)),
    cost: round(cost, 2),
    missingPrices,
    unsellable: false,
  };
}

export function calculateEstimate(
  input: EstimateInput,
  config: {
    wastagePercent: number;
    canSizes: number[];
    paintTypes: PaintType[];
  },
): EstimateResults {
  const warnings: CalculationWarning[] = [];
  const paintById = new Map(config.paintTypes.map((paint) => [paint.id, paint]));
  const litersByPaint = new Map<string, number>();
  const surfaces: SurfaceResult[] = [];

  for (const surface of input.surfaces) {
    const area = surfaceArea(surface);
    if (area.openingsExceedGross) {
      warnings.push({
        surfaceId: surface.id,
        surfaceName: surface.name,
        message: `Openings exceed the gross area of “${surface.name || "Untitled surface"}”; net area was clamped to 0.`,
      });
    }

    const layers = surface.layers.map((layer) => {
      const paint = paintById.get(layer.paintTypeId);
      if (!paint) {
        warnings.push({
          surfaceId: surface.id,
          surfaceName: surface.name,
          message: `A layer on “${surface.name || "Untitled surface"}” uses a paint type that is no longer available.`,
        });
      }
      const liters = round(layerLiters(area.netArea, layer.coats, paint?.rateLitersPerSqm ?? 0));
      if (paint && liters > 0) {
        litersByPaint.set(
          paint.id,
          (litersByPaint.get(paint.id) ?? 0) + liters,
        );
      }
      return {
        layerId: layer.id,
        paintTypeId: layer.paintTypeId,
        paintTypeName: paint?.name ?? "Unavailable paint type",
        rateLitersPerSqm: paint?.rateLitersPerSqm ?? 0,
        coats: safeNumber(layer.coats),
        liters,
      };
    });

    surfaces.push({
      surfaceId: surface.id,
      name: surface.name,
      grossArea: area.grossArea,
      openingsArea: area.openingsArea,
      netArea: area.netArea,
      openingsExceedGross: area.openingsExceedGross,
      layers,
    });
  }

  const wastageRate = Math.max(0, safeNumber(config.wastagePercent)) / 100;
  const materials: MaterialResult[] = [];
  let grandTotal = 0;
  let totalLitersNeeded = 0;
  let totalLitersToPrepare = 0;

  for (const paint of config.paintTypes) {
    const litersNeeded = round(litersByPaint.get(paint.id) ?? 0);
    if (litersNeeded <= 0) continue;

    const wastageLiters = round(litersNeeded * wastageRate);
    const litersToPrepare = round(litersNeeded + wastageLiters);
    const solution = optimizeCans(litersToPrepare, config.canSizes, paint.prices);

    for (const size of solution.missingPrices) {
      warnings.push({
        paintTypeName: paint.name,
        size,
        message: `No price is set for ${paint.name} in ${size} L cans; that size was excluded.`,
      });
    }
    if (solution.unsellable) {
      warnings.push({
        paintTypeName: paint.name,
        message: `${paint.name} has no priced can size, so no cost could be calculated.`,
      });
    }

    const subtotal = solution.cost;
    grandTotal = round(grandTotal + subtotal, 2);
    totalLitersNeeded = round(totalLitersNeeded + litersNeeded);
    totalLitersToPrepare = round(totalLitersToPrepare + litersToPrepare);

    materials.push({
      paintTypeId: paint.id,
      paintName: paint.name,
      litersNeeded,
      wastageLiters,
      litersToPrepare,
      cans: solution.cans,
      litersPurchased: solution.litersPurchased,
      leftoverLiters: solution.leftoverLiters,
      subtotal,
      missingPrices: solution.missingPrices,
      unsellable: solution.unsellable,
    });
  }

  return {
    surfaces,
    materials,
    totalLitersNeeded,
    totalLitersToPrepare,
    grandTotal,
    warnings,
  };
}

export function describeCans(cans: CanBreakdown[]): string {
  if (cans.length === 0) return "No cans selected";
  return cans
    .map((can) => `${can.count} × ${can.size} L`)
    .join(", ");
}
