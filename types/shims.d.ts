/**
 * Local ambient stubs for the slice of Nuxt / Vue / h3 APIs this module uses.
 *
 * Declared here so the package type-checks and builds WITHOUT installing the
 * full `nuxt` / `@nuxt/kit` / `vue` dependency trees — keeping the install +
 * audit surface to typescript + vitest only (the next-unirate stub lesson).
 * At the consumer's build/runtime these specifiers resolve to the real Nuxt
 * packages, which are always present in a Nuxt app.
 */

declare module "@nuxt/kit" {
  export interface ModuleMeta {
    name?: string;
    configKey?: string;
    compatibility?: { nuxt?: string };
  }
  export interface ModuleDefinition<T> {
    meta?: ModuleMeta;
    defaults?: Partial<T> | ((nuxt: unknown) => Partial<T>);
    setup?: (options: T, nuxt: Nuxt) => void | Promise<void>;
  }
  export interface Nuxt {
    options: {
      runtimeConfig: Record<string, unknown> & { public: Record<string, unknown> };
      [key: string]: unknown;
    };
    hook(name: string, fn: (...args: unknown[]) => unknown): void;
    [key: string]: unknown;
  }
  export interface Resolver {
    resolve(...path: string[]): string;
    resolvePath(path: string): Promise<string>;
  }
  export function defineNuxtModule<T>(def: ModuleDefinition<T>): unknown;
  export function createResolver(base: string | URL): Resolver;
  export function addComponent(opts: {
    name: string;
    filePath: string;
    [key: string]: unknown;
  }): void;
  export function addImportsDir(dir: string | string[]): void;
  export function addServerImportsDir(dir: string | string[]): void;
  export function addServerHandler(opts: {
    route?: string;
    handler: string;
    method?: string;
    [key: string]: unknown;
  }): void;
}

declare module "h3" {
  export interface H3Event {
    node: { res: { statusCode: number } };
    [key: string]: unknown;
  }
  export function defineEventHandler<T>(
    handler: (event: H3Event) => T,
  ): (event: H3Event) => T;
  export function getQuery(event: H3Event): Record<string, unknown>;
  export function setResponseHeader(event: H3Event, name: string, value: string): void;
  export function createError(opts: {
    statusCode: number;
    statusMessage?: string;
  }): Error;
}

declare module "#imports" {
  export function useRuntimeConfig(): Record<string, unknown> & {
    public: Record<string, unknown>;
  };
  export function useState<T>(key: string, init: () => T): { value: T };
  export function useCookie<T>(
    name: string,
    opts?: Record<string, unknown>,
  ): { value: T };
  export function useRequestHeaders(keys: string[]): Record<string, string | undefined>;
}

declare module "vue" {
  export interface Ref<T> {
    value: T;
  }
}

// Nuxt globals available at runtime.
declare const $fetch: <T = unknown>(
  url: string,
  opts?: { query?: Record<string, unknown>; [key: string]: unknown },
) => Promise<T>;

interface ImportMeta {
  readonly server?: boolean;
  readonly client?: boolean;
  readonly url: string;
}
