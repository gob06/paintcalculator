"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { EMPTY_META, saveDraft, uid, type Draft } from "@/lib/draft";
import type { SavedEstimate } from "@/lib/types";

export default function DuplicateButton({ estimate }: { estimate: SavedEstimate }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function duplicate() {
    setLoading(true);
    setError("");
    try {
      const draft: Draft = {
        surfaces: estimate.input.surfaces.map((surface) => ({
          ...structuredClone(surface),
          id: uid(),
          openings: surface.openings.map((opening) => ({ ...opening, id: uid() })),
          layers: surface.layers.map((layer) => ({ ...layer, id: uid() })),
        })),
        meta: {
          ...EMPTY_META,
          name: `${estimate.name} (copy)`,
          client: estimate.client,
          address: estimate.address,
          preparedBy: estimate.preparedBy,
          contact: estimate.contact,
          notes: estimate.notes,
        },
        share: null,
      };
      saveDraft(draft);
      router.push("/");
    } catch {
      setError("Could not duplicate this estimate. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div>
      <button type="button" className="btn-primary" onClick={duplicate} disabled={loading}>
        {loading ? "Loading…" : "Duplicate to new estimate"}
      </button>
      {error ? <p className="mt-1 text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
