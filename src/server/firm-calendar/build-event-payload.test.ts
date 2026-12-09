import { describe, expect, it } from "vitest";
import { buildEventPayload } from "./build-event-payload";
import type { CalendarEntry } from "./calendar-types";
import { eventContentHash } from "./event-content-hash";

const entry: CalendarEntry = {
  kind: "DEADLINE",
  sourceId: "d1",
  title: "Annual return",
  companyName: "ZZ Test Pte. Ltd.",
  dayKey: "2026-12-31",
  responsible: "Alice Tan",
  statusText: "Open",
  link: "/deadlines?deadline=d1",
};

describe("buildEventPayload", () => {
  it("is one all-day event on the due day in Singapore, free, with no reminder", () => {
    const payload = buildEventPayload(entry);
    expect(payload.isAllDay).toBe(true);
    expect(payload.start).toEqual({ dateTime: "2026-12-31T00:00:00", timeZone: "Asia/Singapore" });
    expect(payload.end).toEqual({ dateTime: "2027-01-01T00:00:00", timeZone: "Asia/Singapore" });
    expect(payload.showAs).toBe("free");
    expect(payload.isReminderOn).toBe(false);
  });

  it("names the title and the company, then the person, the status and the path", () => {
    const payload = buildEventPayload(entry);
    expect(payload.subject).toBe("Annual return · ZZ Test Pte. Ltd.");
    expect(payload.body).toEqual({ contentType: "text", content: "Responsible: Alice Tan\nStatus: Open\nOpen in Oakportal: /deadlines?deadline=d1" });
  });

  it("uses the title alone with no company and says Unassigned with nobody responsible", () => {
    const payload = buildEventPayload({ ...entry, companyName: null, responsible: null });
    expect(payload.subject).toBe("Annual return");
    expect(payload.body.content).toContain("Responsible: Unassigned");
  });

  it("changes the hash when the day or the person changes, and not otherwise", () => {
    const same = eventContentHash(buildEventPayload({ ...entry }));
    expect(eventContentHash(buildEventPayload(entry))).toBe(same);
    expect(same).toMatch(/^[0-9a-f]{64}$/);
    expect(eventContentHash(buildEventPayload({ ...entry, dayKey: "2026-12-30" }))).not.toBe(same);
    expect(eventContentHash(buildEventPayload({ ...entry, responsible: "Bob" }))).not.toBe(same);
  });
});
