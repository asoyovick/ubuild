const TEAM = [
  { name: "Amina Odhiambo", role: "Owner", status: "Active" },
  { name: "David Kariuki", role: "Project manager", status: "Active" },
  { name: "Grace Njeri", role: "Quantity surveyor", status: "Active" },
  { name: "BuildRight Contractors", role: "Contractor", status: "Invite pending" },
];

const ACTIVITY = [
  "Invitation sent to BuildRight Contractors",
  "Grace Njeri added as quantity surveyor",
  "Project location updated to Nairobi",
];

export function WorkspacePreview() {
  return (
    <section className="bg-[var(--bg)] py-16 sm:py-20">
      <div className="mx-auto grid max-w-none gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:px-8">
        <div>
          <h2 className="font-heading text-4xl font-extrabold leading-[1.05] tracking-[-0.02em] text-[var(--text)] sm:text-5xl">
            Know who can see what, and what changed.
          </h2>
          <p className="mt-4 max-w-none text-base leading-relaxed text-[var(--muted)] sm:text-lg">
            Keep project access, team roles, and recorded activity in one shared workspace.
          </p>
        </div>

        <div>
          <p className="mb-2 text-base font-semibold text-[var(--muted)]">Sample project</p>
          <div className="border border-[var(--border)] bg-[var(--surface)] shadow-[8px_8px_0_var(--surface-soft)]">
            <div className="border-b border-[var(--border)] p-5 sm:p-6">
              <p className="font-heading text-2xl font-bold leading-[1.1] text-[var(--text)]">Kilimani apartments</p>
              <p className="mt-1 text-base text-[var(--muted)]">12 units · New build · Nairobi</p>
            </div>
            <div className="grid gap-0 sm:grid-cols-2">
              <div className="border-b border-[var(--border)] p-5 sm:border-b-0 sm:border-r sm:p-6">
                <h3 className="text-base font-semibold text-[var(--text)]">Team</h3>
                <ul className="mt-4 space-y-3">
                  {TEAM.map((member) => (
                    <li key={member.name} className="flex items-start justify-between gap-3 text-base">
                      <div>
                        <p className="font-medium text-[var(--text)]">{member.name}</p>
                        <p className="text-[var(--muted)]">{member.role}</p>
                      </div>
                      <span className={`shrink-0 rounded-[3px] px-2 py-0.5 text-sm font-medium ${member.status === "Invite pending" ? "border border-dashed border-[var(--border)] text-[var(--muted)]" : "bg-[#062A59] text-white"}`}>
                        {member.status}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="p-5 sm:p-6">
                <h3 className="text-base font-semibold text-[var(--text)]">Activity</h3>
                <ul className="mt-4 space-y-3">
                  {ACTIVITY.map((item) => (
                    <li key={item} className="flex gap-3 text-base text-[var(--muted)]">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
