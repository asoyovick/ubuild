"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { apiRequest, clearProjectCaches, registerApiEvents, type ApiError } from "@/lib/api";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";
export type VerificationStatus = "unverified" | "submitted" | "under_review" | "verified" | "rejected" | "expiring_soon" | "expired";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  accountType: "PROJECT_OWNER" | "PROFESSIONAL" | "STAFF";
  profileRole: string | null;
  verificationChannel?: "email" | "sms" | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  memberships: Array<{ projectId: string; role: string }>;
  verification?: {
    status: VerificationStatus;
    submittedAt: string | null;
    reviewedAt: string | null;
    reason: string | null;
  };
}

interface AuthContextValue {
  user: AuthUser | null;
  status: AuthStatus;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refetch: () => Promise<AuthUser | null>;
  errorBanner: string;
  dismissError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const PUBLIC_PATHS = ["/", "/login", "/register", "/about", "/contact", "/how-it-works", "/pricing", "/privacy", "/services", "/terms", "/projects"];
const VERIFICATION_PATHS = ["/verify-email", "/verify-phone", "/verification/submit", "/verification/pending", "/verification/rejected", "/verification/expired"];

function isPublic(path: string) { return PUBLIC_PATHS.includes(path) || path.startsWith("/api/"); }
function isVerificationPath(path: string) { return VERIFICATION_PATHS.some((item) => path === item || path.startsWith(`${item}/`)); }
function dashboardFor(user: AuthUser) { return user.accountType === "STAFF" ? "/staff/verifications" : user.accountType === "PROFESSIONAL" ? "/professional/dashboard" : "/owner/dashboard"; }
function emailRequired(user: AuthUser) { return user.verificationChannel !== "sms"; }
function phoneRequired(user: AuthUser) {
  if (user.verificationChannel === "sms") return true;
  if (user.verificationChannel === "email") return false;
  return Boolean(user.phone);
}
function gatesSatisfied(user: AuthUser) {
  if (emailRequired(user) && !user.emailVerified) return false;
  if (phoneRequired(user) && !user.phoneVerified) return false;
  return user.accountType !== "PROFESSIONAL" || user.verification?.status === "verified" || user.verification?.status === "expiring_soon";
}

export function routeForUser(user: AuthUser): string {
  if (emailRequired(user) && !user.emailVerified) return "/verify-email";
  if (phoneRequired(user) && !user.phoneVerified) return "/verify-phone";
  if (user.accountType === "PROFESSIONAL") {
    switch (user.verification?.status) {
      case "unverified": return "/verification/submit";
      case "submitted":
      case "under_review": return "/verification/pending";
      case "rejected": return "/verification/rejected";
      case "expired": return "/verification/expired";
    }
  }
  return dashboardFor(user);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [errorBanner, setErrorBanner] = useState("");

  const refetch = useCallback(async () => {
    try {
      const data = await apiRequest<{ user: AuthUser }>("auth/me", {}, { skipAuthHandling: true });
      setUser(data.user);
      setStatus("authenticated");
      return data.user;
    } catch (error) {
      if ((error as ApiError).status === 401) {
        setUser(null);
        setStatus("unauthenticated");
        return null;
      }
      return null;
    }
  }, []);

  useEffect(() => { void refetch(); }, [refetch]);

  useEffect(() => {
    const unregister = registerApiEvents({
      unauthorized: () => {
        setUser(null);
        setStatus("unauthenticated");
        const next = `${window.location.pathname}${window.location.search}`;
        router.push(`/login?next=${encodeURIComponent(next)}`);
      },
      verificationDenied: () => { void refetch(); },
      serverError: (message) => setErrorBanner(message),
      rateLimited: () => setErrorBanner("Too many attempts, try again later."),
    });
    return unregister;
  }, [refetch, router]);

  useEffect(() => {
    if (status !== "authenticated" || !user) return;
    const target = routeForUser(user);
    if (pathname === "/verify-email" && new URLSearchParams(window.location.search).get("token")) return;
    if (target !== pathname && !pathname.startsWith(target + "/")) router.replace(target);
  }, [pathname, status, user, router]);

  useEffect(() => {
    if (status === "loading") return;
    if (status === "unauthenticated" && !isPublic(pathname) && !isVerificationPath(pathname)) {
      const query = window.location.search;
      const next = `${pathname}${query}`;
      router.replace(`/login?next=${encodeURIComponent(next)}`);
    }
  }, [pathname, status, router]);

  const login = useCallback(async (email: string, password: string) => {
    await apiRequest("auth/login", { method: "POST", body: JSON.stringify({ email, password }) }, { skipAuthHandling: true });
    await refetch();
  }, [refetch]);

  const logout = useCallback(async () => {
    try { await apiRequest("auth/logout", { method: "POST" }, { skipAuthHandling: true }); } finally {
      setUser(null);
      setStatus("unauthenticated");
      clearProjectCaches();
      router.push("/login");
    }
  }, [router]);

  const value = useMemo(() => ({ user, status, login, logout, refetch, errorBanner, dismissError: () => setErrorBanner("") }), [user, status, login, logout, refetch, errorBanner]);
  const protectedPath = ["/dashboard", "/owner", "/professional", "/staff"].some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  const waitingForGate = protectedPath && (status === "loading" || !user || !gatesSatisfied(user));
  return <AuthContext.Provider value={value}>{errorBanner && <div role="alert" className="fixed inset-x-0 top-0 z-[200] bg-[#7d241c] px-4 py-3 text-center text-sm text-white">{errorBanner} <button onClick={() => setErrorBanner("")} className="ml-3 underline">Dismiss</button></div>}{user?.accountType === "PROFESSIONAL" && user.verification?.status === "expiring_soon" && gatesSatisfied(user) && <div role="status" className="fixed inset-x-0 top-0 z-[190] bg-[#795600] px-4 py-2 text-center text-sm text-white">Your licence expires soon. Please arrange renewal with verification staff.</div>}{waitingForGate ? <div className="min-h-[50vh] px-6 py-24 text-center text-[var(--muted)]">Checking your account access…</div> : children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider");
  return value;
}

export function useVerificationPolling() {
  const { refetch } = useAuth();
  useEffect(() => {
    const onFocus = () => { void refetch(); };
    const timer = window.setInterval(onFocus, 30_000);
    window.addEventListener("focus", onFocus);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", onFocus); };
  }, [refetch]);
}
