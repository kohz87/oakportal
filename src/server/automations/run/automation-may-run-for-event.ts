// An automation runs only for an event written after it was turned on. An event with no enabledAt, or one from before it, never runs it.
export function automationMayRunForEvent(enabledAt: Date | null, occurredAt: Date): boolean {
  return enabledAt !== null && enabledAt.getTime() <= occurredAt.getTime();
}
