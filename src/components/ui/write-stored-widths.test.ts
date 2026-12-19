import { describe, expect, it, vi } from "vitest";
import { columnWidthsStorageKey } from "./column-widths-storage-key";
import { readStoredWidths } from "./read-stored-widths";
import { writeStoredWidths, type WidthStorageWritable } from "./write-stored-widths";

const KEY = columnWidthsStorageKey("esigning-list");

function fakeStorage() {
  const data = new Map<string, string>();
  const storage: WidthStorageWritable & { getItem(key: string): string | null } = {
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
    getItem: (key) => data.get(key) ?? null,
  };
  return { data, storage };
}

describe("writeStoredWidths", () => {
  it("writes the JSON under the widths key", () => {
    const { data, storage } = fakeStorage();
    writeStoredWidths("esigning-list", { title: 40, status: 10 }, storage);
    expect(data.get(KEY)).toBe('{"title":40,"status":10}');
  });

  it("removes the key on a reset (null)", () => {
    const storage = { setItem: vi.fn(), removeItem: vi.fn() };
    writeStoredWidths("esigning-list", null, storage);
    expect(storage.removeItem).toHaveBeenCalledWith(KEY);
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it("does nothing without storage", () => {
    expect(() => writeStoredWidths("esigning-list", { a: 10 }, null)).not.toThrow();
  });

  it("swallows a throwing setItem or removeItem", () => {
    const throwing = {
      setItem: () => {
        throw new Error("quota");
      },
      removeItem: () => {
        throw new Error("private mode");
      },
    };
    expect(() => writeStoredWidths("esigning-list", { a: 10 }, throwing)).not.toThrow();
    expect(() => writeStoredWidths("esigning-list", null, throwing)).not.toThrow();
  });

  it("round-trips with readStoredWidths", () => {
    const { storage } = fakeStorage();
    writeStoredWidths("esigning-list", { title: 42.5, status: 9.5 }, storage);
    expect(readStoredWidths("esigning-list", storage)).toEqual({ title: 42.5, status: 9.5 });
  });
});
