export const metadata = {
  title: "Terms of Service",
};

export default function TermsPage() {
  return (
    <section className="bg-[var(--bg)] py-16 sm:py-20">
      <div className="mx-auto max-w-none px-4 sm:px-6">
        <div className="max-w-none">
          <h1 className="font-heading text-4xl font-extrabold leading-[1.05] tracking-[-0.02em] text-[var(--text)] sm:text-5xl">
            Terms of service
          </h1>
        </div>
        <div className="mt-10 space-y-6 text-base leading-relaxed text-[var(--muted)]">
          <p>
            UBuild provides a coordination workspace for
            construction projects. The platform connects
            property owners with coordinators and
            professionals; it does not itself perform
            construction work.
          </p>
          <h2 className="text-lg font-semibold text-[var(--text)]">
            Using the platform
          </h2>
          <p>
            Provide accurate project information, respond to
            your coordinator&apos;s questions, and review
            approvals promptly. Records in your workspace
            are the agreed reference for decisions made
            during your project.
          </p>
          <h2 className="text-lg font-semibold text-[var(--text)]">
            Responsibility
          </h2>
          <p>
            UBuild coordinates and documents. Construction
            quality, safety, and regulatory compliance
            remain the responsibility of the hired
            professionals and contractors, and of the
            property owner.
          </p>
          <p className="text-[var(--muted)]">
            This is a template agreement. Replace it with
            your full legal text before launch.
          </p>
        </div>
      </div>
    </section>
  );
}
