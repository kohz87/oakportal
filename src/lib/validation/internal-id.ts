import { z } from "zod";

// The one sentence an internal ID gets when it is refused. It never names a length or a field, so no internal detail reaches the screen.
export const INTERNAL_ID_MESSAGE = "Something on this page is out of date. Refresh and try again.";

// An ID that a system outside Oakportal chose (a SharePoint library or item): trimmed, present and at most max characters. Client-safe.
export function internalId(max: number): z.ZodString {
  return z.string({ error: INTERNAL_ID_MESSAGE }).trim().min(1, INTERNAL_ID_MESSAGE).max(max, INTERNAL_ID_MESSAGE);
}
