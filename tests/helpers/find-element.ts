import { isValidElement, type ReactElement } from "react";

// The first element of a component in an unrendered React tree, searching every prop (children, actions, more, filters, search...).
// Lets a page test check where a component sits without rendering client components.
export function findElement<P = Record<string, unknown>>(node: unknown, type: unknown): ReactElement<P> | null {
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findElement<P>(item, type);
      if (found) return found;
    }
    return null;
  }
  if (!isValidElement(node)) return null;
  const element = node as ReactElement<P>;
  if (element.type === type) return element;
  for (const value of Object.values(element.props as object)) {
    const found = findElement<P>(value, type);
    if (found) return found;
  }
  return null;
}
