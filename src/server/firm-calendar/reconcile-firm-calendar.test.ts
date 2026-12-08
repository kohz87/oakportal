import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { expectAllScripted } from "../../../tests/helpers/fake-graph/expect-all-scripted";
import { throttledReply } from "../../../tests/helpers/fake-graph/throttled-reply";
import { graphErrorReply } from "../../../tests/helpers/fake-graph/graph-error-reply";
import { scriptFakeCalendar, type HeldEvent } from "../../../tests/helpers/fake-graph/script-fake-calendar";
import { installFakeGraph } from "../../../tests/helpers/fake-graph/install-fake-graph";
import type { FakeGraph } from "../../../tests/helpers/fake-graph/create-fake-graph";
import { SOURCE_PROPERTY_ID } from "./calendar-constants";
import type { CalendarCounts, CalendarEntry, CalendarSourceKindValue, EventLinkRow, LinkStore } from "./calendar-types";
import { reconcileFirmCalendar } from "./reconcile-firm-calendar";
import { toDesiredEvent } from "./to-desired-event";

const MAILBOX = "office@firm.example";
const CAL = "cal-1";
const WS = "ws-1";
const OTHER_WS = "ws-2";
const EVENTS = "/users/:mb/calendars/:cal/events";
const ONE = EVENTS + "/:ev";

type Held = HeldEvent;
const scriptCalendar = (fake: FakeGraph, held: Held[]) => scriptFakeCalendar(fake, SOURCE_PROPERTY_ID.toLowerCase(), { calendars: [{ id: CAL, name: "Oakportal deadlines" }], events: held });

function memoryStore(rows: EventLinkRow[]): LinkStore {
  return {
    async save(kind, sourceId, eventId, contentHash) {
      const i = rows.findIndex((r) => r.kind === kind && r.sourceId === sourceId);
      const row = { kind, sourceId, eventId, contentHash };
      if (i < 0) rows.push(row);
      else rows[i] = row;
    },
    async drop(kind: CalendarSourceKindValue, sourceId) {
      const i = rows.findIndex((r) => r.kind === kind && r.sourceId === sourceId);
      if (i >= 0) rows.splice(i, 1);
    },
  };
}

const entry = (id: string, extra: Partial<CalendarEntry> = {}): CalendarEntry => ({
  kind: "DEADLINE", sourceId: id, title: "Annual return", companyName: "ZZ Test Pte. Ltd.", dayKey: "2026-12-20", responsible: "alice@firm.example".split("@")[0]!, statusText: "Open", link: "/deadlines?deadline=" + id, ...extra,
});
const run = async (desired: CalendarEntry[], links: EventLinkRow[], workspaceId = WS): Promise<CalendarCounts> => {
  const counts: CalendarCounts = { created: 0, updated: 0, deleted: 0, failed: 0 };
  await reconcileFirmCalendar({ token: "tok", mailbox: MAILBOX, calendarId: CAL, workspaceId }, desired.map(toDesiredEvent), [...links], memoryStore(links), counts);
  return counts;
};
const writes = (fake: FakeGraph) => fake.requests.filter((r) => r.kind === "graph" && r.method !== "GET");

beforeEach(() => clearTokenCache());
afterEach(() => expectAllScripted());

describe("reconcileFirmCalendar", () => {
  it("creates the missing events with our tag, one all-day event each, and records the links", async () => {
    const held: Held[] = [];
    const fake = installFakeGraph();
    scriptCalendar(fake, held);
    const links: EventLinkRow[] = [];
    const counts = await run([entry("d1"), entry("t1", { kind: "TASK", title: "Send the file" })], links);
    expect(counts).toEqual({ created: 2, updated: 0, deleted: 0, failed: 0 });
    const posts = fake.calls("POST", EVENTS);
    expect(posts).toHaveLength(2);
    expect(posts[0]?.path).toBe("/users/" + MAILBOX + "/calendars/" + CAL + "/events");
    expect(posts[0]?.body).toMatchObject({ isAllDay: true, subject: "Annual return · ZZ Test Pte. Ltd.", showAs: "free", isReminderOn: false, singleValueExtendedProperties: [{ id: SOURCE_PROPERTY_ID, value: "ws-1:DEADLINE:d1" }] });
    expect(held.map((e) => e.tag)).toEqual(["ws-1:DEADLINE:d1", "ws-1:TASK:t1"]);
    expect(links.map((l) => [l.kind, l.sourceId, l.eventId])).toEqual([["DEADLINE", "d1", "ev-new-1"], ["TASK", "t1", "ev-new-2"]]);
  });

  it("makes no request beyond the read on a second run", async () => {
    const held: Held[] = [];
    const fake = installFakeGraph();
    scriptCalendar(fake, held);
    const links: EventLinkRow[] = [];
    await run([entry("d1")], links);
    const before = fake.requests.length;
    const counts = await run([entry("d1")], links);
    expect(counts).toEqual({ created: 0, updated: 0, deleted: 0, failed: 0 });
    expect(fake.requests.slice(before).map((r) => r.kind + " " + r.method)).toEqual(["graph GET"]);
  });

  it("updates an event whose content changed with one PATCH", async () => {
    const held: Held[] = [];
    const fake = installFakeGraph();
    scriptCalendar(fake, held);
    const links: EventLinkRow[] = [];
    await run([entry("d1")], links);
    const counts = await run([entry("d1", { dayKey: "2026-12-22" })], links);
    expect(counts).toMatchObject({ created: 0, updated: 1 });
    const patch = fake.calls("PATCH", ONE);
    expect(patch).toHaveLength(1);
    expect(patch[0]?.body).toMatchObject({ start: { dateTime: "2026-12-22T00:00:00", timeZone: "Asia/Singapore" } });
    expect(held).toHaveLength(1);
  });

  it("removes the event and the link of something that is no longer wanted", async () => {
    const held: Held[] = [];
    const fake = installFakeGraph();
    scriptCalendar(fake, held);
    const links: EventLinkRow[] = [];
    await run([entry("d1"), entry("d2")], links);
    const counts = await run([entry("d2")], links);
    expect(counts).toMatchObject({ deleted: 1 });
    expect(held.map((e) => e.tag)).toEqual(["ws-1:DEADLINE:d2"]);
    expect(links.map((l) => l.sourceId)).toEqual(["d2"]);
  });

  it("creates the event again when it was deleted in Outlook, with nothing else changed: the update finds it gone (404) and makes a new one", async () => {
    const held: Held[] = [];
    const fake = installFakeGraph();
    scriptCalendar(fake, held);
    const links: EventLinkRow[] = [];
    await run([entry("d1")], links);
    const oldId = links[0]?.eventId;
    held.length = 0; // somebody deleted it in Outlook; the link row and the hash still match
    const before = fake.requests.length;
    const counts = await run([entry("d1")], links);
    expect(counts).toEqual({ created: 1, updated: 0, deleted: 0, failed: 0 });
    expect(fake.requests.slice(before).filter((r) => r.method !== "GET").map((r) => r.method)).toEqual(["PATCH", "POST"]);
    expect(held.map((e) => e.tag)).toEqual(["ws-1:DEADLINE:d1"]);
    expect(links[0]?.eventId).toBe(held[0]?.id);
    expect(links[0]?.eventId).not.toBe(oldId);
  });

  it("makes no copies and deletes nothing when the list comes back empty while the events still exist", async () => {
    const held: Held[] = [];
    const fake = installFakeGraph();
    scriptCalendar(fake, held);
    const links: EventLinkRow[] = [];
    await run([entry("d1"), entry("d2"), entry("d3")], links);
    const ids = links.map((l) => l.eventId);
    fake.on("GET", EVENTS, { json: { value: [] } }); // a filter Graph answered differently from what we assume
    const counts = await run([entry("d1"), entry("d2")], links); // d3 is no longer wanted
    expect(counts).toEqual({ created: 0, updated: 2, deleted: 0, failed: 0 });
    expect(fake.calls("POST", EVENTS)).toHaveLength(3); // only the first run's
    expect(fake.calls("DELETE", ONE)).toHaveLength(0);
    expect(held).toHaveLength(3);
    expect(links.map((l) => l.eventId).sort()).toEqual(ids.slice(0, 2).sort());
  });

  it("creates the event again when it is listed but the update finds it gone (404)", async () => {
    const held: Held[] = [];
    const fake = installFakeGraph();
    scriptCalendar(fake, held);
    const links: EventLinkRow[] = [];
    await run([entry("d1")], links);
    fake.on("PATCH", ONE, graphErrorReply(404, "ErrorItemNotFound"));
    const counts = await run([entry("d1", { responsible: "Bob" })], links);
    expect(counts).toEqual({ created: 1, updated: 0, deleted: 0, failed: 0 });
    expect(links[0]?.eventId).toMatch(/^ev-new-/);
  });

  it("keeps the event Outlook lists when a restored link row names another one, and deletes nothing", async () => {
    const held: Held[] = [{ id: "ev-y", tag: "ws-1:TASK:t1" }];
    const fake = installFakeGraph();
    scriptCalendar(fake, held);
    const task = entry("t1", { kind: "TASK" });
    const links: EventLinkRow[] = [{ kind: "TASK", sourceId: "t1", eventId: "ev-x", contentHash: toDesiredEvent(task).hash }];
    const counts = await run([task], links);
    expect(counts).toEqual({ created: 0, updated: 1, deleted: 0, failed: 0 });
    expect(held.map((e) => e.id)).toEqual(["ev-y"]);
    expect(links[0]?.eventId).toBe("ev-y");
    expect(writes(fake).map((r) => r.method)).toEqual(["PATCH"]);
  });

  it("asks Graph for this workspace's tagged events with the documented filter, and leaves another workspace's events alone", async () => {
    const held: Held[] = [{ id: "theirs", tag: "ws-2:DEADLINE:d1" }];
    const fake = installFakeGraph();
    scriptCalendar(fake, held);
    const mine: EventLinkRow[] = [];
    const theirs: EventLinkRow[] = [{ kind: "DEADLINE", sourceId: "d1", eventId: "theirs", contentHash: toDesiredEvent(entry("d1")).hash }];
    expect(await run([entry("d1")], mine)).toEqual({ created: 1, updated: 0, deleted: 0, failed: 0 }); // ws-1 does not adopt or delete ws-2's event
    expect(await run([entry("d1")], theirs, OTHER_WS)).toEqual({ created: 0, updated: 0, deleted: 0, failed: 0 });
    expect(await run([], mine)).toMatchObject({ deleted: 1 });
    expect(held.map((e) => e.tag)).toEqual(["ws-2:DEADLINE:d1"]); // ws-1 removed only its own
    const first = fake.calls("GET", EVENTS)[0];
    const id = "String {8f3b6a52-4e0c-4f1d-9c71-5d2a7b9e31c4} Name OakportalSource";
    expect(first?.query.get("$filter")).toBe("singleValueExtendedProperties/Any(ep: ep/id eq '" + id + "' and startswith(ep/value,'ws-1:'))");
    expect(first?.query.get("$expand")).toBe("singleValueExtendedProperties($filter=id eq '" + id + "')");
  });

  it("stops without creating or deleting anything when events come back without the tag property", async () => {
    const fake = installFakeGraph();
    scriptCalendar(fake, []);
    fake.on("GET", EVENTS, { json: { value: [{ id: "a" }, { id: "b" }] } }); // a list that ignored $expand
    const links: EventLinkRow[] = [{ kind: "DEADLINE", sourceId: "d1", eventId: "a", contentHash: "h" }];
    await expect(run([entry("d1")], links)).rejects.toMatchObject({ status: 502, code: "TagNotReturned" });
    expect(writes(fake)).toEqual([]);
    expect(links).toHaveLength(1);
  });

  it("stops the run on a 429 that survives its retries, keeps the counts so far, and leaves the rest for the next run", async () => {
    const held: Held[] = [];
    const fake = installFakeGraph();
    scriptCalendar(fake, held);
    fake.on("POST", EVENTS, [{ status: 201, json: { id: "ok-1" } }, throttledReply(0)]);
    const links: EventLinkRow[] = [];
    const counts: CalendarCounts = { created: 0, updated: 0, deleted: 0, failed: 0 };
    const target = { token: "tok", mailbox: MAILBOX, calendarId: CAL, workspaceId: WS };
    await expect(reconcileFirmCalendar(target, [entry("d1"), entry("d2"), entry("d3")].map(toDesiredEvent), [], memoryStore(links), counts)).rejects.toMatchObject({ status: 429 });
    expect(counts).toEqual({ created: 1, updated: 0, deleted: 0, failed: 0 });
    expect(fake.calls("POST", EVENTS)).toHaveLength(4); // the first, then the second tried three times; the third never started
    expect(links.map((l) => l.sourceId)).toEqual(["d1"]);
  });

  it("logs the status of a failed call and the class of a failed save, with no body or token", async () => {
    const lines: string[] = [];
    const write = vi.spyOn(process.stdout, "write").mockImplementation((chunk) => (lines.push(String(chunk)), true));
    try {
      const fake = installFakeGraph();
      scriptCalendar(fake, []);
      fake.on("POST", EVENTS, [graphErrorReply(400, "ErrorInvalidRequest"), { status: 201, json: { id: "ok-2" } }]);
      const links: EventLinkRow[] = [];
      const failingStore: LinkStore = { save: async () => Promise.reject(new TypeError("connection secret-text")), drop: async () => undefined };
      const counts: CalendarCounts = { created: 0, updated: 0, deleted: 0, failed: 0 };
      await reconcileFirmCalendar({ token: "tok", mailbox: MAILBOX, calendarId: CAL, workspaceId: WS }, [entry("d1"), entry("d2")].map(toDesiredEvent), links, failingStore, counts);
      expect(counts.failed).toBe(2);
      const logged = lines.join("");
      expect(logged).toContain('"status":400');
      expect(logged).toContain('"errorClass":"TypeError"');
      expect(logged).not.toContain("secret-text");
      expect(logged).not.toContain("tok");
    } finally {
      write.mockRestore();
    }
  });

  it("treats a 404 on delete as done", async () => {
    const fake = installFakeGraph();
    scriptCalendar(fake, [{ id: "ev-old", tag: "ws-1:DEADLINE:old" }]); // listed with our tag, so it is deleted
    fake.on("DELETE", ONE, graphErrorReply(404, "ErrorItemNotFound"));
    const links: EventLinkRow[] = [{ kind: "DEADLINE", sourceId: "old", eventId: "ev-old", contentHash: "h" }];
    const counts = await run([], links);
    expect(counts).toMatchObject({ deleted: 1, failed: 0 });
    expect(links).toEqual([]);
  });

  it("takes over its own tagged events when the link rows were lost, and makes no second copy", async () => {
    const held: Held[] = [];
    const fake = installFakeGraph();
    scriptCalendar(fake, held);
    const links: EventLinkRow[] = [];
    await run([entry("d1"), entry("t1", { kind: "TASK" })], links);
    links.length = 0; // a restore emptied CalendarEventLink
    const counts = await run([entry("d1"), entry("t1", { kind: "TASK" })], links);
    expect(counts).toEqual({ created: 0, updated: 2, deleted: 0, failed: 0 });
    expect(held).toHaveLength(2);
    expect(links).toHaveLength(2);
    expect(fake.calls("POST", EVENTS)).toHaveLength(2); // only the first run's
    // The next run is quiet again.
    const before = fake.requests.length;
    expect(await run([entry("d1"), entry("t1", { kind: "TASK" })], links)).toEqual({ created: 0, updated: 0, deleted: 0, failed: 0 });
    expect(fake.requests.slice(before).every((r) => r.method === "GET")).toBe(true);
  });

  it("never changes or removes an event it did not create", async () => {
    const held: Held[] = [
      { id: "mine-gone", tag: "ws-1:DEADLINE:gone" },
      { id: "theirs-1", subject: "Staff lunch", tag: null },
      { id: "theirs-2", subject: "Look-alike", tag: "something else" },
    ];
    const fake = installFakeGraph();
    scriptCalendar(fake, held);
    // The fake lists every event with a tag value, so the look-alike reaches the client and must be dropped there.
    fake.on("GET", EVENTS, { json: { value: [
      { id: "mine-gone", singleValueExtendedProperties: [{ id: SOURCE_PROPERTY_ID, value: "ws-1:DEADLINE:gone" }] },
      { id: "theirs-1" },
      { id: "theirs-2", singleValueExtendedProperties: [{ id: SOURCE_PROPERTY_ID, value: "something else" }] },
      { id: "theirs-4", singleValueExtendedProperties: [{ id: SOURCE_PROPERTY_ID, value: "ws-2:DEADLINE:d9" }] },
      { id: "theirs-3", singleValueExtendedProperties: [{ id: "String {00000000-0000-0000-0000-000000000000} Name Other", value: "ws-1:DEADLINE:d1" }] },
    ] } });
    await run([entry("d1")], []);
    const touched = writes(fake).map((r) => r.method + " " + r.path.split("/").pop());
    expect(touched).toEqual(["POST events", "DELETE mine-gone"]);
    expect(held.map((e) => e.id)).toEqual(["theirs-1", "theirs-2", expect.stringMatching(/^ev-new-/)]);
  });

  it("removes a duplicate of the same source and keeps the linked event", async () => {
    const held: Held[] = [{ id: "a", tag: "ws-1:DEADLINE:d1" }, { id: "b", tag: "ws-1:DEADLINE:d1" }];
    const fake = installFakeGraph();
    scriptCalendar(fake, held);
    const links: EventLinkRow[] = [{ kind: "DEADLINE", sourceId: "d1", eventId: "b", contentHash: toDesiredEvent(entry("d1")).hash }];
    const counts = await run([entry("d1")], links);
    expect(counts).toEqual({ created: 0, updated: 0, deleted: 1, failed: 0 });
    expect(held.map((e) => e.id)).toEqual(["b"]);
  });

  it("counts a failed call and goes on, but stops when the app is refused", async () => {
    const fake = installFakeGraph();
    scriptCalendar(fake, []);
    fake.on("POST", EVENTS, [graphErrorReply(400, "ErrorInvalidRequest"), { status: 201, json: { id: "ok-1" } }]);
    const links: EventLinkRow[] = [];
    expect(await run([entry("d1"), entry("d2")], links)).toEqual({ created: 1, updated: 0, deleted: 0, failed: 1 });
    fake.on("POST", EVENTS, graphErrorReply(403, "ErrorAccessDenied"));
    await expect(run([entry("d3")], links)).rejects.toMatchObject({ status: 403 });
  });

  it("sends the bearer token only to Graph", async () => {
    const fake = installFakeGraph();
    scriptCalendar(fake, []);
    await run([entry("d1")], []);
    for (const request of fake.requests) {
      expect(request.headers.authorization).toBe("Bearer tok");
      expect(new URL(request.url).host).toBe("graph.microsoft.com");
    }
  });
});
