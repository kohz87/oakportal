import type { Ctx } from "@/lib/ctx/types";
import { agreementFieldValues } from "@/lib/templates/oak-doc/agreement-field-values";

// The fields nobody is asked for, as the Word letter fills them: who makes the document, unless something else was typed, and the dates and term
// of its agreement.
export function letterFieldValues(ctx: Pick<Ctx, "actorName">, master: Readonly<Record<string, string>>): Record<string, string> {
  const maker = ctx.actorName ?? "";
  const names = ["system.preparerName", "system.generatedBy"].filter((key) => maker !== "" && !master[key]?.trim());
  return { ...Object.fromEntries(names.map((key) => [key, maker])), ...agreementFieldValues(master) };
}
