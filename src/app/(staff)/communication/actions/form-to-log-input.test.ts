import { describe, expect, it } from "vitest";
import { formToLogInput } from "./form-to-log-input";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

describe("formToLogInput", () => {
  it("maps a filled form and adds the Singapore offset", () => {
    const input = formToLogInput(
      form({ companyId: "co1", channel: "MEETING", direction: "INBOUND", subject: " Renewal ", body: " Met at office ", sentAt: "2026-11-27T10:30" }),
    );
    expect(input).toEqual({
      companyId: "co1",
      channel: "MEETING",
      direction: "INBOUND",
      subject: "Renewal",
      body: "Met at office",
      toEmails: [],
      sentAt: "2026-11-27T10:30+08:00",
    });
  });

  it("turns empty optional fields into undefined", () => {
    const input = formToLogInput(form({ companyId: "co1", channel: "NOTE", direction: "OUTBOUND", subject: "  ", body: "Note", sentAt: "" }));
    expect(input.subject).toBeUndefined();
    expect(input.sentAt).toBeUndefined();
  });
});
