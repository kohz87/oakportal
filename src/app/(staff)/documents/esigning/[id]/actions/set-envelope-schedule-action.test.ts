import { beforeEach, describe, expect, it, vi } from "vitest";

const service = vi.hoisted(() => ({ setEnvelopeSchedule: vi.fn() }));
vi.mock("@/server/esigning/set-envelope-schedule", () => service);
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: vi.fn(async () => ({ actor: "person", userId: "u1", workspaceId: "w1" })) }));
vi.mock("../_lib/revalidate-envelope", () => ({ revalidateEnvelope: vi.fn() }));

import { setEnvelopeScheduleAction } from "./set-envelope-schedule-action";

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

const IDLE = { ok: true as const };

describe("setEnvelopeScheduleAction", () => {
  beforeEach(() => {
    service.setEnvelopeSchedule.mockReset();
    service.setEnvelopeSchedule.mockResolvedValue({ ok: true, changed: true });
  });

  it("maps keep to nothing, off to null and a day count to a number", async () => {
    await setEnvelopeScheduleAction(IDLE, form({ envelopeId: "e1", expiry: "7", every: "off", before: "3" }));
    expect(service.setEnvelopeSchedule).toHaveBeenCalledWith(expect.anything(), {
      envelopeId: "e1",
      expiry: { kind: "days", days: 7 },
      reminderEveryDays: null,
      remindBeforeDays: 3,
    });
  });

  it("leaves everything out when every setting is kept", async () => {
    await setEnvelopeScheduleAction(IDLE, form({ envelopeId: "e1", expiry: "keep", every: "keep", before: "keep" }));
    expect(service.setEnvelopeSchedule).toHaveBeenCalledWith(expect.anything(), {
      envelopeId: "e1",
      expiry: undefined,
      reminderEveryDays: undefined,
      remindBeforeDays: undefined,
    });
  });

  it("maps a picked date and no expiry", async () => {
    await setEnvelopeScheduleAction(IDLE, form({ envelopeId: "e1", expiry: "date", date: " 2027-01-15 " }));
    expect(service.setEnvelopeSchedule.mock.calls[0]?.[1]).toMatchObject({ expiry: { kind: "date", date: "2027-01-15" } });
    await setEnvelopeScheduleAction(IDLE, form({ envelopeId: "e1", expiry: "never" }));
    expect(service.setEnvelopeSchedule.mock.calls[1]?.[1]).toMatchObject({ expiry: { kind: "never" } });
  });

  it("says the schedule changed and no email was sent", async () => {
    const result = await setEnvelopeScheduleAction(IDLE, form({ envelopeId: "e1", expiry: "7" }));
    expect(result).toEqual({ ok: true, message: "Schedule updated. No email was sent." });
  });

  it("says nothing changed when the service reports no change", async () => {
    service.setEnvelopeSchedule.mockResolvedValue({ ok: true, changed: false });
    const result = await setEnvelopeScheduleAction(IDLE, form({ envelopeId: "e1", expiry: "keep" }));
    expect(result).toEqual({ ok: true, message: "Nothing changed." });
  });

  it("returns the refusal as the form's error", async () => {
    const { ValidationError } = await import("@/lib/errors");
    service.setEnvelopeSchedule.mockRejectedValue(new ValidationError("Choose a date in the future."));
    const result = await setEnvelopeScheduleAction(IDLE, form({ envelopeId: "e1", expiry: "7" }));
    expect(result).toMatchObject({ ok: false, error: "Choose a date in the future." });
  });
});
