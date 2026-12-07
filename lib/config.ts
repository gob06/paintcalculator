import { getDb, type PaintTypeDoc, type SettingsDoc } from "./db";
import { DEFAULT_SETTINGS, defaultPaintTypes } from "./defaults";
import type { ConfigSnapshot, PaintType } from "./types";
import type { ConfigUpdate } from "./validators";
import { paintId } from "./db";

/** Brief in-process cache; invalidated immediately when an admin saves settings. */
const CACHE_TTL_MS = 5_000;
let cached: { snapshot: ConfigSnapshot; expiresAt: number } | null = null;

function toPaintType(doc: PaintTypeDoc): PaintType {
  return {
    id: doc._id,
    name: doc.name,
    rateLitersPerSqm: doc.rateLitersPerSqm,
    note: doc.note,
    active: doc.active,
    sortOrder: doc.sortOrder,
    prices: doc.prices ?? {},
    updatedAt: doc.updatedAt?.toISOString?.(),
  };
}

export function invalidateConfigCache(): void {
  cached = null;
}

/** Server-only: reads settings + paint types and returns a plain snapshot. */
export async function getConfigSnapshot(force = false): Promise<ConfigSnapshot> {
  if (!force && cached && cached.expiresAt > Date.now()) return cached.snapshot;

  const db = await getDb();
  const settings = await db
    .collection<SettingsDoc>("settings")
    .findOne({ key: "main" });
  const docs = await db
    .collection<PaintTypeDoc>("paintTypes")
    .find({})
    .sort({ sortOrder: 1, name: 1 })
    .toArray();

  if (!settings) throw new Error("Settings document is missing");

  const snapshot: ConfigSnapshot = {
    wastagePercent: settings.wastagePercent ?? DEFAULT_SETTINGS.wastagePercent,
    canSizes: (settings.canSizes ?? DEFAULT_SETTINGS.canSizes).slice().sort((a, b) => a - b),
    currency: "PHP",
    paintTypes: docs.map(toPaintType),
    takenAt: new Date().toISOString(),
  };

  cached = { snapshot, expiresAt: Date.now() + CACHE_TTL_MS };
  return snapshot;
}

export async function saveConfig(update: ConfigUpdate, username: string): Promise<ConfigSnapshot> {
  const db = await getDb();
  const now = new Date();

  await db.collection<SettingsDoc>("settings").updateOne(
    { key: "main" },
    {
      $set: {
        key: "main",
        wastagePercent: update.wastagePercent,
        canSizes: update.canSizes.slice().sort((a, b) => a - b),
        currency: "PHP",
        updatedAt: now,
        updatedBy: username,
      },
    },
    { upsert: true },
  );

  const usedIds = new Set<string>();
  const docs: PaintTypeDoc[] = update.paintTypes.map((paint, index) => {
    let id = paint.id?.trim() || paintId();
    if (usedIds.has(id)) id = paintId();
    usedIds.add(id);
    return {
      _id: id,
      name: paint.name,
      rateLitersPerSqm: paint.rateLitersPerSqm,
      note: paint.note,
      active: paint.active,
      sortOrder: index,
      prices: paint.prices,
      updatedAt: now,
    };
  });

  await db.collection<PaintTypeDoc>("paintTypes").deleteMany({});
  if (docs.length > 0) await db.collection<PaintTypeDoc>("paintTypes").insertMany(docs);

  invalidateConfigCache();
  return getConfigSnapshot(true);
}

export async function resetConfig(username: string): Promise<ConfigSnapshot> {
  return saveConfig(
    {
      wastagePercent: DEFAULT_SETTINGS.wastagePercent,
      canSizes: [...DEFAULT_SETTINGS.canSizes],
      paintTypes: defaultPaintTypes().map((paint) => ({
        id: paint.id,
        name: paint.name,
        rateLitersPerSqm: paint.rateLitersPerSqm,
        note: paint.note,
        active: paint.active,
        sortOrder: paint.sortOrder,
        prices: paint.prices,
      })),
    },
    username,
  );
}

export async function getSettingsInfo(): Promise<{
  updatedAt: string | null;
  updatedBy: string | null;
}> {
  const db = await getDb();
  const settings = await db.collection<SettingsDoc>("settings").findOne({ key: "main" });
  return {
    updatedAt: settings?.updatedAt?.toISOString?.() ?? null,
    updatedBy: settings?.updatedBy ?? null,
  };
}
