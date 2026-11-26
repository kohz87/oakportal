// File name for a downloaded backup, in UTC: oakportal-workspace-20261127T040000.tar.gz
export function backupFileName(createdAt: Date): string {
  const stamp = createdAt.toISOString().replace(/[-:]/g, "").slice(0, 15);
  return "oakportal-workspace-" + stamp + ".tar.gz";
}
