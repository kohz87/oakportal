import { leftOutCount } from "../left-out-count";

export interface SurplusSource {
  id: string;
  status: string;
  backupType: string;
  manifestJson: unknown;
}

// Which backups a schedule removes: finished scheduled ones beyond the newest `keep`. The newest backup that left no file out always
// stays, or a file that is damaged on disk would be lost with the last backup that has it whole. keptWholeId names it when it is only
// there for that reason. `backups` is newest first; manual ones are never removed, and count as the newest whole one too.
export function splitSurplusBackups(backups: readonly SurplusSource[], keep: number): { surplusIds: string[]; keptWholeId: string | null } {
  const finished = backups.filter((backup) => backup.status === "COMPLETED");
  const newestWholeId = finished.find((backup) => leftOutCount(backup.manifestJson) === 0)?.id ?? null;
  const beyond = finished.filter((backup) => backup.backupType === "SCHEDULED").slice(Math.max(keep, 1)).map((backup) => backup.id);
  return {
    surplusIds: beyond.filter((id) => id !== newestWholeId),
    keptWholeId: newestWholeId !== null && beyond.includes(newestWholeId) ? newestWholeId : null,
  };
}
