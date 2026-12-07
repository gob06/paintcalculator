type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "local";
}

/** Fixed-window limiter. In-memory is sufficient for a free single-region app. */
export function rateLimit(key: string, limit: number, windowMs: number): {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, retryAfterSeconds: 0 };
  }
  current.count += 1;
  if (current.count > limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil((current.resetAt - now) / 1000),
    };
  }
  return {
    allowed: true,
    remaining: limit - current.count,
    retryAfterSeconds: 0,
  };
}

type LoginFailure = { count: number; firstAt: number; lockedUntil: number };
const loginFailures = new Map<string, LoginFailure>();

export function loginLockState(key: string): {
  locked: boolean;
  retryAfterSeconds: number;
  failures: number;
} {
  const record = loginFailures.get(key);
  if (!record) return { locked: false, retryAfterSeconds: 0, failures: 0 };
  if (record.lockedUntil <= Date.now()) {
    loginFailures.delete(key);
    return { locked: false, retryAfterSeconds: 0, failures: 0 };
  }
  return {
    locked: true,
    retryAfterSeconds: Math.ceil((record.lockedUntil - Date.now()) / 1000),
    failures: record.count,
  };
}

/** Adds an artificial delay and eventually locks repeated bad logins. */
export async function recordLoginFailure(key: string): Promise<void> {
  const now = Date.now();
  const record = loginFailures.get(key) ?? {
    count: 0,
    firstAt: now,
    lockedUntil: 0,
  };
  if (now - record.firstAt > 15 * 60 * 1000) {
    record.count = 0;
    record.firstAt = now;
  }
  record.count += 1;
  if (record.count >= 8) {
    record.lockedUntil = now + 15 * 60 * 1000;
  }
  loginFailures.set(key, record);
  await new Promise((resolve) => setTimeout(resolve, Math.min(400 * record.count, 4000)));
}

export function clearLoginFailures(key: string): void {
  loginFailures.delete(key);
}
