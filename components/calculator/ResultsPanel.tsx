"use client";

import { describeCans } from "@/lib/calc";
import { DISCLAIMER } from "@/lib/defaults";
import { formatCurrency, formatNumber } from "@/lib/format";
import type { EstimateMeta, EstimateResults } from "@/lib/types";

type Props = {
  results: EstimateResults;
  wastagePercent: number;
  meta?: EstimateMeta;
};

export default function ResultsPanel({ results, wastagePercent, meta }: Props) {
  const hasWork = results.surfaces.length > 0 && results.totalLitersNeeded > 0;

  return (
    <div className="card print-full p-4">
      {meta && (meta.name || meta.client) ? (
        <div className="mb-3 border-b border-slate-200 pb-3">
          <h2 className="text-lg font-bold">{meta.name || "Untitled estimate"}</h2>
          {meta.client ? <p className="text-sm text-slate-600">Client: {meta.client}</p> : null}
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-slate-800">Estimate breakdown</h2>
        <span className="rounded-full bg-brand-50 px-2 py-1 text-xs font-semibold text-brand-700">
          Live
        </span>
      </div>

      {!hasWork ? (
        <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
          Add an area to a surface to see litres, cans and cost here.
        </p>
      ) : null}

      {results.warnings.length > 0 ? (
        <ul className="mt-3 space-y-1" aria-label="Calculation warnings">
          {results.warnings.map((warning, index) => (
            <li key={index} className="rounded-md bg-amber-50 p-2 text-xs text-amber-900">
              {warning.message}
            </li>
          ))}
        </ul>
      ) : null}

      {results.surfaces.length > 0 ? (
        <section className="mt-4">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
            Net area per surface
          </h3>
          <ul className="mt-2 space-y-1">
            {results.surfaces.map((surface) => (
              <li
                key={surface.surfaceId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-slate-50 px-2 py-1.5 text-sm"
              >
                <span className="min-w-0 break-words">{surface.name || "Untitled surface"}</span>
                <span className="font-semibold">{formatNumber(surface.netArea)} sqm</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {results.materials.length > 0 ? (
        <section className="mt-4">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
            Bill of materials — {wastagePercent}% wastage
          </h3>
          <div className="mt-2 overflow-hidden rounded-lg border border-slate-200">
            <table className="print-compact w-full table-auto text-left text-xs sm:text-sm">
              <thead className="bg-slate-100 text-slate-600">
                <tr>
                  <th className="w-2/5 px-2 py-2 font-semibold">Paint type</th>
                  <th className="px-2 py-2 text-right font-semibold">Litres</th>
                  <th className="px-2 py-2 text-right font-semibold">To prepare</th>
                  <th className="px-2 py-2 text-right font-semibold">Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {results.materials.map((material) => (
                  <tr key={material.paintTypeId} className="align-top">
                    <td className="px-2 py-2">
                      <span className="block break-words font-semibold">{material.paintName}</span>
                      <span className="block text-xs text-slate-500">
                        Needed {formatNumber(material.litersNeeded)} L +{" "}
                        {formatNumber(material.wastageLiters)} L wastage
                      </span>
                      <span className="block text-xs text-slate-600">
                        {material.unsellable
                          ? "No priced can size"
                          : describeCans(material.cans)}
                      </span>
                      {!material.unsellable ? (
                        <span className="block text-xs text-slate-500">
                          Purchased {formatNumber(material.litersPurchased)} L · Leftover{" "}
                          {formatNumber(material.leftoverLiters)} L
                        </span>
                      ) : null}
                    </td>
                    <td className="px-2 py-2 text-right">{formatNumber(material.litersNeeded)}</td>
                    <td className="px-2 py-2 text-right">
                      {formatNumber(material.litersToPrepare)}
                    </td>
                    <td className="px-2 py-2 text-right font-semibold">
                      {formatCurrency(material.subtotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <div className="mt-4 flex items-center justify-between gap-3 border-t-2 border-slate-800 pt-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Grand total
          </p>
          <p className="text-xs text-slate-500">
            {formatNumber(results.totalLitersNeeded)} L needed ·{" "}
            {formatNumber(results.totalLitersToPrepare)} L to prepare
          </p>
        </div>
        <p className="text-xl font-extrabold text-brand-700 sm:text-2xl">
          {formatCurrency(results.grandTotal)}
        </p>
      </div>

      <p className="mt-4 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-500">
        {DISCLAIMER}
      </p>
    </div>
  );
}
