import type { Ctx } from "@/lib/ctx/types";
import { unseenRepairProblem } from "./live/unseen-repair-problem";
import { textStops } from "./text-stops";

// What keeps a made document from being finalised that no answer fills in and nobody can mean so, each in words and once. The one list: Finalise, an envelope, an automation's run, Score and the page of the draft
// all have it from here (load-open-points.ts); the page tells the repair of old dates by the text it shows.
export async function whatStopsFinalising(ctx: Ctx, doc: Parameters<typeof textStops>[1] & Parameters<typeof unseenRepairProblem>[1], known?: Parameters<typeof unseenRepairProblem>[2]): Promise<string[]> {
  const unseen = await unseenRepairProblem(ctx, doc, known);
  return [...(await textStops(ctx, doc)), ...(unseen ? [unseen] : [])];
}
