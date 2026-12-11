export default function Loading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      <div className="h-9 w-64 animate-pulse rounded bg-[rgba(190,214,245,0.12)]" />
      <div className="h-5 w-full max-w-2xl animate-pulse rounded bg-[rgba(190,214,245,0.10)]" />
      <div className="h-80 animate-pulse rounded-lg border border-[rgba(190,214,245,0.14)] bg-[rgba(4,28,61,0.35)]" />
      <span className="sr-only">Loading verification status…</span>
    </div>
  );
}
