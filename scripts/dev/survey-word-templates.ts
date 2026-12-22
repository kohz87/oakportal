// Counts what Word templates use, so a person can see what converting them will meet. Prints numbers, file numbers, control tag names and
// report codes only: no wording, no file names and no values. Reads the files given and nothing else (no database, no storage).
// Usage: npx tsx scripts/dev/survey-word-templates.ts <file.docx or folder> [more files or folders]
import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { surveyWordTemplates } from "./lib/survey-word-templates";

async function main(): Promise<void> {
  const given = process.argv.slice(2);
  if (given.length === 0) throw new Error("Usage: npx tsx scripts/dev/survey-word-templates.ts <file.docx or folder> [more files or folders]");
  const files: string[] = [];
  for (const path of given) {
    if ((await stat(path)).isDirectory()) files.push(...(await readdir(path, { recursive: true })).filter((name) => /\.docx$/i.test(name)).map((name) => join(path, name)));
    else files.push(path);
  }
  console.log(await surveyWordTemplates(files.sort().map((path) => () => readFile(path))));
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
