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
    // The agent leaves the reminder-before-expiry switch off; the wizard default is on, and sends nothing while reminders are off.
    delete shared.remindBeforeExpiry;
    expect(agentEnvelopeDelivery()).toEqual({ deliveryMethod: "EMAIL", ...shared });
  });

  it("expires links in 14 days and passes the service schema", () => {
    // Counted from sending, so no date is stored on the draft.
    expect(agentEnvelopeDelivery()).toMatchObject({ expiryDays: 14, expiresAt: null });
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
