import { describe, expect, it } from "vitest";
import { loadUnsentReminderRecipients } from "./load-unsent-reminder-recipients";

function fakeScoped(rows: { recipientId: string | null }[]) {
  const calls: { where: unknown }[] = [];
  const scoped = {
    esigningEnvelopeEvent: {
      findMany: async (args: { where: unknown }) => {
        calls.push(args);
        return rows;
      },
    },
  };
  return { scoped: scoped as never, calls };
}

describe("loadUnsentReminderRecipients", () => {
  it("makes no query when there are no envelopes", async () => {
    const { scoped, calls } = fakeScoped([]);
    expect((await loadUnsentReminderRecipients(scoped, [])).size).toBe(0);
    expect(calls).toHaveLength(0);
  });

  it("asks for the two reminder actions with email not set up", async () => {
    const { scoped, calls } = fakeScoped([]);
    await loadUnsentReminderRecipients(scoped, ["e1"]);
    expect(calls[0]?.where).toEqual({
      envelopeId: { in: ["e1"] },
      action: { in: ["REMINDER_SENT", "EXPIRY_REMINDER_SENT"] },
      metadata: { path: ["mailOff"], equals: true },
    });
  });

  it("drops a null recipient", async () => {
    const { scoped } = fakeScoped([
      { recipientId: "r1" },
      { recipientId: null },
      { recipientId: "r2" },
    ]);
    expect(
      [...(await loadUnsentReminderRecipients(scoped, ["e1"]))].sort(),
    ).toEqual(["r1", "r2"]);
  });
});
