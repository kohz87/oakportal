import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

const LITERALS = ["search-title-div", "search-button", "search-result-div", "Search name", "checkquota", "screening/private/search", "auth/private/authenticate", "Credit Deduction", "modal-content", "screening-result-save-button", "Report Generation Success"];

// When Sentroweb changes its pages, one file is to be mended.
it("only selectors.ts holds words of Sentroweb's pages", () => {
  const files = ["src/server/screening", "src/lib/screening"].flatMap((folder) => readdirSync(folder, { recursive: true, encoding: "utf8" }).map((name) => join(folder, name)));
  const sources = files.filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file) && !file.endsWith("sentroweb/selectors.ts"));
  expect(sources.length).toBeGreaterThan(30);
  expect(sources.flatMap((file) => LITERALS.filter((words) => readFileSync(file, "utf8").includes(words)).map((words) => file + ": " + words))).toEqual([]);
});
