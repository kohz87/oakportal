import { isWorkspaceSlug } from "./is-workspace-slug";

export const MODULE_NAMES = ["identity", "crm", "setup", "work", "docs", "esigning", "forms", "money", "audit"] as const;
export type ModuleName = (typeof MODULE_NAMES)[number];

export interface CliOptions {
  workspaceSlug: string;
  dryRun: boolean;
  only: ModuleName | null;
}

// Reads --workspace-slug <slug> (or --workspace-slug=<slug>), --dry-run and --only <module>. Anything else is an error.
export function parseArgs(argv: string[]): CliOptions {
  let workspaceSlug: string | null = null;
  let dryRun = false;
  let only: ModuleName | null = null;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const [flag, inline] = arg.includes("=") ? [arg.slice(0, arg.indexOf("=")), arg.slice(arg.indexOf("=") + 1)] : [arg, undefined];
    const value = (): string => {
      const next = inline ?? argv[i + 1];
      if (inline === undefined) i += 1;
      if (next === undefined || next === "") throw new Error(`${flag} needs a value`);
      return next;
    };
    if (flag === "--workspace-slug") workspaceSlug = value();
    else if (flag === "--only") {
      const name = value();
      if (!(MODULE_NAMES as readonly string[]).includes(name)) throw new Error(`--only must be one of: ${MODULE_NAMES.join(", ")}`);
      only = name as ModuleName;
    } else if (flag === "--dry-run" && inline === undefined) dryRun = true;
    else throw new Error(`Unknown argument ${flag}`);
  }
  if (workspaceSlug === null) throw new Error("--workspace-slug is required");
  if (!isWorkspaceSlug(workspaceSlug)) throw new Error("--workspace-slug must be lower case letters, digits and dashes");
  return { workspaceSlug, dryRun, only };
}
