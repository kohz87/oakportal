import { isWorkspaceSlug } from "../migrate/cli/is-workspace-slug";

export interface RestoreDroppedOptions {
  backup: string;
  workspaceSlug: string;
  dryRun: boolean;
}

// Reads --backup <file>, --workspace <slug> and --dry-run or --yes. With neither flag it is a preview. A real run needs --yes, so it is never started by accident.
export function parseRestoreDroppedArgs(argv: string[]): RestoreDroppedOptions {
  let backup: string | null = null;
  let workspace: string | null = null;
  let dryRun = false;
  let yes = false;
  const valueOf = (arg: string, name: string, i: number): [string, number] => {
    const inline = arg.startsWith(name + "=");
    const value = inline ? arg.slice(name.length + 1) : argv[i + 1];
    if (value === undefined || value === "") throw new Error(name + " needs a value");
    return [value, inline ? i : i + 1];
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--dry-run") dryRun = true;
    else if (arg === "--yes") yes = true;
    else if (arg === "--backup" || arg.startsWith("--backup=")) [backup, i] = valueOf(arg, "--backup", i);
    else if (arg === "--workspace" || arg.startsWith("--workspace=")) [workspace, i] = valueOf(arg, "--workspace", i);
    else throw new Error("Unknown argument " + arg.split("=")[0]);
  }
  if (backup === null) throw new Error("--backup <file.oakbackup> is required");
  if (workspace === null) throw new Error("--workspace <slug> is required");
  if (!isWorkspaceSlug(workspace)) throw new Error("Give a workspace slug: lower case letters, digits and dashes");
  if (dryRun && yes) throw new Error("Use --dry-run or --yes, not both.");
  return { backup, workspaceSlug: workspace, dryRun: !yes };
}
