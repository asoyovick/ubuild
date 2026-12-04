"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { AlertCircle, Eye, EyeOff, Globe, Loader2 } from "lucide-react";
import {
  PROFESSIONAL_CATEGORIES,
  PROFESSIONAL_CATEGORY_LABELS,
  type AccountType,
  type ProfessionalCategory,
} from "@/lib/projects/types";

function BackgroundScene() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <Image
        src="/images/construction-site.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover"
      />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,26,51,0.88)_0%,rgba(10,42,82,0.84)_48%,rgba(6,20,39,0.92)_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_78%_28%,rgba(245,183,0,0.14),transparent_28%),radial-gradient(circle_at_18%_82%,rgba(24,72,128,0.22),transparent_34%)]" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[rgba(3,8,16,0.65)] to-transparent" />
    </div>
  );
}

export default function RegisterPage() {
  const router = useRouter();
  const [accountType, setAccountType] = useState<AccountType>("PROJECT_OWNER");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [professionalCategory, setProfessionalCategory] = useState<ProfessionalCategory | "">("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "error">("idle");
  const [serverError, setServerError] = useState("");

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setStatus("submitting");
    setErrors({});
    setServerError("");

    const localErrors: Record<string, string> = {};
    if (name.trim().length < 2) {
      localErrors.name = "Please enter your full name.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      localErrors.email = "Please enter a valid email address.";
    }
    if (accountType === "PROFESSIONAL" && !professionalCategory) {
      localErrors.professionalCategory = "Choose a professional category from the list.";
    }
    if (password.length < 8) {
      localErrors.password = "Choose a password of at least 8 characters.";
    }
    if (!confirmPassword) {
      localErrors.confirmPassword = "Please confirm your password.";
    } else if (confirmPassword !== password) {
      localErrors.confirmPassword = "The passwords do not match.";
    }
    if (Object.keys(localErrors).length > 0) {
      setErrors(localErrors);
      setStatus("idle");
      return;
    }

    let response: Response;
    try {
      response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api/backend"}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          accountType,
          ...(accountType === "PROFESSIONAL" ? { professionalCategory } : {}),
          password,
          confirmPassword,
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

    const type = data?.user?.accountType as AccountType | undefined;
    router.push(type === "PROFESSIONAL" ? "/professional/dashboard" : "/owner/dashboard");
    router.refresh();
  }

  const fieldClass = (field: string) =>
    `w-full rounded-[4px] border bg-[#2A3544] px-4 py-3.5 text-base text-[#EEF2F7] placeholder:text-[#A9B6C6] transition-colors focus:outline-none focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700] ${
      errors[field]
        ? "border-[#FF8A8A]"
        : "border-transparent hover:border-[#3A475A] focus:border-[#F5B700]"
    }`;

  const err = (field: string, id: string) =>
    errors[field] ? (
      <p id={id} className="mt-2 flex items-start gap-2 text-sm text-[#FFB3B3]" role="alert">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{errors[field]}</span>
      </p>
    ) : null;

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
                  Start a project.
                </p>
                <p className="mt-4 text-base text-[#A9B6C6]">Create it, then invite your team.</p>
              </div>
            </div>

            <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[280px] items-center justify-end min-[1000px]:flex">
              <div className="text-right">
                <p className="font-heading text-[clamp(40px,6vw,76px)] font-extrabold leading-[0.95] tracking-[-0.04em] text-white [text-shadow:0_8px_30px_rgba(0,0,0,0.45)]">
                  Invite your team.
                </p>
                <p className="mt-4 text-base text-[#A9B6C6]">Each member gets a role.</p>
              </div>
            </div>

            <div className="mx-auto w-full max-w-[440px] rounded-[4px] border-t-[6px] border-t-[#F5B700] bg-[rgba(8,16,28,0.82)] px-[22px] pb-[26px] pt-[30px] shadow-[0_24px_80px_rgba(0,0,0,0.55)] backdrop-blur-[6px] sm:px-9 sm:pb-[34px] sm:pt-10">
              <h1 className="font-heading text-[32px] font-extrabold leading-[1.1] tracking-[-0.03em] text-[#EEF2F7]">Create your account</h1>
              <p className="mt-3 text-sm text-[#A9B6C6]">
                Already have an account?{" "}
                <Link href="/login" className="font-semibold text-[#EEF2F7] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700]">
                  Log in
                </Link>
              </p>

              <form onSubmit={handleSubmit} noValidate className="mt-7">
                <div className="space-y-4">
                  <div>
                    <span className="mb-1.5 block text-sm font-semibold text-[#EEF2F7]">Account type</span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => { setAccountType("PROJECT_OWNER"); setProfessionalCategory(""); }}
                        className={`rounded-[4px] border px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700] ${
                          accountType === "PROJECT_OWNER"
                            ? "border-[#F5B700] bg-[#F5B700] text-[#1A1300]"
                            : "border-[#3A475A] bg-[#2A3544] text-[#EEF2F7] hover:border-[#A9B6C6]"
                        }`}
                        aria-pressed={accountType === "PROJECT_OWNER"}
                      >
                        Project owner
                      </button>
                      <button
                        type="button"
                        onClick={() => setAccountType("PROFESSIONAL")}
                        className={`rounded-[4px] border px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700] ${
                          accountType === "PROFESSIONAL"
                            ? "border-[#F5B700] bg-[#F5B700] text-[#1A1300]"
                            : "border-[#3A475A] bg-[#2A3544] text-[#EEF2F7] hover:border-[#A9B6C6]"
                        }`}
                        aria-pressed={accountType === "PROFESSIONAL"}
                      >
                        Professional
                      </button>
                    </div>
                    {err("accountType", "register-account-type-error")}
                  </div>

                  <div>
                    <label htmlFor="register-name" className="sr-only">Full name</label>
                    <input id="register-name" name="name" type="text" autoComplete="name" placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} className={fieldClass("name")} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "register-name-error" : undefined} />
                    {err("name", "register-name-error")}
                  </div>

                  <div>
                    <label htmlFor="register-email" className="sr-only">Email address</label>
                    <input id="register-email" name="email" type="email" autoComplete="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} className={fieldClass("email")} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "register-email-error" : undefined} />
                    {err("email", "register-email-error")}
                  </div>

                  {accountType === "PROFESSIONAL" && (
                    <div>
                      <label htmlFor="register-category" className="sr-only">Professional category</label>
                      <select id="register-category" name="professionalCategory" value={professionalCategory} onChange={(e) => setProfessionalCategory(e.target.value as ProfessionalCategory | "")} className={fieldClass("professionalCategory")} aria-invalid={Boolean(errors.professionalCategory)} aria-describedby={errors.professionalCategory ? "register-category-error" : undefined}>
                        <option value="">Select your professional category</option>
                        {PROFESSIONAL_CATEGORIES.map((option) => (
                          <option key={option} value={option}>{PROFESSIONAL_CATEGORY_LABELS[option]}</option>
                        ))}
                      </select>
                      {err("professionalCategory", "register-category-error")}
                    </div>
                  )}

                  <div>
                    <label htmlFor="register-password" className="sr-only">Password</label>
                    <div className="relative">
                      <input id="register-password" name="password" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className={`${fieldClass("password")} pr-12`} aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? "register-password-error" : "register-password-hint"} />
                      <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 flex items-center px-3 text-[#A9B6C6] hover:text-[#EEF2F7] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700]">
                        {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                      </button>
                    </div>
                    <p id="register-password-hint" className="mt-1.5 text-sm text-[#A9B6C6]">At least 8 characters.</p>
                    {err("password", "register-password-error")}
                  </div>

                  <div>
                    <label htmlFor="register-confirm-password" className="sr-only">Confirm password</label>
                    <div className="relative">
                      <input id="register-confirm-password" name="confirmPassword" type={showConfirmPassword ? "text" : "password"} autoComplete="new-password" placeholder="Confirm password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className={`${fieldClass("confirmPassword")} pr-12`} aria-invalid={Boolean(errors.confirmPassword)} aria-describedby={errors.confirmPassword ? "register-confirm-password-error" : undefined} />
                      <button type="button" onClick={() => setShowConfirmPassword((v) => !v)} aria-label={showConfirmPassword ? "Hide confirmation password" : "Show confirmation password"} className="absolute inset-y-0 right-0 flex items-center px-3 text-[#A9B6C6] hover:text-[#EEF2F7] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700]">
                        {showConfirmPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                      </button>
                    </div>
                    {err("confirmPassword", "register-confirm-password-error")}
                  </div>
                </div>

                {status === "error" && serverError && (
                  <p role="alert" className="mt-5 flex items-start gap-2 rounded-[4px] border border-[#FF8A8A]/40 bg-[#3A1D22] px-4 py-3 text-sm text-[#FFD1D1]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{serverError}</span>
                  </p>
                )}

                <button
                  type="submit"
                  disabled={status === "submitting"}
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-[4px] bg-[#F5B700] px-4 py-[14px] text-base font-bold text-[#1A1300] transition-colors hover:bg-[#FFC928] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {status === "submitting" ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Creating account…
                    </>
                  ) : (
                    "Create account"
                  )}
                </button>

                <p className="mt-4 text-sm leading-relaxed text-[#A9B6C6]">
                  After you sign up you can create a project, invite your team and review every change in its activity history.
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
                <select disabled defaultValue="en" className="bg-transparent text-[13.5px] text-[#A9B6C6] focus:outline-none disabled:cursor-not-allowed" aria-label="Language">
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
