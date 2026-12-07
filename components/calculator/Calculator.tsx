"use client";

/* eslint-disable react-hooks/set-state-in-effect -- localStorage hydration and async config loading must update state after mount */
import { useEffect, useMemo, useState } from "react";
import { calculateEstimate, coveragePerLiter } from "@/lib/calc";
import { DISCLAIMER } from "@/lib/defaults";
import { EMPTY_META, loadDraft, newSurface, saveDraft, uid } from "@/lib/draft";
import { formatCurrency } from "@/lib/format";
import type { ConfigSnapshot, EstimateMeta, Surface } from "@/lib/types";
import SaveSheet from "./SaveSheet";
import ResultsPanel from "./ResultsPanel";
import SurfaceCard from "./SurfaceCard";
import PrintButton from "@/components/PrintButton";

export default function Calculator() {
  const [config, setConfig] = useState<ConfigSnapshot | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [loadError, setLoadError] = useState("");
  const [surfaces, setSurfaces] = useState<Surface[]>([]);
  const [meta, setMeta] = useState<EstimateMeta>(EMPTY_META);
  const [share, setShare] = useState<{ id: string; url: string } | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    fetch("/api/config", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) {
          const body = (await response.json().catch(() => ({}))) as { error?: string };
          throw new Error(body.error || "Could not load pricing configuration.");
        }
        return response.json() as Promise<ConfigSnapshot>;
      })
      .then((snapshot) => {
        if (!active) return;
        setConfig(snapshot);
        setLoadState("ready");
      })
      .catch((error: unknown) => {
        if (!active) return;
        setLoadError(error instanceof Error ? error.message : "Could not load configuration.");
        setLoadState("error");
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  // Refresh formulas when the user returns from the admin tab after a save.
  useEffect(() => {
    function refresh() {
      setReloadKey((value) => value + 1);
    }
    function onVisibility() {
      if (!document.hidden) refresh();
    }
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  // localStorage is only available after hydration.
  useEffect(() => {
    const draft = loadDraft();
    if (draft) {
      setSurfaces(draft.surfaces);
      setMeta(draft.meta);
      setShare(draft.share ?? null);
    } else {
      setSurfaces([newSurface()]);
    }
    setHydrated(true);
  }, []);

  // Fill layers whose paint type is blank in a restored draft.
  useEffect(() => {
    if (!config) return;
    const firstId = config.paintTypes.find((paint) => paint.active)?.id ?? config.paintTypes[0]?.id ?? "";
    if (!firstId) return;
    setSurfaces((current) =>
      current.map((surface) => ({
        ...surface,
        layers: surface.layers.map((layer) =>
          layer.paintTypeId ? layer : { ...layer, paintTypeId: firstId },
        ),
      })),
    );
  }, [config]);

  useEffect(() => {
    if (hydrated) saveDraft({ surfaces, meta, share });
  }, [surfaces, meta, share, hydrated]);

  const activePaintTypes = useMemo(
    () => (config?.paintTypes ?? []).filter((paint) => paint.active),
    [config],
  );

  const results = useMemo(() => {
    if (!config) return null;
    return calculateEstimate(
      { surfaces },
      {
        wastagePercent: config.wastagePercent,
        canSizes: config.canSizes,
        paintTypes: config.paintTypes,
      },
    );
  }, [surfaces, config]);

  function updateSurface(updated: Surface) {
    setSurfaces((current) => current.map((item) => (item.id === updated.id ? updated : item)));
  }

  function retryConfig() {
    setLoadState("loading");
    setLoadError("");
    setReloadKey((value) => value + 1);
  }

  async function handleSave(values: EstimateMeta): Promise<{ id: string; url: string }> {
    const response = await fetch("/api/estimates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ meta: values, input: { surfaces } }),
    });
    const body = (await response.json().catch(() => ({}))) as {
      error?: string;
      id?: string;
      url?: string;
    };
    if (!response.ok || !body.id || !body.url) {
      throw new Error(body.error || "Could not save the estimate.");
    }
    return { id: body.id, url: body.url };
  }

  if (loadState === "loading") {
    return (
      <div className="space-y-3" aria-busy="true" aria-live="polite">
        <p className="text-sm font-semibold text-slate-600">Loading pricing configuration…</p>
        <div className="card h-32 animate-pulse bg-slate-100" />
        <div className="card h-48 animate-pulse bg-slate-100" />
      </div>
    );
  }

  if (loadState === "error" || !config || !results) {
    return (
      <div className="card mx-auto max-w-xl p-6" role="alert">
        <h1 className="text-lg font-bold text-red-700">Configuration unavailable</h1>
        <p className="mt-2 text-sm text-slate-700">{loadError}</p>
        <button
          type="button"
          className="btn-primary mt-4"
          onClick={retryConfig}
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="pb-24 lg:pb-0">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Paint Estimator
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Build your surfaces, add paint layers, and see litres, cans and cost update live.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 no-print">
          <button type="button" className="btn-secondary" onClick={() => setSaveOpen(true)}>
            Save / Share
          </button>
          <PrintButton />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 space-y-3">
          {activePaintTypes.length === 0 ? (
            <div role="alert" className="card p-4 text-sm text-red-700">
              No active paint types are configured. Ask an admin to enable at least one paint type.
            </div>
          ) : null}

          {hydrated && surfaces.length === 0 ? (
            <div className="card p-8 text-center">
              <h2 className="text-lg font-bold">No surfaces yet</h2>
              <p className="mt-1 text-sm text-slate-600">
                Add a surface to start your estimate.
              </p>
            </div>
          ) : null}

          {surfaces.map((surface, index) => (
            <SurfaceCard
              key={surface.id}
              surface={surface}
              index={index}
              paintTypes={activePaintTypes}
              canDelete={surfaces.length > 1}
              onChange={updateSurface}
              onDuplicate={() => {
                const copy: Surface = {
                  ...structuredClone(surface),
                  id: uid(),
                  name: `${surface.name || "Untitled surface"} (copy)`,
                  openings: surface.openings.map((opening) => ({ ...opening, id: uid() })),
                  layers: surface.layers.map((layer) => ({ ...layer, id: uid() })),
                };
                setSurfaces((current) => {
                  const position = current.findIndex((item) => item.id === surface.id);
                  const next = [...current];
                  next.splice(position + 1, 0, copy);
                  return next;
                });
              }}
              onDelete={() =>
                setSurfaces((current) => current.filter((item) => item.id !== surface.id))
              }
            />
          ))}

          <button
            type="button"
            className="btn-secondary w-full border-dashed py-3"
            onClick={() => setSurfaces((current) => [...current, newSurface(activePaintTypes)])}
          >
            + Add surface
          </button>

          <div className="card p-4 text-xs text-slate-500 print-hidden">
            <p className="font-semibold text-slate-700">Quick guide</p>
            <ul className="mt-1 space-y-0.5">
              {activePaintTypes.map((paint) => (
                <li key={paint.id}>
                  1 L of {paint.name} covers about {coveragePerLiter(paint.rateLitersPerSqm)} sqm
                  per coat.
                </li>
              ))}
            </ul>
            <p className="mt-2 leading-relaxed">{DISCLAIMER}</p>
          </div>
        </div>

        <aside className="hidden lg:block print:block">
          <div className="sticky top-4 space-y-3 print:static">
            <ResultsPanel results={results} wastagePercent={config.wastagePercent} meta={meta} />
            <div className="flex flex-wrap gap-2 no-print">
              <button
                type="button"
                className="btn-primary flex-1"
                disabled={surfaces.length === 0}
                onClick={() => setSaveOpen(true)}
              >
                Save / Share
              </button>
              <PrintButton />
            </div>
          </div>
        </aside>
      </div>

      <div className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 p-3 shadow-[0_-2px_12px_rgba(15,23,42,0.08)] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-slate-500">Grand total</p>
            <p className="truncate text-lg font-extrabold text-brand-700">
              {formatCurrency(results.grandTotal)}
            </p>
          </div>
          <button type="button" className="btn-primary" onClick={() => setSummaryOpen(true)}>
            View breakdown
          </button>
        </div>
      </div>

      {summaryOpen ? (
        <div className="no-print fixed inset-0 z-40 bg-slate-900/50 lg:hidden" onClick={() => setSummaryOpen(false)}>
          <div
            className="absolute inset-x-0 bottom-0 max-h-[88vh] overflow-y-auto rounded-t-2xl bg-slate-50 p-3"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Estimate breakdown"
          >
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-bold">Breakdown</h2>
              <button
                type="button"
                className="btn-secondary min-h-11 px-3"
                onClick={() => setSummaryOpen(false)}
              >
                Close
              </button>
            </div>
            <ResultsPanel results={results} wastagePercent={config.wastagePercent} meta={meta} />
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                className="btn-primary flex-1"
                onClick={() => {
                  setSummaryOpen(false);
                  setSaveOpen(true);
                }}
              >
                Save / Share
              </button>
              <PrintButton />
            </div>
          </div>
        </div>
      ) : null}

      <SaveSheet
        open={saveOpen}
        meta={meta}
        onMetaChange={setMeta}
        onClose={() => setSaveOpen(false)}
        onSubmit={handleSave}
        onSaved={(id, url) => setShare({ id, url })}
      />

      {share ? (
        <p className="no-print mt-3 text-sm text-slate-600">
          Last saved: <a className="font-semibold text-brand-700 underline" href={share.url}>{share.url}</a>
        </p>
      ) : null}
    </div>
  );
}
