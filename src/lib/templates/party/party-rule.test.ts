import { describe, expect, it } from "vitest";
import { partyRule } from "./party-rule";

describe("partyRule", () => {
  it("gives each tag its sources, pick mode and default", () => {
    expect(partyRule("repeat.contacts.applicant")).toEqual({ namespace: "contact", sources: ["officers", "shareholders", "contacts"], single: false, officerRoles: [], defaultAll: false });
    expect(partyRule("repeat.officers")).toEqual({ namespace: "officer", sources: ["officers"], single: false, officerRoles: [], defaultAll: false });
    expect(partyRule("repeat.officers.secretary+ceo")).toMatchObject({ officerRoles: ["SECRETARY", "CEO"], defaultAll: false });
    expect(partyRule("repeat.directors")).toMatchObject({ sources: ["officers"], single: false, defaultAll: true });
    expect(partyRule("repeat.directors")?.officerRoles).toEqual(["DIRECTOR", "MANAGING_DIRECTOR", "ALTERNATE_DIRECTOR", "NOMINEE_DIRECTOR"]);
    expect(partyRule("repeat.shareholders")).toMatchObject({ sources: ["shareholders"], single: false, defaultAll: true });
    expect(partyRule("selectedContact")).toMatchObject({ single: true, sources: ["officers", "shareholders", "contacts"], defaultAll: false });
    expect(partyRule("selectedDirector")).toMatchObject({ single: true, sources: ["officers"], defaultAll: false });
    expect(partyRule("selectedShareholder")).toMatchObject({ single: true, sources: ["shareholders"], defaultAll: false });
  });

  it("returns null for signers, representatives and unknown tags", () => {
    expect(partyRule("signers")).toBeNull();
    expect(partyRule("authorisedRepresentatives")).toBeNull();
    expect(partyRule("repeat.unknown")).toBeNull();
  });
});
