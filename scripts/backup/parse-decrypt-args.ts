export type DecryptArgs = { input: string; output: string };

// Two positional paths and nothing else. Options are refused, so a password can never be passed as an argument.
export function parseDecryptArgs(argv: string[]): DecryptArgs {
  if (argv.some((arg) => arg.startsWith("-"))) {
    throw new Error("No options are accepted. The password is typed at the prompt or piped on stdin, never given as an argument. A path that starts with a dash needs a folder in front, for example ./-name.");
  }
  if (argv.length !== 2) throw new Error("Usage: decrypt-backup.ts <locked-file> <output-file>");
  return { input: argv[0], output: argv[1] };
}
