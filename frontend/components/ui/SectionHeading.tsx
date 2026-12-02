interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  dark?: boolean;
}

export function SectionHeading({
  title,
  description,
  align = "left",
  dark = false,
}: SectionHeadingProps) {
  return (
    <div
      className={`max-w-3xl ${
        align === "center" ? "mx-auto text-center" : "text-left"
      }`}
    >
      <h2
        className={`font-heading text-4xl font-extrabold leading-[1.05] tracking-[-0.02em] sm:text-5xl ${
          dark ? "text-white" : "text-[var(--text)]"
        }`}
      >
        {title}
      </h2>
      {description && (
        <p
          className={`mt-4 max-w-[56ch] text-base leading-relaxed sm:text-lg ${
            align === "center" ? "mx-auto" : ""
          } ${dark ? "text-white/75" : "text-[var(--muted)]"}`}
        >
          {description}
        </p>
      )}
    </div>
  );
}
