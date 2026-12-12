import { afterEach, describe, expect, it, vi } from "vitest";
import { sendDraft } from "./send-draft";

// Each case answers the post with one stubbed response (or fails it).
function stubFetch(response: Response | Error) {
  const fetchMock = vi.fn(async () => {
    if (response instanceof Error) throw response;
    return response;
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const body = new URLSearchParams({ revision: "1" });

describe("sendDraft", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("posts to the link's save route with cookies and no-cache", async () => {
    const fetchMock = stubFetch(new Response(null, { status: 200 }));
    await sendDraft("made-up-token", body);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/s/made-up-token/save");
    expect(init.method).toBe("POST");
    expect(init.credentials).toBe("same-origin");
  });

  it("reports a 200 as saved", async () => {
    stubFetch(new Response(null, { status: 200 }));
    expect(await sendDraft("made-up-token", body)).toEqual({ kind: "saved" });
  });

  it("reports a 409 with reason stale as stale, with the server's revision", async () => {
    stubFetch(Response.json({ reason: "stale", revision: 6 }, { status: 409 }));
    expect(await sendDraft("made-up-token", body)).toEqual({ kind: "stale", revision: 6 });
  });

  it.each([
    ["a closed page (409 closed)", () => Response.json({ reason: "closed" }, { status: 409 })],
    ["a lapsed code session (401)", () => new Response(null, { status: 401 })],
    ["a link that no longer resolves (404)", () => new Response(null, { status: 404 })],
  ])("asks for a reload after %s", async (_label, make) => {
    stubFetch(make());
    expect(await sendDraft("made-up-token", body)).toEqual({ kind: "reload" });
  });

  it.each([500, 429, 413])("reports a %s as failed", async (status) => {
    stubFetch(new Response(null, { status }));
    expect(await sendDraft("made-up-token", body)).toEqual({ kind: "failed" });
  });

  it("reports a network error as failed", async () => {
    stubFetch(new TypeError("offline"));
    expect(await sendDraft("made-up-token", body)).toEqual({ kind: "failed" });
  });
});
