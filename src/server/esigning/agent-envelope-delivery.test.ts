import { describe, expect, it } from "vitest";
import { deliveryInput } from "@/app/(staff)/documents/esigning/new/_lib/delivery-inputs";
import { initialWizardState } from "@/app/(staff)/documents/esigning/new/_lib/initial-wizard-state";
import { agentEnvelopeDelivery } from "./agent-envelope-delivery";
import { agentEnvelopeTitle } from "./agent-envelope-title";
import { setEnvelopeDeliverySchema } from "./schemas";

describe("agentEnvelopeDelivery", () => {
  it("keeps every wizard default except the delivery method and the email text", () => {
    const wizard = deliveryInput(initialWizardState(null, null).delivery);
    // The text keys are dropped from the wizard copy: the agent envelope leaves the email text alone.
    const shared: Record<string, unknown> = { ...wizard };
    delete shared.deliveryMethod;
    delete shared.emailSubject;
    delete shared.emailMessage;
    expect(wizard.deliveryMethod).toBe("SHARE_LINK");
    // Both leave the reminder before expiry off; the agent does not name it.
    expect(shared.remindBeforeDays).toBeNull();
    delete shared.remindBeforeDays;
    expect(agentEnvelopeDelivery()).toEqual({ deliveryMethod: "EMAIL", ...shared });
  });

  it("never expires links, as the wizard's new envelopes, and passes the service schema", () => {
    expect(agentEnvelopeDelivery()).toMatchObject({ expiryDays: null, expiresAt: null });
    expect(setEnvelopeDeliverySchema.safeParse({ envelopeId: "env1", ...agentEnvelopeDelivery() }).success).toBe(true);
  });
});

describe("agentEnvelopeTitle", () => {
  it("uses the first document name without its extension", () => {
    expect(agentEnvelopeTitle(["Loan agreement.pdf"])).toBe("Loan agreement");
  });

  it("counts the other documents", () => {
    expect(agentEnvelopeTitle(["Consent letter.docx", "Share transfer.pdf", "Minutes.pdf"])).toBe("Consent letter and 2 more");
  });

  it("has a fallback when there are no documents", () => {
    expect(agentEnvelopeTitle([])).toBe("New envelope");
  });
});
