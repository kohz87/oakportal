import { execFileSync } from "node:child_process";

// The last commit before documents could have fonts and sizes of their own.
export const BEFORE_FONTS = "544523bc";
// The last one before fields, paragraphs, tables and cells could have a look of their own.
export const BEFORE_LOOKS = "572a598a";
// The last one of main before pages could have margins of their own.
export const BEFORE_MARGINS = "c4240e88";
// The last one before the tables of a converted template printed to the point (cell-page-css.ts).
export const BEFORE_EXACT = "989264e5";

// Whether this copy of the repository still knows that commit: a copy with only the newest one does not.
export function knowsPrintBeforeFonts(commit = BEFORE_FONTS): boolean {
  try {
    execFileSync("git", ["cat-file", "-e", commit + "^{commit}"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}
