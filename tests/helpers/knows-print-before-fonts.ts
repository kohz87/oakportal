import { execFileSync } from "node:child_process";

// The last commit before documents could have fonts and sizes of their own.
export const BEFORE_FONTS = "544523bc";

// Whether this copy of the repository still knows that commit: a copy with only the newest one does not.
export function knowsPrintBeforeFonts(): boolean {
  try {
    execFileSync("git", ["cat-file", "-e", BEFORE_FONTS + "^{commit}"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}
