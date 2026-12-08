import type { ReactNode } from "react";
import { GlassPanel } from "@/components/glass/GlassPanel";

/** Loading fallback shown while a dashboard section streams in. */
export function LoadingPanel({ label }: { label: string }) {
  return (
    <GlassPanel className="px-5 py-6" >
      <p className="text-sm text-[#9fb3cc]" role="status">
        {label}
      </p>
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
