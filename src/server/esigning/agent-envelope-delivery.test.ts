import { describe, expect, it } from "vitest";
import { deliveryInput } from "@/app/(staff)/documents/esigning/new/_lib/delivery-inputs";
import { initialWizardState } from "@/app/(staff)/documents/esigning/new/_lib/initial-wizard-state";
import { agentEnvelopeDelivery } from "./agent-envelope-delivery";
import { agentEnvelopeTitle } from "./agent-envelope-title";
import { setEnvelopeDeliverySchema } from "./schemas";

const NOW = new Date("2026-11-30T02:00:00.000Z");

describe("agentEnvelopeDelivery", () => {
  it("keeps every wizard default except the delivery method and the email text", () => {
    const wizard = deliveryInput(initialWizardState(null, null).delivery, NOW);
    // The text keys are dropped from the wizard copy: the agent envelope leaves the email text alone.
    const shared: Record<string, unknown> = { ...wizard };
    delete shared.deliveryMethod;
    delete shared.emailSubject;
    delete shared.emailMessage;
    expect(wizard.deliveryMethod).toBe("SHARE_LINK");
    expect(agentEnvelopeDelivery(NOW)).toEqual({ deliveryMethod: "EMAIL", ...shared });
  });

  it("expires links in 14 days and passes the service schema", () => {
    expect(agentEnvelopeDelivery(NOW).expiresAt.toISOString()).toBe("2026-12-14T02:00:00.000Z");
    expect(setEnvelopeDeliverySchema.safeParse({ envelopeId: "env1", ...agentEnvelopeDelivery(NOW) }).success).toBe(true);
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
