import Image from "next/image";
import Link from "next/link";
import { MapPin, Mail } from "lucide-react";
import { FOOTER_COLUMNS, TAGLINE } from "@/lib/data";
import { NewsletterForm } from "@/components/nav/NewsletterForm";

export function Footer() {
  return (
    <footer className="border-t border-[#243A56] bg-[#0B1522] text-[#E8EDF3]">
      <div className="mx-auto max-w-none px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1.2fr]">
          <div>
            <Link href="/" className="inline-flex items-center" aria-label="UBuild home">
              <span className="inline-flex rounded-[3px] bg-white/95 px-2 py-1">
                <Image src="/images/ubuildlogo.png" alt="UBuild" width={2172} height={724} className="h-8 w-auto sm:h-9" />
              </span>
            </Link>
            <p className="mt-4 max-w-none text-sm leading-relaxed text-[#A8B8C8]">
              {TAGLINE} A shared workspace and coordination support for construction projects in Kenya.
            </p>
          </div>

          {FOOTER_COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h3 className="text-sm font-semibold text-white">{column.title}</h3>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.href + link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-[#A8B8C8] transition-colors hover:text-amber"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div>
            <h3 className="text-sm font-semibold text-white">Contact</h3>
            <ul className="mt-4 space-y-3 text-sm text-[#A8B8C8]">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber" aria-hidden="true" />
                <span>
                  Nairobi, Kenya
                  <span className="block text-xs text-[#8FA3B8]">
                    Serving property owners across Kenya and abroad
                  </span>
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-amber" aria-hidden="true" />
                <span>
                  Email us through the{" "}
                  <Link href="/contact" className="text-amber underline-offset-4 hover:underline">
                    contact form
                  </Link>
                </span>
              </li>
            </ul>

            <NewsletterForm />
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-[#243A56] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[#8FA3B8]">
            © {new Date().getFullYear()} UBuild. All rights reserved.
          </p>
          <ul className="flex gap-6 text-xs text-[#8FA3B8]">
            <li>
              <Link href="/privacy" className="transition-colors hover:text-amber">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="transition-colors hover:text-amber">
                Terms of Service
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
