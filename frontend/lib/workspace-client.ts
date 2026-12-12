import { ApiError, apiRequest } from "@/lib/api";

export interface ClientResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  error: string;
}

function firstError(body: unknown, fallback: string): string {
  if (!body || typeof body !== "object") return fallback;
  const record = body as Record<string, unknown>;
  if (typeof record.error === "string" && record.error) return record.error;
  if (record.errors && typeof record.errors === "object") {
    const value = Object.values(record.errors as Record<string, unknown>)[0];
    if (typeof value === "string" && value) return value;
  }
  return fallback;
}

export async function workspaceRequest<T>(
  path: string,
  method: "POST" | "PUT" | "PATCH" | "DELETE",
  body?: unknown,
): Promise<ClientResult<T>> {
  try {
    const data = await apiRequest<T>(path, { method, body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body) });
    return { ok: true, status: 200, data, error: "" };
  } catch (reason) {
    const error = reason instanceof ApiError ? reason.message : "We couldn't reach the server. Please try again.";
    return {
      ok: false,
      status: reason instanceof ApiError ? reason.status : 0,
      data: null,
      error,
    };
  }
}

export function formatMoney(cents: number, currency = "KES"): string {
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "No date";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function label(value: string): string {
  return value.replaceAll("_", " ").toLowerCase();
}
