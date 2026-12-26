import { draftWorkflowHref } from "@/lib/links/draft-workflow-href";

// Where a row of the list of documents leads: a generation that has made nothing yet to the step it was left at, a made draft to the last step, any other to its own page.
export function listedRowHref({ id, step, status }: { id: string; step?: number; status: string }): string {
  if (step !== undefined) return "/documents/generate?draft=" + id;
  return status === "DRAFT" ? draftWorkflowHref(id) : "/documents/generated/" + id;
}
