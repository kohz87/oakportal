// Adds one set of field messages to another, keeping each message once per field. For actions that check a form in
// several steps and want to report every wrong field together instead of one step at a time.
export function mergeFieldErrors(into: Record<string, string[]>, from: Record<string, string[]>): Record<string, string[]> {
  for (const [field, messages] of Object.entries(from)) {
    const list = (into[field] ??= []);
    for (const message of messages) if (!list.includes(message)) list.push(message);
  }
  return into;
}
