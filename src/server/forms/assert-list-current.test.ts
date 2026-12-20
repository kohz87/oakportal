import { describe, expect, it } from "vitest";
import { readFieldOptions } from "@/lib/forms/options/read-field-option";
import { assertListCurrent } from "./assert-list-current";

describe("assertListCurrent", () => {
  const entries = readFieldOptions(["a", "b"]);
  it("passes the list the panel opened with, and a panel that named none", () => {
    expect(() => assertListCurrent(["a", "b"], entries)).not.toThrow();
    expect(() => assertListCurrent(undefined, entries)).not.toThrow();
  });
  it("refuses a list that gained, lost or reordered a choice", () => {
    expect(() => assertListCurrent(["a"], entries)).toThrow("These choices changed. Reload the page.");
    expect(() => assertListCurrent(["b", "a"], entries)).toThrow("These choices changed. Reload the page.");
  });
});
