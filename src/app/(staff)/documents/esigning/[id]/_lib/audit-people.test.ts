import { describe, expect, it } from "vitest";
import { auditPeople } from "./audit-people";

const recipients = [
  { id: "r1", name: "Ada Tan", type: "SIGNER" },
  { id: "r2", name: "Cy Goh", type: "CC" },
];
const staffNames = new Map([["u1", "Priya Nair"]]);

function row(action: string, extra: { recipientId?: string | null; actorUserId?: string | null; to?: string } = {}) {
  return { action, recipientId: extra.recipientId ?? null, actorUserId: extra.actorUserId ?? null, ...(extra.to ? { to: extra.to } : {}) };
}

describe("auditPeople", () => {
  it("an automatic reminder counts for the signer and for System", () => {
    const { rowPeople, options } = auditPeople({ events: [row("REMINDER_SENT", { recipientId: "r1" })], recipients, staffNames });
    expect(rowPeople[0]).toEqual(["r:r1", "system"]);
    expect(options.find((o) => o.key === "r:r1")).toEqual({ key: "r:r1", label: "Ada Tan", count: 1 });
    expect(options.find((o) => o.key === "system")).toEqual({ key: "system", label: "System", count: 1 });
  });

  it("a staff resend counts for the signer and for the staff member", () => {
    const { rowPeople, options } = auditPeople({
      events: [row("LINK_RESENT", { recipientId: "r1", actorUserId: "u1" })],
      recipients,
      staffNames,
    });
    expect(rowPeople[0]).toEqual(["r:r1", "u:u1"]);
    expect(options.find((o) => o.key === "u:u1")?.label).toBe("Priya Nair");
  });

  it("a signature counts only for the signer", () => {
    const { rowPeople } = auditPeople({ events: [row("SIGNED", { recipientId: "r1" })], recipients, staffNames });
    expect(rowPeople[0]).toEqual(["r:r1"]);
  });

  it("labels copies, removed people, addresses and former staff, and orders the options", () => {
    const { options } = auditPeople({
      events: [
        row("CC_SENT", { recipientId: "r2" }),
        row("EMAIL_SENT", { to: "Ops@Example.test" }),
        row("SENT", { recipientId: "gone" }),
        row("CORRECTED", { actorUserId: "u9" }),
      ],
      recipients,
      staffNames,
    });
    expect(options.map((o) => o.key)).toEqual(["r:gone", "r:r2", "to:ops@example.test", "u:u9", "system"]);
    expect(options.find((o) => o.key === "r:r2")?.label).toBe("Cy Goh (copy)");
    expect(options.find((o) => o.key === "to:ops@example.test")?.count).toBe(1);
    expect(options.find((o) => o.key === "u:u9")?.label).toBe("Former team member");
  });
});
