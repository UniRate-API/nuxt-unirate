import { useRuntimeConfig } from "#imports";
import { toNum, toRates } from "../parse.js";
import type {
  HistoricalLimitsResponse,
  VATRateOne,
  VATRatesAll,
} from "../client.js";
import type { UniRatePublicConfig } from "../types.js";

/**
 * Universal (SSR + client) UniRate composable. Every call is routed through the
 * server proxy registered by the module, so the API key never reaches the
 * browser. Mirrors the server client's method surface.
 */
export function useUniRate() {
  const pub = (useRuntimeConfig().public.unirate ?? {}) as Partial<UniRatePublicConfig>;
  const proxyRoute = pub.proxyRoute ?? "/api/_unirate";

  async function get<T>(
    path: string,
    params: Record<string, string | number | undefined> = {},
  ): Promise<T> {
    const query: Record<string, string | number> = { path };
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined) query[k] = v;
    }
    return $fetch<T>(proxyRoute, { query });
  }

  async function getRate(
    from: string,
    to?: string,
  ): Promise<number | Record<string, number>> {
    const raw = await get<{
      rate?: string | number;
      rates?: Record<string, string | number>;
    }>("/api/rates", { from: from.toUpperCase(), to: to?.toUpperCase() });
    if (to) return toNum(raw.rate);
    return toRates(raw.rates ?? {});
  }

  async function convert(from: string, to: string, amount: number): Promise<number> {
    const raw = await get<{ result?: string | number }>("/api/convert", {
      from: from.toUpperCase(),
      to: to.toUpperCase(),
      amount,
    });
    return toNum(raw.result);
  }

  async function listCurrencies(): Promise<string[]> {
    const raw = await get<{ currencies?: string[] }>("/api/currencies");
    return raw.currencies ?? [];
  }

  async function getHistoricalRate(
    date: string,
    from: string,
    to?: string,
    amount = 1,
  ): Promise<number | Record<string, number>> {
    const raw = await get<{
      rate?: string | number;
      result?: string | number;
      rates?: Record<string, string | number>;
      results?: Record<string, string | number>;
    }>("/api/historical/rates", { date, amount, from: from.toUpperCase(), to: to?.toUpperCase() });
    if (to) return toNum(amount === 1 ? raw.rate : raw.result);
    return toRates((amount === 1 ? raw.rates : raw.results) ?? {});
  }

  function getVatRates(): Promise<VATRatesAll>;
  function getVatRates(country: string): Promise<VATRateOne>;
  function getVatRates(country?: string): Promise<VATRatesAll | VATRateOne> {
    return get("/api/vat/rates", { country: country?.toUpperCase() });
  }

  async function getTimeSeries(
    startDate: string,
    endDate: string,
    base = "USD",
    currencies?: string[],
    amount = 1,
  ): Promise<Record<string, Record<string, number>>> {
    const raw = await get<{ data: Record<string, Record<string, number>> }>(
      "/api/historical/timeseries",
      {
        start_date: startDate,
        end_date: endDate,
        amount,
        base: base.toUpperCase(),
        currencies: currencies?.length ? currencies.map((c) => c.toUpperCase()).join(",") : undefined,
      },
    );
    return raw.data;
  }

  function getHistoricalLimits(): Promise<HistoricalLimitsResponse> {
    return get("/api/historical/limits");
  }

  return {
    getRate,
    convert,
    listCurrencies,
    getHistoricalRate,
    getVatRates,
    getTimeSeries,
    getHistoricalLimits,
  };
}
