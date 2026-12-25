// The advisory lock a backup holds from before its row is written until it has ended. A row still "In progress" whose lock is free
// belongs to a server that stopped.
export function backupRunLock(backupId: string): string {
  return "backup:" + backupId;
}
