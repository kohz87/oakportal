import ts from "typescript";

// The opening tag of a JSX element or self-closing element, or undefined for any other node.
export function jsxTag(node: ts.Node): ts.JsxOpeningLikeElement | undefined {
  if (ts.isJsxElement(node)) return node.openingElement;
  if (ts.isJsxSelfClosingElement(node)) return node;
  return undefined;
}
