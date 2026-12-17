import { ApiError, parseApiError } from "./errors";

export type QueryParamValue = string | number | boolean | null | undefined;
export type QueryParams = Record<string, QueryParamValue>;

export interface ApiCallContext {
  accessToken?: string;
  cartSession?: string;
  idempotencyKey?: string;
  cookie?: string;
  headers?: HeadersInit;
  cache?: RequestCache;
  credentials?: RequestCredentials;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
}

export interface ApiRequestOptions<TQuery extends object = QueryParams>
  extends ApiCallContext {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: TQuery;
  body?: unknown;
}

export function getApiBaseUrl(): string {
  const rawUrl =
    process.env.API_URL?.trim() || process.env.NEXT_PUBLIC_API_URL?.trim();
  if (!rawUrl) {
    throw new Error(
      "API base URL is not configured. Define API_URL or NEXT_PUBLIC_API_URL.",
    );
  }

  return rawUrl.replace(/\/+$/, "");
}

function buildUrl(path: string, query?: object): string {
  const baseUrl = getApiBaseUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${baseUrl}${normalizedPath}`;

  if (!query) return url;

  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    searchParams.append(key, String(value));
  }

  const queryString = searchParams.toString();
  return queryString ? `${url}?${queryString}` : url;
}

function buildHeaders(options: ApiCallContext & { body?: unknown }): Headers {
  const headers = new Headers(options.headers);
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }
  if (options.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (options.accessToken) {
    headers.set("Authorization", `Bearer ${options.accessToken}`);
  }
  if (options.cartSession) {
    headers.set("X-Cart-Session", options.cartSession);
  }
  if (options.idempotencyKey) {
    headers.set("Idempotency-Key", options.idempotencyKey);
  }
  if (options.cookie) {
    headers.set("Cookie", options.cookie);
  }
  return headers;
}

async function readResponseBody(response: Response): Promise<unknown> {
  if (response.status === 204 || response.status === 205) {
    return undefined;
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const text = await response.text();
    if (!text.trim()) return undefined;
    try {
      return JSON.parse(text) as unknown;
    } catch {
      if (!response.ok) {
        return text;
      }
      throw new ApiError(
        response.status,
        "Invalid JSON response",
        "InvalidResponse",
        text,
      );
    }
  }

  const text = await response.text();
  if (!text.trim()) return undefined;
  if (response.ok) {
    throw new ApiError(
      response.status,
      "Invalid JSON response",
      "InvalidResponse",
      text,
    );
  }
  return text;
}

export async function apiRequest<TResponse, TQuery extends object = QueryParams>(
  path: string,
  options: ApiRequestOptions<TQuery> = {},
): Promise<TResponse> {
  const fetchFn = options.fetchImpl ?? fetch;
  const url = buildUrl(path, options.query);
  const headers = buildHeaders(options);

  const response = await fetchFn(url, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    cache: options.cache,
    credentials: options.credentials,
    signal: options.signal,
  });

  const payload = await readResponseBody(response);

  if (!response.ok) {
    throw parseApiError(response.status, payload);
  }

  return payload as TResponse;
}
