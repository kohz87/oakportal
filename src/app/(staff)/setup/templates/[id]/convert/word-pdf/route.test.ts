import { afterEach, expect, it, vi } from "vitest";
import { fetchPdf } from "@/lib/http/fetch-pdf";
import * as route from "./route";

const made = vi.hoisted(() => ({ times: 0 }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ userId: "zz-user", workspaceId: "zz-ws" }) }));
vi.mock("@/lib/permissions/require-permission", () => ({ requirePermission: async () => undefined }));
vi.mock("@/server/templates/convert-word/render-word-sample-pdf", () => ({ renderWordSamplePdf: async () => ((made.times += 1), { bytes: new Uint8Array([1, 2]), fileName: "ZZ Word.pdf" }) }));
afterEach(() => void vi.unstubAllGlobals());

// The server as the browser meets it: the method and the address choose the handler.
const answer = (href: string, init: RequestInit = {}) => {
  const handlers = route as unknown as Record<string, typeof route.GET>;
  return handlers[init.method ?? "GET"]!(new Request(new URL(href, "http://zz.test"), init), { params: Promise.resolve({ id: "t1" }) });
};

// Regression: one press on "Open PDF" converted the Word file twice, and the second time could fail in the tab.
it("one press makes one PDF, which the tab then opens under its name", async () => {
  vi.stubGlobal("fetch", answer);
  const got = await fetchPdf("/setup/templates/t1/convert/word-pdf");
  if (!("url" in got)) throw new Error(got.error);
  const tab = await answer(got.url);
  expect([tab.status, tab.headers.get("content-type"), tab.headers.get("content-disposition"), (await tab.arrayBuffer()).byteLength]).toEqual([200, "application/pdf", expect.stringMatching(/^inline;.*ZZ Word\.pdf/), 2]);
  expect(made.times).toBe(1);
});
