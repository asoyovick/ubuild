import Image from "next/image";
import Link from "next/link";

const SERVICE_LINKS = [
  { label: "Project planning and budgeting", href: "/services#planning-budgeting" },
  { label: "Site coordination and monitoring", href: "/services#site-coordination" },
  { label: "Approvals and documentation", href: "/services#approvals-documents" },
  { label: "UBuild workspace", href: "/services#workspace" },
];

const QUICK_LINKS = [
  { label: "About us", href: "/about" },
  { label: "How we work", href: "/how-it-works" },
  { label: "Pricing", href: "/pricing" },
  { label: "Log in", href: "/login" },
];

export function Footer() {
  return (
    <footer className="bg-[#041C3D] text-[#E8EDF3]">
      <div className="site-container py-14 sm:py-16">
        <div className="grid gap-10 border-b border-white/10 pb-10 sm:grid-cols-2 xl:grid-cols-4">
          <div>
            <Link href="/" className="inline-flex items-center" aria-label="UBuild home">
              <Image src="/images/ubuildlogo.png" alt="UBuild" width={2172} height={724} className="h-10 w-auto brightness-0 invert" />
            </Link>
            <p className="mt-5 max-w-sm text-base leading-relaxed text-[#A3B2C4]">
              A construction project coordination firm and workspace for property owners and teams in Kenya.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-white">Services</h3>
            <ul className="mt-4 space-y-3">
              {SERVICE_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-base text-[#A3B2C4] transition-colors hover:text-amber">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-base font-semibold text-white">Quick links</h3>
            <ul className="mt-4 space-y-3">
              {QUICK_LINKS.map((link) => (
                <li key={link.href + link.label}>
                  <Link href={link.href} className="text-base text-[#A3B2C4] transition-colors hover:text-amber">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-base font-semibold text-white">Contact</h3>
            <p className="mt-4 text-base text-[#A3B2C4]">Nairobi, Kenya</p>
            <Link href="/contact" className="mt-3 inline-flex text-base font-medium text-amber hover:text-[#FFC928]">
              Send an enquiry
            </Link>
          </div>
        </div>

        <div className="flex flex-col gap-4 pt-6 text-sm text-[#A3B2C4] sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 UBuild. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link href="/privacy" className="hover:text-amber">Privacy policy</Link>
            <Link href="/terms" className="hover:text-amber">Terms</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
