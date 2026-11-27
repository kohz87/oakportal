export interface RepairOptions {
  workspaceSlug: string;
  dryRun: boolean;
  yes: boolean;
}

// Reads --workspace <slug>, --dry-run and --yes. A real run (no --dry-run) needs --yes, so it is never started by accident.
export function parseRepairArgs(argv: string[]): RepairOptions {
  let workspaceSlug: string | null = null;
  let dryRun = false;
  let yes = false;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--dry-run") dryRun = true;
    else if (arg === "--yes") yes = true;
    else if (arg === "--workspace" || arg.startsWith("--workspace=")) {
      const value = arg.startsWith("--workspace=") ? arg.slice("--workspace=".length) : argv[(i += 1)];
      if (value === undefined || value === "") throw new Error("--workspace needs a workspace slug");
      workspaceSlug = value;
    } else throw new Error("Unknown argument " + arg.split("=")[0]);
  }
  if (workspaceSlug === null) throw new Error("--workspace <slug> is required");
  if (!dryRun && !yes) throw new Error("This changes data in place. Run it with --dry-run first, then again with --yes.");
  return { workspaceSlug, dryRun, yes };
}
