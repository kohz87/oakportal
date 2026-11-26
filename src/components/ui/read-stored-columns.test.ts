import { describe, expect, it } from "vitest";
import { readStoredColumns, type ColumnStorageLike } from "./read-stored-columns";
import { writeStoredColumns, type ColumnStorageWritable } from "./write-stored-columns";

function fakeStorage(initial: Record<string, string> = {}): ColumnStorageLike & ColumnStorageWritable & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = value;
    },
  };
}

describe("readStoredColumns", () => {
  it("returns the saved keys for the table", () => {
    const storage = fakeStorage({ "oakportal.columns.companies": '["name","stage"]' });
    expect(readStoredColumns("companies", storage)).toEqual(["name", "stage"]);
  });

  it("returns null when nothing is saved for the table", () => {
    expect(readStoredColumns("companies", fakeStorage())).toBeNull();
  });

  it("returns null for JSON that is not a list", () => {
    expect(readStoredColumns("companies", fakeStorage({ "oakportal.columns.companies": '{"a":1}' }))).toBeNull();
  });

  it("returns null for text that is not JSON", () => {
    expect(readStoredColumns("companies", fakeStorage({ "oakportal.columns.companies": "not json" }))).toBeNull();
  });

  it("keeps only the string entries of a list", () => {
    expect(readStoredColumns("companies", fakeStorage({ "oakportal.columns.companies": '["name",3,null,"stage"]' }))).toEqual([
      "name",
      "stage",
    ]);
  });

  it("returns null when storage is not available", () => {
    expect(readStoredColumns("companies", null)).toBeNull();
  });

  it("returns null when reading storage throws", () => {
    const broken: ColumnStorageLike = {
      getItem: () => {
        throw new Error("denied");
      },
    };
    expect(readStoredColumns("companies", broken)).toBeNull();
  });
});

describe("writeStoredColumns", () => {
  it("writes the keys under the table's key", () => {
    const storage = fakeStorage();
    writeStoredColumns("contacts", ["name", "type"], storage);
    expect(storage.data["oakportal.columns.contacts"]).toBe('["name","type"]');
  });

  it("does not throw when writing fails", () => {
    const broken: ColumnStorageWritable = {
      setItem: () => {
        throw new Error("quota");
      },
    };
    expect(() => writeStoredColumns("contacts", ["name"], broken)).not.toThrow();
  });
});
