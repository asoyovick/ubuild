const FEATURES = [
  {
    title: "A workspace per project",
    description: "Keep project details, team members, and records attached to the right build.",
  },
  {
    title: "Access by role",
    description: "Control what each project member can see and manage in the workspace.",
  },
  {
    title: "Invitations and activity",
    description: "Invite people with defined roles and review a history of recorded changes.",
  },
];

export function WorkspaceTodayBand() {
  return (
    <section className="bg-[#062A59] py-16 sm:py-20" aria-labelledby="workspace-today-heading">
      <div className="mx-auto max-w-none px-4 sm:px-6 lg:px-8">
        <h2 id="workspace-today-heading" className="font-heading text-3xl font-extrabold leading-[1.05] tracking-[-0.02em] text-white sm:text-4xl">
          What the workspace does today
        </h2>
        <div className="mt-8 grid border border-white/15 sm:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <div
              key={feature.title}
              className={`p-6 ${index < FEATURES.length - 1 ? "border-b border-white/15 sm:border-b-0 sm:border-r" : ""}`}
            >
              <h3 className="font-heading text-xl font-bold leading-[1.1] text-white">{feature.title}</h3>
              <p className="mt-3 text-base leading-relaxed text-white/75">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
