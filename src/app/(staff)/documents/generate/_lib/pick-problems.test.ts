import { describe, expect, it } from "vitest";
import { partyRule } from "@/lib/templates/party/party-rule";
import type { Party } from "@/lib/templates/party/party-types";
import { pickProblems, type PickSection } from "./pick-problems";

const PERSON: Party = { key: "officer:o1", name: "ZZ UX TEST Jun", roles: ["Director"], sources: ["officers"], corporate: false };

function section(tag: string, label: string, officers: Party[]): PickSection {
  return { section: tag, label, rule: partyRule(tag)!, companies: [{ companyId: "co1", companyName: "ZZ UX TEST Co", officers, shareholders: [] }] };
}

describe("pickProblems", () => {
  it("asks for a contacts list with nobody picked", () => {
    expect(pickProblems([section("repeat.contacts.applicant", "Applicant", [])], {})).toEqual([
      { companyId: "co1", tag: "repeat.contacts.applicant", message: "Choose who to list under Applicant for ZZ UX TEST Co." },
    ]);
  });

  it("asks for an officers list that has people but no pick", () => {
    expect(pickProblems([section("repeat.officers", "Officers", [PERSON])], {})).toHaveLength(1);
  });

  it("does not ask for an officers list with nobody to list", () => {
    expect(pickProblems([section("repeat.officers", "Officers", [])], {})).toEqual([]);
  });

  it("does not ask for a single picker, and clears once picked", () => {
    expect(pickProblems([section("selectedDirector", "Director", [PERSON])], {})).toEqual([]);
    expect(pickProblems([section("repeat.officers", "Officers", [PERSON])], { co1: { "repeat.officers": ["officer:o1"] } })).toEqual([]);
  });

  it("ends with one full stop when the company name already has one", () => {
    const applicant = section("repeat.contacts.applicant", "Applicant", []);
    applicant.companies[0]!.companyName = "ZZ UX TEST Pte. Ltd.";
    expect(pickProblems([applicant], {})[0]!.message).toBe("Choose who to list under Applicant for ZZ UX TEST Pte. Ltd.");
  });
});
