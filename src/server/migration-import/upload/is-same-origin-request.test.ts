import { describe, expect, it } from "vitest";
import { isSameOriginRequest } from "./is-same-origin-request";

function headers(values: Record<string, string>): Headers {
  return new Headers(values);
}

describe("isSameOriginRequest", () => {
  it("accepts Sec-Fetch-Site same-origin", () => {
    expect(isSameOriginRequest(headers({ "sec-fetch-site": "same-origin" }))).toBe(true);
  });
  it("refuses any other Sec-Fetch-Site, even with a matching Origin", () => {
    expect(isSameOriginRequest(headers({ "sec-fetch-site": "cross-site", origin: "http://10.1.1.199:3200", host: "10.1.1.199:3200" }))).toBe(false);
    expect(isSameOriginRequest(headers({ "sec-fetch-site": "same-site" }))).toBe(false);
  });
  it("on plain HTTP (no Sec-Fetch-Site) accepts an Origin naming this host", () => {
    expect(isSameOriginRequest(headers({ origin: "http://10.1.1.199:3200", host: "10.1.1.199:3200" }))).toBe(true);
  });
  it("on plain HTTP refuses another origin, or a missing Origin", () => {
    expect(isSameOriginRequest(headers({ origin: "http://evil.example", host: "10.1.1.199:3200" }))).toBe(false);
    expect(isSameOriginRequest(headers({ host: "10.1.1.199:3200" }))).toBe(false);
    expect(isSameOriginRequest(headers({ origin: "null", host: "10.1.1.199:3200" }))).toBe(false);
  });
});
