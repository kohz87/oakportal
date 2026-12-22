import type { DocumentTemplate } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { getConversion } from "../convert-word/get-conversion";
import { getTemplate } from "../get-template";
import { findStandIn } from "./find-stand-in";
import { readSwitchRecord } from "./read-switch-record";

// word and made are the Word template and the Oakportal version that change places.
export type TemplateSwitch = { kind: "on" | "off"; template: DocumentTemplate } | { kind: "use" | "back"; word: DocumentTemplate; made: DocumentTemplate };

// What turning this template on or off means now. A version made from a Word template takes that one's place while the Word template is
// not deleted, and either of the two pages offers to go back. Every other template is simply turned on or off.
export async function findTemplateSwitch(ctx: Ctx, templateId: string): Promise<TemplateSwitch> {
  const template = await getTemplate(ctx, templateId);
  if (isOakDocTemplate(template.contentJson)) {
    const standIn = template.isActive ? null : await findStandIn(ctx, template.id);
    if (standIn) return { kind: "back", word: template, made: await getTemplate(ctx, standIn.id) };
  } else {
    const conversion = await getConversion(ctx, template.id);
    const word = conversion && (await getScopedDb(ctx).documentTemplate.findFirst({ where: { id: conversion.sourceTemplateId, deletedAt: null } }));
    if (word && !template.isActive) return { kind: "use", word, made: template };
    if (word && !word.isActive && (await readSwitchRecord(ctx, template.id))) return { kind: "back", word, made: template };
  }
  return { kind: template.isActive ? "off" : "on", template };
}
