import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { Party } from "@/lib/templates/party/party-types";
import { offeredTo } from "@/lib/templates/party/offered-to";
import { listsInUse } from "../person-answers/lists-in-use";
import { personAnswerProblems } from "../person-answers/person-answer-problems";
import { pickProblems } from "../person-answers/pick-problems";
import type { PreparedDocument } from "./prepare-batch";
import type { FilledSetup } from "./fill-setup-defaults";
import type { SetupProblem } from "./tell-problem";

// What is still wrong with the lists of people the documents of a batch really print: a list nobody was chosen for, and an answer about a
// listed person that is missing or no number. In plain words, with the company.
export async function setupListProblems(ctx: Ctx, input: { filled: FilledSetup; documents: readonly PreparedDocument[]; master: Readonly<Record<string, string>> }): Promise<(SetupProblem & { companyId: string })[]> {
  const { filled, documents, master } = input;
  const lists = listsInUse(filled.lists, documents.map(({ company, source, decisions }) => ({ companyId: company.id, template: source, decisions })));
  if (lists.length === 0) return [];
  // Somebody found in the contacts stands in no list of the company.
  const ids = Object.values(filled.people).flatMap((own) => Object.values(own).flat()).flatMap((key) => (key.startsWith("contact:") ? [key.slice("contact:".length)] : []));
  const contacts = ids.length > 0 ? await getScopedDb(ctx).contact.findMany({ where: { id: { in: ids }, deletedAt: null }, select: { id: true, fullName: true, contactType: true } }) : [];
  const chosen = (companyId: string, tag: string): Party[] => {
    const company = lists.find((one) => one.section === tag)?.companies.find((one) => one.companyId === companyId);
    return (filled.people[companyId]?.[tag] ?? []).flatMap((key): Party[] => {
      const listed = company && offeredTo(company).find((party) => party.key === key);
      const contact = contacts.find((one) => "contact:" + one.id === key);
      return listed ? [listed] : contact ? [{ key, name: contact.fullName, roles: [], sources: ["contacts"], corporate: contact.contactType === "CORPORATE" }] : [];
    });
  };
  return [
    ...pickProblems(lists, filled.people).map(({ companyId, tag, message }) => ({ companyId, key: tag, message })),
    ...personAnswerProblems(lists, filled.personAnswers, master, chosen).map(({ companyId, key, section, personKey, message }) => ({ companyId, key: [section, personKey ?? "", key].join("\n"), message })),
  ];
}
