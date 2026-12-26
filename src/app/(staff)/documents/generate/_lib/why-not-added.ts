import type { OpenedSetup } from "@/server/generation/setup/open-setup-documents";
import type { DocumentAt } from "./document-at";
import type { OpenedCompany } from "./setup-types";

// Why a document that was read again does not have the sections somebody just added to it (ids), in words: what stands in the way of one of them, else what the document needs now that it did not before (an
// agreement to print). Null when it has them all.
export function whyNotAdded(opened: Pick<OpenedSetup, "documents" | "problems">, was: Pick<OpenedCompany, "problems"> | undefined, { at, ids }: { at: DocumentAt; ids: readonly string[] }): string | null {
  const order = opened.documents.find(({ templateId }) => templateId === at.templateId)?.live.state.sectionOrder ?? [];
  if (ids.every((id) => order.includes(id))) return null;
  const mine = opened.problems.filter(({ templateId, gone }) => templateId === at.templateId && !gone);
  const own = mine.find(({ sectionId }) => sectionId !== undefined && ids.includes(sectionId));
  const since = mine.find(({ message }) => !was?.problems.some((one) => one.message === message));
  return (own ?? since)?.message ?? "This could not be added. Try again.";
}
