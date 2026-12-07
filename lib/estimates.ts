import { getDb, newId, type EstimateDoc } from "./db";
import type {
  ConfigSnapshot,
  EstimateInput,
  EstimateMeta,
  EstimateResults,
  SavedEstimate,
} from "./types";

export async function insertEstimate(args: {
  meta: EstimateMeta;
  input: EstimateInput;
  configSnapshot: ConfigSnapshot;
  results: EstimateResults;
}): Promise<string> {
  const db = await getDb();
  const id = newId();
  const doc: EstimateDoc = {
    _id: id,
    ...args.meta,
    surfaces: args.input.surfaces,
    configSnapshot: args.configSnapshot,
    results: args.results,
    createdAt: new Date(),
  };
  await db.collection<EstimateDoc>("estimates").insertOne(doc);
  return id;
}

export function toSavedEstimate(doc: EstimateDoc | null): SavedEstimate | null {
  if (!doc) return null;
  return {
    id: doc._id,
    name: doc.name,
    client: doc.client,
    address: doc.address,
    preparedBy: doc.preparedBy,
    contact: doc.contact,
    notes: doc.notes,
    input: { surfaces: doc.surfaces ?? [] },
    configSnapshot: doc.configSnapshot,
    results: doc.results,
    createdAt: (doc.createdAt instanceof Date
      ? doc.createdAt
      : new Date(doc.createdAt)
    ).toISOString(),
  };
}

export async function findEstimate(id: string): Promise<SavedEstimate | null> {
  const db = await getDb();
  const doc = await db.collection<EstimateDoc>("estimates").findOne({ _id: id });
  return toSavedEstimate(doc);
}

export async function listEstimates(options: {
  search?: string;
  page: number;
  limit: number;
}): Promise<{ items: SavedEstimate[]; total: number }> {
  const db = await getDb();
  const search = options.search?.trim() ?? "";
  const filter = search
    ? { $or: [
        { name: { $regex: escapeRegex(search), $options: "i" } },
        { client: { $regex: escapeRegex(search), $options: "i" } },
      ] }
    : {};
  const collection = db.collection<EstimateDoc>("estimates");
  const total = await collection.countDocuments(filter);
  const docs = await collection
    .find(filter)
    .sort({ createdAt: -1 })
    .skip((options.page - 1) * options.limit)
    .limit(options.limit)
    .toArray();
  return {
    items: docs.map((doc) => toSavedEstimate(doc)!),
    total,
  };
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function deleteEstimate(id: string): Promise<boolean> {
  const db = await getDb();
  const result = await db.collection<EstimateDoc>("estimates").deleteOne({ _id: id });
  return result.deletedCount === 1;
}
