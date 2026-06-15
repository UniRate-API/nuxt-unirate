import { useRuntimeConfig } from "#imports";
import { UniRateClient } from "../../client.js";
import type { UniRatePrivateConfig } from "../../types.js";

let cached: UniRateClient | undefined;

/**
 * Server-side UniRate client, auto-imported in `server/`. Reads the API key
 * from the private runtime config so the key never reaches the browser bundle.
 * Returns a process-wide singleton.
 */
export function useUniRateClient(): UniRateClient {
  if (cached) return cached;

  const cfg = (useRuntimeConfig().unirate ?? {}) as Partial<UniRatePrivateConfig>;
  if (!cfg.apiKey) {
    throw new Error(
      "UniRate API key not configured. Set `unirate.apiKey` in nuxt.config, or the " +
        "NUXT_UNIRATE_API_KEY / UNIRATE_API_KEY environment variable.",
    );
  }

  cached = new UniRateClient({
    apiKey: cfg.apiKey,
    baseUrl: cfg.baseUrl,
    timeoutMs: cfg.timeoutMs,
    userAgent: "@unirate/nuxt/0.1.0",
  });
  return cached;
}
