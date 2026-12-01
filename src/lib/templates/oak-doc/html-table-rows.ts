import { isTag, type ChildNode, type Element } from "domhandler";

// The rows of an HTML table, whether they sit directly in it or in its head, body or foot.
export function htmlTableRows(nodes: readonly ChildNode[]): Element[] {
  return nodes.flatMap((node) => (!isTag(node) ? [] : node.name === "tr" ? [node] : ["thead", "tbody", "tfoot"].includes(node.name) ? htmlTableRows(node.children) : []));
}
