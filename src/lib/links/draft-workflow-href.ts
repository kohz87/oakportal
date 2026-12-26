/** Step 3 of Generate documents for a made draft: it with the documents made with it, to edit, finalise and send for signing. */
export function draftWorkflowHref(documentId: string): string {
  return "/documents/generate?document=" + encodeURIComponent(documentId);
}
