import { describe, expect, it } from "vitest";
import { vaultEventLabel } from "./vault-event-label";

describe("vaultEventLabel", () => {
  it("names known events and reads unknown ones as words", () => {
    expect(vaultEventLabel("TAG_ADDED")).toBe("Tag added");
    expect(vaultEventLabel("SOMETHING_NEW")).toBe("Something new");
  });
});
