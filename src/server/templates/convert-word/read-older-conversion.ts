import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import type { ConversionDetails } from "@/lib/templates/oak-doc/to-tiptap/conversion-report-schema";
import { FIRST_EXACT_CONVERTER } from "@/lib/templates/oak-doc/to-tiptap/converter-version";
import { findOlderConversions } from "./find-older-conversions";

// How to come from an older conversion to one that prints right. newer: one was made already. word: from the Word template. bin: that one has to be restored first. gone: only by hand.
export type OlderConversionWay = { kind: "newer"; id: string; name: string; isActive: boolean } | { kind: "word"; id: string } | { kind: "bin"; mayRestore: boolean } | { kind: "gone" };
export type OlderConversion = { way: OlderConversionWay; edited: boolean };

// What the note on a template says that an older converter made; null for every other, for one that somebody has corrected and closed, and for people who may not convert.
export async function readOlderConversion(ctx: Ctx, templateId: string, conversion: Pick<ConversionDetails, "converter" | "sourceTemplateId">): Promise<OlderConversion | null> {
  if (conversion.converter >= FIRST_EXACT_CONVERTER || ctx.actor === "agent" || !(await hasPermission(ctx, "templates", "create"))) return null;
  const check = (await findOlderConversions(ctx, { id: templateId })).get(templateId);
  if (!check) return null;
  const db = getScopedDb(ctx);
  const made = await db.documentTemplateVersion.findMany({
    where: { reason: "converted", AND: [{ details: { path: ["sourceTemplateId"], equals: conversion.sourceTemplateId } }, { details: { path: ["converter"], gte: FIRST_EXACT_CONVERTER } }], template: { deletedAt: null } },
    select: { templateId: true },
  });
  const [newer] = await db.documentTemplate.findMany({ where: { id: { in: made.map((row) => row.templateId) } }, orderBy: [{ isActive: "desc" }, { createdAt: "desc" }], take: 1, select: { id: true, name: true, isActive: true } });
  const way = async (): Promise<OlderConversionWay> => {
    if (newer) return { kind: "newer", ...newer };
    const word = await db.documentTemplate.findFirst({ where: { id: conversion.sourceTemplateId }, select: { id: true, deletedAt: true } });
    if (!word) return { kind: "gone" };
    if (!word.deletedAt) return { kind: "word", id: word.id };
    const may = await Promise.all([hasPermission(ctx, "bin", "read"), hasPermission(ctx, "bin", "update"), hasPermission(ctx, "templates", "update")]);
    return { kind: "bin", mayRestore: may.every(Boolean) };
  };
  return { way: await way(), edited: check === "edited" };
}
