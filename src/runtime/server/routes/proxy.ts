import { defineEventHandler, getQuery, setResponseHeader, createError } from "h3";
import { useRuntimeConfig } from "#imports";
import { buildUpstreamUrl, isPathAllowed } from "../../proxy.js";
import type { UniRatePrivateConfig } from "../../types.js";

/**
 * Server proxy: forwards an allow-listed UniRate path to the upstream API while
 * keeping the api_key server-side. Mounted by the module at the configured
 * `proxyRoute` (default `/api/_unirate`). The client `useUniRate()` composable
 * talks to this endpoint, never to the upstream directly.
 */
export default defineEventHandler(async (event) => {
  const cfg = (useRuntimeConfig().unirate ?? {}) as Partial<UniRatePrivateConfig>;
  if (!cfg.apiKey) {
    throw createError({ statusCode: 500, statusMessage: "UniRate API key not configured" });
  }

  const query = getQuery(event) as Record<string, unknown>;
  const path = typeof query.path === "string" ? query.path : undefined;
  if (!path) {
    throw createError({ statusCode: 400, statusMessage: "Missing 'path' query parameter" });
  }

  const allowed = cfg.allowedPaths ?? [];
  if (!isPathAllowed(path, allowed)) {
    throw createError({ statusCode: 403, statusMessage: `Path not allowed: ${path}` });
  }

  const target = buildUpstreamUrl(
    cfg.baseUrl ?? "https://api.unirateapi.com",
    path,
    query,
    cfg.apiKey,
  );

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), cfg.timeoutMs ?? 30_000);
  try {
    const upstream = await fetch(target, {
      headers: { Accept: "application/json", "User-Agent": "@unirate/nuxt/0.1.0" },
      signal: ctrl.signal,
    });
    const text = await upstream.text();
    setResponseHeader(event, "Content-Type", upstream.headers.get("Content-Type") ?? "application/json");
    setResponseHeader(event, "Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
    event.node.res.statusCode = upstream.status;
    return text;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw createError({ statusCode: 502, statusMessage: `Upstream request failed: ${message}` });
  } finally {
    clearTimeout(timer);
  }
});
