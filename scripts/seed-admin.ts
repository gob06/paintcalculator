import { config as loadEnv } from "dotenv";
import { resolve } from "node:path";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv();

async function main() {
  const { hash } = await import("bcryptjs");
  const { getDb } = await import("../lib/db");

  const username = (process.env.ADMIN_USERNAME ?? "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "";

  if (!username || !password) {
    throw new Error("Set ADMIN_USERNAME and ADMIN_PASSWORD in .env.local (or the environment) first.");
  }
  if (password.length < 8) {
    throw new Error("ADMIN_PASSWORD must be at least 8 characters.");
  }

  const db = await getDb();
  await db.collection("admins").updateOne(
    { username },
    {
      $set: {
        username,
        passwordHash: await hash(password, 10),
      },
      $setOnInsert: { _id: username, createdAt: new Date() },
    },
    { upsert: true },
  );

  console.log(`Admin "${username}" created/updated.`);
  process.exit(0);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
