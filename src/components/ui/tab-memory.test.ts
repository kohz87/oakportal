import fc from "fast-check";
import { afterEach, describe, expect, it, vi } from "vitest";
import { readTabMemory } from "./read-tab-memory";
import { writeTabMemory } from "./write-tab-memory";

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

describe("tab memory storage", () => {
  it("remembers a page number and a category name for the same key", () => {
    fakeSession();
    writeTabMemory("templates:u1:ws1:page", 3);
    writeTabMemory("templates:u1:ws1:category", "Letters");
    expect(readTabMemory("templates:u1:ws1:page", 1)).toBe(3);
    expect(readTabMemory("templates:u1:ws1:category", "All")).toBe("Letters");
  });

  it("gives null when nothing is remembered yet", () => {
    fakeSession();
    expect(readTabMemory("missing", 1)).toBeNull();
  });

  it("gives null when the remembered value has another type than the initial value", () => {
    fakeSession({ "oakportal.tab.k": '"3"' });
    expect(readTabMemory("k", 1)).toBeNull();
  });

  it("keeps two keys apart, so two people or workspaces never share memory", () => {
    fakeSession();
    writeTabMemory("vault:u1:ws1", 2);
    expect(readTabMemory("vault:u2:ws1", 1)).toBeNull();
  });

  it("never throws when storage is missing, blocked or holds damaged text", () => {
    vi.stubGlobal("window", undefined);
    expect(readTabMemory("k", 1)).toBeNull();
    expect(() => writeTabMemory("k", 1)).not.toThrow();
    fc.assert(
      fc.property(fc.string(), (text) => {
        fakeSession({ "oakportal.tab.k": text });
        const value = readTabMemory("k", 1);
        expect(value === null || typeof value === "number").toBe(true);
      }),
    );
  });
});
