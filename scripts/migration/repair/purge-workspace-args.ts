import { z } from "zod";
import { isWorkspaceSlug } from "../migrate/cli/is-workspace-slug";

export interface PurgeOptions {
  workspaceSlug: string;
  dryRun: boolean;
  yes: boolean;
  forceNotImported: boolean;
  auditWorkspaceSlug: string | null;
  // The workspace id typed by the operator: stands in for the import proof when the import entry was deleted.
  confirmWorkspaceId: string | null;
}

const slugSchema = z.string().refine(isWorkspaceSlug, "Give a workspace slug: lower case letters, digits and dashes");

// Reads --workspace <slug>, --dry-run, --yes, --audit-workspace <slug> and --force-not-imported (tests only; the command
// refuses it outside a test run). A real run needs --yes, so it is never started by accident.
export function parsePurgeWorkspaceArgs(argv: string[]): PurgeOptions {
  let workspace: string | null = null;
  let audit: string | null = null;
  let dryRun = false;
  let yes = false;
  let forceNotImported = false;
  let confirmId: string | null = null;
  const valueOf = (arg: string, name: string, i: number): [string, number] => {
    const value = arg.startsWith(name + "=") ? arg.slice(name.length + 1) : argv[i + 1];
    if (value === undefined || value === "") throw new Error(name + " needs a workspace slug");
    return [value, arg.startsWith(name + "=") ? i : i + 1];
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--dry-run") dryRun = true;
    else if (arg === "--yes") yes = true;
    else if (arg === "--force-not-imported") forceNotImported = true;
    else if (arg === "--workspace" || arg.startsWith("--workspace=")) [workspace, i] = valueOf(arg, "--workspace", i);
    else if (arg === "--audit-workspace" || arg.startsWith("--audit-workspace=")) [audit, i] = valueOf(arg, "--audit-workspace", i);
    else if (arg === "--confirm-workspace-id" || arg.startsWith("--confirm-workspace-id=")) [confirmId, i] = valueOf(arg, "--confirm-workspace-id", i);
    else throw new Error("Unknown argument " + arg.split("=")[0]);
  }
  if (workspace === null) throw new Error("--workspace <slug> is required");
  if (dryRun && yes) throw new Error("Use --dry-run or --yes, not both.");
  if (!dryRun && !yes) throw new Error("This deletes a whole workspace. Run it with --dry-run first, then again with --yes.");
  return {
    workspaceSlug: slugSchema.parse(workspace),
    dryRun,
    yes,
    forceNotImported,
    auditWorkspaceSlug: audit === null ? null : slugSchema.parse(audit),
    confirmWorkspaceId: confirmId,
  };
}
