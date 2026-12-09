import { CONNECTION_TEST_PART_TIMEOUT_MS, CONNECTION_TEST_SEND_TIMEOUT_MS, CONNECTION_TEST_TOKEN_TIMEOUT_MS } from "@/lib/graph/graph-constants";
import type { GraphTiming } from "@/lib/graph/graph-timing";
import type { ConnectorTestOutcome } from "./connector-test-outcome";
import type { Microsoft365Values } from "./microsoft-365-values-schema";
import type { Microsoft365TestPart } from "./microsoft-365-test-part";
import { testMicrosoft365Calendar } from "./test-microsoft-365-calendar";
import { testMicrosoft365Mailbox } from "./test-microsoft-365-mailbox";
import { testMicrosoft365Send } from "./test-microsoft-365-send";
import { testMicrosoft365SharePoint } from "./test-microsoft-365-sharepoint";
import { testMicrosoft365Token } from "./test-microsoft-365-token";

// Tests the token, then each part that is set up: the SharePoint site (when a site ID is given), the inbox (when reading mail is on) and
// the calendar (when it is on). Sending mail cannot be tried without sending, so "Send email" is tried only when a recipient is given (the
// signed-in person's "send a test email to me") and real mail would really go through this connector (realMailUsesThis); signing in cannot be tried here. The message names every part ("Token: ok. Mailbox: refused (403): ..."); one refused part makes the test fail.
// A person waits for this: no call is tried again, and the whole test takes about 45 s at most (the test email has its own 15 s).
export async function testMicrosoft365Connection(values: Microsoft365Values, timing: GraphTiming = {}, recipient?: string, realMailUsesThis = true): Promise<ConnectorTestOutcome> {
  const partTiming = { ...timing, retryStatuses: [], timeoutMs: timing.timeoutMs ?? CONNECTION_TEST_PART_TIMEOUT_MS };
  const { part: tokenPart, token } = await testMicrosoft365Token(values, timing.timeoutMs ?? CONNECTION_TEST_TOKEN_TIMEOUT_MS);
  const parts: Microsoft365TestPart[] = [tokenPart];
  if (token !== null) {
    if (values.siteId !== "") parts.push(await testMicrosoft365SharePoint(token, values.siteId, values.driveId, partTiming));
    if (values.syncMail && values.mailbox !== "") parts.push(await testMicrosoft365Mailbox(token, values.mailbox, partTiming));
    if (values.calendarEnabled && values.mailbox !== "") parts.push(await testMicrosoft365Calendar(token, values.mailbox, partTiming));
    if (values.sendMail && values.mailbox !== "") {
      parts.push(recipient ? await testMicrosoft365Send(values, recipient, realMailUsesThis, { ...partTiming, timeoutMs: timing.timeoutMs ?? CONNECTION_TEST_SEND_TIMEOUT_MS }) : { name: "Send email", ok: true, text: "not tested here (use Send a test email)" });
    }
  }
  const note = token !== null && parts.length === 1 ? " No site is set and no mailbox feature is on, so only the sign-in was tested." : "";
  return { ok: parts.every((part) => part.ok), message: parts.map((part) => part.name + ": " + part.text.replace(/\.$/, "")).join(". ") + "." + note };
}
