"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { AlertCircle, Globe, Loader2 } from "lucide-react";
import { AuthBackground } from "@/components/auth/AuthBackground";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "error">("idle");
  const [serverError, setServerError] = useState("");

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setStatus("submitting");
    setErrors({});
    setServerError("");

    const localErrors: Record<string, string> = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      localErrors.email = "Please enter a valid email address.";
    }
    if (!password) {
      localErrors.password = "Please enter your password.";
    }
    if (Object.keys(localErrors).length > 0) {
      setErrors(localErrors);
      setStatus("idle");
      return;
    }

    let response: Response;
    try {
      response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api/backend"}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });
    } catch {
      setStatus("error");
      setServerError("We couldn't reach the server. Check your connection and try again.");
      return;
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      setStatus("error");
      if (data.errors) {
        setErrors(data.errors);
      } else {
        setServerError(data.error ?? "Something went wrong. Please try again.");
      }
      return;
    }

    const accountType = data?.user?.accountType;
    const target = accountType === "PROFESSIONAL" ? "/professional/dashboard" : "/owner/dashboard";
    router.push(target);
    router.refresh();
  }

  const fieldClass = (field: string) =>
    `w-full rounded-[4px] border bg-[#2A3544] px-4 py-3.5 text-base text-white placeholder:text-white transition-colors focus:outline-none focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700] ${
      errors[field]
        ? "border-[#FF8A8A]"
        : "border-transparent hover:border-[#3A475A] focus:border-[#F5B700]"
    }`;

  const describedBy = (field: string, id: string) => (errors[field] ? id : undefined);

  return (
    <div className="relative min-h-[100dvh] overflow-x-hidden bg-[#050D18] text-white [color-scheme:dark]">
      <AuthBackground />

      <div className="relative z-10 flex min-h-[100dvh] flex-col">
        <header className="px-5 py-[18px] sm:px-8 sm:py-[22px]">
          <Link href="/" aria-label="UBuild home" className="inline-flex items-center">
            <Image src="/images/ubuildlogo.png" alt="UBuild" width={2172} height={724} sizes="132px" className="h-10 w-auto sm:h-11" />
          </Link>
        </header>

        <main className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8">
          <div className="relative w-full max-w-[1120px]">
            <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-[280px] items-center min-[1000px]:flex">
              <div>
                <p className="font-heading text-[clamp(40px,6vw,76px)] font-extrabold leading-[0.95] tracking-[-0.04em] text-white [text-shadow:0_8px_30px_rgba(0,0,0,0.45)]">
                  Your build.
                </p>
                <p className="mt-4 text-base text-white">Every project in one workspace.</p>
              </div>
            </div>

            <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[280px] items-center justify-end min-[1000px]:flex">
              <div className="text-right">
                <p className="font-heading text-[clamp(40px,6vw,76px)] font-extrabold leading-[0.95] tracking-[-0.04em] text-white [text-shadow:0_8px_30px_rgba(0,0,0,0.45)]">
                  Your team.
                </p>
                <p className="mt-4 text-base text-white">The right access for every role.</p>
              </div>
            </div>

            <div className="mx-auto w-full max-w-[440px] rounded-[4px] border-t-[6px] border-t-[#F5B700] bg-[rgba(8,16,28,0.82)] px-[22px] pb-[26px] pt-[30px] shadow-[0_24px_80px_rgba(0,0,0,0.55)] backdrop-blur-[6px] sm:px-9 sm:pb-[34px] sm:pt-10">
              <h1 className="font-heading text-[32px] font-extrabold leading-[1.1] tracking-[-0.03em] text-white">Log in</h1>

              <form onSubmit={handleSubmit} noValidate className="mt-7">
                <div className="space-y-4">
                  <div>
                    <label htmlFor="login-email" className="sr-only">Email</label>
                    <input
                      id="login-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="Email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={fieldClass("email")}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={describedBy("email", "login-email-error")}
                    />
                  </div>

                  <div>
                    <label htmlFor="login-password" className="sr-only">Password</label>
                    <input
                      id="login-password"
                      name="password"
                      type="password"
                      autoComplete="current-password"
                      placeholder="Password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={fieldClass("password")}
                      aria-invalid={Boolean(errors.password)}
                      aria-describedby={describedBy("password", "login-password-error")}
                    />
                  </div>
                </div>

                {(errors.email || errors.password || (status === "error" && serverError)) && (
                  <div className="mt-5 space-y-2 rounded-[4px] border border-[#FF8A8A]/40 bg-[#3A1D22] px-4 py-3 text-sm text-white" role="alert">
                    {errors.email && (
                      <p id="login-email-error" className="flex items-start gap-2">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{errors.email}</span>
                      </p>
                    )}
                    {errors.password && (
                      <p id="login-password-error" className="flex items-start gap-2">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{errors.password}</span>
                      </p>
                    )}
                    {status === "error" && serverError && !errors.email && !errors.password && (
                      <p className="flex items-start gap-2">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{serverError}</span>
                      </p>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={status === "submitting"}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-[4px] bg-[#F5B700] px-4 py-[14px] text-base font-bold text-[#1A1300] transition-colors hover:bg-[#FFC928] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {status === "submitting" ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Signing in…
                    </>
                  ) : (
                    "Log in"
                  )}
                </button>

                <div className="mt-4 flex items-center justify-end text-[13px]">
                  <Link href="/contact" className="text-white transition-colors hover:text-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700]">
                    Need help?
                  </Link>
                </div>

                <p className="mt-8 text-sm text-white">
                  New to UBuild?{" "}
                  <Link href="/register" className="font-semibold text-white underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700]">
                    Create an account
                  </Link>
                </p>

                <p className="mt-4 text-sm leading-relaxed text-white">
                  Your project access depends on the role you were invited with. If you were invited to a project, use the email the invitation was sent to.
                </p>
              </form>
            </div>
          </div>
        </main>

        <footer className="bg-gradient-to-t from-[rgba(3,8,16,0.92)] to-transparent px-5 pb-[calc(24px+env(safe-area-inset-bottom))] pt-10 text-[13.5px] text-white sm:px-8">
          <div className="mx-auto max-w-[960px]">
            <div className="grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-4">
              <Link href="/services" className="hover:text-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700]">Services</Link>
              <Link href="/how-it-works" className="hover:text-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700]">How it works</Link>
              <Link href="/terms" className="hover:text-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700]">Terms of service</Link>
              <Link href="/privacy" className="hover:text-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700]">Privacy</Link>
              <Link href="/pricing" className="hover:text-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700]">Pricing</Link>
              <Link href="/projects" className="hover:text-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700]">Projects</Link>
              <Link href="/about" className="hover:text-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700]">About us</Link>
              <Link href="/contact" className="hover:text-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700]">Contact UBuild</Link>
            </div>

            <div className="mt-8 flex justify-center">
              <p className="inline-flex items-center gap-2 rounded-full border border-[#3A475A] bg-[rgba(8,16,28,0.35)] px-4 py-2 text-[13.5px] text-white">
                <Globe className="h-4 w-4" aria-hidden="true" />
                <span>English</span>
                <span className="text-white/70">· Kiswahili coming soon</span>
              </p>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
