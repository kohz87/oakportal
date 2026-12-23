import type { DocumentAt } from "./document-at";
import { sameShown } from "./same-shown";
import type { OpenedCompany } from "./setup-types";

type Opened = Readonly<Record<string, OpenedCompany>>;

// The first document that shows something else than it did before; undefined when none does.
export function firstMoved(companyIds: readonly string[], before: Opened, now: Opened): DocumentAt | undefined {
  return companyIds
    .flatMap((companyId) => (now[companyId]?.documents ?? []).map((one) => ({ companyId, one })))
    .filter(({ companyId, one }) => {
      const was = before[companyId]?.documents.find(({ templateId }) => templateId === one.templateId);
      return !was || !sameShown(was.live, one.live);
    })
    .map(({ companyId, one }) => ({ companyId, templateId: one.templateId }))[0];
}
