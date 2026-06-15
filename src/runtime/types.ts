/** Server-only runtime config (never exposed to the client bundle). */
export interface UniRatePrivateConfig {
  apiKey: string;
  baseUrl: string;
  timeoutMs: number;
  allowedPaths: string[];
}

/** Public runtime config — only the proxy route path reaches the client. */
export interface UniRatePublicConfig {
  proxyRoute: string;
}
