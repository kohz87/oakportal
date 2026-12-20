// An entity with no status, "na", or a struck off, deregistered, dissolved or amalgamated status no longer exists and cannot block a name.
const DEAD_STATUS_PATTERN = /struck off|deregistered|dissolved|amalgamated/;

export function isDeadEntityStatus(status: string): boolean {
  const normalized = status.trim().toLowerCase();
  return !normalized || normalized === "na" || DEAD_STATUS_PATTERN.test(normalized);
}
