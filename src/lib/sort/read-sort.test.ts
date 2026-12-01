import { describe, expect, it } from "vitest";
import { readSort } from "./read-sort";

const KEYS = ["name", "stage"];

describe("readSort", () => {
  it("reads a known key and direction", () => {
    expect(readSort({ sort: "stage", dir: "desc" }, KEYS)).toEqual({ key: "stage", dir: "desc" });
    expect(readSort({ sort: "name" }, KEYS)).toEqual({ key: "name", dir: "asc" });
  });
  it("ignores unknown keys and gives the fallback", () => {
    expect(readSort({ sort: "password" }, KEYS)).toBeUndefined();
    expect(readSort({}, KEYS, { key: "name", dir: "asc" })).toEqual({ key: "name", dir: "asc" });
  });
  it("treats any direction but desc as ascending", () => {
    expect(readSort({ sort: "name", dir: "sideways" }, KEYS)).toEqual({ key: "name", dir: "asc" });
  });
});
