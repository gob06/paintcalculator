import { NextResponse } from "next/server";
import { findEstimate } from "@/lib/estimates";
import { jsonError, serverError } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) return jsonError("Invalid estimate ID", 400);
  try {
    const estimate = await findEstimate(id);
    if (!estimate) return jsonError("Estimate not found", 404);
    return NextResponse.json(estimate, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return serverError(error);
  }
}
