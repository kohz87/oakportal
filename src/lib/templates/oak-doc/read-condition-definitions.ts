import { isText } from "domhandler";
import { decodeXmlText } from "./decode-xml-text";
import { findDescendants } from "./find-descendants";
import type { OakDocCondition } from "./oak-doc-types";
import { parseWordXml } from "./parse-word-xml";

const PROPERTY_PREFIX = "OakDoc.Condition.";
const FIELD = /^[A-Za-z_][A-Za-z0-9_.]*$/;

// The conditions a Word template defines, by id, read from its custom properties (docProps/custom.xml). A definition that is
// malformed is ignored rather than guessed.
export function readConditionDefinitions(customXml: string | undefined): Map<string, OakDocCondition> {
  const found = new Map<string, OakDocCondition>();
  if (!customXml) return found;
  const { doc } = parseWordXml(customXml);
  for (const property of findDescendants(doc, "property")) {
    const name = decodeXmlText(property.attribs.name ?? "");
    if (!name.startsWith(PROPERTY_PREFIX)) continue;
    const raw = findDescendants(property, "vt:lpwstr")[0];
    if (!raw) continue;
    try {
      const parsed = JSON.parse(decodeXmlText(raw.children.filter(isText).map((text) => text.data).join(""))) as Record<string, unknown>;
      const operator = parsed.operator;
      if (parsed.schemaVersion !== 1 || typeof parsed.field !== "string" || !FIELD.test(parsed.field)) continue;
      if (operator !== "truthy" && operator !== "equals" && operator !== "notEquals") continue;
      found.set(name.slice(PROPERTY_PREFIX.length), {
        field: parsed.field,
        operator,
        ...(typeof parsed.value === "string" ? { value: parsed.value } : {}),
      });
    } catch {
      // Malformed condition data is ignored.
    }
  }
  return found;
}
