"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, Eye, EyeOff, Globe, Loader2, Mail, Smartphone } from "lucide-react";
import { AuthBackground } from "@/components/auth/AuthBackground";
import { BrandLogo } from "@/components/ui/BrandLogo";
import {
  PROFESSIONAL_CATEGORIES,
  PROFESSIONAL_CATEGORY_LABELS,
  type AccountType,
  type ProfessionalCategory,
} from "@/lib/projects/types";
import { ApiError, apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

const VERIFICATION_METHODS = [
  { value: "email", label: "Email", hint: "Verification link", icon: Mail },
  { value: "sms", label: "SMS", hint: "6-digit code", icon: Smartphone },
] as const;

// Mirror the backend's canonical phone rule so users get feedback before
// submitting: an optional leading "+" followed by 7-15 digits.
function normalizePhone(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  let digits = 0;
  let result = "";
  for (let i = 0; i < trimmed.length; i += 1) {
    const char = trimmed[i];
    if (char >= "0" && char <= "9") {
      result += char;
      digits += 1;
    } else if (char === "+" && i === 0) {
      result += char;
    } else if (char !== " " && char !== "-" && char !== "(" && char !== ")" && char !== ".") {
      return null;
    }
  }
  return digits >= 7 && digits <= 15 ? result : null;
}

export default function RegisterPage() {
  const router = useRouter();
  const { refetch } = useAuth();
  const [accountType, setAccountType] = useState<AccountType>("PROJECT_OWNER");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [verificationChannel, setVerificationChannel] = useState<"email" | "sms">("email");
  const [phone, setPhone] = useState("");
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
    if (verificationChannel === "sms" && !normalizePhone(phone)) {
      localErrors.phone = "Please enter a valid phone number with 7 to 15 digits.";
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

    try {
      await apiRequest("auth/register", { method: "POST", body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          accountType,
          ...(accountType === "PROFESSIONAL" ? { professionalCategory } : {}),
          verificationChannel,
          ...(verificationChannel === "sms" ? { phone: phone.trim() } : {}),
          password,
          confirmPassword,
        }) }, { skipAuthHandling: true });
      await refetch();
      router.push("/");
      router.refresh();
    } catch (reason) {
      setStatus("error");
      if (reason instanceof ApiError && reason.body?.errors) setErrors(Object.fromEntries(Object.entries(reason.body.errors).filter(([, value]) => typeof value === "string")) as Record<string, string>);
      else setServerError(reason instanceof Error ? reason.message : "Something went wrong. Please try again.");
      return;
    }
  }

  const fieldClass = (field: string) =>
    `w-full rounded-[4px] border bg-[#2A3544] px-4 py-3.5 text-base text-white placeholder:text-white transition-colors focus:outline-none focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700] ${
      errors[field]
        ? "border-[#FF8A8A]"
        : "border-transparent hover:border-[#3A475A] focus:border-[#F5B700]"
    }`;

  const err = (field: string, id: string) =>
    errors[field] ? (
      <p id={id} className="mt-2 flex items-start gap-2 text-sm text-white" role="alert">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{errors[field]}</span>
      </p>
    ) : null;

  const clearError = (field: string) =>
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });

  const selectChannel = (channel: "email" | "sms") => {
    setVerificationChannel(channel);
    clearError("verificationChannel");
    clearError("phone");
  };

  return (
    <div className="relative min-h-[100dvh] overflow-x-hidden bg-[#050D18] text-white [color-scheme:dark]">
      <AuthBackground />

      <div className="relative z-10 flex min-h-[100dvh] flex-col">
        <header className="px-5 py-[18px] sm:px-8 sm:py-[22px]">
          <BrandLogo />
        </header>

        <main className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8">
          <div className="relative w-full max-w-[1120px]">
            <div className="mx-auto w-full max-w-[440px] rounded-[4px] border-t-[6px] border-t-[#F5B700] bg-[rgba(8,16,28,0.82)] px-[22px] pb-[26px] pt-[30px] shadow-[0_24px_80px_rgba(0,0,0,0.55)] backdrop-blur-[6px] sm:px-9 sm:pb-[34px] sm:pt-10">
              <h1 className="font-heading text-[32px] font-extrabold leading-[1.1] tracking-[-0.03em] text-white">Create your account</h1>
              <p className="mt-3 text-sm text-white">
                Already have an account?{" "}
                <Link href="/login" className="font-semibold text-white underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700]">
                  Log in
                </Link>
              </p>

              <form onSubmit={handleSubmit} noValidate className="mt-7">
                <div className="space-y-4">
                  <div>
                    <span className="mb-1.5 block text-sm font-semibold text-white">Account type</span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => { setAccountType("PROJECT_OWNER"); setProfessionalCategory(""); }}
                        className={`rounded-[4px] border px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700] ${
                          accountType === "PROJECT_OWNER"
                            ? "border-[#F5B700] bg-[#F5B700] text-[#1A1300]"
                            : "border-[#3A475A] bg-[#2A3544] text-white hover:border-[#A9B6C6]"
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
                            : "border-[#3A475A] bg-[#2A3544] text-white hover:border-[#A9B6C6]"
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

                  <div>
                    <span id="register-verification-method-label" className="mb-1.5 block text-sm font-semibold text-white">Verification method</span>
                    <div role="radiogroup" aria-labelledby="register-verification-method-label" className="grid grid-cols-2 gap-2">
                      {VERIFICATION_METHODS.map((option) => {
                        const Icon = option.icon;
                        const selected = verificationChannel === option.value;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => selectChannel(option.value)}
                            className={`flex items-center gap-2 rounded-[4px] border px-3 py-2.5 text-left text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700] ${
                              selected
                                ? "border-[#F5B700] bg-[#F5B700] text-[#1A1300]"
                                : "border-[#3A475A] bg-[#2A3544] text-white hover:border-[#A9B6C6]"
                            }`}
                          >
                            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span className="flex flex-col">
                              <span>{option.label}</span>
                              <span className={`text-xs font-normal ${selected ? "text-[#1A1300]/75" : "text-white/75"}`}>{option.hint}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-1.5 text-sm text-white">
                      {verificationChannel === "email"
                        ? "We'll email you a verification link."
                        : "We'll text you a six-digit verification code."}
                    </p>
                    {err("verificationChannel", "register-verification-channel-error")}
                  </div>

                  {verificationChannel === "sms" && (
                    <div>
                      <label htmlFor="register-phone" className="sr-only">Phone number</label>
                      <input id="register-phone" name="phone" type="tel" autoComplete="tel" inputMode="tel" placeholder="Phone number (e.g. +254 700 000 000)" value={phone} onChange={(e) => { setPhone(e.target.value); clearError("phone"); }} className={fieldClass("phone")} aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? "register-phone-error" : undefined} />
                      {err("phone", "register-phone-error")}
                    </div>
                  )}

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
                      <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 flex items-center px-3 text-white hover:text-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700]">
                        {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                      </button>
                    </div>
                    <p id="register-password-hint" className="mt-1.5 text-sm text-white">At least 8 characters.</p>
                    {err("password", "register-password-error")}
                  </div>

                  <div>
                    <label htmlFor="register-confirm-password" className="sr-only">Confirm password</label>
                    <div className="relative">
                      <input id="register-confirm-password" name="confirmPassword" type={showConfirmPassword ? "text" : "password"} autoComplete="new-password" placeholder="Confirm password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className={`${fieldClass("confirmPassword")} pr-12`} aria-invalid={Boolean(errors.confirmPassword)} aria-describedby={errors.confirmPassword ? "register-confirm-password-error" : undefined} />
                      <button type="button" onClick={() => setShowConfirmPassword((v) => !v)} aria-label={showConfirmPassword ? "Hide confirmation password" : "Show confirmation password"} className="absolute inset-y-0 right-0 flex items-center px-3 text-white hover:text-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700]">
                        {showConfirmPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                      </button>
                    </div>
                    {err("confirmPassword", "register-confirm-password-error")}
                  </div>
                </div>

                {status === "error" && serverError && (
                  <p role="alert" className="mt-5 flex items-start gap-2 rounded-[4px] border border-[#FF8A8A]/40 bg-[#3A1D22] px-4 py-3 text-sm text-white">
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

                <p className="mt-4 text-sm leading-relaxed text-white">
                  After you sign up you can create a project, invite your team and review every change in its activity history.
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
