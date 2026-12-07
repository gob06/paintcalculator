import { NextResponse } from "next/server";
import { hashPassword, requireApiAdmin, verifyPassword } from "@/lib/auth";
import { getDb, type AdminDoc } from "@/lib/db";
import { jsonError, parseBody, readJsonBody, serverError } from "@/lib/http";
import { changePasswordSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const username = await requireApiAdmin();
  if (!username) return jsonError("Unauthorized", 401);

  const body = await readJsonBody(request);
  if (!body.ok) return body.response;
  const parsed = parseBody(changePasswordSchema, body.data);
  if (!parsed.ok) return parsed.response;

  try {
    const db = await getDb();
    const admin = await db.collection<AdminDoc>("admins").findOne({ username });
    if (!admin || !(await verifyPassword(parsed.data.currentPassword, admin.passwordHash))) {
      return jsonError("Current password is incorrect", 401);
    }
    await db.collection<AdminDoc>("admins").updateOne(
      { _id: admin._id },
      { $set: { passwordHash: await hashPassword(parsed.data.newPassword) } },
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    return serverError(error);
  }
}
