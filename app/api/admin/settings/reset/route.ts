import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { resetConfig } from "@/lib/config";
import { jsonError, serverError } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST() {
  const username = await requireApiAdmin();
  if (!username) return jsonError("Unauthorized", 401);
  try {
    const snapshot = await resetConfig(username);
    return NextResponse.json({ ok: true, snapshot });
  } catch (error) {
    return serverError(error);
  }
}
