import { describe, expect, it } from "vitest";
import { changesAfterRelink } from "./changes-after-relink";
import { ownedSides } from "./owned-sides";
import { LINK_MARKERS } from "./read-link-marker";

// A company taken from the contact stops being the step's only when a person changed the contact after the step linked the company.
describe("ownedSides after a person changes the contact", () => {
  const contactOnly = { contact: true, company: false };

  it("keeps a company linked after the person's contact change", () => {
    const before = changesAfterRelink({}, contactOnly, []).changes as Record<string, unknown>;
    const linked = { ...before, [LINK_MARKERS.company]: "zz-key" };
    expect(ownedSides(linked, "zz-key", true).company).toBe(true);
  });

  it("drops a company linked before the person's contact change", () => {
    const changes = changesAfterRelink({ [LINK_MARKERS.company]: "zz-key" }, contactOnly, []).changes;
    expect(ownedSides(changes, "zz-key", true).company).toBe(false);
    // A company that did not come from the contact is not affected.
    expect(ownedSides(changes, "zz-key", false).company).toBe(true);
  });
});
