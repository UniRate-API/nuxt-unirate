# @unirate/nuxt

[![ci](https://github.com/UniRate-API/nuxt-unirate/actions/workflows/ci.yml/badge.svg)](https://github.com/UniRate-API/nuxt-unirate/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@unirate/nuxt.svg)](https://www.npmjs.com/package/@unirate/nuxt)

Nuxt module for the [UniRate](https://unirateapi.com) currency-exchange API.

- 🔒 **Server proxy** — your API key stays on the server; the browser only ever talks to your own app.
- 🧩 **`useUniRate()`** composable — universal (SSR + client) rate/convert/historical/VAT/time-series helpers.
- 🌍 **`useCurrency()`** composable — detect the visitor's currency from `Accept-Language`, persisted to a cookie.
- 🛠️ **`useUniRateClient()`** server util — a direct, typed client for your `server/` routes.
- 💱 **`<Currency>`** + **`<Rate>`** components — locale-aware `Intl` formatting.
- 📦 **Zero runtime dependencies.** `@nuxt/kit` is a peer (it ships with Nuxt). Nuxt 3 and Nuxt 4.

## Install

```bash
npm install @unirate/nuxt
```

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@unirate/nuxt'],
  unirate: {
    // Prefer env: NUXT_UNIRATE_API_KEY (or UNIRATE_API_KEY). Avoid hardcoding.
    apiKey: process.env.NUXT_UNIRATE_API_KEY,
  },
})
```

Get a free API key at [unirateapi.com](https://unirateapi.com). Set it via the
`NUXT_UNIRATE_API_KEY` environment variable so it never ends up in source control:

```bash
# .env
NUXT_UNIRATE_API_KEY=your_key_here
```

## Why a proxy?

A currency API key is a server secret. This module registers a server route
(default `/api/_unirate`) that injects the key and forwards only an
**allow-listed** set of UniRate paths. The `useUniRate()` composable calls that
route — so the key is never shipped in the client bundle, even during SSR
hydration. Set `addProxy: false` if you only use the server util.

## Usage

### Composable (pages / components)

```vue
<script setup lang="ts">
const { getRate, convert, listCurrencies } = useUniRate()

// SSR-friendly: wrap in useAsyncData so it runs once and hydrates.
const { data: rate } = await useAsyncData('usd-eur', () => getRate('USD', 'EUR'))
const { data: total } = await useAsyncData('cart', () => convert('USD', 'EUR', 49.99))
</script>

<template>
  <p>1 USD = <Rate from="USD" to="EUR" :rate="rate ?? 0" /> EUR</p>
  <p>Total: <Currency :amount="total ?? 0" currency="EUR" /></p>
</template>
```

`useUniRate()` returns:

| Method | Returns |
|---|---|
| `getRate(from, to?)` | `number` (pair) or `Record<string, number>` (all rates from `from`) |
| `convert(from, to, amount)` | `number` |
| `listCurrencies()` | `string[]` |
| `getHistoricalRate(date, from, to?, amount?)` | `number` or `Record<string, number>` *(Pro)* |
| `getTimeSeries(start, end, base?, currencies?, amount?)` | `Record<string, Record<string, number>>` *(Pro)* |
| `getVatRates(country?)` | all VAT rates or one country |
| `getHistoricalLimits()` | available historical ranges *(Pro)* |

### Server util (`server/` routes)

When you need the typed client directly on the server (key stays server-side):

```ts
// server/api/price.get.ts
export default defineEventHandler(async () => {
  const unirate = useUniRateClient()
  return { eur: await unirate.convert('EUR', 100, 'USD') }
})
```

### Visitor currency

```vue
<script setup lang="ts">
const { currency, setCurrency } = useCurrency() // e.g. 'GBP' for an en-GB visitor
</script>

<template>
  <select :value="currency" @change="setCurrency(($event.target as HTMLSelectElement).value)">
    <option>USD</option><option>EUR</option><option>GBP</option>
  </select>
</template>
```

### Components

```vue
<Currency :amount="1234.5" currency="EUR" :decimals="2" locale="de-DE" />
<!-- → 1.234,50 € -->

<Rate from="USD" to="JPY" :rate="157.42" :decimals="2" />
<!-- → 157.42 -->
```

## Configuration

```ts
unirate: {
  apiKey:       process.env.NUXT_UNIRATE_API_KEY, // or UNIRATE_API_KEY
  baseUrl:      'https://api.unirateapi.com',     // override for self-host/testing
  timeoutMs:    30000,
  addProxy:     true,                              // register the server proxy route
  proxyRoute:   '/api/_unirate',                   // where the proxy is mounted
  allowedPaths: undefined,                         // restrict the proxy's path allow-list
  components:   true,                              // register <Currency> + <Rate>
  prefix:       '',                                // e.g. 'Uni' → <UniCurrency>, <UniRate>
  cookieName:   'unirate_currency',                // used by useCurrency()
}
```

All values can also be supplied through Nuxt runtime config env overrides
(`NUXT_UNIRATE_API_KEY`, `NUXT_UNIRATE_BASE_URL`, …).

## Errors

Server-side calls (`useUniRateClient()`) throw typed errors:
`UniRateError` and its subclasses `AuthenticationError` (401),
`ProRequiredError` (403 — historical/time-series are Pro-gated on the free tier),
`InvalidCurrencyError` (404), `InvalidRequestError` (400), `RateLimitError` (429).
Proxy requests surface the upstream status code to `useUniRate()` via `$fetch`.

## Security

- Zero runtime dependencies; `@nuxt/kit` is a peer provided by Nuxt itself.
- The API key is read from server runtime config only — never bundled client-side.
- The proxy forwards an allow-listed set of paths, not arbitrary upstream URLs.
- Published to npm with [provenance attestation](https://docs.npmjs.com/generating-provenance-statements).

## Part of the UniRate ecosystem

Official UniRate clients & framework integrations:
[Python](https://github.com/UniRate-API/unirate-api-python) ·
[Node](https://github.com/UniRate-API/unirate-api-nodejs) ·
[React](https://github.com/UniRate-API/react-unirate) ·
[Next.js](https://github.com/UniRate-API/next-unirate) ·
[SvelteKit](https://github.com/UniRate-API/sveltekit-unirate) ·
[NestJS](https://github.com/UniRate-API/nestjs-unirate) ·
[Astro](https://github.com/UniRate-API/astro-unirate) ·
[Eleventy](https://github.com/UniRate-API/eleventy-unirate) ·
[MCP server](https://github.com/UniRate-API/unirate-mcp)

<!-- unirate-ecosystem-footer:start -->
## UniRate ecosystem

UniRate ships official integrations for 40+ ecosystems, all maintained under the
[UniRate-API](https://github.com/UniRate-API) org.

**Core clients (9 languages)**
[Python](https://github.com/UniRate-API/unirate-api-python) ·
[Node.js / TypeScript](https://github.com/UniRate-API/unirate-api-nodejs) ·
[Go](https://github.com/UniRate-API/unirate-api-go) ·
[Rust](https://github.com/UniRate-API/unirate-api-rust) ·
[Java](https://github.com/UniRate-API/unirate-api-java) ·
[Ruby](https://github.com/UniRate-API/unirate-api-ruby) ·
[PHP](https://github.com/UniRate-API/unirate-api-php) ·
[.NET](https://github.com/UniRate-API/unirate-api-dotnet) ·
[Swift](https://github.com/UniRate-API/unirate-api-swift)

**JavaScript / TypeScript**
[React](https://github.com/UniRate-API/react-unirate) ·
[Next.js](https://github.com/UniRate-API/next-unirate) ·
[Remix](https://github.com/UniRate-API/remix-unirate) ·
[SvelteKit](https://github.com/UniRate-API/sveltekit-unirate) ·
[Vue](https://github.com/UniRate-API/vue-unirate) ·
[Angular](https://github.com/UniRate-API/angular-unirate) ·
[Nuxt](https://github.com/UniRate-API/nuxt-unirate) ·
[NestJS](https://github.com/UniRate-API/nestjs-unirate) ·
[tRPC](https://github.com/UniRate-API/trpc-unirate)

**Static-site generators**
[Astro](https://github.com/UniRate-API/astro-unirate) ·
[Eleventy](https://github.com/UniRate-API/eleventy-unirate) ·
[Hugo](https://github.com/UniRate-API/hugo-unirate) ·
[Jekyll](https://github.com/UniRate-API/jekyll-unirate)

**CMS & e-commerce**
[Wagtail](https://github.com/UniRate-API/wagtail-unirate) ·
[WordPress](https://github.com/UniRate-API/unirate-currency-converter) ·
[WooCommerce](https://github.com/UniRate-API/unirate-woocs) ·
[Drupal](https://github.com/UniRate-API/drupal-unirate) ·
[Strapi](https://github.com/UniRate-API/strapi-plugin-unirate) ·
[Medusa](https://github.com/UniRate-API/medusa-plugin-unirate) ·
[Symfony](https://github.com/UniRate-API/unirate-bundle) ·
[Laravel](https://github.com/UniRate-API/laravel-money-unirate) ·
[Directus](https://github.com/UniRate-API/directus-extension-unirate)

**Data, AI & backend**
[LangChain (Python)](https://github.com/UniRate-API/langchain-unirate) ·
[LangChain.js](https://github.com/UniRate-API/langchain-js-unirate) ·
[FastAPI](https://github.com/UniRate-API/fastapi-unirate) ·
[Flask](https://github.com/UniRate-API/flask-unirate) ·
[Django REST Framework](https://github.com/UniRate-API/djangorestframework-unirate) ·
[Apache Airflow](https://github.com/UniRate-API/airflow-provider-unirate) ·
[dbt](https://github.com/UniRate-API/dbt-unirate)

**Platform & tools**
[MCP server](https://github.com/UniRate-API/unirate-mcp) ·
[CLI](https://github.com/UniRate-API/unirate-cli) ·
[Cloudflare Workers](https://github.com/UniRate-API/cloudflare-workers-unirate) ·
[Home Assistant](https://github.com/UniRate-API/unirate-home-assistant) ·
[n8n](https://github.com/UniRate-API/n8n-nodes-unirate) ·
[Google Sheets](https://github.com/UniRate-API/unirate-sheets) ·
[VS Code](https://github.com/UniRate-API/vscode-unirate) ·
[Obsidian](https://github.com/UniRate-API/obsidian-currency)

**Money library bridges**
[money gem (Ruby)](https://github.com/UniRate-API/money-unirate-api) ·
[NodaMoney (.NET)](https://github.com/UniRate-API/UniRateApi.NodaMoney)

Get a free API key at [unirateapi.com](https://unirateapi.com).
<!-- unirate-ecosystem-footer:end -->

## License

MIT © UniRate API