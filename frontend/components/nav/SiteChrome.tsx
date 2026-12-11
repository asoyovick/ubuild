"use client";

import { usePathname } from "next/navigation";
import { Navbar } from "@/components/nav/Navbar";
import { Footer } from "@/components/nav/Footer";
import { FloatingEnquiryForm } from "@/components/ui/FloatingEnquiryForm";

export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isDashboard =
    (pathname?.startsWith("/dashboard") ?? false) ||
    (pathname?.startsWith("/owner") ?? false) ||
    (pathname?.startsWith("/professional") ?? false);
  const isAuthPage = pathname === "/login" || pathname === "/register";

  return (
    <>
      {!isDashboard && !isAuthPage && <Navbar />}
      <main id="main-content">{children}</main>
      {!isDashboard && !isAuthPage && <Footer />}
      {!isDashboard && !isAuthPage && <FloatingEnquiryForm />}
    </>
  );
}
