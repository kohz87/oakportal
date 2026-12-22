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

  it("starts a new envelope with links that never expire, open with the link only, and send no reminder", () => {
    const delivery = initialWizardState(null, null).delivery;
    expect(delivery.access).toBe("link");
    expect(deliveryInput(delivery)).toMatchObject({ expiryDays: null, expiresAt: null, remindBeforeDays: null, remindersEnabled: false });
  });

  it("sends the days of the reminder before expiry, and none when the links never expire", () => {
    const delivery = { ...initialWizardState(null, null).delivery, remindBeforeDays: 5 };
    expect(deliveryInput({ ...delivery, expiryDays: 7 }).remindBeforeDays).toBe(5);
    expect(deliveryInput({ ...delivery, expiryDays: 0 }).remindBeforeDays).toBeNull();
  });

  it("no longer carries the certificate switch, and still takes a stored payload that has it", () => {
    const delivery = initialWizardState(null, null).delivery;
    expect(deliveryInput(delivery)).not.toHaveProperty("attachCertificate");
    const stored = { envelopeId: "env1", seen: {}, signingOrder: "Parallel", recipients: [], delivery: { ...delivery, attachCertificate: true } };
    expect(sendPayloadSchema.safeParse(stored).success).toBe(true);
    expect(setEnvelopeDeliverySchema.safeParse({ envelopeId: "env1", ...deliveryInput(delivery), attachCertificate: true }).success).toBe(true);
  });

  it("keeps the fixed date of an older draft, and passes the reminder days", () => {
    const fixedExpiresAt = "2026-12-01T06:00:00.000Z";
    const input = deliveryInput({ ...initialWizardState(null, null).delivery, expiryDays: -1, fixedExpiresAt, remindBeforeDays: 3 });
    expect(input).toMatchObject({ expiryDays: null, expiresAt: new Date(fixedExpiresAt), remindBeforeDays: 3 });
  });

  it("keeps the fixed date through the action's own schema, and refuses keep-the-date with no date", () => {
    const fixedExpiresAt = "2026-12-01T06:00:00.000Z";
    const delivery = { ...initialWizardState(null, null).delivery, expiryDays: -1, fixedExpiresAt };
    const payload = { envelopeId: "env1", seen: {}, signingOrder: "Parallel", recipients: [], mode: "send", delivery };
    const parsed = sendPayloadSchema.parse(payload);
    expect(deliveryInput(parsed.delivery).expiresAt).toEqual(new Date(fixedExpiresAt));
    expect(sendPayloadSchema.safeParse({ ...payload, delivery: { ...delivery, fixedExpiresAt: null } }).success).toBe(false);
  });
});
