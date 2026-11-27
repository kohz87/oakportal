import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(__dirname, "..");
const LEGACY_WORKER = "pdfjs-dist/legacy/build/pdf.worker.mjs";

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.(ts|tsx)$/.test(name) && !name.endsWith(".test.ts") ? [full] : [];
  });
}

// Regression: the vault viewer once paired the legacy pdf.js build with the modern worker, and the previews drew nothing.
// Every browser-side pdf.js loader in the documents pages must use the legacy API with the legacy worker.
describe("pdf.js in the documents pages", () => {
  const loaders = sourceFiles(root).filter((file) => readFileSync(file, "utf8").includes("GlobalWorkerOptions.workerSrc"));

  it("finds the loaders", () => {
    expect(loaders.length).toBeGreaterThanOrEqual(3);
  });

  it.each(loaders)("%s uses the legacy worker that matches its legacy import", (file) => {
    const text = readFileSync(file, "utf8");
    expect(text).toContain('import("pdfjs-dist/legacy/build/pdf.mjs")');
    expect(text).toContain('new URL("' + LEGACY_WORKER + '", import.meta.url)');
  });

  it("has the worker file installed", () => {
    expect(existsSync(resolve(root, "../../../../node_modules", LEGACY_WORKER))).toBe(true);
  });
});
