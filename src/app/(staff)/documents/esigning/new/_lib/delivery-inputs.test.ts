import { describe, expect, it } from "vitest";
import { setEnvelopeDeliverySchema } from "@/server/esigning/schemas";
import { deliveryInput } from "./delivery-inputs";
import { initialWizardState } from "./initial-wizard-state";
import { sendPayloadSchema } from "./wizard-schemas";

describe("deliveryInput", () => {
  it("gives the service a payload its schema accepts for a blank wizard (new envelopes were refused)", () => {
    const input = deliveryInput(initialWizardState(null, null).delivery);
    const parsed = setEnvelopeDeliverySchema.safeParse({ envelopeId: "env1", ...input });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.emailSubject).toBeNull();
      expect(parsed.data.emailMessage).toBeNull();
    }
  });

  it("keeps typed email text, trimmed", () => {
    const delivery = { ...initialWizardState(null, null).delivery, subject: "  Please sign ", message: " Thanks " };
    const input = deliveryInput(delivery);
    expect(input.emailSubject).toBe("Please sign");
    expect(input.emailMessage).toBe("Thanks");
  });

  it("saves a number of days with no date, so the date is worked out at sending", () => {
    const input = deliveryInput({ ...initialWizardState(null, null).delivery, expiryDays: 7 });
    expect(input).toMatchObject({ expiryDays: 7, expiresAt: null });
  });

  it("saves Never as both empty", () => {
    const input = deliveryInput({ ...initialWizardState(null, null).delivery, expiryDays: 0 });
    expect(input).toMatchObject({ expiryDays: null, expiresAt: null });
  });

  it("keeps the fixed date of an older draft, and passes the reminder switch", () => {
    const fixedExpiresAt = "2026-12-01T06:00:00.000Z";
    const input = deliveryInput({ ...initialWizardState(null, null).delivery, expiryDays: -1, fixedExpiresAt, remindBeforeExpiry: false });
    expect(input).toMatchObject({ expiryDays: null, expiresAt: new Date(fixedExpiresAt), remindBeforeExpiry: false });
  });

  it("keeps the fixed date through the action's own schema, and refuses keep-the-date with no date", () => {
    const fixedExpiresAt = "2026-12-01T06:00:00.000Z";
    const delivery = { ...initialWizardState(null, null).delivery, expiryDays: -1, fixedExpiresAt };
    const payload = { envelopeId: "env1", signingOrder: "Parallel", recipients: [], mode: "send", delivery };
    const parsed = sendPayloadSchema.parse(payload);
    expect(deliveryInput(parsed.delivery).expiresAt).toEqual(new Date(fixedExpiresAt));
    expect(sendPayloadSchema.safeParse({ ...payload, delivery: { ...delivery, fixedExpiresAt: null } }).success).toBe(false);
  });
});
