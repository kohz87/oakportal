import { pathToFileURL } from "node:url";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { resolveMergeWorkerPath } from "./merge-worker-path";

const ROOT = path.resolve(__dirname, "..", "..", "..", "..");
const WORKER = path.join(ROOT, "src", "server", "vault", "financial", "merge-worker.mjs");

describe("resolveMergeWorkerPath", () => {
  it("finds the worker beside the module, whatever the working directory", () => {
    expect(resolveMergeWorkerPath(pathToFileURL(path.join(__dirname, "run-merge-worker.ts")).href, "/")).toBe(WORKER);
  });

  it("finds it from a built-output location by walking up to the app root", () => {
    const built = pathToFileURL(path.join(ROOT, ".next", "server", "chunks", "ssr", "chunk.js")).href;
    expect(resolveMergeWorkerPath(built, "/")).toBe(WORKER);
  });

  it("falls back to the working directory, and fails clearly when nothing is found", () => {
    expect(resolveMergeWorkerPath("webpack://app/chunk.js", ROOT)).toBe(WORKER);
    expect(() => resolveMergeWorkerPath("webpack://app/chunk.js", "/")).toThrow(/merge-worker.mjs was not found/);
  });
});
