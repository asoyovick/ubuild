"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { AlertCircle, Globe, Loader2 } from "lucide-react";

function BackgroundScene() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#071A33_0%,#0A2A52_48%,#061427_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_78%_28%,rgba(245,183,0,0.16),transparent_28%),radial-gradient(circle_at_18%_82%,rgba(24,72,128,0.28),transparent_34%)]" />
      <div className="absolute right-[9%] top-[8%] h-[min(30vw,300px)] w-[min(30vw,300px)] rounded-full bg-[radial-gradient(circle,rgba(255,236,180,0.35)_0%,rgba(255,236,180,0.12)_35%,rgba(255,236,180,0)_72%)]" />
      <svg
        className="absolute inset-x-0 bottom-0 h-[62vh] w-full"
        viewBox="0 0 1440 720"
        preserveAspectRatio="xMidYMax slice"
        fill="none"
      >
        <path d="M0 520L90 500L170 525L280 470L390 505L520 455L640 500L760 460L900 510L1040 470L1160 500L1280 465L1440 505V720H0V520Z" fill="#03101F" fillOpacity="0.55" />
        <g fill="#020B16">
          <rect x="70" y="430" width="120" height="220" />
          <rect x="210" y="390" width="90" height="260" />
          <rect x="520" y="350" width="220" height="300" />
          <rect x="610" y="290" width="40" height="360" />
          <rect x="760" y="410" width="140" height="240" />
          <rect x="1180" y="460" width="150" height="190" />
        </g>
        <g stroke="#03101F" strokeWidth="6" opacity="0.95">
          <path d="M545 650V380M715 650V380M545 380H715M545 440H715M545 500H715M545 560H715M545 620H715M575 380V650M635 380V650M675 380V650M545 440L715 560M715 440L545 560M545 500L715 620M715 500L545 620" />
        </g>
        <g fill="#03101F">
          <rect x="980" y="250" width="18" height="400" />
          <rect x="940" y="290" width="220" height="12" />
          <rect x="900" y="278" width="60" height="16" />
          <rect x="1145" y="302" width="2" height="170" />
          <path d="M1141 472h10l8 16h-26l8-16Z" />
          <rect x="950" y="640" width="80" height="10" />
          <path d="M960 250h58l-12 40h-34l-12-40Z" />
        </g>
        <g stroke="#03101F" strokeWidth="4">
          <path d="M984 270L994 250M994 270L984 250M984 310L994 290M994 310L984 290M984 350L994 330M994 350L984 330M984 390L994 370M994 390L984 370M984 430L994 410M994 430L984 410M984 470L994 450M994 470L984 450M984 510L994 490M994 510L984 490M984 550L994 530M994 550L984 530M984 590L994 570M994 590L984 570M984 630L994 610M994 630L984 610" />
        </g>
        <g fill="#F5B700">
          <circle cx="1158" cy="296" r="3" fillOpacity="0.9" />
          <circle cx="900" cy="286" r="3" fillOpacity="0.9" />
          <rect x="560" y="400" width="10" height="14" fillOpacity="0.55" />
          <rect x="590" y="400" width="10" height="14" fillOpacity="0.55" />
          <rect x="650" y="460" width="10" height="14" fillOpacity="0.55" />
          <rect x="680" y="460" width="10" height="14" fillOpacity="0.55" />
          <rect x="235" y="420" width="8" height="12" fillOpacity="0.55" />
          <rect x="255" y="420" width="8" height="12" fillOpacity="0.55" />
          <rect x="790" y="440" width="8" height="12" fillOpacity="0.55" />
          <rect x="810" y="440" width="8" height="12" fillOpacity="0.55" />
        </g>
        <path d="M0 650H1440V720H0V650Z" fill="#020B16" />
      </svg>
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[rgba(3,8,16,0.55)] to-transparent" />
    </div>
  );
}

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
    `w-full rounded-[4px] border bg-[#2A3544] px-4 py-3.5 text-base text-[#EEF2F7] placeholder:text-[#A9B6C6] transition-colors focus:outline-none focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700] ${
      errors[field]
        ? "border-[#FF8A8A]"
        : "border-transparent hover:border-[#3A475A] focus:border-[#F5B700]"
    }`;

  const describedBy = (field: string, id: string) => (errors[field] ? id : undefined);

  return (
    <div className="relative min-h-[100dvh] overflow-x-hidden bg-[#050D18] text-[#EEF2F7] [color-scheme:dark]">
      <BackgroundScene />

      <div className="relative z-10 flex min-h-[100dvh] flex-col">
        <header className="px-5 py-[18px] sm:px-8 sm:py-[22px]">
          <Link href="/" aria-label="UBuild home" className="inline-flex items-center">
            <Image src="/images/ubuildlogo.png" alt="UBuild" width={2172} height={724} priority className="h-10 w-auto brightness-0 invert" />
          </Link>
        </header>

        <main className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8">
          <div className="relative w-full max-w-[1120px]">
            <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-[280px] items-center min-[1000px]:flex">
              <div>
                <p className="font-heading text-[clamp(40px,6vw,76px)] font-extrabold leading-[0.95] tracking-[-0.04em] text-white [text-shadow:0_8px_30px_rgba(0,0,0,0.45)]">
                  Your build.
                </p>
                <p className="mt-4 text-base text-[#A9B6C6]">Every project in one workspace.</p>
              </div>
            </div>

            <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[280px] items-center justify-end min-[1000px]:flex">
              <div className="text-right">
                <p className="font-heading text-[clamp(40px,6vw,76px)] font-extrabold leading-[0.95] tracking-[-0.04em] text-white [text-shadow:0_8px_30px_rgba(0,0,0,0.45)]">
                  Your team.
                </p>
                <p className="mt-4 text-base text-[#A9B6C6]">The right access for every role.</p>
              </div>
            </div>

            <div className="mx-auto w-full max-w-[400px] rounded-[4px] border-t-[6px] border-t-[#F5B700] bg-[rgba(8,16,28,0.82)] px-[22px] pb-[26px] pt-[30px] shadow-[0_24px_80px_rgba(0,0,0,0.55)] backdrop-blur-[6px] sm:px-9 sm:pb-[34px] sm:pt-10">
              <h1 className="font-heading text-[32px] font-extrabold leading-[1.1] tracking-[-0.03em] text-[#EEF2F7]">Log in</h1>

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
                  <div className="mt-5 space-y-2 rounded-[4px] border border-[#FF8A8A]/40 bg-[#3A1D22] px-4 py-3 text-sm text-[#FFD1D1]" role="alert">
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
                  <Link href="/contact" className="text-[#A9B6C6] transition-colors hover:text-[#EEF2F7] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700]">
                    Need help?
                  </Link>
                </div>

                <p className="mt-8 text-sm text-[#A9B6C6]">
                  New to UBuild?{" "}
                  <Link href="/register" className="font-semibold text-[#EEF2F7] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700]">
                    Create an account
                  </Link>
                </p>

                <p className="mt-4 text-sm leading-relaxed text-[#A9B6C6]">
                  Your project access depends on the role you were invited with. If you were invited to a project, use the email the invitation was sent to.
                </p>
              </form>
            </div>
          </div>
        </main>

        <footer className="bg-gradient-to-t from-[rgba(3,8,16,0.92)] to-transparent px-5 pb-[calc(24px+env(safe-area-inset-bottom))] pt-10 text-[13.5px] text-[#A9B6C6] sm:px-8">
          <div className="mx-auto max-w-[960px]">
            <div className="grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-4">
              <Link href="/services" className="hover:text-[#EEF2F7] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700]">Services</Link>
              <Link href="/how-it-works" className="hover:text-[#EEF2F7] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700]">How it works</Link>
              <Link href="/terms" className="hover:text-[#EEF2F7] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700]">Terms of service</Link>
              <Link href="/privacy" className="hover:text-[#EEF2F7] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700]">Privacy</Link>
              <Link href="/pricing" className="hover:text-[#EEF2F7] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700]">Pricing</Link>
              <Link href="/projects" className="hover:text-[#EEF2F7] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700]">Projects</Link>
              <Link href="/about" className="hover:text-[#EEF2F7] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700]">About us</Link>
              <Link href="/contact" className="hover:text-[#EEF2F7] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700]">Contact UBuild</Link>
            </div>

            <div className="mt-8 flex justify-center">
              <label className="inline-flex items-center gap-2 rounded-full border border-[#3A475A] bg-[rgba(8,16,28,0.35)] px-4 py-2 text-[#A9B6C6]">
                <Globe className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only">Language</span>
                <select
                  disabled
                  defaultValue="en"
                  className="bg-transparent text-[13.5px] text-[#A9B6C6] focus:outline-none disabled:cursor-not-allowed"
                  aria-label="Language"
                >
                  <option value="en">English</option>
                  <option value="sw">Kiswahili</option>
                </select>
              </label>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
