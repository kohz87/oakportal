import type { ServiceDeadlineSetupPreview } from "@/server/client-services/preview-service-deadline-setup";
import { countPhrase } from "./count-phrase";

// What setting up a service's deadlines will do, one plain line each (only what is not zero). Nothing to do says so, and the reasons (the preview notes) follow it.
export function setupPreviewLines(preview: ServiceDeadlineSetupPreview): string[] {
  if (!preview.canRun) return preview.notes.length > 0 ? ["Nothing to set up right now."] : ["Nothing to set up right now.", "This service's deadlines are already in place."];
  const lines: string[] = [];
  if (preview.rulesToAttach > 0) lines.push("Add " + countPhrase(preview.rulesToAttach, "deadline rule") + " from this kind of service.");
  if (preview.toAdd > 0) lines.push("Add " + countPhrase(preview.toAdd, "new deadline") + ".");
  if (preview.toLink > 0) lines.push("Link " + countPhrase(preview.toLink, "existing deadline") + " of this client to this service.");
  if (preview.toRedate > 0) lines.push("Move " + countPhrase(preview.toRedate, "open deadline") + " to a new date.");
  if (preview.toCancel > 0) lines.push("Cancel " + countPhrase(preview.toCancel, "open deadline") + " that " + (preview.toCancel === 1 ? "is" : "are") + " no longer planned.");
  if (preview.kept > 0) lines.push(countPhrase(preview.kept, "open deadline") + " no longer planned will stay open for you to review.");
  return lines;
}
