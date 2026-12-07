"use client";

import { useEffect, useMemo, useState } from "react";
import { describeCans, optimizeCans, round } from "@/lib/calc";
import { DEFAULT_SETTINGS, defaultPaintTypes } from "@/lib/defaults";
import { uid } from "@/lib/draft";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import { hasUnsavedChanges, setUnsavedChanges } from "@/lib/unsaved";
import type { ConfigSnapshot, PaintType } from "@/lib/types";
import { NumberField } from "@/components/ui/Fields";

type DraftConfig = {
  wastagePercent: number;
  canSizes: number[];
  paintTypes: PaintType[];
};

type InitialConfig = ConfigSnapshot & {
  updatedAt?: string | null;
  updatedBy?: string | null;
};

function normalize(config: DraftConfig): string {
  return JSON.stringify({
    wastagePercent: config.wastagePercent,
    canSizes: [...config.canSizes].sort((a, b) => a - b),
    paintTypes: config.paintTypes.map((paint) => ({
      id: paint.id,
      name: paint.name,
      rateLitersPerSqm: paint.rateLitersPerSqm,
      note: paint.note,
      active: paint.active,
      sortOrder: paint.sortOrder,
      prices: paint.prices,
    })),
  });
}

function fromSnapshot(snapshot: ConfigSnapshot): DraftConfig {
  return {
    wastagePercent: snapshot.wastagePercent,
    canSizes: [...snapshot.canSizes],
    paintTypes: snapshot.paintTypes.map((paint) => ({ ...paint, prices: { ...paint.prices } })),
  };
}

export default function SettingsForm({ initial }: { initial: InitialConfig }) {
  const [draft, setDraft] = useState<DraftConfig>(() => fromSnapshot(initial));
  const [baseline, setBaseline] = useState(() => normalize(fromSnapshot(initial)));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [newSize, setNewSize] = useState("");
  const [previewArea, setPreviewArea] = useState("100");
  const [previewPaintId, setPreviewPaintId] = useState(initial.paintTypes[0]?.id ?? "");
  const [previewCoats, setPreviewCoats] = useState(1);

  const dirty = useMemo(() => normalize(draft) !== baseline, [draft, baseline]);
  const enabledPaint = draft.paintTypes.find((paint) => paint.id === previewPaintId) ?? draft.paintTypes[0];

  useEffect(() => {
    setUnsavedChanges(dirty);
    function onBeforeUnload(event: BeforeUnloadEvent) {
      if (hasUnsavedChanges()) {
        event.preventDefault();
        event.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  function patchPaint(id: string, patch: Partial<PaintType>) {
    setDraft((current) => ({
      ...current,
      paintTypes: current.paintTypes.map((paint) =>
        paint.id === id ? { ...paint, ...patch } : paint,
      ),
    }));
  }

  function movePaint(index: number, direction: -1 | 1) {
    setDraft((current) => {
      const paints = [...current.paintTypes];
      const target = index + direction;
      if (target < 0 || target >= paints.length) return current;
      [paints[index], paints[target]] = [paints[target], paints[index]];
      return { ...current, paintTypes: paints };
    });
  }

  function removeSize(size: number) {
    if (
      !window.confirm(
        `Remove the ${size} L can size? Its prices will also be removed.`,
      )
    ) return;
    setDraft((current) => ({
      ...current,
      canSizes: current.canSizes.filter((value) => value !== size),
      paintTypes: current.paintTypes.map((paint) => {
        const prices = { ...paint.prices };
        delete prices[String(size)];
        return { ...paint, prices };
      }),
    }));
  }

  function addSize() {
    const size = Number(newSize);
    if (!Number.isFinite(size) || size <= 0 || size > 1000) {
      setError("Can size must be between 0 and 1000 L.");
      return;
    }
    if (draft.canSizes.includes(size)) {
      setError("That can size already exists.");
      return;
    }
    if (draft.canSizes.length >= 20) {
      setError("A maximum of 20 can sizes is allowed.");
      return;
    }
    setError("");
    setDraft((current) => ({
      ...current,
      canSizes: [...current.canSizes, size].sort((a, b) => a - b),
    }));
    setNewSize("");
  }

  function validate(): string | null {
    if (draft.canSizes.length === 0) return "Add at least one can size.";
    if (draft.paintTypes.length === 0) return "Add at least one paint type.";
    if (draft.wastagePercent < 0 || draft.wastagePercent > 50) return "Wastage must be 0–50%.";
    for (const paint of draft.paintTypes) {
      if (!paint.name.trim()) return "Every paint type needs a name.";
      if (!(paint.rateLitersPerSqm > 0)) return `Rate for ${paint.name} must be greater than 0.`;
    }
    return null;
  }

  async function save() {
    const validation = validate();
    if (validation) {
      setError(validation);
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          wastagePercent: draft.wastagePercent,
          canSizes: draft.canSizes,
          paintTypes: draft.paintTypes.map((paint, index) => ({
            ...paint,
            sortOrder: index,
          })),
        }),
      });
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
        snapshot?: ConfigSnapshot;
      };
      if (!response.ok || !body.snapshot) {
        throw new Error(body.error || "Could not save settings.");
      }
      const next = fromSnapshot(body.snapshot);
      setDraft(next);
      setBaseline(normalize(next));
      setUnsavedChanges(false);
      setNotice("Settings saved. The calculator now uses these values.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save settings.");
    } finally {
      setSaving(false);
    }
  }

  async function reset() {
    if (!window.confirm("Restore the default paint types, rates, can sizes and placeholder prices?")) {
      return;
    }
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/admin/settings/reset", { method: "POST" });
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
        snapshot?: ConfigSnapshot;
      };
      if (!response.ok || !body.snapshot) throw new Error(body.error || "Reset failed.");
      const next = fromSnapshot(body.snapshot);
      setDraft(next);
      setBaseline(normalize(next));
      setUnsavedChanges(false);
      setNotice("Defaults restored.");
    } catch (resetError) {
      setError(resetError instanceof Error ? resetError.message : "Reset failed.");
    } finally {
      setSaving(false);
    }
  }

  const previewLiters = enabledPaint
    ? round(Number(previewArea || 0) * previewCoats * enabledPaint.rateLitersPerSqm)
    : 0;
  const previewPrepared = round(previewLiters * (1 + draft.wastagePercent / 100));
  const previewSolution = enabledPaint
    ? optimizeCans(previewPrepared, draft.canSizes, enabledPaint.prices)
    : null;

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h2 className="text-lg font-bold">Formula settings</h2>
          <p className="text-xs text-slate-500">
            Last updated {initial.updatedAt ? formatDate(initial.updatedAt) : "—"} by{" "}
            {initial.updatedBy || "system"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-secondary" onClick={reset} disabled={saving}>
            Reset to defaults
          </button>
          <button type="button" className="btn-primary" onClick={save} disabled={saving || !dirty}>
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>

      {dirty ? (
        <p role="status" className="rounded-lg bg-amber-50 p-3 text-sm font-semibold text-amber-900">
          You have unsaved changes. Save them before leaving this page.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
      ) : null}
      {notice ? (
        <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">{notice}</p>
      ) : null}

      <section className="card space-y-3 p-4">
        <h3 className="text-base font-bold">Global settings</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <NumberField
            id="wastage"
            label="Wastage %"
            value={draft.wastagePercent}
            onChange={(wastagePercent) =>
              setDraft((current) => ({ ...current, wastagePercent }))
            }
            max={50}
            suffix="%"
          />
        </div>

        <div className="border-t border-slate-100 pt-3">
          <h4 className="text-sm font-bold">Can sizes (litres)</h4>
          <ul className="mt-2 flex flex-wrap gap-2">
            {draft.canSizes.map((size) => (
              <li key={size} className="flex items-center gap-2 rounded-lg bg-slate-100 px-2 py-1">
                <span className="text-sm font-semibold">{size} L</span>
                <button
                  type="button"
                  className="btn-danger min-h-11 px-2 text-sm"
                  onClick={() => removeSize(size)}
                  aria-label={`Remove ${size} L can size`}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <div className="min-w-0 flex-1">
              <label className="field-label" htmlFor="new-can-size">Add can size</label>
              <input
                id="new-can-size"
                className="field-input"
                inputMode="decimal"
                value={newSize}
                onChange={(event) => setNewSize(event.target.value)}
                placeholder="e.g. 18.9"
              />
            </div>
            <button type="button" className="btn-secondary" onClick={addSize}>Add size</button>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold">Paint types</h3>
          <button
            type="button"
            className="btn-secondary"
            onClick={() =>
              setDraft((current) => ({
                ...current,
                paintTypes: [
                  ...current.paintTypes,
                  {
                    id: uid(),
                    name: "New paint type",
                    rateLitersPerSqm: 0.1,
                    note: "",
                    active: true,
                    sortOrder: current.paintTypes.length,
                    prices: {},
                  },
                ],
              }))
            }
          >
            + Add paint type
          </button>
        </div>

        {draft.paintTypes.map((paint, index) => (
          <div key={paint.id} className="card print-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-slate-700">Paint type {index + 1}</h4>
              <div className="flex flex-wrap gap-1">
                <button type="button" className="btn-secondary min-h-11 px-2 text-xs" onClick={() => movePaint(index, -1)} disabled={index === 0} aria-label="Move up">↑</button>
                <button type="button" className="btn-secondary min-h-11 px-2 text-xs" onClick={() => movePaint(index, 1)} disabled={index === draft.paintTypes.length - 1} aria-label="Move down">↓</button>
                <label className="flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 px-2 text-xs font-semibold">
                  <input type="checkbox" className="h-5 w-5" checked={paint.active} onChange={(event) => patchPaint(paint.id, { active: event.target.checked })} />
                  Enabled
                </label>
                <button
                  type="button"
                  className="btn-danger min-h-11 px-2 text-sm"
                  onClick={() => {
                    if (!window.confirm(`Delete ${paint.name}?`)) return;
                    setDraft((current) => ({
                      ...current,
                      paintTypes: current.paintTypes.filter((item) => item.id !== paint.id),
                    }));
                  }}
                >
                  Delete
                </button>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="min-w-0 sm:col-span-2">
                <label className="field-label" htmlFor={`name-${paint.id}`}>Name</label>
                <input
                  id={`name-${paint.id}`}
                  className="field-input"
                  value={paint.name}
                  maxLength={120}
                  onChange={(event) => patchPaint(paint.id, { name: event.target.value })}
                />
              </div>
              <NumberField
                id={`rate-${paint.id}`}
                label="Rate (L/sqm)"
                value={paint.rateLitersPerSqm}
                onChange={(rateLitersPerSqm) => patchPaint(paint.id, { rateLitersPerSqm })}
              />
            </div>
            <div className="mt-3">
              <label className="field-label" htmlFor={`note-${paint.id}`}>Short note</label>
              <input
                id={`note-${paint.id}`}
                className="field-input"
                value={paint.note}
                maxLength={1000}
                onChange={(event) => patchPaint(paint.id, { note: event.target.value })}
              />
            </div>

            <div className="mt-3 border-t border-slate-100 pt-3">
              <h5 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Price per can size (PHP) — leave blank if not sold
              </h5>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {draft.canSizes.map((size) => (
                  <div key={size} className="min-w-0">
                    <label className="field-label" htmlFor={`price-${paint.id}-${size}`}>
                      {size} L (₱)
                    </label>
                    <input
                      id={`price-${paint.id}-${size}`}
                      type="number"
                      inputMode="decimal"
                      min={0}
                      className="field-input"
                      value={paint.prices[String(size)] ?? ""}
                      onChange={(event) => {
                        const prices = { ...paint.prices };
                        const raw = event.target.value;
                        if (raw === "") delete prices[String(size)];
                        else prices[String(size)] = Math.max(0, Number(raw));
                        patchPaint(paint.id, { prices });
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </section>

      <section className="card p-4" aria-label="Test calculation">
        <h3 className="text-base font-bold">Test calculation (unsaved values)</h3>
        <p className="mt-1 text-xs text-slate-500">
          Verify a rate, wastage and can price before saving.
        </p>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <NumberField id="preview-area" label="Sample area" value={Number(previewArea) || 0} onChange={(value) => setPreviewArea(String(value))} suffix="sqm" />
          <div className="min-w-0">
            <label className="field-label" htmlFor="preview-paint">Paint type</label>
            <select
              id="preview-paint"
              className="field-input"
              value={enabledPaint?.id ?? ""}
              onChange={(event) => setPreviewPaintId(event.target.value)}
            >
              {draft.paintTypes.map((paint) => (
                <option key={paint.id} value={paint.id}>{paint.name}</option>
              ))}
            </select>
          </div>
          <NumberField id="preview-coats" label="Coats" value={previewCoats} onChange={setPreviewCoats} min={1} max={10} />
        </div>
        <div className="mt-3 rounded-lg bg-slate-50 p-3 text-sm">
          <p>Litres needed: <strong>{formatNumber(previewLiters)} L</strong></p>
          <p>With {draft.wastagePercent}% wastage: <strong>{formatNumber(previewPrepared)} L</strong></p>
          <p>Cans: <strong>{previewSolution ? describeCans(previewSolution.cans) : "—"}</strong></p>
          <p>Purchased: <strong>{previewSolution ? formatNumber(previewSolution.litersPurchased) : 0} L</strong></p>
          <p>Cost: <strong>{previewSolution ? formatCurrency(previewSolution.cost) : formatCurrency(0)}</strong></p>
          {previewSolution?.unsellable ? (
            <p className="mt-1 text-xs font-semibold text-red-600">No priced can size for this paint type.</p>
          ) : null}
        </div>
      </section>

      <button type="button" className="btn-primary w-full" onClick={save} disabled={saving || !dirty}>
        {saving ? "Saving…" : "Save changes"}
      </button>

      <p className="text-center text-xs text-slate-400">
        Defaults: wastage {DEFAULT_SETTINGS.wastagePercent}%, can sizes{" "}
        {DEFAULT_SETTINGS.canSizes.join(" L and ")} L, {defaultPaintTypes().length} paint types.
      </p>
    </div>
  );
}
