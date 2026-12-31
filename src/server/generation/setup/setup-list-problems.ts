import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { OakDocPersonAnswers } from "@/lib/templates/oak-doc/person-field-types";
import type { Party } from "@/lib/templates/party/party-types";
import { pickRecordKey } from "@/lib/templates/party/pick-record-key";
import { listsOfTemplate } from "@/lib/templates/party/lists-of-template";
import { offeredTo } from "@/lib/templates/party/offered-to";
import { listsInUse } from "../person-answers/lists-in-use";
import { personAnswerProblems } from "../person-answers/person-answer-problems";
import { pickProblems } from "../person-answers/pick-problems";
import type { PreparedDocument } from "./prepare-batch";
import type { FilledSetup } from "./fill-setup-defaults";
import type { SetupProblem } from "./tell-problem";

// What is still wrong with the lists of people each document really prints: a list nobody was chosen for, and an answer about a listed person that is missing or no
// number. In plain words, with the company and for that document alone, because each has people of its own.
export async function setupListProblems(
  ctx: Ctx,
  input: { filled: FilledSetup; documents: readonly PreparedDocument[]; answersOf: (document: PreparedDocument) => OakDocPersonAnswers },
): Promise<(SetupProblem & { companyId: string })[]> {
  const { filled, documents, answersOf } = input;
  const plan = documents.flatMap((document) => {
    const { company, source, decisions } = document;
    const mine = listsOfTemplate(filled.lists, source.id).map((list) => ({ ...list, companies: list.companies.filter(({ companyId }) => companyId === company.id) }));
    const lists = listsInUse(mine, [{ companyId: company.id, template: source, decisions }]);
    return lists.length > 0 ? [{ document, lists }] : [];
  });
  if (plan.length === 0) return [];
  // Somebody added by hand stands in no list of the company, or in one for another post.
  const picked = plan.flatMap(({ document }) => Object.values(document.picks ?? {}).flat()).map(pickRecordKey);
  const [contacts, parties] = [
    await getScopedDb(ctx).contact.findMany({ where: { id: { in: picked.flatMap((key) => (key.startsWith("contact:") ? [key.slice("contact:".length)] : [])) }, deletedAt: null }, select: { id: true, fullName: true, contactType: true } }),
    filled.lists.flatMap((list) => list.companies.flatMap(offeredTo)),
  ];
  return plan.flatMap(({ document, lists }) => {
    const { id: companyId } = document.company;
    const chosen = (_company: string, tag: string): Party[] =>
      (document.picks?.[tag] ?? []).map(pickRecordKey).map((key): Party => {
        const company = lists.find((one) => one.section === tag)?.companies[0];
        const contact = contacts.find((one) => "contact:" + one.id === key);
        return (company && offeredTo(company).find((party) => party.key === key)) ?? parties.find((party) => party.key === key) ?? { key, name: contact?.fullName ?? "Somebody", roles: [], sources: ["contacts"], corporate: contact?.contactType === "CORPORATE" };
      });
    const about = { companyId, templateId: document.source.id };
    return [
      ...pickProblems(lists, { [companyId]: document.picks ?? {} }).map(({ tag, message }) => ({ ...about, key: tag, message })),
      ...personAnswerProblems(lists, { [companyId]: answersOf(document) }, document.master, chosen).map(({ key, section, personKey, message }) => ({ ...about, key: [section, personKey ?? "", key].join("\n"), message })),
    ];
  });
}
