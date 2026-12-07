import { createSecureContext } from "node:tls";
import { MongoClient, type Db } from "mongodb";
import { nanoid } from "nanoid";
import { DEFAULT_SETTINGS, defaultPaintTypes } from "./defaults";
import type { ConfigSnapshot, EstimateInput, EstimateResults } from "./types";

declare global {
  var __paintEstimatorClient: Promise<MongoClient> | undefined;
  var __paintEstimatorReady: Promise<void> | undefined;
}

export type SettingsDoc = {
  key: "main";
  wastagePercent: number;
  canSizes: number[];
  currency: "PHP";
  updatedAt: Date;
  updatedBy: string;
};

export type PaintTypeDoc = {
  _id: string;
  name: string;
  rateLitersPerSqm: number;
  note: string;
  active: boolean;
  sortOrder: number;
  prices: Record<string, number>;
  updatedAt: Date;
};

export type AdminDoc = {
  _id: string;
  username: string;
  passwordHash: string;
  createdAt: Date;
};

export type EstimateDoc = {
  _id: string;
  name: string;
  client: string;
  address: string;
  preparedBy: string;
  contact: string;
  notes: string;
  surfaces: EstimateInput["surfaces"];
  configSnapshot: ConfigSnapshot;
  results: EstimateResults;
  createdAt: Date;
};

export function databaseName(): string {
  return process.env.MONGODB_DB || "paint-estimator";
}

/** Cache the client on globalThis so dev hot reload and serverless reuse it. */
function isRetryableTlsAlert(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return /tlsv1 alert internal error|ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR/i.test(error.message);
}

async function connectWithRetry(uri: string): Promise<MongoClient> {
  let lastError: unknown;

  for (let attempt = 0; attempt < 8; attempt++) {
    // Some networks intermittently send a TLS alert during Atlas topology
    // discovery. Pin to TLS 1.2 and retry only that specific transient error.
    const secureContext = createSecureContext({ maxVersion: "TLSv1.2" });
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      secureContext,
    });

    try {
      return await client.connect();
    } catch (error) {
      lastError = error;
      await client.close().catch(() => {});
      if (!isRetryableTlsAlert(error) || attempt === 7) break;
      await new Promise((resolve) => setTimeout(resolve, Math.min(1000, 250 * (attempt + 1))));
    }
  }

  throw lastError;
}

export function getClient(): Promise<MongoClient> {
  if (!globalThis.__paintEstimatorClient) {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error("MONGODB_URI is not configured");
    globalThis.__paintEstimatorClient = connectWithRetry(uri).catch((error) => {
      globalThis.__paintEstimatorClient = undefined;
      throw error;
    });
  }
  return globalThis.__paintEstimatorClient;
}

async function ensureIndexes(db: Db): Promise<void> {
  await Promise.all([
    db.collection("admins").createIndex({ username: 1 }, { unique: true }),
    db.collection("settings").createIndex({ key: 1 }, { unique: true }),
    db.collection("paintTypes").createIndex({ sortOrder: 1 }),
    db.collection("estimates").createIndex({ createdAt: -1 }),
    db.collection("estimates").createIndex({ name: "text", client: "text" }),
  ]);
}

async function seedIfEmpty(db: Db): Promise<void> {
  const settingsCount = await db.collection("settings").countDocuments();
  if (settingsCount === 0) {
    await db.collection<SettingsDoc>("settings").insertOne({
      key: "main",
      ...DEFAULT_SETTINGS,
      updatedAt: new Date(),
      updatedBy: "system",
    });
  }

  const paintCount = await db.collection("paintTypes").countDocuments();
  if (paintCount === 0) {
    const now = new Date();
    const docs = defaultPaintTypes().map((paint) => ({
      _id: paint.id,
      name: paint.name,
      rateLitersPerSqm: paint.rateLitersPerSqm,
      note: paint.note,
      active: paint.active,
      sortOrder: paint.sortOrder,
      prices: paint.prices,
      updatedAt: now,
    }));
    await db.collection<PaintTypeDoc>("paintTypes").insertMany(docs);
  }
}

/** Returns a connected, indexed, seeded database handle. */
export async function getDb(): Promise<Db> {
  const client = await getClient();
  const db = client.db(databaseName());
  if (!globalThis.__paintEstimatorReady) {
    globalThis.__paintEstimatorReady = ensureIndexes(db)
      .then(() => seedIfEmpty(db))
      .catch((error) => {
        globalThis.__paintEstimatorReady = undefined;
        throw error;
      });
  }
  await globalThis.__paintEstimatorReady;
  return db;
}

export function newId(): string {
  return nanoid(12);
}

export function paintId(): string {
  return nanoid(10);
}
