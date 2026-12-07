"use client";

import { surfaceArea } from "@/lib/calc";
import { newLayer, uid } from "@/lib/draft";
import type { AreaMode, DimensionLabel, Opening, PaintType, Surface } from "@/lib/types";
import { NumberField } from "@/components/ui/Fields";

type Props = {
  surface: Surface;
  index: number;
  paintTypes: PaintType[];
  canDelete: boolean;
  onChange: (surface: Surface) => void;
  onDuplicate: () => void;
  onDelete: () => void;
};

export default function SurfaceCard({
  surface,
  index,
  paintTypes,
  canDelete,
  onChange,
  onDuplicate,
  onDelete,
}: Props) {
  const area = surfaceArea(surface);

  function updateOpening(id: string, patch: Partial<Opening>) {
    onChange({
      ...surface,
      openings: surface.openings.map((opening) =>
        opening.id === id ? { ...opening, ...patch } : opening,
      ),
    });
  }

  return (
    <section className="card print-card p-4" aria-label={`Surface ${index + 1}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold text-slate-800">Surface {index + 1}</h2>
        <div className="flex flex-wrap gap-1">
          <button type="button" className="btn-secondary min-h-11 px-3 text-sm" onClick={onDuplicate}>
            Duplicate
          </button>
          <button
            type="button"
            className="btn-danger min-h-11 px-3 text-sm disabled:opacity-40"
            onClick={onDelete}
            disabled={!canDelete}
          >
            Delete
          </button>
        </div>
      </div>

      <div className="mt-3">
        <label className="field-label" htmlFor={`surface-name-${surface.id}`}>
          Surface name
        </label>
        <input
          id={`surface-name-${surface.id}`}
          type="text"
          className="field-input"
          maxLength={120}
          placeholder="e.g. Living room walls"
          value={surface.name}
          onChange={(event) => onChange({ ...surface, name: event.target.value })}
        />
      </div>

      <div className="mt-4">
        <span className="field-label">Area entry</span>
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Area entry mode">
          {(["direct", "dimensions"] as AreaMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              aria-pressed={surface.areaMode === mode}
              onClick={() => onChange({ ...surface, areaMode: mode })}
              className={`min-h-11 rounded-lg border px-2 text-sm font-semibold ${
                surface.areaMode === mode
                  ? "border-brand-600 bg-brand-50 text-brand-700"
                  : "border-slate-300 bg-white text-slate-600"
              }`}
            >
              {mode === "direct" ? "Enter area" : "Enter dimensions"}
            </button>
          ))}
        </div>

        {surface.areaMode === "direct" ? (
          <div className="mt-3 max-w-xs">
            <NumberField
              id={`area-${surface.id}`}
              label="Area"
              value={surface.area}
              onChange={(area) => onChange({ ...surface, area })}
              suffix="sqm"
            />
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="min-w-0">
              <label className="field-label" htmlFor={`dim-label-${surface.id}`}>
                Second dimension
              </label>
              <select
                id={`dim-label-${surface.id}`}
                className="field-input"
                value={surface.dimensionLabel}
                onChange={(event) =>
                  onChange({
                    ...surface,
                    dimensionLabel: event.target.value as DimensionLabel,
                  })
                }
              >
                <option value="height">Length × Height</option>
                <option value="width">Length × Width</option>
              </select>
            </div>
            <NumberField
              id={`length-${surface.id}`}
              label="Length"
              value={surface.length}
              onChange={(length) => onChange({ ...surface, length })}
              suffix="m"
            />
            <NumberField
              id={`width-${surface.id}`}
              label={surface.dimensionLabel === "height" ? "Height" : "Width"}
              value={surface.width}
              onChange={(width) => onChange({ ...surface, width })}
              suffix="m"
            />
          </div>
        )}

        <p className="mt-2 text-xs text-slate-600">
          Gross {area.grossArea} sqm · Openings {area.openingsArea} sqm · Net{" "}
          <strong>{area.netArea} sqm</strong>
        </p>
        {area.openingsExceedGross ? (
          <p role="alert" className="mt-1 text-xs font-semibold text-red-600">
            Openings exceed the gross area. Net area was clamped to 0.
          </p>
        ) : null}
      </div>

      <div className="mt-4 border-t border-slate-100 pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-700">Openings</h3>
          <div className="flex gap-2">
            <button
              type="button"
              className="btn-secondary min-h-11 px-3 text-sm"
              onClick={() =>
                onChange({
                  ...surface,
                  openings: [
                    ...surface.openings,
                    { id: uid(), kind: "door", width: 0.9, height: 2.1, quantity: 1 },
                  ],
                })
              }
            >
              + Door
            </button>
            <button
              type="button"
              className="btn-secondary min-h-11 px-3 text-sm"
              onClick={() =>
                onChange({
                  ...surface,
                  openings: [
                    ...surface.openings,
                    { id: uid(), kind: "window", width: 0.6, height: 0.9, quantity: 1 },
                  ],
                })
              }
            >
              + Window
            </button>
          </div>
        </div>

        {surface.openings.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">No openings added.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {surface.openings.map((opening, openingIndex) => (
              <li key={opening.id} className="rounded-lg bg-slate-50 p-2">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  <div className="col-span-2 min-w-0 sm:col-span-1">
                    <label className="field-label" htmlFor={`kind-${opening.id}`}>
                      Type
                    </label>
                    <select
                      id={`kind-${opening.id}`}
                      className="field-input"
                      value={opening.kind}
                      onChange={(event) =>
                        updateOpening(opening.id, {
                          kind: event.target.value as Opening["kind"],
                        })
                      }
                    >
                      <option value="door">Door</option>
                      <option value="window">Window</option>
                    </select>
                  </div>
                  <NumberField
                    id={`open-w-${opening.id}`}
                    label="Width (m)"
                    value={opening.width}
                    onChange={(width) => updateOpening(opening.id, { width })}
                    suffix="m"
                  />
                  <NumberField
                    id={`open-h-${opening.id}`}
                    label="Height (m)"
                    value={opening.height}
                    onChange={(height) => updateOpening(opening.id, { height })}
                    suffix="m"
                  />
                  <NumberField
                    id={`open-q-${opening.id}`}
                    label="Qty"
                    value={opening.quantity}
                    onChange={(quantity) =>
                      updateOpening(opening.id, { quantity: Math.floor(quantity) })
                    }
                  />
                  <div className="flex items-end">
                    <button
                      type="button"
                      className="btn-danger w-full text-sm"
                      onClick={() =>
                        onChange({
                          ...surface,
                          openings: surface.openings.filter((item) => item.id !== opening.id),
                        })
                      }
                      aria-label={`Remove opening ${openingIndex + 1}`}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-4 border-t border-slate-100 pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-700">Paint layers</h3>
          <button
            type="button"
            className="btn-secondary min-h-11 px-3 text-sm"
            onClick={() =>
              onChange({ ...surface, layers: [...surface.layers, newLayer(paintTypes)] })
            }
          >
            + Add layer
          </button>
        </div>
        <ul className="mt-2 space-y-2">
          {surface.layers.map((layer, layerIndex) => (
            <li key={layer.id} className="rounded-lg bg-slate-50 p-2">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-end">
                <div className="min-w-0 sm:col-span-7">
                  <label className="field-label" htmlFor={`paint-${layer.id}`}>
                    Paint type — layer {layerIndex + 1}
                  </label>
                  <select
                    id={`paint-${layer.id}`}
                    className="field-input"
                    value={layer.paintTypeId}
                    onChange={(event) =>
                      onChange({
                        ...surface,
                        layers: surface.layers.map((item) =>
                          item.id === layer.id
                            ? { ...item, paintTypeId: event.target.value }
                            : item,
                        ),
                      })
                    }
                  >
                    {layer.paintTypeId &&
                    !paintTypes.some((paint) => paint.id === layer.paintTypeId) ? (
                      <option value={layer.paintTypeId}>Unavailable paint type</option>
                    ) : null}
                    {paintTypes.map((paint) => (
                      <option key={paint.id} value={paint.id}>
                        {paint.name} — {paint.rateLitersPerSqm} L/sqm
                      </option>
                    ))}
                  </select>
                </div>
                <div className="min-w-0 sm:col-span-3">
                  <span className="field-label">Coats</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      className="btn-secondary h-11 w-11 px-0 text-lg"
                      aria-label={`Decrease coats on layer ${layerIndex + 1}`}
                      disabled={layer.coats <= 1}
                      onClick={() =>
                        onChange({
                          ...surface,
                          layers: surface.layers.map((item) =>
                            item.id === layer.id
                              ? { ...item, coats: Math.max(1, item.coats - 1) }
                              : item,
                          ),
                        })
                      }
                    >
                      −
                    </button>
                    <output className="flex h-11 min-w-10 items-center justify-center rounded-lg bg-white text-center font-semibold">
                      {layer.coats}
                    </output>
                    <button
                      type="button"
                      className="btn-secondary h-11 w-11 px-0 text-lg"
                      aria-label={`Increase coats on layer ${layerIndex + 1}`}
                      disabled={layer.coats >= 10}
                      onClick={() =>
                        onChange({
                          ...surface,
                          layers: surface.layers.map((item) =>
                            item.id === layer.id
                              ? { ...item, coats: Math.min(10, item.coats + 1) }
                              : item,
                          ),
                        })
                      }
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="flex items-end sm:col-span-2">
                  <button
                    type="button"
                    className="btn-danger w-full text-sm"
                    disabled={surface.layers.length <= 1}
                    onClick={() =>
                      onChange({
                        ...surface,
                        layers: surface.layers.filter((item) => item.id !== layer.id),
                      })
                    }
                    aria-label={`Remove layer ${layerIndex + 1}`}
                  >
                    Remove
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
