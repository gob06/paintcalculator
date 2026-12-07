"use client";

import Link from "next/link";
import { hasUnsavedChanges, setUnsavedChanges } from "@/lib/unsaved";
import LogoutButton from "./LogoutButton";

const links = [
  { href: "/admin/settings", label: "Formula settings" },
  { href: "/admin/estimates", label: "Saved estimates" },
  { href: "/admin/account", label: "Account" },
];

export default function AdminNav() {
  function guard(event: React.MouseEvent<HTMLAnchorElement>) {
    if (
      hasUnsavedChanges() &&
      !window.confirm("You have unsaved changes. Leave this page and discard them?")
    ) {
      event.preventDefault();
      return;
    }
    setUnsavedChanges(false);
  }

  return (
    <nav aria-label="Admin" className="no-print flex flex-wrap items-center gap-1 border-b border-slate-200 bg-white px-2 py-2 sm:px-4">
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          onClick={guard}
          className="flex min-h-11 items-center rounded-md px-3 text-sm font-semibold text-slate-700 hover:bg-slate-100"
        >
          {link.label}
        </Link>
      ))}
      <div className="ml-auto">
        <LogoutButton />
      </div>
    </nav>
  );
}
