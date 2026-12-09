import { graphRequest } from "@/lib/graph/graph-request";
import type { RetryTiming } from "@/lib/graph/fetch-with-retry";
import { microsoft365RefusalText } from "./microsoft-365-refusal-text";
import type { Microsoft365TestPart } from "./microsoft-365-test-part";

// Reads the site's library (or the chosen library) once.
export async function testMicrosoft365SharePoint(token: string, siteId: string, driveId: string, timing: RetryTiming): Promise<Microsoft365TestPart> {
  // With a library ID the library is read through its site, so one call proves both the site ID and the library ID.
  const site = "/sites/" + encodeURIComponent(siteId);
  const path = driveId ? site + "/drives/" + encodeURIComponent(driveId) + "/root" : site + "/drive";
  try {
    await graphRequest(token, path, timing);
    return { name: "SharePoint", ok: true, text: "ok" };
  } catch (err) {
    const text = microsoft365RefusalText(err, {
      403: "the app has no access to this site. Grant it Sites.Selected on the site.",
      404: "the site or library was not found. Check the site ID and library ID.",
    });
    return { name: "SharePoint", ok: false, text };
  }
}
