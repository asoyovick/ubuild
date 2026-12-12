"use client";

export type ApiBody = Record<string, unknown> | FormData | undefined;

export interface ApiErrorShape {
  error?: string;
  errors?: Record<string, unknown>;
}

export class ApiError extends Error {
  status: number;
  body: ApiErrorShape | null;
  retryAfter: string | null;

  constructor(status: number, body: ApiErrorShape | null, retryAfter: string | null) {
    super(errorMessage(body, status));
    this.name = "ApiError";
    this.status = status;
    this.body = body;
    this.retryAfter = retryAfter;
  }
}

type ApiEvents = {
  unauthorized?: () => void;
  verificationDenied?: () => void;
  serverError?: (message: string) => void;
  rateLimited?: () => void;
};

let events: ApiEvents = {};

export function registerApiEvents(next: ApiEvents) {
  events = next;
  return () => {
    if (events === next) events = {};
  };
}

function errorMessage(body: ApiErrorShape | null, status: number): string {
  if (body?.error) return body.error;
  const values = body?.errors ? Object.values(body.errors) : [];
  const message = values.find((value): value is string => typeof value === "string");
  if (message) return message;
  if (status === 429) return "Too many attempts, try again later.";
  if (status >= 500) return "The server could not complete this request.";
  return "The request could not be completed.";
}

function jsonBody(body: unknown): ApiErrorShape | null {
  return body && typeof body === "object" ? (body as ApiErrorShape) : null;
}

export async function apiRequest<T = unknown>(
  path: string,
  init: RequestInit = {},
  options: { skipAuthHandling?: boolean } = {},
): Promise<T> {
  const isForm = init.body instanceof FormData;
  const headers = new Headers(init.headers);
  if (!isForm && init.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(`/api/backend/${path.replace(/^\/+/, "")}`, {
      ...init,
      headers,
      credentials: "include",
    });
  } catch {
    throw new ApiError(0, { error: "We couldn't reach the UBuild API. Please try again." }, null);
  }

  const text = await response.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = null;
    }
  }
  if (!response.ok) {
    const parsed = jsonBody(body);
    if (!options.skipAuthHandling && response.status === 401) events.unauthorized?.();
    if (!options.skipAuthHandling && response.status === 403 && parsed?.errors?.verification) {
      events.verificationDenied?.();
    } else if (!options.skipAuthHandling && response.status === 403) {
      window.location.assign("/forbidden");
    }
    if (!options.skipAuthHandling && response.status >= 500) {
      events.serverError?.(errorMessage(parsed, response.status));
    }
    if (!options.skipAuthHandling && response.status === 429) events.rateLimited?.();
    throw new ApiError(response.status, parsed, response.headers.get("Retry-After"));
  }
  return body as T;
}

export function apiBody(body: ApiBody): BodyInit | undefined {
  if (body instanceof FormData || body === undefined) return body;
  return JSON.stringify(body);
}

export function clearProjectCaches() {
  // Project data is held in component state/server render data, not browser storage.
  // This event lets mounted project views discard their own data on logout.
  window.dispatchEvent(new Event("ubuild:clear-project-caches"));
}
