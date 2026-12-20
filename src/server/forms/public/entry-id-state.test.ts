import { describe, expect, it } from "vitest";
import { entryIdState } from "./entry-id-state";

describe("entryIdState", () => {
  it("tells stored, cleared and nothing apart per entry", () => {
    const raw = [{ encrypted: "payload" }, { cleared: true }, null];
    expect(entryIdState(raw, 3)).toEqual(["stored", "cleared", "none"]);
  });

  it("reads every entry as none when the stored value is not a list", () => {
    expect(entryIdState("oops", 2)).toEqual(["none", "none"]);
    expect(entryIdState(undefined, 1)).toEqual(["none"]);
  });
});
