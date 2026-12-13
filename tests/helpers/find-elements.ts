import { isValidElement, type ReactElement, type ReactNode } from "react";

// Every element in a returned tree that passes the test, without rendering the components inside it.
export function findElements(node: ReactNode, test: (element: ReactElement<Record<string, any>>) => boolean): ReactElement<Record<string, any>>[] {
  if (Array.isArray(node)) return node.flatMap((child) => findElements(child, test));
  if (!isValidElement<Record<string, any>>(node)) return [];
  return [...(test(node) ? [node] : []), ...findElements(node.props.children, test), ...findElements(node.props.actions, test)];
}
