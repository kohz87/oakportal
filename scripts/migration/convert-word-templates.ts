import "dotenv/config";
import { assertOakportalDatabaseUrl } from "../../src/lib/db/assert-oakportal-db";
import { db } from "../../src/lib/db/client";
import { runConvertCommand } from "./convert-word/run-convert-command";

// Moves a workspace from its Word templates to Oakportal versions of them, one step a run: --apply makes the versions (turned off), --switch puts
// those that print the same, or that a person approved, in their Word template's place, --remove moves the replaced Word templates to the recycle bin, and --undo takes
// back what one --switch did. Without a step it changes nothing and says what each would find. Every template is a transaction of its own and every
// step can be run again. Prints ids, codes and fixed words, never the wording of a template. Run with --help for the arguments.
async function main(): Promise<void> {
  assertOakportalDatabaseUrl(process.env.DATABASE_URL);
  try {
    process.exitCode = await runConvertCommand(process.argv.slice(2), (text) => console.log(text));
  } finally {
    await db.$disconnect();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
