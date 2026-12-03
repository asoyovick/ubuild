export const metadata = {
  title: "Privacy Policy",
};

export default function PrivacyPage() {
  return (
    <section className="bg-[var(--bg)] py-16 sm:py-20">
      <div className="mx-auto max-w-none px-4 sm:px-6">
        <div className="max-w-none">
          <h1 className="font-heading text-4xl font-extrabold leading-[1.05] tracking-[-0.02em] text-[var(--text)] sm:text-5xl">
            Privacy policy
          </h1>
        </div>
        <div className="mt-10 space-y-6 text-base leading-relaxed text-[var(--muted)]">
          <p>
            UBuild collects only the information needed to
            run your project: your name, email, the project
            details you provide, and the updates you and
            your coordinators add to your workspace.
          </p>
          <h2 className="text-lg font-semibold text-[var(--text)]">
            What we store
          </h2>
          <p>
            Account details, project plans, budgets,
            milestones, reports, photographs, and approval
            records. In this deployment, submissions are
            stored locally on the server and are never
            sold or shared with third parties.
          </p>
          <h2 className="text-lg font-semibold text-[var(--text)]">
            Your rights
          </h2>
          <p>
            You can request a copy of your data, ask for
            corrections, or request deletion at any time
            through the contact form.
          </p>
          <p className="text-[var(--muted)]">
            This is a template policy. Replace it with your
            full legal text before launch.
          </p>
        </div>
      </div>
    </section>
  );
}
