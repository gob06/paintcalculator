"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

function initialNextPath(): string {
  if (typeof window === "undefined") return "/admin/settings";
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/admin/") && !next.startsWith("/admin/login")
    ? next
    : "/admin/settings";
}

export default function LoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [nextPath] = useState(initialNextPath);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const body = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(body.error || "Login failed");
        return;
      }
      router.replace(nextPath);
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="card mx-auto max-w-md space-y-4 p-5">
      <div>
        <label className="field-label" htmlFor="login-username">Username</label>
        <input
          id="login-username"
          className="field-input"
          autoComplete="username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          required
        />
      </div>
      <div>
        <label className="field-label" htmlFor="login-password">Password</label>
        <input
          id="login-password"
          className="field-input"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </div>
      {error ? (
        <p role="alert" className="rounded-md bg-red-50 p-2 text-sm text-red-700">{error}</p>
      ) : null}
      <button type="submit" className="btn-primary w-full" disabled={loading}>
        {loading ? "Signing in…" : "Sign in"}
      </button>
      <p className="text-xs text-slate-500">
        Accounts are created with <code>npm run seed:admin</code> or by an existing admin. There is
        no public sign-up.
      </p>
    </form>
  );
}
