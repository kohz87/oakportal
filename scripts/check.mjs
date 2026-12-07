#!/usr/bin/env node
// npm run check: runs the checks side by side instead of one after another, so the slowest one (the tests) sets the
// time instead of the sum. Cold or warm it checks exactly the same things as the old chain, now kept as check:serial.
// Each check writes to its own log in tests/output/check/; a failed check has its last lines printed here. The exit
// code is 1 when any check failed. Typecheck and lint keep their caches between runs (see docs/PERFORMANCE.md).
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, createWriteStream } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const LOG_DIR = join(ROOT, "tests", "output", "check");
const STEPS = ["typecheck", "lint", "test", "check:lines", "check:one-function", "check:codemap", "check:reachable"];
const TAIL_LINES = 60;
// Side by side only on a machine with room for it. On a small one (a 4-core CI runner) the typecheck and lint fight the
// tests for the CPU and integration tests time out, so the steps run one after another there (still all of them).
const PARALLEL = availableParallelism() >= 8 && process.env.CHECK_SERIAL !== "1";

async function main() {
  mkdirSync(LOG_DIR, { recursive: true });
  const started = Date.now();
  const runStep = (name) =>
    new Promise((done) => {
      const logPath = join(LOG_DIR, name.replace(":", "-") + ".txt");
      const log = createWriteStream(logPath);
      const t0 = Date.now();
      const child = spawn("npm", ["run", "--silent", name], { cwd: ROOT, env: process.env });
      child.stdout.pipe(log, { end: false });
      child.stderr.pipe(log, { end: false });
      child.on("close", (code) => {
        log.end();
        done({ name, code: code ?? 1, seconds: (Date.now() - t0) / 1000, logPath });
      });
    });
  const results = [];
  if (PARALLEL) results.push(...(await Promise.all(STEPS.map(runStep))));
  else for (const step of STEPS) results.push(await runStep(step));
  for (const r of results) console.log((r.code === 0 ? "ok     " : "FAILED ") + r.name.padEnd(20) + r.seconds.toFixed(1) + " s");
  for (const r of results.filter((x) => x.code !== 0)) {
    const lines = readFileSync(r.logPath, "utf8").split("\n");
    console.log("\n--- " + r.name + " (last " + TAIL_LINES + " lines of " + r.logPath + ") ---");
    console.log(lines.slice(-TAIL_LINES).join("\n"));
  }
  const failed = results.filter((r) => r.code !== 0).length;
  console.log("\n" + (failed === 0 ? "check passed" : "check failed: " + failed + " of " + STEPS.length) + " in " + ((Date.now() - started) / 1000).toFixed(1) + " s");
  process.exit(failed === 0 ? 0 : 1);
}

main();
