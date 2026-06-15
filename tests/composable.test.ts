import { describe, it, expect, beforeEach, vi } from "vitest";
import { useUniRate } from "../src/runtime/composables/useUniRate.js";
import { __setRuntimeConfig } from "./stubs/imports.js";

interface Call {
  url: string;
  query: Record<string, unknown>;
}

let calls: Call[] = [];

function installFetch(responder: (path: string, query: Record<string, unknown>) => unknown) {
  calls = [];
  (globalThis as Record<string, unknown>).$fetch = vi.fn(
    async (url: string, opts?: { query?: Record<string, unknown> }) => {
      const query = opts?.query ?? {};
      calls.push({ url, query });
      return responder(String(query.path), query);
    },
  );
}

beforeEach(() => {
  __setRuntimeConfig({ public: { unirate: { proxyRoute: "/api/_unirate" } } });
});

describe("useUniRate via proxy", () => {
  it("getRate hits the proxy with path + upper-cased codes and parses the rate", async () => {
    installFetch(() => ({ rate: "0.92" }));
    const rate = await useUniRate().getRate("usd", "eur");
    expect(rate).toBe(0.92);
    expect(calls[0].url).toBe("/api/_unirate");
    expect(calls[0].query).toMatchObject({ path: "/api/rates", from: "USD", to: "EUR" });
  });

  it("getRate without `to` returns a parsed rate map", async () => {
    installFetch(() => ({ rates: { EUR: "0.9", GBP: 0.8 } }));
    expect(await useUniRate().getRate("USD")).toEqual({ EUR: 0.9, GBP: 0.8 });
  });

  it("convert posts amount and parses the result", async () => {
    installFetch(() => ({ result: "184.5" }));
    expect(await useUniRate().convert("usd", "eur", 200)).toBe(184.5);
    expect(calls[0].query).toMatchObject({ path: "/api/convert", from: "USD", to: "EUR", amount: 200 });
  });

  it("listCurrencies returns the array", async () => {
    installFetch(() => ({ currencies: ["USD", "EUR"] }));
    expect(await useUniRate().listCurrencies()).toEqual(["USD", "EUR"]);
  });

  it("getHistoricalRate honours amount for the single-pair branch", async () => {
    installFetch((_path, q) => (q.amount === 1 ? { rate: "0.88" } : { result: "88" }));
    expect(await useUniRate().getHistoricalRate("2024-01-01", "USD", "EUR")).toBe(0.88);
    expect(await useUniRate().getHistoricalRate("2024-01-01", "USD", "EUR", 100)).toBe(88);
  });

  it("getTimeSeries joins currencies and returns the data block", async () => {
    installFetch(() => ({ data: { "2024-01-01": { EUR: 0.9 } } }));
    const data = await useUniRate().getTimeSeries("2024-01-01", "2024-01-02", "usd", ["eur", "gbp"]);
    expect(data).toEqual({ "2024-01-01": { EUR: 0.9 } });
    expect(calls[0].query).toMatchObject({ base: "USD", currencies: "EUR,GBP" });
  });

  it("falls back to the default proxy route when config is empty", async () => {
    __setRuntimeConfig({ public: {} });
    installFetch(() => ({ currencies: [] }));
    await useUniRate().listCurrencies();
    expect(calls[0].url).toBe("/api/_unirate");
  });

  it("uses a custom proxy route from runtime config", async () => {
    __setRuntimeConfig({ public: { unirate: { proxyRoute: "/fx-proxy" } } });
    installFetch(() => ({ currencies: [] }));
    await useUniRate().listCurrencies();
    expect(calls[0].url).toBe("/fx-proxy");
  });
});
