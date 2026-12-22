import { ConflictError } from "@/lib/errors";

// A draft with live text is never made again from its template: that would throw away what was written in it.
export function assertNotLiveText(doc: { liveState: unknown }): void {
  if (doc.liveState !== null) throw new ConflictError("This draft already has its text, so it is not made again. Make a new document instead.");
}
