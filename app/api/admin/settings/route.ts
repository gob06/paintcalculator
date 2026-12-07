import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { getConfigSnapshot, getSettingsInfo, saveConfig } from "@/lib/config";
import { jsonError, parseBody, readJsonBody, serverError } from "@/lib/http";
import { configUpdateSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET() {
  const username = await requireApiAdmin();
  if (!username) return jsonError("Unauthorized", 401);
  try {
    const [snapshot, info] = await Promise.all([
      getConfigSnapshot(),
      getSettingsInfo(),
    ]);
    return NextResponse.json(
      { ...snapshot, updatedAt: info.updatedAt, updatedBy: info.updatedBy },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return serverError(error);
  }
}

export async function PUT(request: Request) {
  const username = await requireApiAdmin();
  if (!username) return jsonError("Unauthorized", 401);

  const body = await readJsonBody(request);
  if (!body.ok) return body.response;
  const parsed = parseBody(configUpdateSchema, body.data);
  if (!parsed.ok) return parsed.response;

  try {
    const snapshot = await saveConfig(parsed.data, username);
    return NextResponse.json({ ok: true, snapshot });
  } catch (error) {
    return serverError(error);
  }
}
