import type { ReactNode } from "react";
import { GlassPanel } from "@/components/glass/GlassPanel";

/** Loading fallback shown while a dashboard section streams in.
 *  Visual skeleton with an accessible status label; the pulse animation is
 *  neutralised by the global prefers-reduced-motion rule. */
export function LoadingPanel({ label }: { label: string }) {
  return (
    <GlassPanel className="px-5 py-5">
      <div aria-hidden="true">
        <div className="h-5 w-44 animate-pulse rounded bg-white/10" />
        <div className="mt-3 h-3.5 w-3/4 animate-pulse rounded bg-white/10" />
        <div className="mt-4 space-y-3">
          <div className="h-3.5 w-full animate-pulse rounded bg-white/10" />
          <div className="h-3.5 w-5/6 animate-pulse rounded bg-white/10" />
          <div className="h-3.5 w-2/3 animate-pulse rounded bg-white/10" />
        </div>
      </div>
      <span className="sr-only" role="status">
        {label}
      </span>
    </GlassPanel>
  );
}

/** Glass section wrapper with a heading and optional subtitle/action. */
export function GlassSection({
  title,
  subtitle,
  action,
  children,
  titleId,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  titleId?: string;
}) {
  return (
    <GlassPanel className="px-5 py-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={titleId} className="heading-display text-lg text-[#f2f6fb]">
            {title}
          </h2>
          {subtitle && <p className="mt-1 text-sm text-[#9fb3cc]">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </GlassPanel>
  );
}
