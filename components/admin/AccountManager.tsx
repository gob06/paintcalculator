"use client";

/* eslint-disable react-hooks/set-state-in-effect -- async list loading on mount */
import { useEffect, useState } from "react";
import { formatDate } from "@/lib/format";

type AdminRecord = { username: string; createdAt: string };

export default function AccountManager() {
  const [admins, setAdmins] = useState<AdminRecord[]>([]);
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [replacementPassword, setReplacementPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadAdmins() {
    try {
      const response = await fetch("/api/admin/admins", { cache: "no-store" });
      const body = (await response.json().catch(() => ({}))) as { admins?: AdminRecord[] };
      if (response.ok) setAdmins(body.admins ?? []);
    } catch {
      // Shown as an empty list; the user can retry via a page refresh.
    }
  }

  useEffect(() => {
    void loadAdmins();
  }, []);

  async function submit(url: string, payload: object, success: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(body.error || "Request failed.");
      setNotice(success);
      await loadAdmins();
      return true;
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Request failed.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <section className="card p-4">
        <h2 className="text-lg font-bold">Admins</h2>
        <ul className="mt-3 space-y-1 text-sm">
          {admins.map((admin) => (
            <li key={admin.username} className="flex flex-wrap justify-between gap-2 rounded-lg bg-slate-50 p-2">
              <span className="font-semibold">{admin.username}</span>
              <span className="text-slate-500">Since {formatDate(admin.createdAt)}</span>
            </li>
          ))}
        </ul>
        {admins.length === 0 ? <p className="mt-2 text-sm text-slate-500">No admins found.</p> : null}

        <form
          className="mt-4 space-y-3 border-t border-slate-100 pt-4"
          onSubmit={async (event) => {
            event.preventDefault();
            const ok = await submit("/api/admin/admins", { username: newUsername, password: newPassword }, "Admin added.");
            if (ok) {
              setNewUsername("");
              setNewPassword("");
            }
          }}
        >
          <h3 className="text-sm font-bold">Add another admin</h3>
          <div>
            <label className="field-label" htmlFor="new-admin-username">Username</label>
            <input id="new-admin-username" className="field-input" value={newUsername} onChange={(event) => setNewUsername(event.target.value)} minLength={3} maxLength={64} required />
          </div>
          <div>
            <label className="field-label" htmlFor="new-admin-password">Password (8+ characters)</label>
            <input id="new-admin-password" className="field-input" type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} minLength={8} required />
          </div>
          <button type="submit" className="btn-primary" disabled={busy}>Add admin</button>
        </form>
      </section>

      <section className="card p-4">
        <h2 className="text-lg font-bold">Change my password</h2>
        <form
          className="mt-3 space-y-3"
          onSubmit={async (event) => {
            event.preventDefault();
            const ok = await submit(
              "/api/admin/password",
              { currentPassword, newPassword: replacementPassword },
              "Password changed.",
            );
            if (ok) {
              setCurrentPassword("");
              setReplacementPassword("");
            }
          }}
        >
          <div>
            <label className="field-label" htmlFor="current-password">Current password</label>
            <input id="current-password" className="field-input" type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required />
          </div>
          <div>
            <label className="field-label" htmlFor="new-password">New password (8+ characters)</label>
            <input id="new-password" className="field-input" type="password" autoComplete="new-password" value={replacementPassword} onChange={(event) => setReplacementPassword(event.target.value)} minLength={8} required />
          </div>
          <button type="submit" className="btn-primary" disabled={busy}>Change password</button>
        </form>

        {error ? <p role="alert" className="mt-3 rounded-md bg-red-50 p-2 text-sm text-red-700">{error}</p> : null}
        {notice ? <p role="status" className="mt-3 rounded-md bg-green-50 p-2 text-sm text-green-800">{notice}</p> : null}
      </section>
    </div>
  );
}
