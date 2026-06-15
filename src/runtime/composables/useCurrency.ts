import { useRuntimeConfig, useState, useCookie, useRequestHeaders } from "#imports";
import type { Ref } from "vue";
import { detectCurrency, UNIRATE_CURRENCY_COOKIE } from "../currency.js";
import type { UniRatePublicConfig } from "../types.js";

export interface UseCurrencyReturn {
  /** Reactive ISO-4217 currency code for the visitor. */
  currency: Ref<string>;
  /** Persist a new currency choice to the cookie + shared state. */
  setCurrency: (code: string) => void;
}

/**
 * Detect the visitor's currency once (cookie → Accept-Language → default),
 * share it across the app via `useState`, and persist the choice to a cookie.
 * SSR-safe: header reading happens on the server, the value hydrates to the
 * client.
 */
export function useCurrency(defaultCurrency = "USD"): UseCurrencyReturn {
  const pub = (useRuntimeConfig().public.unirate ?? {}) as Partial<UniRatePublicConfig> & {
    cookieName?: string;
  };
  const cookieName = pub.cookieName ?? UNIRATE_CURRENCY_COOKIE;
  const cookie = useCookie<string | null>(cookieName, {
    path: "/",
    sameSite: "lax",
    maxAge: 365 * 24 * 60 * 60,
  });

  const currency = useState<string>("unirate:currency", () => {
    const headers = import.meta.server ? useRequestHeaders(["accept-language"]) : {};
    return detectCurrency({
      cookieValue: cookie.value,
      acceptLanguage: headers["accept-language"] ?? null,
      defaultCurrency,
    });
  });

  if (!cookie.value) cookie.value = currency.value;

  function setCurrency(code: string): void {
    const next = code.toUpperCase();
    currency.value = next;
    cookie.value = next;
  }

  return { currency, setCurrency };
}
