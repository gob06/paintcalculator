import { NextResponse } from "next/server";
import { getDb, type AdminDoc } from "@/lib/db";
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions, verifyPassword } from "@/lib/auth";
import { jsonError, parseBody, readJsonBody, serverError } from "@/lib/http";
import { clearLoginFailures, clientIp, loginLockState, recordLoginFailure } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const key = `login:${clientIp(request)}`;
  const lock = loginLockState(key);
  if (lock.locked) {
    return jsonError("Too many failed logins. Try again later.", 429, {
      retryAfterSeconds: lock.retryAfterSeconds,
    });
  }

  const body = await readJsonBody(request);
  if (!body.ok) return body.response;
  const parsed = parseBody(loginSchema, body.data);
  if (!parsed.ok) {
    await recordLoginFailure(key);
    return parsed.response;
  }

  try {
    const db = await getDb();
    const admin = await db
      .collection<AdminDoc>("admins")
      .findOne({ username: parsed.data.username.toLowerCase() });

    if (!admin || !(await verifyPassword(parsed.data.password, admin.passwordHash))) {
      await recordLoginFailure(key);
      return jsonError("Invalid username or password", 401);
    }

    clearLoginFailures(key);
    const token = await createSessionToken(admin.username);
    const response = NextResponse.json({ ok: true, username: admin.username });
    response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions);
    return response;
  } catch (error) {
    return serverError(error);
  }
}
