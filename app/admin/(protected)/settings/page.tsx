import type { Metadata } from "next";
import SettingsForm from "@/components/admin/SettingsForm";
import { getConfigSnapshot, getSettingsInfo } from "@/lib/config";

export const metadata: Metadata = { title: "Formula settings" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  let data: Awaited<ReturnType<typeof loadSettings>> | null = null;
  try {
    data = await loadSettings();
  } catch (error) {
    console.error(error);
  }

  if (!data) {
    return (
      <div className="card mx-auto max-w-xl p-6" role="alert">
        <h2 className="text-lg font-bold text-red-700">Settings unavailable</h2>
        <p className="mt-2 text-sm text-slate-700">
          The database could not be reached. Check the connection and reload this page.
        </p>
      </div>
    );
  }

  return <SettingsForm initial={data} />;
}

async function loadSettings() {
  const [snapshot, info] = await Promise.all([
    getConfigSnapshot(),
    getSettingsInfo(),
  ]);
  return {
    ...snapshot,
    updatedAt: info.updatedAt,
    updatedBy: info.updatedBy,
  };
}
