import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { deleteEstimate } from "@/lib/estimates";
import { jsonError, serverError } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const username = await requireApiAdmin();
  if (!username) return jsonError("Unauthorized", 401);

  const { id } = await context.params;
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) return jsonError("Invalid estimate ID", 400);

  try {
    const removed = await deleteEstimate(id);
    if (!removed) return jsonError("Estimate not found", 404);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return serverError(error);
  }
}
