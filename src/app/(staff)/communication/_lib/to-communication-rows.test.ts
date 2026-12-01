import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { toCommunicationRows, type CommunicationSource } from "./to-communication-rows";

const NOW = new Date("2026-11-27T05:00:00+08:00");

beforeAll(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
});

afterAll(() => {
  vi.useRealTimers();
});

const base: CommunicationSource = {
  id: "c1",
  companyId: "co1",
  channel: "CALL",
  direction: "OUTBOUND",
  subject: "Bank statements",
  body: "Called about   the\nOctober statements.",
  sentAt: new Date("2026-11-27T10:30:00+08:00"),
  createdAt: new Date("2026-11-20T09:00:00+08:00"),
};

describe("toCommunicationRows", () => {
  it("maps labels, the company name and the Singapore day", () => {
    const [row] = toCommunicationRows([base], new Map([["co1", "Kopi Lane Holdings"]]));
    expect(row).toEqual({
      id: "c1",
      companyId: "co1",
      companyName: "Kopi Lane Holdings",
      when: "27 Nov 2026, 10:30",
      channel: "Call",
      direction: "Outbound",
      from: "Oaktree",
      outbound: true,
      subject: "Bank statements",
      summary: "Called about the October statements.",
    });
  });

  it("falls back to createdAt and an unknown company name", () => {
    const [row] = toCommunicationRows([{ ...base, sentAt: null }], new Map());
    expect(row?.when).toBe("20 Nov 2026, 09:00");
    expect(row?.companyName).toBe("Unknown company");
  });

  it("shows the sender address as From when the email has one", () => {
    const [row] = toCommunicationRows([{ ...base, channel: "EMAIL_CHANNEL", direction: "INBOUND", fromEmail: "mei.ling@kopilane.example" }], new Map());
    expect(row?.from).toBe("mei.ling@kopilane.example");
  });

  it("shows the staff name, not a typed address, as From on an outbound message", () => {
    const outbound = { ...base, channel: "EMAIL_CHANNEL", direction: "OUTBOUND", fromUserId: "u1", fromEmail: "someone.else@example.test" };
    const [row] = toCommunicationRows([outbound], new Map(), new Map([["u1", "Mei Ling Tan"]]));
    expect(row?.from).toBe("Mei Ling Tan");
    expect(toCommunicationRows([{ ...outbound, fromUserId: null }], new Map())[0]?.from).toBe("Oaktree");
  });

  it("shortens long bodies", () => {
    const [row] = toCommunicationRows([{ ...base, body: "word ".repeat(100) }], new Map());
    expect(row?.summary.length).toBe(140);
    expect(row?.summary.endsWith("…")).toBe(true);
  });
});
