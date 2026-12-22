import { randomUUID } from "node:crypto";
import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import fc from "fast-check";
import { afterAll } from "vitest";

process.env.TZ = "Asia/Singapore";
// Tests never write into the app's ./storage folder: files go to a temp folder unless a test sets its own.
// Only the name is chosen here; storage creates the folder on its first write. A path set from outside is left alone.
// OAK_TEST_STORAGE marks a name chosen here: a fully skipped file never runs afterAll, so a shared worker can hand its
// name on to the next file, which then has to remove it.
const inherited = process.env.STORAGE_PATH;
const own =
  inherited === undefined || inherited === process.env.OAK_TEST_STORAGE
    ? (inherited ?? join(tmpdir(), "oakportal-test-storage-" + randomUUID()))
    : null;
if (own) process.env.STORAGE_PATH = process.env.OAK_TEST_STORAGE = own;
afterAll(() => {
  if (!own) return;
  rmSync(own, { recursive: true, force: true });
  // Shared workers keep process.env: the next file must choose its own folder.
  if (process.env.STORAGE_PATH === own) delete process.env.STORAGE_PATH;
});
// Property tests replay the same cases on every run, so the gate never flips. FC_SEED=<n> explores other cases.
fc.configureGlobal({ seed: Number(process.env.FC_SEED ?? 20261207) });
