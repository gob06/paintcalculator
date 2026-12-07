import type { Metadata } from "next";
import AdminNav from "@/components/admin/AdminNav";
import { requirePageSession } from "@/lib/auth";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const username = await requirePageSession();
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-extrabold sm:text-2xl">Admin</h1>
        <p className="text-sm text-slate-500">Signed in as {username}</p>
      </div>
      <AdminNav />
      {children}
    </div>
  );
}
