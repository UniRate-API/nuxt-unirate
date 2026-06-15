import { UniRateError } from "./client.js";

export const toNum = (v: unknown): number => {
  const n = typeof v === "string" ? Number.parseFloat(v) : (v as number);
  if (!Number.isFinite(n)) {
    throw new UniRateError(`Non-numeric value: ${String(v)}`);
  }
  return n;
};

export const toRates = (raw: Record<string, unknown>): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw)) out[k] = toNum(v);
  return out;
};
