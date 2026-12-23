import type { DocumentTemplateVersion } from "@/generated/prisma/client";
import { isDeepStrictEqual } from "node:util";
import type { DetailChange } from "@/lib/diff/detail-change";
import { codeLabel } from "@/lib/labels/code-label";
import { hidesEmptyDetails } from "@/lib/templates/empty-details/hides-empty-details";
import { pageLetterOf } from "@/lib/templates/letter/page-letter-of";
import { describeMargins } from "@/lib/templates/margins/describe-margins";
import { ownMarginsOf } from "@/lib/templates/margins/own-margins-of";
import { changeOf } from "./change-of";
import { letterChanges } from "./letter-changes";
import { questionChanges } from "./question-changes";
import { sectionChanges } from "./section-changes";
import { wordFileChanges } from "./word-file-changes";

// Everything but the wording that differs between two versions of a template: its details, sections, rules, questions and Word file.
export function templateChanges(before: DocumentTemplateVersion, after: DocumentTemplateVersion): DetailChange[] {
  const pageSize = (size: string) => (size === "LETTER" ? "Letter" : size);
  return [
    ...changeOf("Name", before.name, after.name),
    ...changeOf("Description", before.description, after.description),
    ...changeOf("Category", codeLabel(before.category), codeLabel(after.category)),
    ...changeOf("Kind of template", codeLabel(before.compositionType), codeLabel(after.compositionType)),
    ...changeOf("Page size", pageSize(before.pageSize), pageSize(after.pageSize)),
    ...changeOf("Page margins", describeMargins(ownMarginsOf(before.contentJson)), describeMargins(ownMarginsOf(after.contentJson))),
    ...changeOf("Details a person does not have", ...([before, after].map((one) => (hidesEmptyDetails(one.contentJson) ? "Print nothing" : "Are marked")) as [string, string])),
    ...letterChanges(pageLetterOf(before.contentJson), pageLetterOf(after.contentJson)),
    ...changeOf("SharePoint folder", before.sharePointRelativeFolderPath, after.sharePointRelativeFolderPath),
    ...(isDeepStrictEqual(before.resolutionPreset, after.resolutionPreset) ? [] : [{ label: "Resolutions filled in beforehand", before: before.resolutionPreset ? "Set" : null, after: after.resolutionPreset ? (before.resolutionPreset ? "Changed" : "Set") : null }]),
    ...wordFileChanges(before.contentJson, after.contentJson),
    ...sectionChanges(before.contentJson, after.contentJson),
    ...questionChanges(before.placeholders, after.placeholders),
  ];
}
