"use client";

export default function PrintButton({ className = "btn-secondary" }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.print()}>
      Print / Save as PDF
    </button>
  );
}
