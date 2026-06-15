/**
 * Pure helpers shared by the server proxy route. Kept dependency-free so they
 * can be unit-tested without an h3 / Nitro runtime.
 */

export const DEFAULT_ALLOWED_PATHS = [
  "/api/rates",
  "/api/convert",
  "/api/currencies",
  "/api/vat/rates",
  "/api/historical/rates",
  "/api/historical/timeseries",
  "/api/historical/limits",
];

/** Normalise a caller-supplied `path` query value to a leading-slash API path. */
export function normalizePath(path: string): string {
  return path.startsWith("/") ? path : `/${path}`;
}

export function isPathAllowed(path: string, allowed: Iterable<string>): boolean {
  return new Set(allowed).has(normalizePath(path));
}

/**
 * Build the upstream UniRate URL for a proxied request: injects the server-side
 * api_key and forwards every query param except the routing `path` key.
 */
export function buildUpstreamUrl(
  baseUrl: string,
  apiPath: string,
  query: Record<string, unknown>,
  apiKey: string,
): string {
  const target = new URL(baseUrl.replace(/\/+$/, "") + normalizePath(apiPath));
  target.searchParams.set("api_key", apiKey);
  for (const [k, v] of Object.entries(query)) {
    if (k === "path" || v === undefined || v === null) continue;
    target.searchParams.set(k, String(v));
  }
  return target.toString();
}
