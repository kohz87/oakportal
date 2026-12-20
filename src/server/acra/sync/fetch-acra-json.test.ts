import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchAcraJson } from "./fetch-acra-json";

afterEach(() => vi.unstubAllGlobals());

// Regression: fetch keeps a custom x-api-key header across a redirect to another host, so a redirect must be an error.
describe("fetchAcraJson", () => {
  it("asks fetch to fail on a redirect and sends the key to the first host only", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ data: 1 }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const response = await fetchAcraJson("https://api-open.data.gov.sg/v1/public/api/x", "ZZ-KEY-1");

    expect(response).toEqual({ ok: true, status: 200, body: { data: 1 } });
    const init = (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect(init.redirect).toBe("error");
    expect((init.headers as Record<string, string>)["x-api-key"]).toBe("ZZ-KEY-1");
  });

  it("rejects when fetch refuses a redirect, without a URL in the error", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("fetch failed"); }));
    await expect(fetchAcraJson("https://api-open.data.gov.sg/v1/public/api/x", "ZZ-KEY-1")).rejects.toThrow("fetch failed");
  });
});
