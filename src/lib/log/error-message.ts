// Text for any thrown value, for logs and JobRun details.
export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
