import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { listEstimates } from "@/lib/estimates";
import { jsonError, serverError } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const username = await requireApiAdmin();
  if (!username) return jsonError("Unauthorized", 401);

  const url = new URL(request.url);
  const search = (url.searchParams.get("q") ?? "").slice(0, 120);
  const page = Math.max(1, Math.min(100000, Number(url.searchParams.get("page") ?? 1) || 1));
  const limit = 10;

  try {
    const result = await listEstimates({ search, page, limit });
    return NextResponse.json(
      { ...result, page, limit },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return serverError(error);
  }
}
