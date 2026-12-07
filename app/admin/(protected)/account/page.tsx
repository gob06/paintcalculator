import type { Metadata } from "next";
import AccountManager from "@/components/admin/AccountManager";

export const metadata: Metadata = { title: "Admin account" };
export const dynamic = "force-dynamic";

export default function AdminAccountPage() {
  return <AccountManager />;
}
