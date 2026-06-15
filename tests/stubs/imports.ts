/**
 * Test-only stand-in for Nuxt's `#imports` virtual module, wired in via the
 * vitest alias in vitest.config.ts. Lets us exercise the composables without a
 * full Nuxt runtime.
 */

let runtimeConfig: Record<string, unknown> & { public: Record<string, unknown> } = {
  public: {},
};

export function __setRuntimeConfig(
  cfg: Record<string, unknown> & { public: Record<string, unknown> },
): void {
  runtimeConfig = cfg;
}

export function useRuntimeConfig() {
  return runtimeConfig;
}

export function useState<T>(_key: string, init: () => T): { value: T } {
  return { value: init() };
}

export function useCookie<T>(_name: string, _opts?: Record<string, unknown>): { value: T } {
  return { value: null as T };
}

export function useRequestHeaders(_keys: string[]): Record<string, string | undefined> {
  return {};
}
