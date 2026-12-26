import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, expect, it } from "vitest";

const app = resolve(__dirname, "../..");
const script = join(app, "scripts/clear-old-build-types.mjs");
const folders: string[] = [];
afterEach(() => folders.splice(0).forEach((folder) => rmSync(folder, { recursive: true, force: true })));

function installWith(files: string[]) {
  const root = mkdtempSync(join(tmpdir(), "oak-build-types-"));
  folders.push(root);
  for (const file of files) {
    mkdirSync(join(root, file, ".."), { recursive: true });
    writeFileSync(join(root, file), "x");
  }
  return root;
}

it("takes away the type files of both programs, which can name pages that are gone, and nothing else", () => {
  const kept = [".next/BUILD_ID", ".next/server/app/page.js", ".next-public/BUILD_ID", "src/types/page.ts"];
  const root = installWith([...kept, ".next/types/app/old/page.ts", ".next-public/types/validator.ts"]);
  execFileSync("node", [script, root]);
  expect([".next/types", ".next-public/types"].filter((f) => existsSync(join(root, f)))).toEqual([]);
  expect(kept.filter((f) => !existsSync(join(root, f)))).toEqual([]);
});

it("does nothing on an install that was never built", () => {
  execFileSync("node", [script, installWith(["package.json"])]);
});

it("runs before every build", () => {
  const { scripts } = JSON.parse(readFileSync(join(app, "package.json"), "utf8")) as { scripts: Record<string, string> };
  expect(scripts.build).toMatch(/^node scripts\/clear-old-build-types\.mjs && .*next build$/);
});
