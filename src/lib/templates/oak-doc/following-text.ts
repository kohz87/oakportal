import { Element } from "domhandler";
import { elementText } from "./element-text";

// The text that follows a field's control in its paragraph (the runs after it), for deciding how the value should end.
export function followingText(sdt: Element): string {
  const parent = sdt.parent;
  if (!parent || !(parent instanceof Element)) return "";
  let text = "";
  for (const sibling of parent.children.slice(parent.children.indexOf(sdt) + 1)) {
    if (sibling instanceof Element && (sibling.name === "w:r" || sibling.name === "w:sdt")) text += elementText(sibling);
    if (text !== "") break;
  }
  return text;
}
