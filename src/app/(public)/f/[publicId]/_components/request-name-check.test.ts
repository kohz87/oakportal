import { afterEach, describe, expect, it, vi } from "vitest";
import { isNameCheckCurrent } from "@/lib/forms/name-check/is-name-check-current";
import { requestNameCheck } from "./request-name-check";

const URL_CHECK = "/f/hl-test-abc123/name-check";
const ANSWER = { assessment: "AVAILABLE", available: true, checkedAt: "2026-12-22T00:00:00.000Z", dataAsOf: null, records: [], reasonCodes: [] };

function stubFetch(impl: () => Promise<Response>) {
  const fn = vi.fn(impl);
  vi.stubGlobal("fetch", fn);
  return fn;
}

describe("requestNameCheck", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("posts the question key and the name, and returns the answer as this client's", async () => {
    const fetchMock = stubFetch(async () => new Response(JSON.stringify(ANSWER), { status: 200 }));
    const result = await requestNameCheck(URL_CHECK, "company_name", "ZZUXTEST");
    expect(fetchMock).toHaveBeenCalledWith(URL_CHECK, expect.objectContaining({ method: "POST", body: JSON.stringify({ fieldKey: "company_name", name: "ZZUXTEST" }) }));
    expect(result).toMatchObject({ name: "ZZUXTEST", assessment: "AVAILABLE", available: true, source: "client" });
  });

  it("says 'not available now' for a refused answer, without rejecting", async () => {
    stubFetch(async () => new Response(JSON.stringify({ error: "Not found" }), { status: 404 }));
    const result = await requestNameCheck(URL_CHECK, "company_name", "ZZUXTEST");
    expect(result).toMatchObject({ assessment: "UNAVAILABLE", available: false, reasonCodes: ["CHECK_UNAVAILABLE"], source: "client" });
  });

  it("says 'not available now' when the network fails", async () => {
    stubFetch(async () => { throw new TypeError("network down"); });
    expect((await requestNameCheck(URL_CHECK, "company_name", "ZZUXTEST")).assessment).toBe("UNAVAILABLE");
  });

  it("says 'not available now' when the answer is not JSON", async () => {
    stubFetch(async () => new Response("<html>", { status: 200 }));
    expect((await requestNameCheck(URL_CHECK, "company_name", "ZZUXTEST")).assessment).toBe("UNAVAILABLE");
  });

  it("gives its own reason when the visitor has checked too often", async () => {
    stubFetch(async () => new Response(JSON.stringify({ error: "Too many requests" }), { status: 429 }));
    const result = await requestNameCheck(URL_CHECK, "company_name", "ZZUXTEST");
    expect(result).toMatchObject({ assessment: "UNAVAILABLE", reasonCodes: ["RATE_LIMITED"] });
  });

  it("keeps a double space in the name it posts, and the result is still current for it", async () => {
    stubFetch(async () => new Response(JSON.stringify(ANSWER), { status: 200 }));
    const result = await requestNameCheck(URL_CHECK, "company_name", "ZZ  UX TEST");
    expect(isNameCheckCurrent(result, "ZZ  UX TEST")).toBe(true);
  });
});
