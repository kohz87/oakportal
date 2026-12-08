import { graphRequest } from "@/lib/graph/graph-request";
import type { RetryTiming } from "@/lib/graph/fetch-with-retry";
import { microsoft365RefusalText } from "./microsoft-365-refusal-text";
import type { Microsoft365TestPart } from "./microsoft-365-test-part";

// Lists the shared mailbox's calendars (one is enough). Calendars.ReadWrite covers it.
// https://learn.microsoft.com/en-us/graph/api/user-list-calendars
export async function testMicrosoft365Calendar(token: string, mailbox: string, timing: RetryTiming): Promise<Microsoft365TestPart> {
  try {
    await graphRequest(token, "/users/" + encodeURIComponent(mailbox) + "/calendars?$top=1&$select=id", timing);
    return { name: "Calendar", ok: true, text: "ok" };
  } catch (err) {
    const text = microsoft365RefusalText(err, {
      403: "the app has no access to this mailbox's calendar",
      404: "the mailbox was not found. Check the address.",
    });
    return { name: "Calendar", ok: false, text };
  }
}
