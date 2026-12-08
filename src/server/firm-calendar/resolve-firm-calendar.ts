import { graphCollect } from "@/lib/graph/graph-collect";
import { graphJson } from "@/lib/graph/graph-json";
import { GraphError } from "@/lib/graph/graph-error";

export interface ResolvedCalendar {
  calendarId: string;
  created: boolean;
  /** The remembered calendar is still in the mailbox (under any name). */
  rememberedExists: boolean;
}

// The calendar called `name` in the shared mailbox. It is always looked up by name first (a restore can lose the stored id while Outlook keeps the
// calendar), and created only when no calendar has that name. With several of that name the one we remembered wins, else the first.
// https://learn.microsoft.com/en-us/graph/api/user-list-calendars  https://learn.microsoft.com/en-us/graph/api/user-post-calendars
// The page does not document $filter on calendars, so the names are matched here.
export async function resolveFirmCalendar(token: string, mailbox: string, name: string, rememberedId: string | null): Promise<ResolvedCalendar> {
  const base = "/users/" + encodeURIComponent(mailbox) + "/calendars";
  const { items } = await graphCollect<{ id?: string; name?: string }>(token, base + "?$select=id,name&$top=100");
  const named = items.filter((item) => typeof item.id === "string" && typeof item.name === "string" && item.name.trim().toLowerCase() === name.trim().toLowerCase());
  const found = named.find((item) => item.id === rememberedId) ?? named[0];
  const rememberedExists = rememberedId !== null && items.some((item) => item.id === rememberedId);
  if (found?.id) return { calendarId: found.id, created: false, rememberedExists };
  const made = await graphJson<{ id?: string }>(token, base, { method: "POST", body: { name } });
  if (typeof made?.id !== "string") throw new GraphError(502, "Microsoft Graph did not return the new calendar.");
  return { calendarId: made.id, created: true, rememberedExists };
}
