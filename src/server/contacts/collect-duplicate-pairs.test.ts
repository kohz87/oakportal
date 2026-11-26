import { describe, expect, it } from "vitest";
import { collectDuplicatePairs, type DuplicateCandidateContact } from "./collect-duplicate-pairs";
import { duplicatePairKey } from "./duplicate-pair-key";
import type { StoredDuplicateDecision } from "./hide-decided-candidates";
import { identityFingerprint } from "./identity-fingerprint";

function contact(id: string, fullName: string, extra: Partial<DuplicateCandidateContact> = {}): DuplicateCandidateContact {
  return { id, fullName, contactType: "INDIVIDUAL", canonicalName: fullName.toLowerCase(), idNumberHash: null, ...extra };
}

describe("collectDuplicatePairs", () => {
  it("pairs contacts with the same ID-number hash, left being the smaller id", () => {
    const pairs = collectDuplicatePairs(
      [contact("c2", "Lim Wei-Jie", { canonicalName: null, idNumberHash: "h1" }), contact("c1", "Lim Wei Jie", { canonicalName: null, idNumberHash: "h1" })],
      [],
      [],
    );
    expect(pairs).toHaveLength(1);
    expect(pairs[0]).toMatchObject({ leftContactId: "c1", rightContactId: "c2", reasons: ["SAME_ID_NUMBER"] });
  });

  it("pairs same-name contacts only when they share an email, ignoring case", () => {
    const contacts = [contact("a", "Lim Wei Jie"), contact("b", "Lim Wei Jie"), contact("c", "Lim Wei Jie")];
    const details = [
      { contactId: "a", detailType: "EMAIL", value: "Weijie.Lim@Harbourline.example" },
      { contactId: "b", detailType: "EMAIL", value: "weijie.lim@harbourline.example" },
      { contactId: "c", detailType: "PHONE", value: "+65 9123 4567" },
    ];
    const pairs = collectDuplicatePairs(contacts, details, []);
    expect(pairs.map((p) => [p.leftContactId, p.rightContactId, p.reasons])).toEqual([["a", "b", ["SAME_NAME_AND_CONTACT"]]]);
  });

  it("compares phone numbers by digits only", () => {
    const pairs = collectDuplicatePairs(
      [contact("a", "Priya Raman"), contact("b", "Priya Raman")],
      [
        { contactId: "a", detailType: "PHONE", value: "9123 4567" },
        { contactId: "b", detailType: "PHONE", value: "9123-4567" },
      ],
      [],
    );
    expect(pairs.map((p) => p.reasons)).toEqual([["SAME_NAME_AND_CONTACT"]]);
  });

  it("lists a pair with both reasons once", () => {
    const pairs = collectDuplicatePairs(
      [contact("a", "Lim Wei Jie", { idNumberHash: "h" }), contact("b", "Lim Wei Jie", { idNumberHash: "h" })],
      [
        { contactId: "a", detailType: "EMAIL", value: "a@x.example" },
        { contactId: "b", detailType: "EMAIL", value: "a@x.example" },
      ],
      [],
    );
    expect(pairs[0].reasons).toEqual(["SAME_ID_NUMBER", "SAME_NAME_AND_CONTACT"]);
  });

  it("hides a pair ruled out while both fingerprints match, and shows it again after a change", () => {
    const contacts = [contact("a", "Lim Wei Jie"), contact("b", "Lim Wei Jie")];
    const details = [
      { contactId: "a", detailType: "EMAIL", value: "a@x.example" },
      { contactId: "b", detailType: "EMAIL", value: "a@x.example" },
    ];
    const decision = (aValues: string[], bValues: string[]): StoredDuplicateDecision => ({
      leftContactId: "a",
      rightContactId: "b",
      decision: "NOT_DUPLICATE",
      leftFingerprint: identityFingerprint("lim wei jie", null, aValues),
      rightFingerprint: identityFingerprint("lim wei jie", null, bValues),
    });
    expect(collectDuplicatePairs(contacts, details, [decision(["a@x.example"], ["a@x.example"])])).toHaveLength(0);
    const changed = [...details, { contactId: "a", detailType: "PHONE", value: "91234567" }];
    expect(collectDuplicatePairs(contacts, changed, [decision(["a@x.example"], ["a@x.example"])])).toHaveLength(1);
  });

  it("keeps a repeated value in the fingerprint, as the stored decision did", () => {
    const contacts = [contact("a", "Lim Wei Jie"), contact("b", "Lim Wei Jie")];
    const details = [
      { contactId: "a", detailType: "EMAIL", value: "Lim@x.example" },
      { contactId: "a", detailType: "EMAIL", value: "lim@x.example" },
      { contactId: "b", detailType: "EMAIL", value: "lim@x.example" },
    ];
    const stored: StoredDuplicateDecision = {
      leftContactId: "a",
      rightContactId: "b",
      decision: "NOT_DUPLICATE",
      leftFingerprint: identityFingerprint("lim wei jie", null, ["lim@x.example", "lim@x.example"]),
      rightFingerprint: identityFingerprint("lim wei jie", null, ["lim@x.example"]),
    };
    expect(collectDuplicatePairs(contacts, details, [stored])).toHaveLength(0);
    expect(duplicatePairKey("b", "a")).toBe("a|b");
  });
});
