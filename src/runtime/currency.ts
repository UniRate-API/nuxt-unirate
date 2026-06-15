/**
 * Locale → currency heuristics for `useCurrency()`. Pure and dependency-free so
 * the detection logic can be unit-tested in isolation.
 */

export const LOCALE_CURRENCY: Record<string, string> = {
  US: "USD", GB: "GBP", AU: "AUD", CA: "CAD", NZ: "NZD",
  JP: "JPY", CN: "CNY", HK: "HKD", SG: "SGD", TW: "TWD",
  KR: "KRW", IN: "INR", PH: "PHP", TH: "THB", MY: "MYR",
  ID: "IDR", VN: "VND",
  CH: "CHF", NO: "NOK", SE: "SEK", DK: "DKK", PL: "PLN",
  CZ: "CZK", HU: "HUF", RO: "RON", BG: "BGN", HR: "EUR",
  AT: "EUR", BE: "EUR", CY: "EUR", EE: "EUR", FI: "EUR",
  FR: "EUR", DE: "EUR", GR: "EUR", IE: "EUR", IT: "EUR",
  LV: "EUR", LT: "EUR", LU: "EUR", MT: "EUR", NL: "EUR",
  PT: "EUR", SK: "EUR", SI: "EUR", ES: "EUR",
  BR: "BRL", MX: "MXN", AR: "ARS", CL: "CLP", CO: "COP",
  PE: "PEN", UY: "UYU",
  ZA: "ZAR", NG: "NGN", KE: "KES", GH: "GHS", EG: "EGP",
  MA: "MAD", TN: "TND",
  AE: "AED", SA: "SAR", QA: "QAR", KW: "KWD", BH: "BHD",
  OM: "OMR", JO: "JOD", IL: "ILS", TR: "TRY",
  RU: "RUB", UA: "UAH", KZ: "KZT",
  PK: "PKR", BD: "BDT", LK: "LKR",
};

export const LANG_CURRENCY: Record<string, string> = {
  en: "USD", ja: "JPY", zh: "CNY", ko: "KRW", de: "EUR",
  fr: "EUR", es: "EUR", it: "EUR", pt: "BRL", nl: "EUR",
  sv: "SEK", no: "NOK", da: "DKK", fi: "EUR", pl: "PLN",
  cs: "CZK", hu: "HUF", ro: "RON", bg: "BGN", hr: "EUR",
  tr: "TRY", ar: "SAR", he: "ILS", hi: "INR", th: "THB",
  vi: "VND", ms: "MYR", id: "IDR", ru: "RUB", uk: "UAH",
};

export const UNIRATE_CURRENCY_COOKIE = "unirate_currency";

export interface DetectCurrencyOptions {
  acceptLanguage?: string | null;
  cookieValue?: string | null;
  defaultCurrency?: string;
  localeCurrencyMap?: Record<string, string>;
}

/**
 * Resolve a currency code from (in precedence order) an existing cookie, the
 * `Accept-Language` header's region/language tags, then a default.
 */
export function detectCurrency(opts: DetectCurrencyOptions = {}): string {
  if (opts.cookieValue) return opts.cookieValue.toUpperCase();

  const accept = opts.acceptLanguage;
  if (accept) {
    const map = opts.localeCurrencyMap ?? LOCALE_CURRENCY;
    for (const part of accept.split(",")) {
      const tag = part.split(";")[0].trim();
      if (!tag) continue;
      const region = tag.split("-")[1]?.toUpperCase();
      if (region && map[region]) return map[region];
      const lang = tag.split("-")[0].toLowerCase();
      if (LANG_CURRENCY[lang]) return LANG_CURRENCY[lang];
    }
  }

  return (opts.defaultCurrency ?? "USD").toUpperCase();
}
