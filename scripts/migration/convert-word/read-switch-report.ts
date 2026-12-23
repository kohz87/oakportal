import { z } from "zod";
import type { SwitchingLine } from "./convert-report-types";

const runSchema = z.looseObject({ line: z.literal("run"), workspaceId: z.string(), step: z.string() });
const switchingSchema = z.strictObject({ line: z.literal("switching"), wordTemplateId: z.string().min(1), madeTemplateId: z.string().min(1), madeVersion: z.int().min(1) });

// What a report of --switch was about to switch, the last one first, for an undo. Whether each did take place is looked up when it is undone. Refuses
// a file that is not such a report, or is of another workspace. A last line that was cut off is passed over: a switch starts only once its line is whole.
export function readSwitchReport(text: string, workspaceId: string): SwitchingLine[] {
  const rows = text.split("\n");
  const cut = rows.pop() ?? "";
  const lines = rows.map((row, index): unknown => {
    try {
      return JSON.parse(row);
    } catch {
      throw new Error("Line " + (index + 1) + " of the report can't be read. Nothing was changed.");
    }
  });
  const run = runSchema.safeParse(lines[0]).data;
  if (!run || run.step !== "switch") throw new Error("--undo takes the --out file of a --switch run." + (cut && rows.length === 0 ? " This one is not whole." : "") + " Nothing was changed.");
  if (run.workspaceId !== workspaceId) throw new Error("That report is of another workspace. Nothing was changed.");
  return lines
    .filter((line) => (line as { line?: unknown } | null)?.line === "switching")
    .map((line, index) => {
      const read = switchingSchema.safeParse(line);
      if (!read.success) throw new Error("Switch " + (index + 1) + " of the report can't be read. Nothing was changed.");
      return read.data;
    })
    .reverse();
}
