// A task that is open (not paused, finished or already failed) can be marked failed with a reason.
export function canMarkFailed(status: string): boolean {
  return status === "NOT_STARTED" || status === "IN_PROGRESS" || status === "WAITING_ON_CLIENT";
}
