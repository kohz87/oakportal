import { describe, expect, it } from "vitest";
import { togglePick } from "./toggle-pick";

describe("togglePick", () => {
  it("adds to the default list and removes again", () => {
    const added = togglePick({}, { companyId: "co1", tag: "repeat.contacts" }, "contact:c1", ["officer:o1"], false);
    expect(added).toEqual({ co1: { "repeat.contacts": ["officer:o1", "contact:c1"] } });
    const removed = togglePick(added, { companyId: "co1", tag: "repeat.contacts" }, "officer:o1", ["officer:o1", "contact:c1"], false);
    expect(removed.co1?.["repeat.contacts"]).toEqual(["contact:c1"]);
  });

  it("replaces a single pick", () => {
    const picks = togglePick({}, { companyId: "co1", tag: "selectedContact" }, "contact:c2", ["contact:c1"], true);
    expect(picks.co1?.selectedContact).toEqual(["contact:c2"]);
  });

  it("removes a single pick, so Remove works on a single picker", () => {
    const picks = togglePick({}, { companyId: "co1", tag: "selectedContact" }, "contact:c1", ["contact:c1"], true);
    expect(picks.co1?.selectedContact).toEqual([]);
  });

  it("leaves other companies and tags untouched", () => {
    const before = { co2: { "repeat.directors": ["officer:o9"] } };
    const after = togglePick(before, { companyId: "co1", tag: "selectedContact" }, "contact:c2", [], true);
    expect(after.co2).toBe(before.co2);
  });
});
