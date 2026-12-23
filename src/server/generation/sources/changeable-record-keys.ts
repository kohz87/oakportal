import type { CompanyAnswers } from "@/lib/templates/company-answers/company-answer-types";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { recordFieldType } from "@/lib/templates/record-fields/record-field-type";
import type { BatchTemplate } from "../sections/load-batch-templates";
import { readWordRecordFields } from "./read-word-record-fields";

// The record fields each template prints somewhere that may be changed for a batch, by template id. Empty, with no file read, when nobody
// changed one.
export async function changeableRecordKeys(templates: readonly Pick<BatchTemplate, "id" | "contentJson" | "uses">[], answers: CompanyAnswers): Promise<Map<string, ReadonlySet<string>>> {
  if (!Object.values(answers).some((own) => Object.keys(own).some(isCompanyDerivedKey))) return new Map();
  const found = await Promise.all(
    templates.map(async ({ id, contentJson, uses }) => {
      const printed = isOakDocTemplate(contentJson) ? (await readWordRecordFields(contentJson)).map(({ tag }) => tag) : uses.filter((use) => use.always || use.sections.length > 0).map((use) => use.key);
      return [id, new Set(printed.filter((key) => recordFieldType(key) !== null))] as const;
    }),
  );
  return new Map(found);
}
