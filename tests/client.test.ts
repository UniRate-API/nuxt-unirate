import { describe, it, expect } from "vitest";
import {
  UniRateClient,
  UniRateError,
  AuthenticationError,
  RateLimitError,
  InvalidCurrencyError,
  InvalidRequestError,
  ProRequiredError,
} from "../src/runtime/client.js";
import { makeFetch } from "./mock-fetch.js";

const make = (routes: Parameters<typeof makeFetch>[0], apiKey = "test-key") => {
  const handle = makeFetch(routes);
  const client = new UniRateClient({ apiKey, fetch: handle.fetch });
  return { client, handle };
};

describe("UniRateClient construction", () => {
  it("throws without an api key", () => {
    expect(() => new UniRateClient({ apiKey: "" })).toThrow(UniRateError);
  });

  it("strips trailing slashes from baseUrl", async () => {
    const { client, handle } = (() => {
      const h = makeFetch({ "/api/currencies": { body: { currencies: ["USD"] } } });
      return {
        client: new UniRateClient({ apiKey: "k", baseUrl: "https://example.com//", fetch: h.fetch }),
        handle: h,
      };
    })();
    await client.listCurrencies();
    expect(handle.calls[0]).toMatch(/^https:\/\/example\.com\/api\/currencies/);
  });

  it("uses an injected fetch implementation", async () => {
    const { client, handle } = make({ "/api/currencies": { body: { currencies: ["USD"] } } });
    await client.listCurrencies();
    expect(handle.mock).toHaveBeenCalledOnce();
  });
});

describe("getRate", () => {
  it("returns a single numeric rate when `to` is given", async () => {
    const { client, handle } = make({ "/api/rates": { body: { rate: "0.92" } } });
    expect(await client.getRate("USD", "EUR")).toBe(0.92);
    const url = new URL(handle.calls[0]);
    expect(url.searchParams.get("from")).toBe("USD");
    expect(url.searchParams.get("to")).toBe("EUR");
    expect(url.searchParams.get("api_key")).toBe("test-key");
  });

  it("upper-cases currency codes", async () => {
    const { client, handle } = make({ "/api/rates": { body: { rate: 1 } } });
    await client.getRate("usd", "gbp");
    const url = new URL(handle.calls[0]);
    expect(url.searchParams.get("from")).toBe("USD");
    expect(url.searchParams.get("to")).toBe("GBP");
  });

  it("returns a rate map when `to` is omitted", async () => {
    const { client } = make({ "/api/rates": { body: { rates: { EUR: "0.9", GBP: 0.8 } } } });
    expect(await client.getRate("USD")).toEqual({ EUR: 0.9, GBP: 0.8 });
  });

  it("throws on malformed single-rate payload", async () => {
    const { client } = make({ "/api/rates": { body: {} } });
    await expect(client.getRate("USD", "EUR")).rejects.toThrow(/Malformed/);
  });
});

describe("convert", () => {
  it("returns the numeric result", async () => {
    const { client, handle } = make({ "/api/convert": { body: { result: "184.5" } } });
    expect(await client.convert("EUR", 200, "USD")).toBe(184.5);
    const url = new URL(handle.calls[0]);
    expect(url.searchParams.get("from")).toBe("USD");
    expect(url.searchParams.get("to")).toBe("EUR");
    expect(url.searchParams.get("amount")).toBe("200");
  });

  it("throws on malformed convert payload", async () => {
    const { client } = make({ "/api/convert": { body: {} } });
    await expect(client.convert("EUR", 1, "USD")).rejects.toThrow(/Malformed/);
  });
});

describe("listCurrencies", () => {
  it("returns the currency array", async () => {
    const { client } = make({ "/api/currencies": { body: { currencies: ["USD", "EUR"] } } });
    expect(await client.listCurrencies()).toEqual(["USD", "EUR"]);
  });

  it("throws when currencies is not an array", async () => {
    const { client } = make({ "/api/currencies": { body: { currencies: "nope" } } });
    await expect(client.listCurrencies()).rejects.toThrow(/Malformed/);
  });
});

describe("getHistoricalRate", () => {
  it("returns a single rate for amount 1", async () => {
    const { client } = make({ "/api/historical/rates": { body: { rate: "0.88" } } });
    expect(await client.getHistoricalRate("2024-01-01", 1, "USD", "EUR")).toBe(0.88);
  });

  it("returns result for amount != 1", async () => {
    const { client } = make({ "/api/historical/rates": { body: { result: "88" } } });
    expect(await client.getHistoricalRate("2024-01-01", 100, "USD", "EUR")).toBe(88);
  });

  it("returns a map when `to` omitted", async () => {
    const { client } = make({
      "/api/historical/rates": { body: { rates: { EUR: "0.9" } } },
    });
    expect(await client.getHistoricalRate("2024-01-01", 1, "USD")).toEqual({ EUR: 0.9 });
  });
});

describe("getVatRates", () => {
  it("fetches all VAT rates", async () => {
    const { client } = make({
      "/api/vat/rates": { body: { total_countries: 1, date: "x", vat_rates: {} } },
    });
    const all = await client.getVatRates();
    expect(all.total_countries).toBe(1);
  });

  it("fetches a single country and upper-cases it", async () => {
    const { client, handle } = make({
      "/api/vat/rates": { body: { country: "DE", vat_data: {} } },
    });
    await client.getVatRates("de");
    expect(new URL(handle.calls[0]).searchParams.get("country")).toBe("DE");
  });
});

describe("getTimeSeries", () => {
  it("passes joined currencies and base", async () => {
    const { client, handle } = make({
      "/api/historical/timeseries": { body: { data: { "2024-01-01": { EUR: 0.9 } } } },
    });
    const data = await client.getTimeSeries("2024-01-01", "2024-01-02", 1, "usd", ["eur", "gbp"]);
    expect(data).toEqual({ "2024-01-01": { EUR: 0.9 } });
    const url = new URL(handle.calls[0]);
    expect(url.searchParams.get("base")).toBe("USD");
    expect(url.searchParams.get("currencies")).toBe("EUR,GBP");
  });
});

describe("error mapping", () => {
  const cases: [number, unknown][] = [
    [400, InvalidRequestError],
    [401, AuthenticationError],
    [403, ProRequiredError],
    [404, InvalidCurrencyError],
    [429, RateLimitError],
  ];
  for (const [status, ctor] of cases) {
    it(`maps HTTP ${status}`, async () => {
      const { client } = make({
        "/api/rates": { status, body: { error: `boom ${status}` } },
      });
      await expect(client.getRate("USD", "EUR")).rejects.toBeInstanceOf(ctor as never);
    });
  }

  it("maps an unknown status to the base error", async () => {
    const { client } = make({ "/api/rates": { status: 500, body: { error: "server" } } });
    await expect(client.getRate("USD", "EUR")).rejects.toBeInstanceOf(UniRateError);
  });

  it("wraps network errors", async () => {
    const { client } = make({ "/api/rates": { error: new Error("ECONNRESET") } });
    await expect(client.getRate("USD", "EUR")).rejects.toThrow(/failed: ECONNRESET/);
  });

  it("throws on non-JSON success payloads", async () => {
    const { client } = make({ "/api/currencies": { rawText: "<html>not json</html>" } });
    await expect(client.listCurrencies()).rejects.toThrow(/Non-JSON/);
  });

  it("aborts on timeout", async () => {
    const handle = makeFetch({ "/api/rates": { delay: 50, body: { rate: 1 } } });
    const client = new UniRateClient({ apiKey: "k", fetch: handle.fetch, timeoutMs: 5 });
    await expect(client.getRate("USD", "EUR")).rejects.toThrow(/failed/);
  });
});
