import type { Ctx } from "../../../src/lib/ctx/types";
import { convertWordTemplate } from "../../../src/server/templates/convert-word/convert-word-template";
import type { ConvertEntry } from "./convert-report-types";
import { readWordTemplateStage } from "./read-word-template-stage";

// A version somebody worked on, turned on or said no to is never passed over for a new one.
const SOMEBODY_DECIDED = ["CHANGED_SINCE_CONVERTED", "WENT_BACK_TO_WORD", "VERSION_ALREADY_ON", "VERSION_IN_BIN"];

// Makes the Oakportal version of one Word template that has none of its current file. With again, also of one whose version an earlier converter
// made and nobody has touched; that one stays beside it, turned off.
export async function convertOneTemplate(ctx: Ctx, wordTemplateId: string, again: boolean): Promise<ConvertEntry> {
  const { entry } = await readWordTemplateStage(ctx, wordTemplateId);
  const old = again && entry.codes.includes("MADE_BY_OLDER_CONVERTER") && !entry.codes.some((code) => SOMEBODY_DECIDED.includes(code));
  if (entry.outcome !== "TO_CONVERT" && !old) return entry;
  const { id } = await convertWordTemplate(ctx, wordTemplateId);
  return { ...(await readWordTemplateStage(ctx, wordTemplateId)).entry, madeTemplateId: id, outcome: "CONVERTED" };
}
