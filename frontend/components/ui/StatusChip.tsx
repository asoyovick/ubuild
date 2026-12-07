type StatusKind = "workspace" | "live" | "invitations-live" | "coordinator" | "development";

const STYLES: Record<StatusKind, string> = {
  workspace: "bg-[#062A59] text-white border border-[#062A59]",
  live: "bg-[#062A59] text-white border border-[#062A59]",
  "invitations-live": "bg-[#062A59] text-white border border-[#062A59]",
  coordinator: "bg-amber text-[#0D1B2E] border border-amber",
  development: "bg-transparent text-[var(--muted)] border border-dashed border-[var(--border)]",
};

const LABELS: Record<StatusKind, string> = {
  workspace: "Workspace today",
  live: "Live today",
  "invitations-live": "Invitations live today",
  coordinator: "Coordinator",
  development: "Workspace: in development",
};

export function StatusChip({ kind }: { kind: StatusKind }) {
  return (
    <span className={`inline-flex items-center rounded-[2px] px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${STYLES[kind]}`}>
      {LABELS[kind]}
    </span>
  );
}
