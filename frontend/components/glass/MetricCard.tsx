import type { ReactNode } from "react";

/**
 * Single metric card for the dashboard overview.
 * `accent` renders the one amber-highlighted card; every other card stays
 * translucent navy. Values are real counts passed in by the caller.
 */
export function MetricCard({
  label,
  value,
  note,
  accent = false,
}: {
  label: string;
  value: ReactNode;
  note?: ReactNode;
  accent?: boolean;
}) {
  return (
    <div
      className={`glass-panel px-5 py-4 ${accent ? "glass-panel--accent" : ""}`}
    >
      <p
        className={`text-xs font-semibold uppercase tracking-wide ${
          accent ? "text-[#041c3d]/80" : "glass-muted"
        }`}
      >
        {label}
      </p>
      <p
        className={`heading-display mt-2 text-3xl ${
          accent ? "text-[#041c3d]" : "text-[#f2f6fb]"
        }`}
      >
        {value}
      </p>
      {note && (
        <p
          className={`mt-1 text-sm ${
            accent ? "text-[#041c3d]/85" : "glass-muted"
          }`}
        >
          {note}
        </p>
      )}
    </div>
  );
}
