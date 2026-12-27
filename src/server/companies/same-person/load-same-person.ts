import { z } from "zod";
import { samePersonQuestions, type SamePersonQuestion } from "@/lib/contacts/same-person/same-person-questions";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { listPeopleJoined, type JoinedPerson } from "./list-people-joined";
import { loadPersonEntries } from "./load-person-entries";

export const samePersonCompanySchema = z.object({ companyId: z.string().min(1).max(100) });

// What a company's pages ask about its people, and who was said to be one person lately. mayJoin: this person may answer. mayMakeContact: also where nobody of the two is in the contacts yet.
export type SamePerson = { questions: SamePersonQuestion[]; joined: JoinedPerson[]; mayJoin: boolean; mayMakeContact: boolean; mayReadContacts: boolean };

// The questions "Same person?" of a company. Whoever may not read companies is asked nothing.
export async function loadSamePerson(ctx: Ctx, input: unknown): Promise<SamePerson> {
  const { companyId } = parseOrThrow(samePersonCompanySchema, input);
  const [mayRead, mayJoin, mayMakeContact, mayReadContacts] = [await hasPermission(ctx, "companies", "read"), await hasPermission(ctx, "companies", "update"), await hasPermission(ctx, "contacts", "create"), await hasPermission(ctx, "contacts", "read")];
  const rights = { mayJoin, mayMakeContact, mayReadContacts };
  const db = getScopedDb(ctx);
  const company = mayRead ? await db.company.findFirst({ where: { id: companyId, deletedAt: null }, select: { id: true } }) : null;
  if (!company) return { questions: [], joined: [], ...rights };
  return { questions: samePersonQuestions(await loadPersonEntries(db, companyId, mayReadContacts)), joined: mayJoin ? await listPeopleJoined(db, companyId, await hasPermission(ctx, "esigning", "read")) : [], ...rights };
}
