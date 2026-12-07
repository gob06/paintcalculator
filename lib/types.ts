/** Shared domain types. No Node-only imports: safe on client and server. */

export type PaintType = {
  id: string;
  name: string;
  rateLitersPerSqm: number;
  note: string;
  active: boolean;
  sortOrder: number;
  /** Keys are can sizes expressed as strings, e.g. "4", "16", "18.9". */
  prices: Record<string, number>;
  updatedAt?: string;
};

export type AppSettings = {
  wastagePercent: number;
  canSizes: number[];
  currency: "PHP";
  updatedAt?: string;
  updatedBy?: string;
};

/** Immutable record of everything used to produce a saved estimate. */
export type ConfigSnapshot = {
  wastagePercent: number;
  canSizes: number[];
  currency: "PHP";
  paintTypes: PaintType[];
  takenAt: string;
};

export type OpeningKind = "door" | "window";

export type Opening = {
  id: string;
  kind: OpeningKind;
  width: number;
  height: number;
  quantity: number;
};

export type Layer = {
  id: string;
  paintTypeId: string;
  coats: number;
};

export type AreaMode = "direct" | "dimensions";
export type DimensionLabel = "height" | "width";

export type Surface = {
  id: string;
  name: string;
  areaMode: AreaMode;
  area: number;
  length: number;
  width: number;
  /** Height for walls, width for ceilings/floors. */
  dimensionLabel: DimensionLabel;
  openings: Opening[];
  layers: Layer[];
};

export type EstimateInput = {
  surfaces: Surface[];
};

export type EstimateMeta = {
  name: string;
  client: string;
  address: string;
  preparedBy: string;
  contact: string;
  notes: string;
};

export type CanBreakdown = {
  size: number;
  count: number;
  pricePerCan: number;
  cost: number;
};

export type SurfaceResult = {
  surfaceId: string;
  name: string;
  grossArea: number;
  openingsArea: number;
  netArea: number;
  openingsExceedGross: boolean;
  layers: Array<{
    layerId: string;
    paintTypeId: string;
    paintTypeName: string;
    rateLitersPerSqm: number;
    coats: number;
    liters: number;
  }>;
};

export type MaterialResult = {
  paintTypeId: string;
  paintName: string;
  litersNeeded: number;
  wastageLiters: number;
  litersToPrepare: number;
  cans: CanBreakdown[];
  litersPurchased: number;
  leftoverLiters: number;
  subtotal: number;
  missingPrices: number[];
  /** True when no can size has a usable price. */
  unsellable: boolean;
};

export type CalculationWarning = {
  surfaceId?: string;
  surfaceName?: string;
  paintTypeName?: string;
  size?: number;
  message: string;
};

export type EstimateResults = {
  surfaces: SurfaceResult[];
  materials: MaterialResult[];
  totalLitersNeeded: number;
  totalLitersToPrepare: number;
  grandTotal: number;
  warnings: CalculationWarning[];
};

export type SavedEstimate = EstimateMeta & {
  id: string;
  input: EstimateInput;
  configSnapshot: ConfigSnapshot;
  results: EstimateResults;
  createdAt: string;
};
