export const REGENERATE_USAGE = [
  "Usage: npx tsx scripts/deadlines/regenerate-deadlines.ts --out <file> [--dry-run | --apply] [--workspace <id>]",
  "  --out        file for the report (ids, counts and reason codes only). Required.",
  "  --dry-run    (default) say what would be added, linked and cancelled; changes nothing",
  "  --apply      run the same reconcile the daily job runs, per service, in its own transaction; safe to run again",
  "  --workspace  limit the run to one workspace id (default: every active workspace)",
].join("\n");

// Reads the command line: --out (always required), --dry-run (the default) or --apply, and --workspace. Refuses anything else.
export function parseRegenerateArgs(argv: readonly string[]): { apply: boolean; out: string; workspaceId: string | undefined } {
  let apply = false;
  let dryRun = false;
  let out: string | null = null;
  let workspaceId: string | undefined;
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i] ?? "";
    if (token === "--apply") apply = true;
    else if (token === "--dry-run") dryRun = true;
    else if (token === "--out" || token === "--workspace") {
      const value = argv[i + 1];
      if (value === undefined || value.trim() === "" || value.startsWith("--")) {
        throw new Error(token + " needs " + (token === "--out" ? "a file path" : "a workspace id") + ".\n\n" + REGENERATE_USAGE);
      }
      if (token === "--out") out = value;
      else workspaceId = value;
      i++;
    }
    else throw new Error('Unknown argument "' + token + '".\n\n' + REGENERATE_USAGE);
  }
  if (apply && dryRun) throw new Error("Choose --dry-run or --apply, not both.\n\n" + REGENERATE_USAGE);
  if (!out) throw new Error("--out <file> is required (a dry run and an apply both write a report).\n\n" + REGENERATE_USAGE);
  return { apply, out, workspaceId };
}
