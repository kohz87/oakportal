import { describe, expect, it } from "vitest";
import { defaultWording } from "./default-wording";
import { initialWizardState } from "./initial-wizard-state";
import { withDefaultWording } from "./with-default-wording";

const document = { envelopeDocumentId: "ed-1", name: "Lease.pdf", pageCount: 2, hash: "zz", sourceLabel: "Upload", sourceId: null, visibility: "EVERYONE" as const, companyId: null };

describe("withDefaultWording", () => {
  it("fills a blank subject and message from the first document", () => {
    const state = { ...initialWizardState("co-1", "Acme"), documents: [document] };
    const filled = withDefaultWording(state);
    const wording = defaultWording(state);
    expect(filled.delivery.subject).toBe(wording.subject);
    expect(filled.delivery.message).toBe(wording.message);
    expect(filled.delivery.subject).toContain("Lease");
  });

  it("keeps what was typed, and returns the same object when both are set", () => {
    const base = initialWizardState("co-1", "Acme");
    const state = { ...base, documents: [document], delivery: { ...base.delivery, subject: "Our subject", message: "Our message" } };
    expect(withDefaultWording(state)).toBe(state);
  });
});
