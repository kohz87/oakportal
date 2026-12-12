import { describe, expect, it } from "vitest";
import { applySavedRecipientIds } from "./apply-saved-recipient-ids";
import { initialWizardState } from "./initial-wizard-state";

describe("applySavedRecipientIds", () => {
  it("gives signers then copies their saved ids and moves fields and the active signer with them", () => {
    const base = initialWizardState(null, null);
    const state = {
      ...base,
      signers: [{ id: "new-a", name: "Mei", role: "Director", email: "", address: "", contactId: null, officerId: null, group: "A" as const, documentIds: ["d1"] }],
      copyTo: [{ id: "new-b", name: "Ravi", email: "" }],
      fields: [{ key: "f", documentId: "d1", page: 1, signerId: "new-a", required: true, label: "", kind: "SIGNATURE" as const, rect: { x: 0, y: 0, width: 0.1, height: 0.1 } }],
      activeSignerId: "new-a",
    };
    const out = applySavedRecipientIds(state, ["r1", "r2"]);
    expect(out.signers[0].id).toBe("r1");
    expect(out.copyTo[0].id).toBe("r2");
    expect(out.fields[0].signerId).toBe("r1");
    expect(out.activeSignerId).toBe("r1");
  });
});
