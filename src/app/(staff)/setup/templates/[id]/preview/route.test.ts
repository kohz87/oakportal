import { beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "./route";

const asked = vi.hoisted(() => ({ calls: [] as unknown[][], who: "zz-user" }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ userId: asked.who, workspaceId: "zz-ws" }) }));
vi.mock("@/lib/permissions/require-permission", () => ({ requirePermission: async () => undefined }));
vi.mock("@/server/templates/render-template-pdf", () => ({ renderTemplatePdf: async (_ctx: unknown, ...rest: unknown[]) => (asked.calls.push(rest), { bytes: new Uint8Array([1]), fileName: "ZZ.pdf" }) }));

const URL_OF = "http://zz.test/setup/templates/t1/preview";
const context = { params: Promise.resolve({ id: "t1" }) };
const post = (fields: Record<string, string>, headers = {}) => POST(new Request(URL_OF, { method: "POST", body: new URLSearchParams(fields), headers }), context);
beforeEach(() => void (asked.calls.length = 0));

it("prints the published template by its link, and by its form what is on the screen, with the same ticks", async () => {
  expect((await GET(new Request(URL_OF + "?on=a&off=b", { headers: { "sec-fetch-site": "cross-site" } }), context)).status).toBe(200);
  const answer = await post({ contentJson: '{"type":"doc"}', pageSize: "LETTER", ticks: "?on=a&off=b" });
  expect([answer.status, answer.headers.get("cache-control")]).toEqual([201, "no-store"]);
  expect(asked.calls).toEqual([["t1", { a: true, b: false }, undefined], ["t1", { a: true, b: false }, { contentJson: { type: "doc" }, pageSize: "LETTER" }]]);
});

// Regression: the tab stood at an address of the page itself, so a saved preview was called by a row of letters and digits.
it("keeps what a form made under an address that has its file name, for whom made it alone", async () => {
  const at = async () => new URL((await post({ contentJson: '{"type":"doc"}', pageSize: "A4" })).headers.get("location")!, URL_OF);
  const open = (url: URL, id = "t1") => GET(new Request(url), { params: Promise.resolve({ id }) });
  const url = await at();
  expect(url.pathname).toBe("/setup/templates/t1/preview");
  for (let times = 0; times < 2; times += 1) {
    const answer = await open(url);
    expect([answer.status, answer.headers.get("content-type"), answer.headers.get("content-disposition"), (await answer.arrayBuffer()).byteLength]).toEqual([200, "application/pdf", expect.stringMatching(/^inline;.*ZZ\.pdf/), 1]);
  }
  expect(asked.calls).toHaveLength(1);
  expect((await open(url, "t2")).status).toBe(404);
  asked.who = "zz-other";
  expect((await open(url)).status).toBe(404);
  asked.who = "zz-user";
  expect([(await open(new URL("?made=zz", URL_OF))).status, asked.calls.length]).toEqual([404, 1]);
});

it("makes the published template for a link to open, when no text is sent with it", async () => {
  expect((await post({})).status).toBe(201);
  expect(asked.calls).toEqual([["t1", {}, undefined]]);
});

it("refuses a form of another site and a text that is no text, and prints nothing", async () => {
  expect((await post({ contentJson: '{"type":"doc"}', pageSize: "A4" }, { "sec-fetch-site": "cross-site" })).status).toBe(422);
  // Regression: a tab showed {"error": …} as it was. The reason is plain words, for the line beside the button (use-pdf-tab.ts).
  const answer = await post({ contentJson: "{", pageSize: "A4" });
  expect([answer.status, answer.headers.get("content-type")]).toEqual([422, expect.stringContaining("text/plain")]);
  expect(await answer.text()).toMatch(/^[A-Z][^{}]*\.$/);
  expect(asked.calls).toEqual([]);
});
