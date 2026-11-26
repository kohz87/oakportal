export type ExpressionNode = Record<string, unknown>;

// True when any object node inside the expression tree matches the predicate. Bounded walk, as in Oakcloud.
export function expressionUses(expression: unknown, predicate: (node: ExpressionNode) => boolean): boolean {
  const stack: unknown[] = [expression];
  let visited = 0;
  while (stack.length > 0 && visited < 10_000) {
    visited += 1;
    const node = stack.pop();
    if (typeof node !== "object" || node === null) continue;
    if (Array.isArray(node)) {
      stack.push(...node);
      continue;
    }
    const record = node as ExpressionNode;
    if (predicate(record)) return true;
    stack.push(...Object.values(record));
  }
  return false;
}
