import { describe, expect, it } from "vitest";
import { toCommunicationRows, type CommunicationSource } from "./to-communication-rows";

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
  it("maps labels, the company name and the Singapore date", () => {
    const [row] = toCommunicationRows([base], new Map([["co1", "Kopi Lane Holdings"]]));
    expect(row).toEqual({
      id: "c1",
      companyId: "co1",
      companyName: "Kopi Lane Holdings",
      when: "27 Nov 2026, 10:30",
      channel: "Call",
      direction: "Outbound",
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

  it("shortens long bodies", () => {
    const [row] = toCommunicationRows([{ ...base, body: "word ".repeat(100) }], new Map());
    expect(row?.summary.length).toBe(140);
    expect(row?.summary.endsWith("…")).toBe(true);
  });
});
