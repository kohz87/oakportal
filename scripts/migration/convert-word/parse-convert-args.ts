import { SHIFT_TOLERANCE_MM } from "./compare-lines";
import type { ConvertStep } from "./convert-report-types";

export const CONVERT_USAGE = [
  "Usage: npx tsx scripts/migration/convert-word-templates.ts --workspace <id> --user <id or sign-in email> [one step] [--out <file>]",
  "  --workspace  the workspace whose templates are converted. Required.",
  "  --user       the staff user the changes are made as, with that person's own permissions on templates. Required.",
  "  --out        a new file for the report, written template by template (ids, codes and fixed words only). Required with --switch: --undo needs it.",
  "Steps, one at a time:",
  "  (no step)    dry run: says where each template stands, and what converting would find; changes nothing",
  "    --compare-print  also prints each Word template and what converting makes of it from the same made-up answers: everything filled, nothing optional",
  "                 filled, one person, three people, and what prints only on a condition. Says how many pages each has, the largest shift in mm, and how many lines differ: moved more than " + SHIFT_TOLERANCE_MM + " mm, on another page,",
  "                 broken at another word, or in other letters. Takes some seconds a template, and needs LibreOffice and Chrome on this computer",
  "  --apply      makes an Oakportal version, turned off, of every Word template that has none of its current file",
  "    --compare-print  also compares the prints as above and keeps the result with the version. --switch holds every version without it",
  "    --again    also makes a new one where another converter made the version, or with --compare-print where no print was compared or another comparison did it, and nobody has touched it",
  "  --switch     puts each version that --compare-print found the same and that misses nothing in its Word template's place, with its presets and automations",
  "    --approve <id>[,<id>]  also these versions, which a person has read and found right although the report holds them",
  "  --remove     moves the Word templates that were replaced, and that nothing needs any more, to the recycle bin. They stay there until a person deletes them.",
  "               Keeps one whose file is not the one the version was made from, or whose version was not found the same and has no --approve from its switch",
  "  --undo <report>  puts back every Word template that the --switch run with this --out file replaced, unless its version was changed since",
].join("\n");

const STEPS: Record<string, ConvertStep> = { "--apply": "apply", "--switch": "switch", "--remove": "remove", "--dry-run": "dry-run", "--undo": "undo" };
const TAKES_VALUE = ["--workspace", "--user", "--out", "--approve", "--undo"];

export type ConvertArgs = { workspaceId: string; user: string; step: ConvertStep; out: string | null; approved: string[]; again: boolean; comparePrint: boolean; undo: string | null };

// Reads the command line. One step at a time, so that a person can look at the result of each; refuses anything it does not know, and an option that belongs
// to another step.
export function parseConvertArgs(argv: readonly string[]): ConvertArgs {
  const refuse = (why: string): never => {
    throw new Error(why + "\n\n" + CONVERT_USAGE);
  };
  const values = new Map<string, string>();
  const steps = new Set<ConvertStep>();
  let again = false;
  let comparePrint = false;
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i]!;
    const step = Object.hasOwn(STEPS, token) ? STEPS[token] : undefined;
    if (step) steps.add(step);
    if (token === "--again") again = true;
    else if (token === "--compare-print") comparePrint = true;
    else if (TAKES_VALUE.includes(token)) {
      const value = argv[++i]?.trim() ?? "";
      if (value === "" || value.startsWith("--")) refuse(token + " needs a value.");
      if (values.has(token)) refuse(token + " is given twice.");
      values.set(token, value);
    } else if (!step) refuse('Unknown argument "' + token + '".');
  }
  if (steps.size > 1) refuse("Choose one step at a time.");
  const step = [...steps][0] ?? "dry-run";
  const [workspaceId, user] = [values.get("--workspace"), values.get("--user")];
  const out = values.get("--out") ?? null;
  const approved = [...new Set((values.get("--approve") ?? "").split(",").map((id) => id.trim()))];
  if (values.has("--approve") && approved.includes("")) refuse("--approve takes ids with a comma between them.");
  if (values.has("--approve") && step !== "switch") refuse("--approve belongs to --switch.");
  if (again && step !== "apply") refuse("--again belongs to --apply.");
  if (comparePrint && step !== "dry-run" && step !== "apply") refuse("--compare-print belongs to a dry run or --apply.");
  if (step === "switch" && out === null) refuse("--switch needs --out: without its report it can't be undone.");
  if (!workspaceId || !user) return refuse("--workspace and --user are required.");
  return { workspaceId, user, step, out, approved: approved.filter((id) => id !== ""), again, comparePrint, undo: values.get("--undo") ?? null };
}
