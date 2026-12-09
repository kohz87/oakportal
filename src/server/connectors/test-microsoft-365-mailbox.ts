import { graphRequest } from "@/lib/graph/graph-request";
import type { RetryTiming } from "@/lib/graph/fetch-with-retry";
import { microsoft365RefusalText } from "./microsoft-365-refusal-text";
import type { Microsoft365TestPart } from "./microsoft-365-test-part";

// Reads one message id from the shared mailbox's inbox. Mail.ReadBasic.All is enough for it.
// https://learn.microsoft.com/en-us/graph/api/message-delta (least privilege for application access)
export async function testMicrosoft365Mailbox(token: string, mailbox: string, timing: RetryTiming): Promise<Microsoft365TestPart> {
  try {
    await graphRequest(token, "/users/" + encodeURIComponent(mailbox) + "/mailFolders/inbox/messages?$top=1&$select=id", timing);
    return { name: "Mailbox", ok: true, text: "ok" };
  } catch (err) {
    const text = microsoft365RefusalText(err, {
      403: "the app has no access to this mailbox",
      404: "the mailbox was not found. Check the address.",
    });
    return { name: "Mailbox", ok: false, text };
  }
}
