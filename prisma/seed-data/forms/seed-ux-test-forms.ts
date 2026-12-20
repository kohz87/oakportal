import "dotenv/config";
// Made-up "ZZ UX TEST" forms for the demo UX checks: five published forms with responses, uploads and every stored key.
// Idempotent by title: a whole form that already exists in the oaktree workspace is skipped; a half-built one (or one whose
// upload file is gone) is emptied and built again. --rebuild builds every form again (after a definition changed).
// The upload file goes to the demo app's storage folder, which --storage must name (never a folder inside this checkout).
// Usage: npx tsx prisma/seed-data/forms/seed-ux-test-forms.ts --storage <folder> [--rebuild]
import { assertSafeSeedTarget } from "../guard";
import { requireEnv } from "../env";
import { createSeedClient } from "../client";
import { assertDemoDatabase } from "./assert-demo-database";
import { readStorageFolder } from "./read-storage-folder";
import { findUxSeedCtx } from "./find-ux-seed-ctx";
import { seedOneUxForm } from "./seed-one-ux-form";
import { CHOICES_FORM } from "./ux/choices-form";
import { DATES_FORM } from "./ux/dates-form";
import { INFO_FORM } from "./ux/info-form";
import { REPEAT_FORM } from "./ux/repeat-form";
import { SETTINGS_FORM } from "./ux/settings-form";

const UX_FORMS = [INFO_FORM, CHOICES_FORM, REPEAT_FORM, DATES_FORM, SETTINGS_FORM];

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  console.log(`Files go to ${readStorageFolder(args)}`);
  const rebuild = args.includes("--rebuild");
  const databaseUrl = requireEnv("DATABASE_URL");
  assertSafeSeedTarget(databaseUrl);
  const { db, pool } = createSeedClient(databaseUrl);
  try {
    await assertDemoDatabase(db);
    const ctx = await findUxSeedCtx(db);
    const totals = { created: 0, skipped: 0, forms: 0, fields: 0, responses: 0, uploads: 0 };
    for (const def of UX_FORMS) {
      const result = await seedOneUxForm(db, ctx, def, rebuild);
      console.log(`${result} ${def.title}`);
      if (result === "skipped") {
        totals.skipped += 1;
        continue;
      }
      totals.created += 1;
      totals.forms += 1;
      totals.fields += def.fields.length;
      totals.responses += def.responses.length;
      totals.uploads += def.responses.filter((row) => row.upload).length;
    }
    console.log(
      `Forms built ${totals.created}, skipped ${totals.skipped}. Rows written: forms ${totals.forms}, fields ${totals.fields}, ` +
        `responses ${totals.responses}, uploads ${totals.uploads}.`,
    );
  } finally {
    await db.$disconnect();
    await pool.end();
  }
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`UX test forms seed failed: ${message}`);
  process.exitCode = 1;
});
