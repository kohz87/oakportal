import type { Ctx } from "@/lib/ctx/types";
import { buildOakDocItems } from "@/lib/templates/oak-doc/build-oak-doc-items";
import { buildOakDocListItems } from "@/lib/templates/oak-doc/build-oak-doc-list-items";
import type { OakDocItem } from "@/lib/templates/oak-doc/oak-doc-types";
import { loadOakDocPeople } from "@/server/generation/load-oak-doc-people";
import { loadCompanySnapshot } from "@/server/templates/load-company-snapshot";

// The people each of the given sections lists for one company, built the way the document builds them, so what is asked is what prints.
// documentId is the generated document (an engagement letter's signers come from its agreement); without one those sections are empty.
export async function loadCompanyPersonItems(
  ctx: Ctx,
  input: { companyId: string; documentId: string; sections: readonly string[] },
): Promise<{ items: Record<string, OakDocItem[]>; companyName: string }> {
  const [snapshot, people] = await Promise.all([
    loadCompanySnapshot(ctx, input.companyId),
    loadOakDocPeople(ctx, { companyId: input.companyId, documentId: input.documentId }),
  ]);
  return { items: { ...buildOakDocItems(snapshot.company), ...buildOakDocListItems(input.sections, people) }, companyName: snapshot.company.name };
}
