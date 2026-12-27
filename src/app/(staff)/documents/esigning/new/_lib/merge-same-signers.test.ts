import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { mergeSameSigners } from "./merge-same-signers";
import { partSameSigners } from "./part-same-signers";
import type { WizardField, WizardSigner } from "./wizard-types";

const NAME = "ZZ Mei Tan";
const signer = (id: string, more: Partial<WizardSigner> = {}): WizardSigner => ({ id, name: NAME, role: "Signer", email: "", address: "", contactId: null, officerId: null, group: "A", ...more });
const field = (key: string, signerId: string) => ({ key, signerId }) as WizardField;
const JOINED = { name: "TAN Mei, ZZ", contactId: "c1", entryKeys: ["officer:o1", "shareholder:h1"] };
const director = signer("a", { contactId: "c1", officerId: "o1", email: "mei@example.com" });

describe("two signers who are one person", () => {
  it("are one, in the first one's place, who signs for both; Undo gives each their own fields back", () => {
    fc.assert(
      fc.property(fc.array(fc.constantFrom("a", "b", "x"), { maxLength: 8 }), fc.shuffledSubarray(["a", "b", "x"], { minLength: 3 }), (owners, order) => {
        const by: Record<string, WizardSigner> = { a: director, b: signer("b"), x: signer("x", { name: "ZZ Lim", email: "lim@example.com" }) };
        const [signers, fields] = [order.map((id) => by[id]!), owners.map((id, i) => field("f" + i, id))];
        const merged = mergeSameSigners(signers, fields, JOINED)!;
        const [one, ...none] = merged.signers.filter(({ name }) => name === NAME);
        expect([none, one!.email, one!.contactId, one!.officerId]).toEqual([[], "mei@example.com", "c1", "o1"]);
        expect(merged.fields.map(({ signerId }) => signerId)).toEqual(owners.map((id) => (id === "x" ? "x" : one!.id)));
        const back = partSameSigners(merged.signers, merged.fields, merged)!;
        expect(back.signers.map(({ name, email, contactId, officerId }) => ({ name, email, contactId, officerId }))).toEqual(signers.map(({ name, email, contactId, officerId }) => ({ name, email, contactId, officerId })));
        const placeOf = (list: WizardSigner[], all: WizardField[]) => all.map(({ signerId }) => list.findIndex(({ id }) => id === signerId));
        expect(placeOf(back.signers, back.fields)).toEqual(placeOf(signers, fields));
      }),
    );
  });

  // Counterexample found (second walk): after Yes the signer was only "Director", though they sign as shareholder too.
  it("have both posts, once each, until Undo", () => {
    const roles = (a: string, b: string) => {
      const merged = mergeSameSigners([{ ...director, role: a }, signer("b", { role: b })], [], JOINED)!;
      return [merged.signers[0]!.role, ...partSameSigners(merged.signers, merged.fields, merged)!.signers.map(({ role }) => role)];
    };
    expect(roles("Director", "Shareholder")).toEqual(["Director, Shareholder", "Director", "Shareholder"]);
    expect(roles("Director, Secretary", "Secretary")).toEqual(["Director, Secretary", "Director, Secretary", "Secretary"]);
    expect(roles("Signer", "Shareholder")).toEqual(["Shareholder", "Signer", "Shareholder"]);
    expect(roles("Signer", "Signer")).toEqual(["Signer", "Signer", "Signer"]);
  });

  it("stay two when somebody has to look: other addresses, another record, or three of the name", () => {
    expect(mergeSameSigners([director, signer("b", { email: "other@example.com" })], [], JOINED)).toBeNull();
    expect(mergeSameSigners([director, signer("b", { contactId: "c9" })], [], JOINED)).toBeNull();
    expect(mergeSameSigners([director, signer("b", { officerId: "o9" })], [], JOINED)).toBeNull();
    expect(mergeSameSigners([director, signer("b"), signer("c")], [], JOINED)).toBeNull();
    expect(mergeSameSigners([director], [], JOINED)).toBeNull();
  });
});
