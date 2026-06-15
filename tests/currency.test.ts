import { describe, it, expect } from "vitest";
import { detectCurrency, LOCALE_CURRENCY } from "../src/runtime/currency.js";

describe("detectCurrency", () => {
  it("prefers an existing cookie value, upper-cased", () => {
    expect(detectCurrency({ cookieValue: "gbp", acceptLanguage: "fr-FR" })).toBe("GBP");
  });

  it("maps a region tag from Accept-Language", () => {
    expect(detectCurrency({ acceptLanguage: "en-GB,en;q=0.9" })).toBe("GBP");
  });

  it("maps euro-area regions to EUR", () => {
    expect(detectCurrency({ acceptLanguage: "de-DE" })).toBe("EUR");
  });

  it("falls back to a language tag when the region is unknown", () => {
    expect(detectCurrency({ acceptLanguage: "ja" })).toBe("JPY");
  });

  it("falls through multiple tags until one matches", () => {
    expect(detectCurrency({ acceptLanguage: "xx-YY,zh-CN;q=0.8" })).toBe("CNY");
  });

  it("returns the default when nothing matches", () => {
    expect(detectCurrency({ acceptLanguage: "xx-YY", defaultCurrency: "CAD" })).toBe("CAD");
  });

  it("defaults to USD with no input", () => {
    expect(detectCurrency()).toBe("USD");
  });

  it("respects a custom locale→currency map", () => {
    expect(
      detectCurrency({ acceptLanguage: "en-US", localeCurrencyMap: { US: "BTC" } }),
    ).toBe("BTC");
  });

  it("ships a broad region table", () => {
    expect(Object.keys(LOCALE_CURRENCY).length).toBeGreaterThan(50);
  });
});
