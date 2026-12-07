import { NextResponse } from "next/server";
import { LIMITS, firstIssue } from "./validators";
import type { z } from "zod";

export function jsonError(message: string, status: number, extra: Record<string, unknown> = {}) {
  return NextResponse.json(
    { error: message, ...extra },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export async function readJsonBody(
  request: Request,
): Promise<{ ok: true; data: unknown } | { ok: false; response: NextResponse }> {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > LIMITS.maxPayloadBytes) {
    return {
      ok: false,
      response: jsonError("Payload too large", 413),
    };
  }
  let text: string;
  try {
    text = await request.text();
  } catch {
    return { ok: false, response: jsonError("Could not read request body", 400) };
  }
  if (new TextEncoder().encode(text).length > LIMITS.maxPayloadBytes) {
    return { ok: false, response: jsonError("Payload too large", 413) };
  }
  try {
    return { ok: true, data: JSON.parse(text) };
  } catch {
    return { ok: false, response: jsonError("Invalid JSON body", 400) };
  }
}

export function parseBody<T extends z.ZodType>(
  schema: T,
  data: unknown,
): { ok: true; data: z.infer<T> } | { ok: false; response: NextResponse } {
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    return { ok: false, response: jsonError(firstIssue(parsed.error), 400) };
  }
  return { ok: true, data: parsed.data };
}

export function serverError(error: unknown) {
  console.error(error);
  return jsonError("The server could not complete this request. Please try again.", 500);
}
