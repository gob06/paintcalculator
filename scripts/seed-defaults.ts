import { config as loadEnv } from "dotenv";
import { resolve } from "node:path";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv();

async function main() {
  const { getDb } = await import("../lib/db");
  const { resetConfig } = await import("../lib/config");

  const db = await getDb();
  const alreadySeeded =
    (await db.collection("settings").countDocuments()) > 0 ||
    (await db.collection("paintTypes").countDocuments()) > 0;

  if (alreadySeeded && !process.argv.includes("--force")) {
    console.log("Defaults already exist. Use --force to restore factory defaults.");
    process.exit(0);
  }

  await resetConfig("seed-script");
  console.log("Default settings and paint types seeded (placeholder prices included).");
  process.exit(0);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
