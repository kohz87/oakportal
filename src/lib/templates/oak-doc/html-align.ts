import type { Element } from "domhandler";

// The alignment an element's style asks for ("text-align: justify" is Word's "both"), or undefined.
export function htmlAlign(element: Element): "left" | "center" | "right" | "both" | undefined {
  const value = /text-align\s*:\s*(left|center|right|justify)/i.exec(element.attribs.style ?? "")?.[1]?.toLowerCase();
  return value === "justify" ? "both" : (value as "left" | "center" | "right" | undefined);
}
