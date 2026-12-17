import { describe, expect, it } from "vitest";
import { mergeParties } from "./merge-parties";
import type { PartyRow } from "./party-types";

function row(patch: Partial<PartyRow> & Pick<PartyRow, "id" | "name">): PartyRow {
  return { source: "officers", contactId: null, idNumberHash: null, role: "", corporate: false, ...patch };
}

describe("mergeParties", () => {
  it("lists one person once when they hold two posts", () => {
    const parties = mergeParties([
      row({ id: "o1", name: "ZZ UX TEST Ana", contactId: "c1", role: "Director" }),
      row({ id: "o2", name: "ZZ UX TEST Ana", contactId: "c1", role: "Secretary" }),
    ]);
    expect(parties).toHaveLength(1);
    expect(parties[0]).toMatchObject({ key: "contact:c1", roles: ["Director", "Secretary"], sources: ["officers"] });
  });

  it("joins an officer and a shareholder who share a contact", () => {
    const [party] = mergeParties([
      row({ id: "o1", name: "ZZ UX TEST Ben", contactId: "c2", role: "Director" }),
      row({ id: "s1", name: "ZZ UX TEST Ben", contactId: "c2", role: "", source: "shareholders" }),
    ]);
    expect(party?.sources).toEqual(["officers", "shareholders"]);
  });

  it("groups unlinked rows with the same ID-number hash", () => {
    const parties = mergeParties([
      row({ id: "o1", name: "ZZ UX TEST Cy", idNumberHash: "h1", role: "Director" }),
      row({ id: "s1", name: "ZZ UX TEST Cy", idNumberHash: "h1", source: "shareholders" }),
    ]);
    expect(parties).toHaveLength(1);
    expect(parties[0]?.key).toBe("officer:o1");
  });

  it("keeps two contacts with one name apart", () => {
    const parties = mergeParties([
      row({ id: "o1", name: "ZZ UX TEST Di", contactId: "c3" }),
      row({ id: "o2", name: "ZZ UX TEST Di", contactId: "c4" }),
    ]);
    expect(parties.map((party) => party.key)).toEqual(["contact:c3", "contact:c4"]);
  });

  it("never returns the ID-number hash", () => {
    const parties = mergeParties([row({ id: "o1", name: "ZZ UX TEST Ed", idNumberHash: "secret-hash-value" })]);
    expect(JSON.stringify(parties)).not.toContain("secret-hash-value");
  });
});
