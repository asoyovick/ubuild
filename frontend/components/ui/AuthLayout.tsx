import Link from "next/link";

export function AuthLayout({
  children,
  title,
  subtitle,
}: {
  children: React.ReactNode;
  eyebrow?: string;
  title: string;
  subtitle: React.ReactNode;
}) {
  return (
    <section className="bg-[var(--surface-soft)] py-16 sm:py-20">
      <div className="mx-auto w-full max-w-none px-4 sm:px-6">
        <div className="border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
          <h1 className="font-heading text-4xl font-extrabold leading-[1.05] tracking-[-0.02em] text-[var(--text)]">
            {title}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">
            {subtitle}
          </p>
          <div className="mt-8">{children}</div>
        </div>
        <p className="mt-6 text-center text-base text-[var(--muted)]">
          Building in Kenya?{" "}
          <Link
            href="/how-it-works"
            className="font-semibold text-[var(--text)] underline-offset-4 hover:underline"
          >
            See how UBuild works
          </Link>
        </p>
      </div>
    </section>
  );
}
