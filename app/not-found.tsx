import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card mx-auto max-w-lg p-6 text-center">
      <p className="text-3xl font-bold text-brand-700">404</p>
      <h1 className="mt-2 text-xl font-bold">Page not found</h1>
      <p className="mt-2 text-sm text-slate-600">
        This estimate or page does not exist, or it may have been deleted.
      </p>
      <Link href="/" className="btn-primary mt-5">
        Back to calculator
      </Link>
    </div>
  );
}
