import { describe, expect, it } from "vitest";
import type { CalendarEntry, EventLinkRow, ListedEvent } from "./calendar-types";
import { planCalendarChanges } from "./plan-calendar-changes";
import { toDesiredEvent } from "./to-desired-event";

const entry = (id: string, extra: Partial<CalendarEntry> = {}): CalendarEntry => ({
  kind: "DEADLINE",
  sourceId: id,
  title: "Annual return",
  companyName: "ZZ Test Pte. Ltd.",
  dayKey: "2026-12-20",
  responsible: "Alice",
  statusText: "Open",
  link: "/deadlines?deadline=" + id,
  ...extra,
});
const link = (id: string, hash: string, eventId = "ev-" + id): EventLinkRow => ({ kind: "DEADLINE", sourceId: id, eventId, contentHash: hash });
const listedOf = (id: string, eventId = "ev-" + id, kind: ListedEvent["kind"] = "DEADLINE"): ListedEvent => ({ eventId, kind, sourceId: id });

describe("planCalendarChanges", () => {
  it("creates a wanted event that exists nowhere", () => {
    const wanted = toDesiredEvent(entry("d1"));
    expect(planCalendarChanges([wanted], [], [])).toEqual({ creates: [wanted], updates: [], deletes: [], dropLinks: [] });
  });

  it("does nothing when the link and the hash match", () => {
    const wanted = toDesiredEvent(entry("d1"));
    expect(planCalendarChanges([wanted], [link("d1", wanted.hash)], [listedOf("d1")])).toEqual({ creates: [], updates: [], deletes: [], dropLinks: [] });
  });

  it("sends again an event whose content changed", () => {
    const wanted = toDesiredEvent(entry("d1", { dayKey: "2026-12-21" }));
    const plan = planCalendarChanges([wanted], [link("d1", "old-hash")], [listedOf("d1")]);
    expect(plan.updates).toEqual([{ desired: wanted, eventId: "ev-d1" }]);
    expect(plan.creates).toEqual([]);
  });

  it("takes over an event found by its tag when the link rows are gone, instead of making a copy", () => {
    const wanted = toDesiredEvent(entry("d1"));
    const plan = planCalendarChanges([wanted], [], [listedOf("d1", "ev-kept")]);
    expect(plan.creates).toEqual([]);
    expect(plan.updates).toEqual([{ desired: wanted, eventId: "ev-kept" }]);
  });

  it("removes the event and the link of a source that is no longer wanted, and a tagged event with no link", () => {
    const plan = planCalendarChanges([], [link("gone", "h")], [listedOf("gone"), listedOf("left-over", "ev-left", "TASK")]);
    expect(plan.deletes.map((d) => d.eventId).sort()).toEqual(["ev-gone", "ev-left"]);
    expect(plan.dropLinks).toEqual([{ kind: "DEADLINE", sourceId: "gone" }]);
  });

  it("keeps the linked event and removes a duplicate of the same source", () => {
    const wanted = toDesiredEvent(entry("d1"));
    const plan = planCalendarChanges([wanted], [link("d1", wanted.hash, "ev-a")], [listedOf("d1", "ev-b"), listedOf("d1", "ev-a")]);
    expect(plan.deletes).toEqual([{ eventId: "ev-b" }]);
    expect(plan.updates).toEqual([]);
  });

  it("keeps a deadline and a task with the same id apart", () => {
    const deadline = toDesiredEvent(entry("same"));
    const task = toDesiredEvent(entry("same", { kind: "TASK" }));
    const plan = planCalendarChanges([deadline, task], [], []);
    expect(plan.creates.map((c) => c.key)).toEqual(["DEADLINE:same", "TASK:same"]);
  });

  it("deletes an event only once even when a link and a tag both name it", () => {
    const plan = planCalendarChanges([], [link("x", "h", "ev-x")], [listedOf("x", "ev-x")]);
    expect(plan.deletes).toEqual([{ eventId: "ev-x" }]);
  });

  it("sends again to its own event a linked event that is not listed, even with the same hash, and creates nothing (the PATCH decides)", () => {
    const wanted = toDesiredEvent(entry("d1"));
    const plan = planCalendarChanges([wanted], [link("d1", wanted.hash)], []);
    expect(plan).toEqual({ creates: [], updates: [{ desired: wanted, eventId: "ev-d1" }], deletes: [], dropLinks: [] });
  });

  it("drops the link of an unwanted source without deleting an event that is not listed", () => {
    const plan = planCalendarChanges([], [link("gone", "h")], []);
    expect(plan).toEqual({ creates: [], updates: [], deletes: [], dropLinks: [{ kind: "DEADLINE", sourceId: "gone" }] });
  });

  it("keeps the listed event and deletes nothing when a restored link row names another one", () => {
    const wanted = toDesiredEvent(entry("d1"));
    const plan = planCalendarChanges([wanted], [link("d1", wanted.hash, "ev-x")], [listedOf("d1", "ev-y")]);
    expect(plan.deletes).toEqual([]);
    expect(plan.creates).toEqual([]);
    expect(plan.updates).toEqual([{ desired: wanted, eventId: "ev-y" }]);
  });
});
