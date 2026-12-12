import Link from "next/link";

export default function ForbiddenPage() {
  return <main className="mx-auto max-w-2xl px-6 py-24"><h1 className="text-3xl font-bold">Access denied</h1><p className="mt-3 text-[var(--muted)]">You do not have permission to access this resource.</p><Link className="mt-6 inline-block font-semibold text-[#f5b700]" href="/">Return home</Link></main>;
}
