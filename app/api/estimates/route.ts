import { NextResponse } from "next/server";
import { calculateEstimate } from "@/lib/calc";
import { getConfigSnapshot } from "@/lib/config";
import { insertEstimate } from "@/lib/estimates";
import { jsonError, parseBody, readJsonBody, serverError } from "@/lib/http";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { createEstimateSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ip = clientIp(request);
  const limit = rateLimit(`save:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return jsonError("Too many saves. Please wait a moment and try again.", 429, {
      retryAfterSeconds: limit.retryAfterSeconds,
    });
  }

  const body = await readJsonBody(request);
  if (!body.ok) return body.response;
  const parsed = parseBody(createEstimateSchema, body.data);
  if (!parsed.ok) return parsed.response;

  try {
    const snapshot = await getConfigSnapshot();
    const results = calculateEstimate(
      parsed.data.input,
      {
        wastagePercent: snapshot.wastagePercent,
        canSizes: snapshot.canSizes,
        paintTypes: snapshot.paintTypes,
      },
    );

    const id = await insertEstimate({
      meta: parsed.data.meta,
      input: parsed.data.input,
      configSnapshot: snapshot,
      results,
    });

    return NextResponse.json(
      { id, url: `/estimate/${id}`, results },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return serverError(error);
  }
}
