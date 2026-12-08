import { graphJson } from "@/lib/graph/graph-json";
import { graphRequest } from "@/lib/graph/graph-request";
import { GraphError } from "@/lib/graph/graph-error";
import { logger } from "@/lib/log/logger";
import { SOURCE_PROPERTY_ID } from "./calendar-constants";
import type { CalendarCounts, CalendarPlan, CalendarTarget, DesiredEvent, LinkStore } from "./calendar-types";
import { calendarEventsPath } from "./calendar-events-path";
import { eventTag } from "./event-tag";

// Statuses that stop the run: refused (401, 403) or throttled / unavailable after the client's own retries (429, 503). A throttled run stops
// rather than waiting call after call under the workspace lock; the next run carries on from the link rows.
const STOPPING = [401, 403, 429, 503];

// Carries out a plan against Graph, writing each link row as soon as its call has succeeded (so a stop half-way loses nothing). The counts are
// kept in the object the caller passes in, so a run that stops half-way still reports what it did.
// A PATCH for an event that is gone (404) makes a new one; a DELETE for one that is gone (404) is fine. A stopping status ends the run; any
// other failure is counted and logged (call name and status, or the error class of a failed save; never a body or a token) and the run goes on.
// https://learn.microsoft.com/en-us/graph/api/user-post-events  https://learn.microsoft.com/en-us/graph/api/event-update  https://learn.microsoft.com/en-us/graph/api/event-delete
export async function applyCalendarChanges(target: CalendarTarget, plan: CalendarPlan, store: LinkStore, counts: CalendarCounts): Promise<void> {
  const { token, workspaceId } = target;
  const base = calendarEventsPath(target.mailbox, target.calendarId);

  async function create(event: DesiredEvent): Promise<void> {
    const body = { ...event.payload, singleValueExtendedProperties: [{ id: SOURCE_PROPERTY_ID, value: eventTag(workspaceId, event.key) }] };
    const made = await graphJson<{ id?: string }>(token, base, { method: "POST", body });
    if (typeof made?.id !== "string") throw new GraphError(502, "Microsoft Graph did not return the new event.");
    await store.save(event.kind, event.sourceId, made.id, event.hash);
    counts.created++;
  }

  async function attempt(call: string, work: () => Promise<void>): Promise<void> {
    try {
      await work();
    } catch (err) {
      if (err instanceof GraphError && STOPPING.includes(err.status)) throw err;
      counts.failed++;
      if (err instanceof GraphError) logger.warn("firm calendar call failed", { call, status: err.status, code: err.code });
      else logger.warn("firm calendar step failed", { call, errorClass: err instanceof Error ? err.name : typeof err });
    }
  }

  for (const event of plan.creates) await attempt("create", () => create(event));
  for (const { desired, eventId } of plan.updates) {
    await attempt("update", async () => {
      const res = await graphRequest(token, base + "/" + encodeURIComponent(eventId), { method: "PATCH", body: desired.payload, allowStatus: [404] });
      if (res.status === 404) return create(desired);
      await store.save(desired.kind, desired.sourceId, eventId, desired.hash);
      counts.updated++;
    });
  }
  for (const { eventId } of plan.deletes) {
    await attempt("delete", async () => {
      await graphRequest(token, base + "/" + encodeURIComponent(eventId), { method: "DELETE", allowStatus: [404] });
      counts.deleted++;
    });
  }
  // The link row goes either way: an event whose delete failed still carries our tag, so the next run finds it and tries again.
  for (const link of plan.dropLinks) await store.drop(link.kind, link.sourceId);
}
