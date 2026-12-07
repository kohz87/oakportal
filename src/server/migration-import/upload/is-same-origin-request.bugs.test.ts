import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { isSameOriginRequest } from "./is-same-origin-request";

// Bug (e6b58007): on a plain-HTTP LAN address browsers send no Sec-Fetch-Site, so the Oakcloud import upload was refused.
const site = fc.constantFrom("same-origin", "same-site", "cross-site", "none");
const host = fc.constantFrom("10.1.1.199:3200", "portal.example.com", "localhost:3100");

describe("isSameOriginRequest", () => {
  it("when Sec-Fetch-Site is sent, accepts only same-origin, whatever the Origin says", () => {
    fc.assert(
      fc.property(site, host, host, (s, h, o) => {
        const headers = new Headers({ "sec-fetch-site": s, host: h, origin: "http://" + o });
        expect(isSameOriginRequest(headers)).toBe(s === "same-origin");
      }),
    );
  });

  it("when Sec-Fetch-Site is missing, accepts only an Origin whose host is the Host header", () => {
    fc.assert(
      fc.property(host, host, fc.constantFrom("http", "https"), (h, o, scheme) => {
        expect(isSameOriginRequest(new Headers({ host: h, origin: scheme + "://" + o }))).toBe(h === o);
      }),
    );
  });

  it("refuses when neither Origin nor Host is there, or the Origin is not a URL", () => {
    expect(isSameOriginRequest(new Headers({ host: "a.example.com" }))).toBe(false);
    expect(isSameOriginRequest(new Headers({ origin: "http://a.example.com" }))).toBe(false);
    expect(isSameOriginRequest(new Headers({ host: "a.example.com", origin: "not a url" }))).toBe(false);
  });
});
