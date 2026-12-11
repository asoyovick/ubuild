import Image from "next/image";
import Link from "next/link";

/**
 * The UBuild brand mark.
 *
 * Every logo on the site renders through this component so the header, footer,
 * auth screens and authenticated dashboards all use the same asset and sizing.
 */
export function BrandLogo({
  href = "/",
  className = "h-10 w-auto sm:h-11",
  ariaLabel = "UBuild home",
  priority = false,
}: {
  href?: string;
  className?: string;
  ariaLabel?: string;
  priority?: boolean;
}) {
  return (
    <Link href={href} className="inline-flex items-center" aria-label={ariaLabel}>
      <Image
        src="/images/ubuildlogo.png"
        alt="UBuild"
        width={2172}
        height={724}
        sizes="132px"
        priority={priority}
        className={className}
      />
    </Link>
  );
}
