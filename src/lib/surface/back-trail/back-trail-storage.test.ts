import fc from "fast-check";
import { afterEach, describe, expect, it, vi } from "vitest";
import { readTrail } from "./read-trail";
import { TRAIL_STORAGE_PREFIX } from "./read-trail";
import { writeTrail } from "./write-trail";
import type { TrailEntry } from "./types";

function fakeSession(initial: Record<string, string> = {}) {
  const store = new Map(Object.entries(initial));
  vi.stubGlobal("window", {
    sessionStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    },
  });
  return store;
}

afterEach(() => vi.unstubAllGlobals());

const entry = (path: string): TrailEntry => ({ path, query: "page=2", scroll: 340 });

describe("trail storage", () => {
  it("writes under a key that holds the person and workspace scope, and reads back the same trail", () => {
    const store = fakeSession();
    writeTrail("u1:ws1", [entry("/companies")]);
    expect(store.get(`${TRAIL_STORAGE_PREFIX}u1:ws1`)).toBeDefined();
    expect(readTrail("u1:ws1")).toEqual([entry("/companies")]);
  });

  it("keeps two scopes apart", () => {
    fakeSession();
    writeTrail("u1:ws1", [entry("/companies")]);
    writeTrail("u2:ws1", [entry("/contacts")]);
    expect(readTrail("u1:ws1")).toEqual([entry("/companies")]);
    expect(readTrail("u2:ws1")).toEqual([entry("/contacts")]);
  });

  it("gives an empty trail when storage is missing, blocked or throws", () => {
    vi.stubGlobal("window", undefined);
    expect(readTrail("u1:ws1")).toEqual([]);
    expect(() => writeTrail("u1:ws1", [entry("/a")])).not.toThrow();
    vi.stubGlobal("window", {
      sessionStorage: {
        getItem: () => {
          throw new Error("blocked");
        },
        setItem: () => {
          throw new Error("blocked");
        },
      },
    });
    expect(readTrail("u1:ws1")).toEqual([]);
    expect(() => writeTrail("u1:ws1", [entry("/a")])).not.toThrow();
  });

  it("drops damaged entries and never throws on damaged text", () => {
    fakeSession({ [`${TRAIL_STORAGE_PREFIX}s`]: '[{"path":"/ok","query":"","scroll":4},{"path":5},"x",null,{"path":"/bad","query":"","scroll":-1}]' });
    expect(readTrail("s")).toEqual([{ path: "/ok", query: "", scroll: 4 }]);
    fc.assert(
      fc.property(fc.string(), (text) => {
        fakeSession({ [`${TRAIL_STORAGE_PREFIX}s`]: text });
        for (const e of readTrail("s")) {
          expect(typeof e.path).toBe("string");
          expect(typeof e.query).toBe("string");
          expect(e.scroll).toBeGreaterThanOrEqual(0);
        }
      }),
    );
  });
});
