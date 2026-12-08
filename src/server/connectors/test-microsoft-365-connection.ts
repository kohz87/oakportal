import { CONNECTION_TEST_PART_TIMEOUT_MS, CONNECTION_TEST_TOKEN_TIMEOUT_MS } from "@/lib/graph/graph-constants";
import type { GraphTiming } from "@/lib/graph/graph-timing";
import type { ConnectorTestOutcome } from "./connector-test-outcome";
import type { Microsoft365Values } from "./microsoft-365-values-schema";
import type { Microsoft365TestPart } from "./microsoft-365-test-part";
import { testMicrosoft365Calendar } from "./test-microsoft-365-calendar";
import { testMicrosoft365Mailbox } from "./test-microsoft-365-mailbox";
import { testMicrosoft365SharePoint } from "./test-microsoft-365-sharepoint";
import { testMicrosoft365Token } from "./test-microsoft-365-token";

// Tests the token, then each part that is set up: the SharePoint site (when a site ID is given), the inbox (when reading mail is on) and
// the calendar (when it is on). Sending mail and signing in cannot be tried without sending or signing in, so with only "Send email" on
// the message says so. The message names every part ("Token: ok. Mailbox: refused (403): ..."); one refused part makes the test fail.
// A person waits for this: no call is tried again, and the whole test takes about 30 s at most.
export async function testMicrosoft365Connection(values: Microsoft365Values, timing: GraphTiming = {}): Promise<ConnectorTestOutcome> {
  const partTiming = { ...timing, retryStatuses: [], timeoutMs: timing.timeoutMs ?? CONNECTION_TEST_PART_TIMEOUT_MS };
  const { part: tokenPart, token } = await testMicrosoft365Token(values, timing.timeoutMs ?? CONNECTION_TEST_TOKEN_TIMEOUT_MS);
  const parts: Microsoft365TestPart[] = [tokenPart];
  if (token !== null) {
    if (values.siteId !== "") parts.push(await testMicrosoft365SharePoint(token, values.siteId, values.driveId, partTiming));
    if (values.syncMail && values.mailbox !== "") parts.push(await testMicrosoft365Mailbox(token, values.mailbox, partTiming));
    if (values.calendarEnabled && values.mailbox !== "") parts.push(await testMicrosoft365Calendar(token, values.mailbox, partTiming));
    if (values.sendMail && values.mailbox !== "") parts.push({ name: "Send email", ok: true, text: "not tested here (use Send a test email)" });
  }
  const note = token !== null && parts.length === 1 ? " No site is set and no mailbox feature is on, so only the sign-in was tested." : "";
  return { ok: parts.every((part) => part.ok), message: parts.map((part) => part.name + ": " + part.text.replace(/\.$/, "")).join(". ") + "." + note };
}
