import { beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "./route";

const asked = vi.hoisted(() => ({ calls: [] as unknown[][] }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ userId: "zz-user" }) }));
vi.mock("@/server/templates/render-template-pdf", () => ({ renderTemplatePdf: async (_ctx: unknown, ...rest: unknown[]) => (asked.calls.push(rest), { bytes: new Uint8Array([1]), fileName: "ZZ.pdf" }) }));

const URL_OF = "http://zz.test/setup/templates/t1/preview";
const context = { params: Promise.resolve({ id: "t1" }) };
const post = (fields: Record<string, string>, headers = {}) => POST(new Request(URL_OF, { method: "POST", body: new URLSearchParams(fields), headers }), context);
beforeEach(() => void (asked.calls.length = 0));

it("prints the published template by its link, and by its form what is on the screen, with the same ticks", async () => {
  expect((await GET(new Request(URL_OF + "?on=a&off=b", { headers: { "sec-fetch-site": "cross-site" } }), context)).status).toBe(200);
  const answer = await post({ contentJson: '{"type":"doc"}', pageSize: "LETTER", ticks: "?on=a&off=b" });
  expect([answer.status, answer.headers.get("content-type"), answer.headers.get("cache-control")]).toEqual([200, "application/pdf", "no-store"]);
  expect(asked.calls).toEqual([["t1", { a: true, b: false }, undefined], ["t1", { a: true, b: false }, { contentJson: { type: "doc" }, pageSize: "LETTER" }]]);
});

it("refuses a form of another site and a text that is no text, and prints nothing", async () => {
  expect((await post({ contentJson: '{"type":"doc"}', pageSize: "A4" }, { "sec-fetch-site": "cross-site" })).status).toBe(422);
  expect((await post({ contentJson: "{", pageSize: "A4" })).status).toBe(422);
  expect(asked.calls).toEqual([]);
});
