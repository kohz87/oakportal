import { describe, expect, it } from "vitest";
import { moveSigner } from "./move-signer";
import type { WizardSigner } from "./wizard-types";

function list(...names: string[]): WizardSigner[] {
  return names.map((name) => ({
    id: name,
    name,
    role: "Signer",
    email: "",
    address: "",
    contactId: null,
    officerId: null,
    group: "A",
    documentIds: [],
  }));
}
const ids = (signers: WizardSigner[]) => signers.map((signer) => signer.id);

describe("moveSigner", () => {
  it("moves a signer earlier", () => {
    expect(ids(moveSigner(list("A", "B", "C"), 2, -1))).toEqual(["A", "C", "B"]);
  });

  it("moves a signer later", () => {
    expect(ids(moveSigner(list("A", "B", "C"), 0, 1))).toEqual(["B", "A", "C"]);
  });

  it("leaves the edges unchanged", () => {
    expect(ids(moveSigner(list("A", "B"), 0, -1))).toEqual(["A", "B"]);
    expect(ids(moveSigner(list("A", "B"), 1, 1))).toEqual(["A", "B"]);
  });

  it("does not change the list it was given", () => {
    const input = list("A", "B");
    moveSigner(input, 0, 1);
    expect(ids(input)).toEqual(["A", "B"]);
  });
});
