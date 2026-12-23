import type { DocumentTemplate } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";
import { getScopedDb } from "../../../src/lib/db/scoped";
import { getConversion } from "../../../src/server/templates/convert-word/get-conversion";
import { readSwitchRecord } from "../../../src/server/templates/switch/read-switch-record";
import { conversionProblems } from "./conversion-problems";

// Why the Word template a version stands in for has to be kept, as codes: all that would have held the switch, but for what a person approved then (--switch --approve, kept with the switch) of this very version of the Word template. So one that was switched on
// screen without a print comparison keeps its Word template too.
// An edit made before the version took the place counts, for nobody compared that text. One made after it does not: the person who uses the template wants it so.
export async function replacedProblems(ctx: Ctx, word: DocumentTemplate, standInId: string): Promise<string[]> {
  const { codes } = conversionProblems(await getConversion(ctx, standInId), word);
  // Being made and each switch give a version one number, an edit any other.
  const switches = await getScopedDb(ctx).documentTemplateVersion.findMany({ where: { templateId: standInId, reason: "switched_on" }, orderBy: { version: "desc" }, select: { version: true } });
  if ((switches[0]?.version ?? 0) > 1 + switches.length) codes.push("CHANGED_SINCE_CONVERTED");
  const record = await readSwitchRecord(ctx, standInId);
  const approved = record?.wordVersion === word.version ? (record.approved ?? []) : [];
  return codes.filter((code) => !approved.includes(code));
}
