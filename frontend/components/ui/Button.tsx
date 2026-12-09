import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "navy" | "outline" | "ghost";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  href?: string;
  children: React.ReactNode;
}

const variants: Record<Variant, string> = {
  primary:
    "ub-btn-primary bg-amber text-[#0D1B2E] border border-[#0D1B2E]/15 hover:bg-[#e3a900]",
  secondary:
    "ub-btn-secondary bg-transparent text-[var(--text)] border border-[var(--border)] hover:border-[var(--text)]",
  navy: "ub-btn-navy bg-navy text-white border border-navy hover:bg-navy-deep",
  outline:
    "ub-btn-outline border border-white/70 text-white hover:border-amber hover:text-amber bg-transparent",
  ghost: "ub-btn-ghost text-[var(--text)] hover:text-[#f5b700] bg-transparent underline-offset-4 hover:underline",
};

export function Button({
  variant = "primary",
  href,
  children,
  className = "",
  ...props
}: ButtonProps) {
  const classes = `ub-btn inline-flex items-center justify-center gap-2 rounded-[3px] px-5 py-3 text-base font-semibold transition-colors duration-150 focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-amber disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${className}`;

  if (href) {
    return (
      <Link href={href} className={classes} {...(props as object)}>
        {children}
      </Link>
    );
  }

  return (
    <button type="button" className={classes} {...props}>
      {children}
    </button>
  );
}

export function ArrowLink({
  href,
  children,
  light = false,
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  light?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`group inline-flex items-center gap-2 text-base font-semibold transition-colors ${
        light
          ? "text-white hover:text-amber"
          : "text-[var(--text)] hover:text-[#f5b700]"
      } ${className}`}
    >
      {children}
      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
    </Link>
  );
}
