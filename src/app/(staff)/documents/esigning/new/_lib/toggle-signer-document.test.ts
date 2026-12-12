import { describe, expect, it } from "vitest";
import { toggleSignerDocument } from "./toggle-signer-document";
import type { WizardField, WizardSigner } from "./wizard-types";

const signer: WizardSigner = { id: "r1", name: "Mei", role: "Director", email: "", address: "", contactId: null, officerId: null, group: "A", documentIds: ["d1", "d2"] };
const field: WizardField = { key: "f", documentId: "d2", page: 1, signerId: "r1", required: true, label: "", kind: "SIGNATURE", rect: { x: 0, y: 0, width: 0.1, height: 0.1 } };

describe("toggleSignerDocument", () => {
  it("unticking removes the signer from the document and their fields there", () => {
    const out = toggleSignerDocument([signer], [field], "d2", "r1", false);
    expect(out.signers[0].documentIds).toEqual(["d1"]);
    expect(out.fields).toHaveLength(0);
  });

  it("ticking adds the document back once", () => {
    const out = toggleSignerDocument([{ ...signer, documentIds: ["d1"] }], [], "d2", "r1", true);
    expect(out.signers[0].documentIds).toEqual(["d1", "d2"]);
  });
});
