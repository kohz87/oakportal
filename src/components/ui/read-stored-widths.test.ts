import { describe, expect, it } from "vitest";
import { columnWidthsStorageKey } from "./column-widths-storage-key";
import { readStoredWidths, type WidthStorageLike } from "./read-stored-widths";

const KEY = columnWidthsStorageKey("esigning-list");

function fakeStorage(value: string | null): WidthStorageLike {
  return { getItem: (key: string) => (key === KEY ? value : null) };
}

describe("readStoredWidths", () => {
  it("returns the saved map", () => {
    expect(readStoredWidths("esigning-list", fakeStorage('{"title":40,"status":10}'))).toEqual({ title: 40, status: 10 });
  });

  it("returns null when storage is missing, nothing is saved, or the value is not an object", () => {
    expect(readStoredWidths("esigning-list", null)).toBeNull();
    expect(readStoredWidths("esigning-list", fakeStorage(null))).toBeNull();
    expect(readStoredWidths("esigning-list", fakeStorage("nope"))).toBeNull();
    expect(readStoredWidths("esigning-list", fakeStorage("[1,2]"))).toBeNull();
    expect(readStoredWidths("esigning-list", fakeStorage("null"))).toBeNull();
  });

  it("drops entries that are not a usable width or a plain key", () => {
    const saved = '{"title":40,"x":"5","y":0,"z":-3,"w":101,"NaN":1e999,"bad key":5,"q\\"uote":5,"status":10}';
    expect(readStoredWidths("esigning-list", fakeStorage(saved))).toEqual({ title: 40, status: 10 });
  });

  it("returns null when every entry is dropped", () => {
    expect(readStoredWidths("esigning-list", fakeStorage('{"x":"5","y":0}'))).toBeNull();
  });

  it("returns null and does not throw when storage throws", () => {
    const broken: WidthStorageLike = {
      getItem: () => {
        throw new Error("blocked");
      },
    };
    expect(readStoredWidths("esigning-list", broken)).toBeNull();
  });
});
