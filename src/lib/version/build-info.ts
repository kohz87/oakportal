export interface BuildInfo {
  /** From package.json at build time ("unknown" when the build facts are missing). */
  version: string;
  /** Full commit id the build was made from, or null. */
  commit: string | null;
  /** First 7 characters of the commit, or null. */
  commitShort: string | null;
  /** ISO time the build was made, or null. */
  builtAt: string | null;
}
