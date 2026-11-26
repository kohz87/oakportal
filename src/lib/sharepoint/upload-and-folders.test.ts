import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearTokenCache } from "./clear-token-cache";
import { ensureClientFolderPath } from "./ensure-client-folder-path";
import { uploadFile } from "./upload-file";
import type { SharePointSettings } from "./sharepoint-settings";

const settings: SharePointSettings = {
  tenantId: "tenant-made-up",
  clientId: "client-made-up",
  clientSecret: "secret-made-up-123",
  siteId: "site-made-up",
  driveId: "",
};

const MIB = 1024 * 1024;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

// Routes the Graph calls the upload path makes: token, site drive, then the file or session.
function routeFetch(handlers: { upload?: (url: string, init: RequestInit) => Response }) {
  return vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    if (url.includes("login.microsoftonline.com")) return json({ access_token: "tok", expires_in: 3600 });
    if (url.endsWith("/sites/site-made-up/drive")) return json({ id: "b!drive" });
    if (url.endsWith(":/createUploadSession") && method === "POST") return json({ uploadUrl: "https://upload.example/session-1" });
    if (url.startsWith("https://upload.example/")) return handlers.upload ? handlers.upload(url, init ?? {}) : json({}, 500);
    if (url.includes("/content") && method === "PUT") return json({ id: "item-1", name: "Form.pdf" }, 200);
    return json({ error: "unexpected" }, 500);
  });
}

beforeEach(() => {
  clearTokenCache();
  vi.unstubAllGlobals();
});

describe("uploadFile", () => {
  it("sends a file of 4 MiB or less with one simple PUT, sanitising the name", async () => {
    const fetchMock = routeFetch({});
    vi.stubGlobal("fetch", fetchMock);
    const item = await uploadFile(settings, { folder: ["Clients", "Kopi Lane Holdings"], fileName: "Form: C.pdf", bytes: new Uint8Array(1024) });
    expect(item.id).toBe("item-1");
    const put = fetchMock.mock.calls.find((call) => String((call as unknown[])[0]).includes("/content")) as unknown as [string, RequestInit];
    expect(put[0]).toContain("/drives/b!drive/root:/Clients/Kopi%20Lane%20Holdings/Form%20C.pdf:/content");
    expect((put[1].headers as Record<string, string>).Authorization).toBe("Bearer tok");
  });

  it("uses an upload session above 4 MiB and sends fragments in order without a bearer token", async () => {
    const ranges: string[] = [];
    let sent = 0;
    const total = 4 * MIB + 1;
    const fragment = 320 * 1024;
    const fetchMock = routeFetch({
      upload: (_url, init) => {
        const headers = init.headers as Record<string, string>;
        ranges.push(headers["Content-Range"] ?? "");
        expect(headers.Authorization).toBeUndefined();
        sent += 1;
        return sent === Math.ceil(total / fragment) ? json({ id: "item-big", name: "Big.pdf" }, 201) : new Response(null, { status: 202 });
      },
    });
    vi.stubGlobal("fetch", fetchMock);
    const item = await uploadFile(settings, {
      folder: ["Clients", "Kopi Lane Holdings"],
      fileName: "Big.pdf",
      bytes: new Uint8Array(total),
      fragmentBytes: fragment,
    });
    expect(item.id).toBe("item-big");
    expect(ranges).toHaveLength(Math.ceil(total / fragment));
    expect(ranges[0]).toBe("bytes 0-" + (fragment - 1) + "/" + total);
    expect(ranges[ranges.length - 1]).toBe("bytes " + (fragment * (ranges.length - 1)) + "-" + (total - 1) + "/" + total);
  });

  it("refuses an empty file before any call", async () => {
    const fetchMock = routeFetch({});
    vi.stubGlobal("fetch", fetchMock);
    await expect(uploadFile(settings, { folder: [], fileName: "a.pdf", bytes: new Uint8Array(0) })).rejects.toThrow(RangeError);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("ensureClientFolderPath", () => {
  it("creates each missing folder top down under Clients", async () => {
    const posts: { url: string; body: unknown }[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        if (url.includes("login.microsoftonline.com")) return json({ access_token: "tok", expires_in: 3600 });
        if (method === "GET") return new Response(null, { status: 404 });
        posts.push({ url, body: JSON.parse(String(init?.body)) });
        const name = (JSON.parse(String(init?.body)) as { name: string }).name;
        return json({ id: "f-" + name, name });
      }),
    );
    const folder = await ensureClientFolderPath("tok-test", "b!drive", "Kopi Lane Holdings", ["2026"]);
    expect(folder.id).toBe("f-2026");
    expect(posts.map((post) => (post.body as { name: string }).name)).toEqual(["Clients", "Kopi Lane Holdings", "2026"]);
    expect(posts[1]?.url).toContain("/drives/b!drive/root:/Clients:/children");
  });
});
