import {
  defineNuxtModule,
  createResolver,
  addComponent,
  addImportsDir,
  addServerImportsDir,
  addServerHandler,
} from "@nuxt/kit";
import { DEFAULT_ALLOWED_PATHS } from "./runtime/proxy.js";

export interface ModuleOptions {
  /** UniRate API key. Falls back to NUXT_UNIRATE_API_KEY / UNIRATE_API_KEY env. */
  apiKey?: string;
  /** Upstream API base URL. Defaults to https://api.unirateapi.com */
  baseUrl?: string;
  /** Per-request timeout in milliseconds. Default 30000. */
  timeoutMs?: number;
  /** Register the server proxy route so the client composable can run. Default true. */
  addProxy?: boolean;
  /** Path the server proxy is mounted at. Default `/api/_unirate`. */
  proxyRoute?: string;
  /** API paths the proxy is allowed to forward. Defaults to the full UniRate surface. */
  allowedPaths?: string[];
  /** Register `<Currency>` + `<Rate>` components. Default true. */
  components?: boolean;
  /** Component name prefix, e.g. "Uni" → `<UniCurrency>`. Default "" (no prefix). */
  prefix?: string;
  /** Cookie name used by `useCurrency()`. Default `unirate_currency`. */
  cookieName?: string;
}

export default defineNuxtModule<ModuleOptions>({
  meta: {
    name: "@unirate/nuxt",
    configKey: "unirate",
    compatibility: { nuxt: ">=3.0.0" },
  },
  defaults: {
    addProxy: true,
    proxyRoute: "/api/_unirate",
    components: true,
    prefix: "",
  },
  setup(options, nuxt) {
    const resolver = createResolver(import.meta.url);

    const apiKey = options.apiKey ?? process.env.UNIRATE_API_KEY ?? "";
    const baseUrl = (options.baseUrl ?? "https://api.unirateapi.com").replace(/\/+$/, "");
    const timeoutMs = options.timeoutMs ?? 30_000;
    const allowedPaths = options.allowedPaths ?? DEFAULT_ALLOWED_PATHS;
    const proxyRoute = options.proxyRoute ?? "/api/_unirate";

    if (!apiKey) {
      console.warn(
        "[@unirate/nuxt] No API key set. Provide `unirate.apiKey` in nuxt.config or " +
          "the NUXT_UNIRATE_API_KEY / UNIRATE_API_KEY environment variable before making requests.",
      );
    }

    // Private (server-only) config — never bundled into the client.
    const rc = nuxt.options.runtimeConfig;
    rc.unirate = {
      apiKey,
      baseUrl,
      timeoutMs,
      allowedPaths,
      ...(rc.unirate as Record<string, unknown> | undefined),
    };
    // Public config — only the proxy route + cookie name reach the browser.
    rc.public.unirate = {
      proxyRoute,
      cookieName: options.cookieName ?? "unirate_currency",
      ...(rc.public.unirate as Record<string, unknown> | undefined),
    };

    // Server-side `useUniRateClient()` auto-import (key stays on the server).
    addServerImportsDir(resolver.resolve("./runtime/server/utils"));

    // `useUniRate()` + `useCurrency()` app composables.
    addImportsDir(resolver.resolve("./runtime/composables"));

    // Server proxy route so the client composable never touches the upstream key.
    if (options.addProxy !== false) {
      addServerHandler({
        route: proxyRoute,
        method: "get",
        handler: resolver.resolve("./runtime/server/routes/proxy"),
      });
    }

    // Presentational components.
    if (options.components !== false) {
      const prefix = options.prefix ?? "";
      addComponent({
        name: `${prefix}Currency`,
        filePath: resolver.resolve("./runtime/components/Currency.vue"),
      });
      addComponent({
        name: `${prefix}Rate`,
        filePath: resolver.resolve("./runtime/components/Rate.vue"),
      });
    }
  },
});
