import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.TZ = "Asia/Singapore";
// Tests never write into the app's ./storage folder: files go to a temp folder unless a test sets its own.
process.env.STORAGE_PATH ??= mkdtempSync(join(tmpdir(), "oakportal-test-storage-"));
