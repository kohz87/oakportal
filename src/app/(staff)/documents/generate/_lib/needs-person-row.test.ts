import { describe, expect, it } from "vitest";
import type { Party, PartySource } from "@/lib/templates/party/party-types";
import { needsPersonRow } from "./needs-person-row";

const party = (key: string, corporate = false): Party => ({ key, name: "ZZ " + key, roles: [], sources: ["officers"], corporate });
const ANA = party("officer:a");
const HOLDCO = party("shareholder:h", true);
const amount = { key: "amount", label: "Amount", type: "currency" as const, required: false, totalOf: null };
const signatory = { ...amount, key: "authorised_signatory" };
const needs = (one: Party, sources: PartySource[], fields = [signatory]) =>
  needsPersonRow(one, { fields, rule: { sources, single: false } as Parameters<typeof needsPersonRow>[1]["rule"] }, { officers: [ANA, HOLDCO], shareholders: [HOLDCO] });

// Regression: every picked person was listed twice, so 40 directors made 80 rows.
describe("needsPersonRow", () => {
  it("is false for someone ticked in the only list and asked nothing", () => {
    expect(needs(ANA, ["officers"])).toBe(false);
    expect(needs(HOLDCO, ["shareholders"], [])).toBe(false);
  });

  it("is true when they are asked something", () => {
    expect(needs(ANA, ["officers"], [amount])).toBe(true);
    expect(needs(HOLDCO, ["shareholders"])).toBe(true);
  });

  it("is true when their tick is not in view, so they can still be removed", () => {
    expect(needs(party("officer:gone"), ["officers"])).toBe(true);
    expect(needs(HOLDCO, ["officers"], [])).toBe(true);
    expect(needs(ANA, ["contacts"])).toBe(true);
    expect(needs(ANA, ["officers", "contacts"])).toBe(true);
  });
});
