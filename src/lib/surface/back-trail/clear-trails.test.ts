import { afterEach, describe, expect, it, vi } from "vitest";
import { clearTrails } from "./clear-trails";
import { writeBackArrival } from "./write-back-arrival";
import { writeBackMarker } from "./write-back-marker";
import { writeTrail } from "./write-trail";

afterEach(() => vi.unstubAllGlobals());

describe("clearTrails", () => {
  it("forgets every trail, Back mark and arrival of this tab, and nothing else", () => {
    const store = new Map([["other", "kept"]]);
    vi.stubGlobal("window", {
      sessionStorage: {
        get length() {
          return store.size;
        },
        key: (index: number) => [...store.keys()][index] ?? null,
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => void store.set(key, value),
        removeItem: (key: string) => void store.delete(key),
      },
    });
    for (const scope of ["u1:ws1", "u1:ws2"]) {
      writeTrail(scope, [{ path: "/companies", query: "", scroll: 0 }]);
      writeBackMarker(scope, { from: "/companies/c1", href: "/companies" });
    }
    writeBackArrival("u1:ws1:/companies");
    expect(store.size).toBe(6);
    clearTrails();
    expect([...store.keys()]).toEqual(["other"]);
  });

  it("does nothing when storage is blocked", () => {
    vi.stubGlobal("window", undefined);
    expect(() => clearTrails()).not.toThrow();
  });
});
