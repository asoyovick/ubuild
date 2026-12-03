import type { Metadata, Viewport } from "next";
import { Bebas_Neue, Gothic_A1, Inter } from "next/font/google";
import "./globals.css";
import { SiteChrome } from "@/components/nav/SiteChrome";

const display = Bebas_Neue({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-display",
  display: "swap",
});

const heading = Gothic_A1({
  subsets: ["latin"],
  weight: ["700", "800", "900"],
  variable: "--font-heading",
  display: "swap",
});

const sans = Gothic_A1({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

/* Loaded only to preserve the existing homepage hero appearance. */
const heroSans = Inter({
  subsets: ["latin"],
  variable: "--font-hero-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "UBuild — Construction project coordination",
    template: "%s | UBuild",
  },
  description:
    "Create construction project workspaces, manage project access, and review recorded activity. UBuild supports construction projects in Kenya.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
};

export const viewport: Viewport = {
  themeColor: "#062A59",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${display.variable} ${heading.variable} ${sans.variable} ${heroSans.variable}`}>
      <body>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:z-[100] focus:bg-accent focus:px-4 focus:py-2 focus:text-base focus:font-semibold focus:text-ink"
        >
          Skip to main content
        </a>
        <SiteChrome>{children}</SiteChrome>
      </body>
    </html>
  );
}
