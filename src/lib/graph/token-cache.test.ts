import { beforeEach, describe, expect, it, vi } from "vitest";
import { cacheKeyOf } from "./cache-key-of";
import { clearTokenCache } from "./clear-token-cache";
import { getGraphToken } from "./get-graph-token";
import { graphRequest } from "./graph-request";
import { readCachedToken } from "./read-cached-token";
import type { GraphCredentials } from "./graph-credentials";
import { writeCachedToken } from "./write-cached-token";

const settings: GraphCredentials = {
  tenantId: "tenant-made-up",
  clientId: "client-made-up",
  clientSecret: "secret-made-up-123",
};

beforeEach(() => {
  clearTokenCache();
  vi.unstubAllGlobals();
});

describe("token cache", () => {
  it("keys by tenant, client and a secret fingerprint, never by the secret itself", () => {
    expect(cacheKeyOf(settings)).toMatch(/^tenant-made-up\|client-made-up\|[0-9a-f]{16}$/);
    expect(cacheKeyOf(settings)).not.toContain("secret-made-up");
    expect(cacheKeyOf({ ...settings, clientSecret: "another-secret" })).not.toBe(cacheKeyOf(settings));
  });

  it("returns a cached token until shortly before it expires", () => {
    const now = 1_000_000;
    writeCachedToken("k", "tok", 3600, now);
    expect(readCachedToken("k", now + 60_000)).toBe("tok");
    // The refresh margin is five minutes before the lifetime ends.
    expect(readCachedToken("k", now + 3600 * 1000 - 4 * 60 * 1000)).toBeNull();
  });

  it("forgets everything when cleared", () => {
    writeCachedToken("k", "tok", 3600, 0);
    clearTokenCache();
    expect(readCachedToken("k", 1)).toBeNull();
  });
});

describe("getGraphToken", () => {
  it("asks Microsoft once and then serves the cached token", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ access_token: "tok-1", expires_in: 3600 }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await getGraphToken(settings, 0)).toBe("tok-1");
    expect(await getGraphToken(settings, 1000)).toBe("tok-1");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://login.microsoftonline.com/tenant-made-up/oauth2/v2.0/token");
    expect(String(init.body)).toContain("grant_type=client_credentials");
  });

  it("fails with a fixed message and a status, not the response body", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("invalid_client secret-made-up-123", { status: 401 })));
    const err = await getGraphToken(settings, 0).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(Error);
    expect((err as Error).message).toBe("Could not get a Microsoft Graph token.");
    expect((err as Error).message).not.toContain("secret-made-up-123");
  });
});

describe("a 401 from Graph", () => {
  it("drops the cached token, so the next call asks for a new one", async () => {
    let tokens = 0;
    const fetchMock = vi.fn(async (url: string | URL) => {
      if (String(url).startsWith("https://login.microsoftonline.com/")) return new Response(JSON.stringify({ access_token: "tok-" + ++tokens, expires_in: 3600 }), { status: 200 });
      return new Response(JSON.stringify({ error: { code: "InvalidAuthenticationToken" } }), { status: 401, headers: { "Content-Type": "application/json" } });
    });
    vi.stubGlobal("fetch", fetchMock);
    const token = await getGraphToken(settings);
    await expect(graphRequest(token, "/me")).rejects.toMatchObject({ status: 401 });
    expect(await getGraphToken(settings)).toBe("tok-2");
    expect(tokens).toBe(2);
  });

  it("keeps the cached token on other errors", async () => {
    let tokens = 0;
    vi.stubGlobal("fetch", vi.fn(async (url: string | URL) =>
      String(url).startsWith("https://login.microsoftonline.com/")
        ? new Response(JSON.stringify({ access_token: "tok-" + ++tokens, expires_in: 3600 }), { status: 200 })
        : new Response("{}", { status: 403 }),
    ));
    const token = await getGraphToken(settings);
    await expect(graphRequest(token, "/me")).rejects.toMatchObject({ status: 403 });
    expect(await getGraphToken(settings)).toBe("tok-1");
  });
});
