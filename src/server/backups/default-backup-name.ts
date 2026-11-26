import { formatDateTime } from "@/lib/time/format";

// The name given to a backup when the person does not type one, in Singapore time.
export function defaultBackupName(createdAt: Date): string {
  return "Backup " + formatDateTime(createdAt);
}
