import type { Violation } from "./violation";

// The folder name of a Linux home directory, written in pieces so this file does not trip its own rule.
// It must start a path (after a quote, space, bracket or the line start), so a module path like "@/server/home/x" is fine.
const HOME = new RegExp("(^|[\\s\"'`(=:]|file://)/ho" + "me/");

// Rule: no machine paths (a home-directory path, for example) in code or tests. They only work on one computer. Use
// os.tmpdir(), or path.join from the repo root (process.cwd()), or an environment setting.
export function noMachinePaths(_path: string, text: string): Violation[] {
  return text.split("\n").flatMap((line, index) => (HOME.test(line) ? [{ line: index + 1, message: "Machine path in code or tests. Use os.tmpdir() or path.join from the repo root instead of a home-directory path." }] : []));
}
