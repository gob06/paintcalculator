"use client";

/* eslint-disable react-hooks/set-state-in-effect -- async estimate loading on mount and on refresh */
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { formatCurrency, formatDate } from "@/lib/format";
import type { SavedEstimate } from "@/lib/types";

const PAGE_SIZE = 10;

export default function EstimatesManager() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<SavedEstimate[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ q: search, page: String(page) });
      const response = await fetch(`/api/admin/estimates?${params.toString()}`, {
        cache: "no-store",
      });
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
        items?: SavedEstimate[];
        total?: number;
      };
      if (!response.ok) throw new Error(body.error || "Could not load estimates.");
      setItems(body.items ?? []);
      setTotal(body.total ?? 0);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load estimates.");
    } finally {
      setLoading(false);
    }
  }, [search, page]);

  useEffect(() => {
    void load();
  }, [load, reload]);

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  async function remove(estimate: SavedEstimate) {
    if (!window.confirm(`Delete “${estimate.name}”? This cannot be undone.`)) return;
    try {
      const response = await fetch(`/api/admin/estimates/${estimate.id}`, { method: "DELETE" });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || "Could not delete the estimate.");
      }
      setReload((value) => value + 1);
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Could not delete.");
    }
  }

  return (
    <div className="space-y-3">
      <div className="card flex flex-wrap items-end gap-2 p-4">
        <div className="min-w-0 flex-1">
          <label className="field-label" htmlFor="estimate-search">Search by name or client</label>
          <input
            id="estimate-search"
            className="field-input"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="e.g. Casa Luna"
          />
        </div>
        <button type="button" className="btn-secondary" onClick={() => setReload((value) => value + 1)}>
          Refresh
        </button>
      </div>

      {error ? (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
      ) : null}

      {loading ? (
        <div className="card h-32 animate-pulse bg-slate-100" aria-busy="true" />
      ) : items.length === 0 ? (
        <div className="card p-8 text-center text-sm text-slate-600">
          {search ? "No estimates match your search." : "No saved estimates yet."}
        </div>
      ) : (
        <ul className="space-y-2">
          {items.map((estimate) => (
            <li key={estimate.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="break-words font-bold">{estimate.name}</p>
                <p className="text-xs text-slate-500">
                  {estimate.client || "No client"} · {formatDate(estimate.createdAt)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-brand-700">
                  {formatCurrency(estimate.results.grandTotal)}
                </span>
                <Link className="btn-secondary px-3 text-sm" href={`/estimate/${estimate.id}`} target="_blank">
                  Open
                </Link>
                <button type="button" className="btn-danger px-3 text-sm" onClick={() => remove(estimate)}>
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="text-slate-500">
          {total} estimate{total === 1 ? "" : "s"} · page {page} of {pageCount}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            className="btn-secondary px-3 text-sm"
            disabled={page <= 1}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
          >
            Previous
          </button>
          <button
            type="button"
            className="btn-secondary px-3 text-sm"
            disabled={page >= pageCount}
            onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
