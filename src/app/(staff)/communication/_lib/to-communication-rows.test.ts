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
      whenInput: "2026-11-27T10:30",
      whenMs: new Date("2026-11-27T10:30:00+08:00").getTime(),
      channel: "Call",
      direction: "Outbound",
      from: "Oaktree",
      loggedBy: "Oaktree",
      channelCode: "CALL",
      directionCode: "OUTBOUND",
      body: "Called about   the\nOctober statements.",
      manual: true,
      editedBy: null,
      outbound: true,
      subject: "Bank statements",
      summary: "Called about the October statements.",
      webUrl: null,
      fromMailbox: false,
    });
  });

  it("names the staff member who logged it and marks a mailbox message as not editable", () => {
    const names = new Map([["u1", "Mei Ling Tan"]]);
    const [call, mail] = toCommunicationRows(
      [{ ...base, fromUserId: "u1", direction: "INBOUND" }, { ...base, id: "c2", channel: "EMAIL_CHANNEL", externalMessageId: "ext-1" }],
      new Map(),
      names,
    );
    expect(call?.loggedBy).toBe("Mei Ling Tan");
    expect(call?.manual).toBe(true);
    expect(mail?.manual).toBe(false);
    expect(mail?.webUrl).toBeNull();
  });

  it("marks only calls, meetings and notes as editable, and carries the edit note", () => {
    const rows = toCommunicationRows(
      [base, { ...base, id: "e1", channel: "EMAIL_CHANNEL" }, { ...base, id: "s1", channel: "SMS_CHANNEL" }, { ...base, id: "m1", channel: "NOTE", externalMessageId: "x" }],
      new Map(),
      new Map(),
      new Map([["c1", "Edited by Mei Ling Tan, 1 Dec 2026"]]),
    );
    expect(rows.map((row) => row.manual)).toEqual([true, false, false, false]);
    expect(rows[0]?.editedBy).toBe("Edited by Mei Ling Tan, 1 Dec 2026");
    expect(rows[1]?.editedBy).toBeNull();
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

describe("an email read from the shared mailbox", () => {
  const mailbox: CommunicationSource = {
    ...base,
    id: "m1",
    channel: "EMAIL_CHANNEL",
    direction: "OUTBOUND",
    body: "",
    fromEmail: "office@firm.example",
    externalMessageId: "<id-1@mail.example>",
    webUrl: "https://outlook.office.com/mail/item/1",
  };

  it("keeps its Outlook address and shows the mailbox as the sender of a sent email", () => {
    const [row] = toCommunicationRows([mailbox], new Map());
    expect(row?.webUrl).toBe("https://outlook.office.com/mail/item/1");
    expect(row?.from).toBe("office@firm.example");
    expect(row?.manual).toBe(false);
  });
});
