import { describe, it, expect } from "vitest";
import {
  DEFAULT_ALLOWED_PATHS,
  normalizePath,
  isPathAllowed,
  buildUpstreamUrl,
} from "../src/runtime/proxy.js";

describe("normalizePath", () => {
  it("adds a leading slash when missing", () => {
    expect(normalizePath("api/rates")).toBe("/api/rates");
  });
  it("leaves an already-absolute path untouched", () => {
    expect(normalizePath("/api/rates")).toBe("/api/rates");
  });
});

describe("isPathAllowed", () => {
  it("accepts a default-surface path", () => {
    expect(isPathAllowed("/api/rates", DEFAULT_ALLOWED_PATHS)).toBe(true);
  });
  it("accepts an unprefixed path", () => {
    expect(isPathAllowed("api/convert", DEFAULT_ALLOWED_PATHS)).toBe(true);
  });
  it("rejects a path outside the allow-list", () => {
    expect(isPathAllowed("/api/admin", DEFAULT_ALLOWED_PATHS)).toBe(false);
  });
  it("honours a custom allow-list", () => {
    expect(isPathAllowed("/api/rates", ["/api/convert"])).toBe(false);
    expect(isPathAllowed("/api/convert", ["/api/convert"])).toBe(true);
  });
});

describe("buildUpstreamUrl", () => {
  it("injects the api_key and forwards params, dropping `path`", () => {
    const url = new URL(
      buildUpstreamUrl(
        "https://api.unirateapi.com",
        "/api/rates",
        { path: "/api/rates", from: "USD", to: "EUR" },
        "secret-key",
      ),
    );
    expect(url.origin + url.pathname).toBe("https://api.unirateapi.com/api/rates");
    expect(url.searchParams.get("api_key")).toBe("secret-key");
    expect(url.searchParams.get("from")).toBe("USD");
    expect(url.searchParams.get("to")).toBe("EUR");
    expect(url.searchParams.get("path")).toBeNull();
  });

  it("strips trailing slashes from baseUrl and normalises the path", () => {
    const url = new URL(
      buildUpstreamUrl("https://api.unirateapi.com//", "api/currencies", {}, "k"),
    );
    expect(url.origin + url.pathname).toBe("https://api.unirateapi.com/api/currencies");
  });

  it("skips undefined / null query values", () => {
    const url = new URL(
      buildUpstreamUrl(
        "https://api.unirateapi.com",
        "/api/rates",
        { from: "USD", to: undefined, amount: null },
        "k",
      ),
    );
    expect(url.searchParams.has("to")).toBe(false);
    expect(url.searchParams.has("amount")).toBe(false);
  });
});
