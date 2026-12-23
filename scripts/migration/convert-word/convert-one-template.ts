import { comparePrint } from "./compare-print";
import type { Ctx } from "../../../src/lib/ctx/types";
import { convertWordTemplate } from "../../../src/server/templates/convert-word/convert-word-template";
import type { ConvertEntry } from "./convert-report-types";
import { readWordTemplateStage } from "./read-word-template-stage";

// A version somebody worked on, turned on or said no to is never passed over for a new one.
const SOMEBODY_DECIDED = ["CHANGED_SINCE_CONVERTED", "WENT_BACK_TO_WORD", "VERSION_ALREADY_ON", "VERSION_IN_BIN"];

// Makes the Oakportal version of one Word template that has none of its current file. With again, also of one whose version another converter
// made, or whose print another version of the comparison compared, and nobody has touched; that one stays beside it, turned off.
export async function convertOneTemplate(ctx: Ctx, wordTemplateId: string, again: boolean, prints = false): Promise<ConvertEntry> {
  const { entry } = await readWordTemplateStage(ctx, wordTemplateId);
  // One whose print was not compared, or not by this comparison, can only be made again: what a version says of itself is written once.
  const outdated = entry.codes.includes("MADE_BY_OLDER_CONVERTER") || (prints && ["PRINT_NOT_COMPARED", "COMPARED_BY_OTHER_VERSION"].some((code) => entry.codes.includes(code)));
  const old = again && entry.outcome === "HELD" && outdated && !entry.codes.some((code) => SOMEBODY_DECIDED.includes(code));
  if (entry.outcome !== "TO_CONVERT" && !old) return entry;
  const { id } = await convertWordTemplate(ctx, wordTemplateId, prints ? comparePrint : undefined);
  return { ...(await readWordTemplateStage(ctx, wordTemplateId)).entry, madeTemplateId: id, outcome: "CONVERTED" };
}
