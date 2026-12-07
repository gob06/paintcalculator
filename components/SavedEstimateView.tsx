import { describeCans } from "@/lib/calc";
import { DISCLAIMER } from "@/lib/defaults";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import type { SavedEstimate } from "@/lib/types";
import DuplicateButton from "./DuplicateButton";
import PrintButton from "./PrintButton";

export default function SavedEstimateView({ estimate }: { estimate: SavedEstimate }) {
  const { results, configSnapshot } = estimate;

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Saved estimate</h1>
        <div className="flex flex-wrap gap-2">
          <PrintButton />
          <DuplicateButton estimate={estimate} />
        </div>
      </div>

      <article className="card print-full p-4 sm:p-6">
        <header className="border-b-2 border-brand-600 pb-4">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">
            Paint Estimator
          </p>
          <h2 className="mt-1 break-words text-xl font-extrabold sm:text-2xl">
            {estimate.name}
          </h2>
          <p className="mt-1 text-sm text-slate-500">Created {formatDate(estimate.createdAt)}</p>
        </header>

        <section className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase text-slate-500">Client</p>
            <p className="break-words">{estimate.client || "—"}</p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase text-slate-500">Contact</p>
            <p className="break-words">{estimate.contact || "—"}</p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase text-slate-500">Project address</p>
            <p className="break-words">{estimate.address || "—"}</p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase text-slate-500">Prepared by</p>
            <p className="break-words">{estimate.preparedBy || "—"}</p>
          </div>
        </section>

        {estimate.notes ? (
          <section className="mt-4 rounded-lg bg-slate-50 p-3 text-sm">
            <p className="text-xs font-bold uppercase text-slate-500">Notes</p>
            <p className="mt-1 whitespace-pre-wrap break-words">{estimate.notes}</p>
          </section>
        ) : null}

        <section className="mt-6">
          <h3 className="text-sm font-extrabold uppercase tracking-wide text-slate-700">
            Surfaces and layers
          </h3>
          <div className="mt-2 space-y-2">
            {results.surfaces.map((surface) => (
              <div key={surface.surfaceId} className="print-card rounded-lg border border-slate-200 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold">{surface.name || "Untitled surface"}</p>
                  <p className="text-sm font-semibold text-brand-700">
                    Net {formatNumber(surface.netArea)} sqm
                  </p>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Gross {formatNumber(surface.grossArea)} sqm · Openings{" "}
                  {formatNumber(surface.openingsArea)} sqm
                </p>
                <ul className="mt-2 divide-y divide-slate-100 text-sm">
                  {surface.layers.map((layer) => (
                    <li key={layer.layerId} className="flex flex-wrap justify-between gap-2 py-1">
                      <span className="min-w-0 break-words">
                        {layer.paintTypeName} · {layer.coats} coat{layer.coats === 1 ? "" : "s"} ·{" "}
                        {layer.rateLitersPerSqm} L/sqm
                      </span>
                      <span className="font-semibold">{formatNumber(layer.liters)} L</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-6">
          <h3 className="text-sm font-extrabold uppercase tracking-wide text-slate-700">
            Bill of materials ({configSnapshot.wastagePercent}% wastage)
          </h3>
          <div className="mt-2 overflow-hidden rounded-lg border border-slate-200">
            <table className="print-compact w-full table-auto text-left text-xs sm:text-sm">
              <thead className="bg-slate-100 text-slate-600">
                <tr>
                  <th className="px-2 py-2 font-semibold">Paint type</th>
                  <th className="px-2 py-2 text-right font-semibold">Needed</th>
                  <th className="px-2 py-2 text-right font-semibold">To prepare</th>
                  <th className="px-2 py-2 text-right font-semibold">Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {results.materials.map((material) => (
                  <tr key={material.paintTypeId} className="align-top">
                    <td className="px-2 py-2">
                      <span className="block break-words font-semibold">{material.paintName}</span>
                      <span className="block text-xs text-slate-600">
                        {material.unsellable ? "No priced can size" : describeCans(material.cans)}
                      </span>
                      <span className="block text-xs text-slate-500">
                        Purchased {formatNumber(material.litersPurchased)} L · Leftover{" "}
                        {formatNumber(material.leftoverLiters)} L
                      </span>
                    </td>
                    <td className="px-2 py-2 text-right">{formatNumber(material.litersNeeded)} L</td>
                    <td className="px-2 py-2 text-right">
                      {formatNumber(material.litersToPrepare)} L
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

        <div className="mt-5 flex items-center justify-between gap-3 border-t-2 border-slate-800 pt-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Grand total</p>
            <p className="text-xs text-slate-500">
              {formatNumber(results.totalLitersNeeded)} L needed ·{" "}
              {formatNumber(results.totalLitersToPrepare)} L to prepare
            </p>
          </div>
          <p className="text-2xl font-extrabold text-brand-700">
            {formatCurrency(results.grandTotal)}
          </p>
        </div>

        <p className="mt-5 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-500">
          {DISCLAIMER}
        </p>
      </article>
    </div>
  );
}
