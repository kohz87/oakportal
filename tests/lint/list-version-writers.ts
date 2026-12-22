import { readFileSync } from "node:fs";
import { isAppSource } from "./is-app-source";
import { listSourceFiles } from "./list-source-files";

const WRITERS = [
  { model: /\.documentTemplate\s*\.(create|update|upsert)/, keeps: "writeTemplateVersion(" },
  { model: /\.templatePartial\s*\.(create|update|upsert)/, keeps: "writePartialVersion(" },
];

// Every app file that writes a template or a standard clause, with its text, and whether it calls the function that keeps the version.
export function listVersionWriters(): { path: string; text: string; keepsVersion: boolean }[] {
  const files = listSourceFiles(process.cwd(), "src", isAppSource).map((path) => ({ path, text: readFileSync(path, "utf8") }));
  return WRITERS.flatMap(({ model, keeps }) => files.filter((file) => model.test(file.text)).map((file) => ({ ...file, keepsVersion: file.text.includes(keeps) })));
}
