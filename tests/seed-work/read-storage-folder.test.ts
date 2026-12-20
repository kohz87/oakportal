// readStorageFolder: the demo seed always needs --storage, and refuses a folder inside the checkout.
import { afterEach, describe, expect, it } from "vitest";
import { readStorageFolder } from "../../prisma/seed-data/forms/read-storage-folder";

const BEFORE = process.env.STORAGE_PATH;
afterEach(() => {
  if (BEFORE === undefined) delete process.env.STORAGE_PATH;
  else process.env.STORAGE_PATH = BEFORE;
});

describe("readStorageFolder", () => {
  it("stops without --storage, even when STORAGE_PATH is set to a folder in the checkout", () => {
    process.env.STORAGE_PATH = "./storage";
    expect(() => readStorageFolder([], "/work/checkout")).toThrow(/--storage/);
  });

  it("stops when --storage has no folder after it", () => {
    expect(() => readStorageFolder(["--storage"], "/work/checkout")).toThrow(/--storage/);
    expect(() => readStorageFolder(["--storage", "--rebuild"], "/work/checkout")).toThrow(/--storage/);
  });

  it.each(["/work/checkout/storage", "/work/checkout"])("refuses the folder %s inside the checkout", (folder) => {
    expect(() => readStorageFolder(["--storage", folder], "/work/checkout")).toThrow(/inside this checkout/);
  });

  it("accepts a folder outside the checkout and points STORAGE_PATH at it", () => {
    expect(readStorageFolder(["--storage", "/work/demo-app/storage", "--rebuild"], "/work/checkout")).toBe("/work/demo-app/storage");
    expect(process.env.STORAGE_PATH).toBe("/work/demo-app/storage");
  });
});
