import { afterEach, describe, expect, it, vi } from "vitest";
import { forgetWhileDeleting } from "./forget-while-deleting";
import { readTrail } from "./read-trail";
import { writeTrail } from "./write-trail";

const scope = "u1:ws1";
const record = "/documents/forms/f1/responses/r1";
const paths = () => readTrail(scope).map((e) => e.path);

function start(): void {
  const store = new Map<string, string>();
  vi.stubGlobal("window", { sessionStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) } });
  writeTrail(scope, [{ path: "/documents/forms", query: "", scroll: 0 }, { path: record, query: "", scroll: 40 }]);
}

afterEach(() => vi.unstubAllGlobals());

describe("forgetWhileDeleting", () => {
  it("has forgotten the page before the delete runs, since a delete may leave by redirect", async () => {
    start();
    let during: string[] = [];
    await forgetWhileDeleting(scope, record, async () => {
      during = paths();
      return null;
    });
    expect(during).toEqual(["/documents/forms"]);
    expect(paths()).toEqual(["/documents/forms"]);
  });
  it("puts the page back when the delete is refused", async () => {
    start();
    await expect(forgetWhileDeleting(scope, record, async () => ({ ok: false }))).resolves.toEqual({ ok: false });
    expect(paths()).toEqual(["/documents/forms", record]);
  });
  it("just runs the delete when there is no scope", async () => {
    start();
    await forgetWhileDeleting(null, record, async () => ({ ok: true }));
    expect(paths()).toEqual(["/documents/forms", record]);
  });
});
