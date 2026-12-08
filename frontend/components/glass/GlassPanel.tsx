import type { ReactNode } from "react";

/**
 * Frosted glass surface used across the authenticated owner dashboard.
 * Text placed directly inside must use the glass-ink / glass-muted helpers
 * so every pairing keeps WCAG AA contrast on the translucent navy fill.
 */
export function GlassPanel({
  children,
  className = "",
  accent = false,
  labelledBy,
}: {
  children: ReactNode;
  className?: string;
  accent?: boolean;
  labelledBy?: string;
}) {
  return (
    <section
      aria-labelledby={labelledBy}
      className={`glass-panel ${accent ? "glass-panel--accent" : ""} ${className}`}
    >
      {children}
    </section>
  );
}
