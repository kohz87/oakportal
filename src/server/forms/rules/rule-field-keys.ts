// The question keys a show or hide rule reads, found at any depth of its and/or tree. Works on both rule shapes: Oakcloud's
// nested groups and Oakportal's own single { fieldKey, equals } rule. Anything else has no keys.
export function ruleFieldKeys(condition: unknown): string[] {
  const keys: string[] = [];
  const walk = (node: unknown): void => {
    if (!node || typeof node !== "object" || Array.isArray(node)) return;
    const item = node as Record<string, unknown>;
    if (typeof item.fieldKey === "string" && item.fieldKey !== "" && !keys.includes(item.fieldKey)) keys.push(item.fieldKey);
    if (Array.isArray(item.rules)) for (const child of item.rules) walk(child);
  };
  walk(condition);
  return keys;
}
