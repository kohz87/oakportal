export const NATIONALITY_USAGE = [
  "Usage: npx tsx scripts/contacts/map-nationalities.ts --out <file> [--workspace <id>]",
  "  --out        file for the report (contact ids and the proposed country only). Required.",
  "  --workspace  limit the check to one workspace id (default: every workspace)",
  "This script only reads. It never changes a contact; there is no apply option.",
].join("\n");

// Reads the command line: --out (required) and --workspace. Anything else, including --apply, is refused.
export function parseNationalityArgs(argv: readonly string[]): { out: string; workspaceId: string | undefined } {
  let out: string | null = null;
  let workspaceId: string | undefined;
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i] ?? "";
    if (token !== "--out" && token !== "--workspace") throw new Error('Unknown argument "' + token + '".\n\n' + NATIONALITY_USAGE);
    const value = argv[i + 1];
    if (value === undefined || value.trim() === "" || value.startsWith("--")) throw new Error(token + " needs a value.\n\n" + NATIONALITY_USAGE);
    if (token === "--out") out = value;
    else workspaceId = value;
    i++;
  }
  if (!out) throw new Error("--out <file> is required.\n\n" + NATIONALITY_USAGE);
  return { out, workspaceId };
}
