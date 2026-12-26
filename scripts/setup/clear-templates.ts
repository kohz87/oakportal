import "dotenv/config";
import { assertOakportalDatabaseUrl } from "../../src/lib/db/assert-oakportal-db";
import { db } from "../../src/lib/db/client";
import { runClearCommand } from "./clear-templates/run-clear-command";

// "Remove all but…" of Setup › Templates for an install with a shell: the same server function, the same rules and the same audit records. Without --apply or --undo it changes nothing and
// says what would go. Prints ids and counts, never a name. Run with --help for the arguments.
async function main(): Promise<void> {
  const { database } = assertOakportalDatabaseUrl(process.env.DATABASE_URL);
  try {
    process.exitCode = await runClearCommand(process.argv.slice(2), database, (text) => console.log(text));
  } finally {
    await db.$disconnect();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
