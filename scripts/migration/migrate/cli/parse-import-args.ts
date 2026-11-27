export interface ImportCliOptions {
  backup: string;
  dryRun: boolean;
}

// Reads --backup <file> (or --backup=<file>) and --dry-run. Anything else is an error. The password is never an argument.
export function parseImportArgs(argv: string[]): ImportCliOptions {
  let backup: string | null = null;
  let dryRun = false;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--dry-run") dryRun = true;
    else if (arg === "--backup" || arg.startsWith("--backup=")) {
      const value = arg.startsWith("--backup=") ? arg.slice("--backup=".length) : argv[(i += 1)];
      if (value === undefined || value === "") throw new Error("--backup needs a file");
      backup = value;
    } else if (/^--(password|pass|pw)\b/.test(arg)) throw new Error("The password is never an argument: type it at the prompt or pipe it on stdin");
    else throw new Error("Unknown argument " + arg.split("=")[0]);
  }
  if (backup === null) throw new Error("--backup <file> is required");
  return { backup, dryRun };
}
