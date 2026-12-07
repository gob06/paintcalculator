import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SavedEstimateView from "@/components/SavedEstimateView";
import { findEstimate } from "@/lib/estimates";

export const metadata: Metadata = {
  title: "Saved estimate",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function EstimatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) notFound();

  let estimate: Awaited<ReturnType<typeof findEstimate>> = null;
  let unavailable = false;
  try {
    estimate = await findEstimate(id);
  } catch (error) {
    console.error(error);
    unavailable = true;
  }

  if (unavailable) {
    return (
      <div className="card mx-auto max-w-xl p-6" role="alert">
        <h1 className="text-lg font-bold text-red-700">Estimate unavailable</h1>
        <p className="mt-2 text-sm text-slate-700">
          The database could not be reached. Please try again in a moment.
        </p>
      </div>
    );
  }

  if (!estimate) notFound();
  return <SavedEstimateView estimate={estimate} />;
}
