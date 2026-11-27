import type { OakcloudBackupHandle } from "@/server/migration-import/oakcloud-backup/backup-handle";
import { decodeOakcloudSecret } from "@/server/migration-import/oakcloud-backup/decode-oakcloud-secret";
import { checkOakcloudSchema } from "../../import/check-oakcloud-schema";
import type { SourcePort } from "../source-port";
import { createGapPlan } from "./create-gap-plan";
import type { GapPlan } from "./gap-plan-types";
import { readBackupTable } from "./read-backup-table";

// The migrator's source over an extracted .oakbackup. Read only; close() removes the staging folder.
// The plan says what the backup lacks when it comes from an older Oakcloud (the migrations its manifest does not list).
// It defaults to the plan for that manifest. notices collects the report warnings that come from reading around those gaps.
export function createBackupSourcePort(
  handle: OakcloudBackupHandle,
  plan: GapPlan = createGapPlan(checkOakcloudSchema(handle.manifest.migrations).missingMigrations),
): SourcePort {
  const notices = new Set<string>();
  return {
    kind: "backup",
    notices,
    readTable: (read) => readBackupTable(handle, read, plan, notices),
    openSecret(stored: string): string {
      const decoded = decodeOakcloudSecret(stored);
      if (decoded.locked) throw new Error("A connector secret is locked in this backup and cannot be migrated");
      return decoded.value;
    },
    close: () => handle.dispose(),
  };
}
