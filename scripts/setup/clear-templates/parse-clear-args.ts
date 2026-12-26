export const CLEAR_USAGE = [
  "Usage: npx tsx scripts/setup/clear-templates.ts --workspace <id> --user <id or sign-in email> [--keep <id>[,<id>]] [--release <id>[,<id>]] [one step]",
  "  --workspace  the workspace whose templates are cleared. Required.",
  "  --user       the owner the change is made as, with that person's own permissions. Required.",
  "  --keep       templates and sections that stay, besides those that always stay",
  "  --release    templates that stay only because they may be an engagement letter: named like one, or with a Word file that cannot be read. The dry run lists them with the reason",
  "Steps, one at a time:",
  "  (no step)    dry run: says what would go, what stays and what is touched; changes nothing. --copy is checked too when it is given",
  "  --apply      moves the rest to the recycle bin, in one transaction. Needs --copy, and --expect with the two numbers the dry run gave",
  "    --expect <templates>,<sections>",
  "  --undo <group>  brings back everything of that group that is still in the recycle bin. The group's id is printed by --apply. Needs --copy",
  "  --copy <file>   a copy of the database made just before, with: pg_dump --format=custom --file=<file> <database>  (in a container: see docs/DEPLOY.md)",
  "               Refused when it is older than 30 minutes, is not whole, is of another database, or lacks the data of any table, or does not hold every template and section of the workspace as it is now",
].join("\n");

const TAKES_VALUE = ["--workspace", "--user", "--keep", "--release", "--expect", "--undo", "--copy"];

export type ClearArgs = { workspaceId: string; user: string; keep: string[]; release: string[]; step: "dry-run" | "apply" | "undo"; expect: { templates: number; sections: number } | null; undo: string | null; copy: string | null };

// Reads the command line. Refuses anything it does not know, and a step without what it needs.
export function parseClearArgs(argv: readonly string[]): ClearArgs {
  const refuse = (why: string): never => {
    throw new Error(why + "\n\n" + CLEAR_USAGE);
  };
  const values = new Map<string, string>();
  const flags = new Set<string>();
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i]!;
    if (token === "--apply" || token === "--dry-run") flags.add(token);
    else if (TAKES_VALUE.includes(token)) {
      const value = argv[++i]?.trim() ?? "";
      if (value === "" || value.startsWith("--")) refuse(token + " needs a value.");
      if (values.has(token)) refuse(token + " is given twice.");
      values.set(token, value);
    } else refuse('Unknown argument "' + token + '".');
  }
  const ids = (name: string) => {
    const list = values.has(name) ? values.get(name)!.split(",").map((id) => id.trim()) : [];
    if (list.includes("")) refuse(name + " takes ids with a comma between them.");
    return [...new Set(list)];
  };
  const undo = values.get("--undo") ?? null;
  if (flags.size + (undo ? 1 : 0) > 1) refuse("Choose one step at a time.");
  const step = flags.has("--apply") ? "apply" : undo ? "undo" : "dry-run";
  const counts = /^(\d+),(\d+)$/.exec(values.get("--expect") ?? "");
  if (values.has("--expect") && !counts) refuse("--expect takes two numbers, such as 52,57.");
  if (step !== "apply" && counts) refuse("--expect belongs to --apply.");
  if (step === "undo" && (values.has("--keep") || values.has("--release"))) refuse("--undo brings back the whole group: --keep and --release do not belong to it.");
  if (step === "apply" && !counts) refuse("--apply needs --expect with the two numbers the dry run gave.");
  if (step !== "dry-run" && !values.has("--copy")) refuse("--" + step + " needs --copy: a copy of the database made just before.");
  const [workspaceId, user] = [values.get("--workspace"), values.get("--user")];
  if (!workspaceId || !user) return refuse("--workspace and --user are required.");
  return { workspaceId, user, keep: ids("--keep"), release: ids("--release"), step, expect: counts ? { templates: Number(counts[1]), sections: Number(counts[2]) } : null, undo, copy: values.get("--copy") ?? null };
}
