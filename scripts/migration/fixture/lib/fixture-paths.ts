import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

/** scripts/migration/fixture */
export const FIXTURE_DIR = resolve(here, "..");
/** Git-ignored scratch folder for generated SQL, the schema copy and uploads. */
export const TMP_DIR = join(FIXTURE_DIR, ".tmp");
/** The Oakportal app folder (where package.json and prisma.config.ts live). */
export const APP_DIR = resolve(FIXTURE_DIR, "../../..");
