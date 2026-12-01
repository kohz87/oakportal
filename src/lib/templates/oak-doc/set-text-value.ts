import { Text, type Element } from "domhandler";
import { escapeXmlText } from "./escape-xml-text";

// Replaces the text of one w:t element. Leading or trailing spaces are kept with xml:space="preserve".
export function setTextValue(textElement: Element, value: string): void {
  const node = new Text(escapeXmlText(value));
  node.parent = textElement;
  textElement.children = value === "" ? [] : [node];
  if (/^\s|\s$/.test(value)) textElement.attribs["xml:space"] = "preserve";
  else delete textElement.attribs["xml:space"];
}
