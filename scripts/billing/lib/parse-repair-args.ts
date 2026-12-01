export const REPAIR_USAGE = [
  "Usage: npx tsx scripts/billing/resolve-duplicate-occurrences.ts --out <file> [--dry-run | --apply] [--workspace <id>]",
  "  --out        file for the report (ids and reason codes only). Required. With --apply it says plan until the change is committed, then committed.",
  "  --dry-run    (default) list the repeated charges and what would be cancelled; changes nothing",
  "  --apply      cancel the extra rows (status Cancelled, never deleted); the row with the current generation keys is kept",
  "  --workspace  limit the run to one workspace id (default: every workspace)",
].join("\n");

// Reads the command line: --out (always required), --dry-run (the default) or --apply, and --workspace. Refuses anything else.
export function parseRepairArgs(argv: readonly string[]): { apply: boolean; out: string; workspaceId: string | undefined } {
  let apply = false;
  let dryRun = false;
  let out: string | null = null;
  let workspaceId: string | undefined;
  const valueOf = (i: number, what: string): string => {
    const value = argv[i + 1];
    if (value === undefined || value.trim() === "" || value.startsWith("--")) throw new Error(argv[i] + " needs " + what + ".\n\n" + REPAIR_USAGE);
    return value;
  };
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i] ?? "";
    if (token === "--apply") apply = true;
    else if (token === "--dry-run") dryRun = true;
    else if (token === "--out") out = valueOf(i++, "a file path");
    else if (token === "--workspace") workspaceId = valueOf(i++, "a workspace id");
    else throw new Error('Unknown argument "' + token + '".\n\n' + REPAIR_USAGE);
  }
  if (apply && dryRun) throw new Error("Choose --dry-run or --apply, not both.\n\n" + REPAIR_USAGE);
  if (!out) throw new Error("--out <file> is required (a dry run and an apply both write a report).\n\n" + REPAIR_USAGE);
  return { apply, out, workspaceId };
}
