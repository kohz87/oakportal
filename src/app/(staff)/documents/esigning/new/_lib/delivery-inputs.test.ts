import { describe, expect, it } from "vitest";
import { setEnvelopeDeliverySchema } from "@/server/esigning/schemas";
import { deliveryInput } from "./delivery-inputs";
import { initialWizardState } from "./initial-wizard-state";

describe("deliveryInput", () => {
  const now = new Date("2026-11-27T02:00:00Z");

  it("gives the service a payload its schema accepts for a blank wizard (new envelopes were refused)", () => {
    const input = deliveryInput(initialWizardState(null, null).delivery, now);
    const parsed = setEnvelopeDeliverySchema.safeParse({ envelopeId: "env1", ...input });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.emailSubject).toBeNull();
      expect(parsed.data.emailMessage).toBeNull();
    }
  });

  it("keeps typed email text, trimmed", () => {
    const delivery = { ...initialWizardState(null, null).delivery, subject: "  Please sign ", message: " Thanks " };
    const input = deliveryInput(delivery, now);
    expect(input.emailSubject).toBe("Please sign");
    expect(input.emailMessage).toBe("Thanks");
  });
});
