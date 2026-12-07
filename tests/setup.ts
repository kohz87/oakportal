import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import fc from "fast-check";

process.env.TZ = "Asia/Singapore";
// Tests never write into the app's ./storage folder: files go to a temp folder unless a test sets its own.
process.env.STORAGE_PATH ??= mkdtempSync(join(tmpdir(), "oakportal-test-storage-"));
// Property tests replay the same cases on every run, so the gate never flips. FC_SEED=<n> explores other cases.
fc.configureGlobal({ seed: Number(process.env.FC_SEED ?? 20261207) });
