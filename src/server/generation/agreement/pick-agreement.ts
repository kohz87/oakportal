import { endSentence } from "@/lib/labels/end-sentence";
import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import { needsAgreement } from "@/lib/templates/agreement/needs-agreement";
import { listCompanyAgreements } from "@/server/agreements/list-company-agreements";
import type { BatchTemplate } from "../sections/load-batch-templates";

export type AgreementOption = { id: string; title: string; agreementDate: string; status: "DRAFT" | "EFFECTIVE" };

// chosen: the agreement the document is made for; null while there is none, and problem says so. readable: this person may see the company's agreements.
export type AgreementPick = { chosen: string | null; options: AgreementOption[]; readable: boolean; problem: string | null };

// Which of the company's agreements a document is for: the one somebody chose, else the only one there is. Null for a template that prints nothing of an agreement. A choice that
// is not one of the company's agreements, or was cancelled, counts as none.
export async function pickAgreement(ctx: Ctx, input: { template: Pick<BatchTemplate, "name" | "contentJson">; companyId: string; companyName: string; wanted?: string }): Promise<AgreementPick | null> {
  const { template, companyId, companyName, wanted } = input;
  if (!needsAgreement(template.contentJson)) return null;
  if (!(await hasPermission(ctx, "billing", "read"))) return { chosen: null, options: [], readable: false, problem: endSentence("The " + template.name + " needs a service agreement of " + companyName) + " You need access to Money to choose one." };
  const options = (await listCompanyAgreements(ctx, companyId)).flatMap(({ id, title, agreementDate, status }) => (status === "CANCELLED" ? [] : [{ id, title, agreementDate, status }]));
  const chosen = wanted === undefined ? (options.length === 1 ? options[0]!.id : null) : (options.find(({ id }) => id === wanted)?.id ?? null);
  const problem = chosen !== null ? null : options.length === 0 ? companyName + " has no service agreement yet. The " + template.name + " needs one." : "Choose which agreement of " + companyName + " the " + template.name + " is for.";
  return { chosen, options, readable: true, problem };
}
