import type { Metadata } from "next";
import EstimatesManager from "@/components/admin/EstimatesManager";

export const metadata: Metadata = { title: "Saved estimates" };
export const dynamic = "force-dynamic";

export default function AdminEstimatesPage() {
  return <EstimatesManager />;
}
