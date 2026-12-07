import {
  PaginatedResponse,
  PaginationMeta,
  ProblemDetails,
} from "@/types/api";

export type AuthHeaderScheme = "x-api-key" | "bearer";

export type QueryParamValue =
  | string
  | number
  | boolean
  | null
  | undefined;

export type QueryParams = Record<string, QueryParamValue | QueryParamValue[]>;

export interface ApiAuthCredentials {
  apiKey?: string | null;
  bearerToken?: string | null;
  scheme?: AuthHeaderScheme;
}

export type ApiAuthProvider = () => ApiAuthCredentials | null;

export interface ApiFetchOptions extends Omit<RequestInit, "headers" | "body"> {
  /** Override base URL for this request (defaults to NEXT_PUBLIC_API_BASE_URL). */
  baseUrl?: string;
  /** Optional query parameters serialized onto the URL. */
  params?: QueryParams;
  /** Plain JSON payload automatically serialized with Content-Type: application/json. */
  json?: unknown;
  /** Raw request body (FormData, string, Blob, etc.). Ignored if `json` is provided. */
  body?: BodyInit | null;
  /** Explicit API key injected via `x-api-key` (or `Authorization: Bearer` if authScheme="bearer"). */
  apiKey?: string;
  /** Explicit bearer token injected via `Authorization: Bearer <token>`. */
  bearerToken?: string;
  /** Preferred auth header when `apiKey` is provided. Defaults to `"x-api-key"`. */
  authScheme?: AuthHeaderScheme;
  /** Explicit correlation ID attached via `x-request-id`. Auto-generated if omitted. */
  requestId?: string;
  /** Skip automatic auth header injection (useful for public health probes). */
  skipAuth?: boolean;
  /** Additional HTTP headers. */
  headers?: HeadersInit;
}

export const DEFAULT_API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000"
).replace(/\/+$/, "");

let authProvider: ApiAuthProvider | null = null;

/**
 * Register a runtime credential provider (e.g. bound to the Zustand auth store)
 * so every `apiFetch` call automatically attaches `x-api-key` or `Authorization: Bearer`.
 */
export function setApiAuthProvider(provider: ApiAuthProvider | null): void {
  authProvider = provider;
}

/**
 * Generate a correlation ID for `x-request-id` tracing.
 */
export function generateRequestId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  const rand = Math.random().toString(36).slice(2, 10);
  return `wt-${Date.now().toString(36)}-${rand}`;
}

/**
 * Structured error thrown for non-2xx API responses, with first-class RFC 7807
 * `application/problem+json` support.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly title: string;
  readonly detail?: string;
  readonly code?: string;
  readonly type?: string;
  readonly instance?: string;
  readonly requestId: string;
  readonly problem?: ProblemDetails;
  readonly fieldErrors?: Record<string, string[]>;

  constructor(params: {
    status: number;
    title: string;
    detail?: string;
    requestId: string;
    problem?: ProblemDetails;
  }) {
    super(params.detail ?? params.title);
    this.name = "ApiError";
    this.status = params.status;
    this.title = params.title;
    this.detail = params.detail;
    this.code = params.problem?.code;
    this.type = params.problem?.type;
    this.instance = params.problem?.instance;
    this.requestId = params.problem?.traceId ?? params.requestId;
    this.problem = params.problem;
    this.fieldErrors = params.problem?.errors;
  }

  isUnauthorized(): boolean {
    return this.status === 401;
  }

  isForbidden(): boolean {
    return this.status === 403;
  }

  isNotFound(): boolean {
    return this.status === 404;
  }

  isRateLimited(): boolean {
    return this.status === 429;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

function buildUrl(
  path: string,
  baseUrl: string,
  params?: QueryParams
): string {
  const normalizedBase = baseUrl.replace(/\/+$/, "");
  const fullUrl = /^https?:\/\//i.test(path)
    ? path
    : `${normalizedBase}${path.startsWith("/") ? path : `/${path}`}`;

  if (!params) return fullUrl;

  const searchParams = new URLSearchParams();
  for (const [key, rawValue] of Object.entries(params)) {
    if (rawValue === undefined || rawValue === null) continue;
    if (Array.isArray(rawValue)) {
      for (const item of rawValue) {
        if (item !== undefined && item !== null) {
          searchParams.append(key, String(item));
        }
      }
    } else {
      searchParams.append(key, String(rawValue));
    }
  }

  const queryString = searchParams.toString();
  if (!queryString) return fullUrl;
  return `${fullUrl}${fullUrl.includes("?") ? "&" : "?"}${queryString}`;
}

function isProblemDetailsPayload(value: unknown): value is ProblemDetails {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.title === "string" ||
    typeof candidate.detail === "string" ||
    typeof candidate.type === "string"
  );
}

async function parseErrorResponse(
  response: Response,
  requestId: string
): Promise<ApiError> {
  const responseRequestId =
    response.headers.get("x-request-id") ?? requestId;
  const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
  const isProblemJson =
    contentType.includes("application/problem+json") ||
    contentType.includes("application/json");

  let problem: ProblemDetails | undefined;
  let fallbackDetail: string | undefined;

  if (isProblemJson) {
    try {
      const parsed: unknown = await response.json();
      if (isProblemDetailsPayload(parsed)) {
        problem = {
          type: parsed.type ?? "about:blank",
          title: parsed.title ?? (response.statusText || "Request Failed"),
          status:
            typeof parsed.status === "number" ? parsed.status : response.status,
          detail: parsed.detail,
          instance: parsed.instance,
          code: parsed.code,
          traceId: parsed.traceId,
          errors: parsed.errors,
        };
      } else if (
        parsed &&
        typeof parsed === "object" &&
        "message" in parsed &&
        typeof (parsed as { message?: unknown }).message === "string"
      ) {
        fallbackDetail = (parsed as { message: string }).message;
      }
    } catch {
      // Malformed JSON error payload
    }
  } else {
    try {
      const text = (await response.text()).trim();
      if (text) fallbackDetail = text;
    } catch {
      // Unreadable error body
    }
  }

  return new ApiError({
    status: response.status,
    title: problem?.title ?? (response.statusText || `HTTP ${response.status}`),
    detail: problem?.detail ?? fallbackDetail,
    requestId: responseRequestId,
    problem,
  });
}

function normalizePaginationMeta(
  rawMeta: Partial<PaginationMeta> | undefined,
  itemCount: number
): PaginationMeta {
  const page = typeof rawMeta?.page === "number" ? rawMeta.page : 1;
  const limit =
    typeof rawMeta?.limit === "number" && rawMeta.limit > 0
      ? rawMeta.limit
      : Math.max(itemCount, 1);
  const total = typeof rawMeta?.total === "number" ? rawMeta.total : itemCount;
  const totalPages =
    typeof rawMeta?.totalPages === "number"
      ? rawMeta.totalPages
      : Math.max(1, Math.ceil(total / limit));

  return {
    total,
    page,
    limit,
    totalPages,
    hasMore:
      typeof rawMeta?.hasMore === "boolean"
        ? rawMeta.hasMore
        : page < totalPages,
    nextCursor: rawMeta?.nextCursor ?? null,
  };
}

/**
 * Centralized typed HTTP client for Soroban Watchtower backend endpoints.
 *
 * - Injects `x-api-key` or `Authorization: Bearer` from explicit options or the registered auth provider
 * - Attaches a unique `x-request-id` header for end-to-end request correlation
 * - Serializes query parameters and JSON request bodies cleanly
 * - Parses RFC 7807 `application/problem+json` error responses into `ApiError`
 */
export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {}
): Promise<T> {
  const {
    baseUrl = DEFAULT_API_BASE_URL,
    params,
    json,
    body,
    apiKey,
    bearerToken,
    authScheme,
    requestId: explicitRequestId,
    skipAuth = false,
    headers: customHeaders,
    ...init
  } = options;

  const requestId = explicitRequestId ?? generateRequestId();
  const url = buildUrl(path, baseUrl, params);
  const headers = new Headers(customHeaders);

  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json, application/problem+json");
  }
  if (!headers.has("x-request-id")) {
    headers.set("x-request-id", requestId);
  }

  let resolvedBody: BodyInit | null | undefined = body;
  if (json !== undefined) {
    resolvedBody = JSON.stringify(json);
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
  } else if (
    resolvedBody &&
    typeof resolvedBody === "string" &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  if (!skipAuth) {
    const providerCreds = authProvider?.() ?? null;
    const effectiveBearer = bearerToken ?? providerCreds?.bearerToken ?? null;
    const effectiveApiKey = apiKey ?? providerCreds?.apiKey ?? null;
    const effectiveScheme: AuthHeaderScheme =
      authScheme ?? providerCreds?.scheme ?? "x-api-key";

    if (effectiveBearer) {
      headers.set("Authorization", `Bearer ${effectiveBearer}`);
    } else if (effectiveApiKey) {
      if (effectiveScheme === "bearer") {
        headers.set("Authorization", `Bearer ${effectiveApiKey}`);
      } else {
        headers.set("x-api-key", effectiveApiKey);
      }
    }
  }

  const response = await fetch(url, {
    ...init,
    headers,
    body: resolvedBody,
  });

  if (!response.ok) {
    throw await parseErrorResponse(response, requestId);
  }

  if (response.status === 204 || response.status === 205) {
    return undefined as T;
  }

  const contentLength = response.headers.get("content-length");
  if (contentLength === "0") {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
  if (contentType.includes("application/json")) {
    return (await response.json()) as T;
  }

  const text = await response.text();
  if (!text) return undefined as T;

  try {
    return JSON.parse(text) as T;
  } catch {
    return text as unknown as T;
  }
}

/**
 * Typed helper for paginated backend endpoints returning `{ data, meta }`.
 */
export async function apiFetchPaginated<T>(
  path: string,
  options: ApiFetchOptions = {}
): Promise<PaginatedResponse<T>> {
  const payload = await apiFetch<
    Partial<PaginatedResponse<T>> | T[]
  >(path, options);

  if (Array.isArray(payload)) {
    return {
      data: payload,
      meta: normalizePaginationMeta(undefined, payload.length),
    };
  }

  const data = Array.isArray(payload?.data) ? payload.data : [];
  return {
    data,
    meta: normalizePaginationMeta(payload?.meta, data.length),
  };
}

/**
 * Ergonomic HTTP method wrappers around `apiFetch`.
 */
export const apiClient = {
  get: <T>(path: string, options?: Omit<ApiFetchOptions, "method" | "json" | "body">) =>
    apiFetch<T>(path, { ...options, method: "GET" }),

  getPaginated: <T>(
    path: string,
    options?: Omit<ApiFetchOptions, "method" | "json" | "body">
  ) => apiFetchPaginated<T>(path, { ...options, method: "GET" }),

  post: <T>(path: string, json?: unknown, options?: Omit<ApiFetchOptions, "method" | "json">) =>
    apiFetch<T>(path, { ...options, method: "POST", json }),

  put: <T>(path: string, json?: unknown, options?: Omit<ApiFetchOptions, "method" | "json">) =>
    apiFetch<T>(path, { ...options, method: "PUT", json }),

  patch: <T>(path: string, json?: unknown, options?: Omit<ApiFetchOptions, "method" | "json">) =>
    apiFetch<T>(path, { ...options, method: "PATCH", json }),

  delete: <T = void>(path: string, options?: Omit<ApiFetchOptions, "method">) =>
    apiFetch<T>(path, { ...options, method: "DELETE" }),
};

/**
 * Backward-compatible alias for `apiFetch`.
 */
export const apiRequest = apiFetch;
