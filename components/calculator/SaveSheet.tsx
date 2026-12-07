"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { TextField } from "@/components/ui/Fields";
import { LIMITS } from "@/lib/validators";
import type { EstimateMeta } from "@/lib/types";

type Props = {
  open: boolean;
  meta: EstimateMeta;
  onMetaChange: (meta: EstimateMeta) => void;
  onClose: () => void;
  onSubmit: (meta: EstimateMeta) => Promise<{ id: string; url: string }>;
  onSaved: (id: string, url: string) => void;
};

export default function SaveSheet({
  open,
  meta,
  onMetaChange,
  onClose,
  onSubmit,
  onSaved,
}: Props) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [share, setShare] = useState<{ id: string; url: string } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  function set(field: keyof EstimateMeta, value: string) {
    onMetaChange({ ...meta, [field]: value });
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (!meta.name.trim()) {
      setError("Estimate name is required.");
      return;
    }
    setSubmitting(true);
    try {
      const result = await onSubmit(meta);
      setShare(result);
      onSaved(result.id, result.url);
    } catch (submissionError) {
      setError(
        submissionError instanceof Error
          ? submissionError.message
          : "Could not save the estimate. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function copyLink() {
    if (!share) return;
    const absolute = `${window.location.origin}${share.url}`;
    try {
      await navigator.clipboard.writeText(absolute);
      setCopied(true);
    } catch {
      window.prompt("Copy this link:", absolute);
    }
  }

  return (
    <div className="no-print fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Save estimate"
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">
            {share ? "Estimate saved" : "Save estimate"}
          </h2>
          <button type="button" className="btn-secondary min-h-11 px-3" onClick={onClose}>
            Close
          </button>
        </div>

        {share ? (
          <div className="mt-4">
            <p className="text-sm text-slate-600">
              Share this link. It is a frozen snapshot and will not change if prices change later.
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                readOnly
                aria-label="Share link"
                className="field-input min-w-0 flex-1 text-sm"
                value={`${typeof window === "undefined" ? "" : window.location.origin}${share.url}`}
              />
              <button type="button" className="btn-primary" onClick={copyLink}>
                {copied ? "Copied!" : "Copy link"}
              </button>
            </div>
            <Link href={share.url} className="btn-secondary mt-3">
              Open saved estimate
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <TextField
              id="meta-name"
              label="Estimate name"
              required
              value={meta.name}
              onChange={(value) => set("name", value)}
              maxLength={LIMITS.maxNameLength}
              placeholder="e.g. Repaint — Casa Luna"
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <TextField
                id="meta-client"
                label="Client name"
                value={meta.client}
                onChange={(value) => set("client", value)}
                maxLength={LIMITS.maxShortLength}
              />
              <TextField
                id="meta-contact"
                label="Contact number"
                value={meta.contact}
                onChange={(value) => set("contact", value)}
                maxLength={LIMITS.maxShortLength}
              />
            </div>
            <TextField
              id="meta-address"
              label="Project address"
              value={meta.address}
              onChange={(value) => set("address", value)}
              maxLength={LIMITS.maxShortLength}
            />
            <TextField
              id="meta-prepared"
              label="Prepared by"
              value={meta.preparedBy}
              onChange={(value) => set("preparedBy", value)}
              maxLength={LIMITS.maxShortLength}
            />
            <div className="min-w-0">
              <label className="field-label" htmlFor="meta-notes">
                Notes (optional)
              </label>
              <textarea
                id="meta-notes"
                className="field-input min-h-24"
                maxLength={LIMITS.maxNotesLength}
                value={meta.notes}
                onChange={(event) => set("notes", event.target.value)}
              />
              <p className="mt-1 text-xs text-slate-500">
                {meta.notes.length}/{LIMITS.maxNotesLength} characters
              </p>
            </div>

            {error ? (
              <p role="alert" className="rounded-md bg-red-50 p-2 text-sm text-red-700">
                {error}
              </p>
            ) : null}

            <div className="flex flex-wrap gap-2 pt-1">
              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? "Saving…" : "Save and create share link"}
              </button>
              <button type="button" className="btn-secondary" onClick={onClose} disabled={submitting}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
