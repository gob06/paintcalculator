import { NextResponse } from "next/server";
import { hashPassword, requireApiAdmin } from "@/lib/auth";
import { getDb, newId, type AdminDoc } from "@/lib/db";
import { jsonError, parseBody, readJsonBody, serverError } from "@/lib/http";
import { createAdminSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET() {
  const username = await requireApiAdmin();
  if (!username) return jsonError("Unauthorized", 401);
  try {
    const db = await getDb();
    const admins = await db
      .collection<AdminDoc>("admins")
      .find({}, { projection: { username: 1, createdAt: 1 } })
      .sort({ username: 1 })
      .toArray();
    return NextResponse.json({
      admins: admins.map((admin) => ({
        username: admin.username,
        createdAt: admin.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    return serverError(error);
  }
}

export async function POST(request: Request) {
  const username = await requireApiAdmin();
  if (!username) return jsonError("Unauthorized", 401);

  const body = await readJsonBody(request);
  if (!body.ok) return body.response;
  const parsed = parseBody(createAdminSchema, body.data);
  if (!parsed.ok) return parsed.response;

  try {
    const db = await getDb();
    const existing = await db
      .collection<AdminDoc>("admins")
      .findOne({ username: parsed.data.username });
    if (existing) return jsonError("That username already exists", 409);

    await db.collection<AdminDoc>("admins").insertOne({
      _id: newId(),
      username: parsed.data.username,
      passwordHash: await hashPassword(parsed.data.password),
      createdAt: new Date(),
    });
    return NextResponse.json({ ok: true, username: parsed.data.username }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}
