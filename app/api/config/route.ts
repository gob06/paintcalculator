import { NextResponse } from "next/server";
import { getConfigSnapshot } from "@/lib/config";
import { jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const snapshot = await getConfigSnapshot();
    // Do not let a CDN serve stale formulas after an admin save. The short
    // server-side cache in lib/config.ts provides the brief revalidation.
    return NextResponse.json(snapshot, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error(error);
    return jsonError(
      "Pricing configuration is unavailable. Check the database connection and try again.",
      503,
    );
  }
}
