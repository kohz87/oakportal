import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { downloadGeneratedZip } from "./download-generated-zip";

type Fake = { href: string; download: string; click: () => void; remove: () => void };

describe("downloadGeneratedZip", () => {
  let link: Fake;
  let revoked: string[];
  beforeEach(() => {
    link = { href: "", download: "", click: vi.fn(), remove: vi.fn() };
    revoked = [];
    vi.stubGlobal("document", { createElement: () => link, body: { appendChild: vi.fn() } });
    vi.stubGlobal("URL", { createObjectURL: () => "blob:zz-ux-test", revokeObjectURL: (url: string) => revoked.push(url) });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("returns the server's refusal text on a conflict", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("None of these documents has a PDF to download.", { status: 409 })));
    expect(await downloadGeneratedZip(["d1"])).toEqual({ ok: false, error: "None of these documents has a PDF to download." });
  });

  it("saves the zip under the server's name and reads the ids left out", async () => {
    const headers = { "Content-Disposition": 'attachment; filename="Generated documents 17 Dec 2026.zip"', "X-Skipped": encodeURIComponent(JSON.stringify([["d2", "no-pdf"], ["d3", "refused", "It is locked."]])), "X-Skipped-Count": "7" };
    vi.stubGlobal("fetch", vi.fn(async () => new Response(new Uint8Array([80, 75]), { status: 200, headers })));
    expect(await downloadGeneratedZip(["d1", "d2", "d3"])).toEqual({
      ok: true,
      skipped: [
        { id: "d2", reason: "It has no PDF yet." },
        { id: "d3", reason: "It is locked." },
      ],
      more: 5,
    });
    expect(link.download).toBe("Generated documents 17 Dec 2026.zip");
    expect(link.click).toHaveBeenCalledTimes(1);
    expect(revoked).toEqual(["blob:zz-ux-test"]);
  });

  it("reports a network failure without throwing", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("offline"))));
    const result = await downloadGeneratedZip(["d1"]);
    expect(result.ok).toBe(false);
  });
});
