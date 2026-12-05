import ts from "typescript";
import { attributeText } from "./attribute-text";
import { jsxAttribute } from "./jsx-attribute";
import { jsxTag } from "./jsx-tag";
import { parseTsx } from "./parse-tsx";
import type { Violation } from "./violation";
import { walkNodes } from "./walk-nodes";

// What ties an input to its messages: the Field component, or a fieldset (a group of ticks or radios, which the clear-as-you-type
// code also treats as one scope).
const WRAPPERS = new Set(["Field", "fieldset"]);

// Messages that cannot sit in a Field of their own, keyed "path#name", each with the reason.
const ALLOWED: Record<string, string> = {
  "src/app/(staff)/money/billing/_components/BillingBulkBar.tsx#ids": "the ids are one hidden input per row; the message is about the whole selection",
  "src/app/(staff)/setup/catalog/_components/AttachRuleForm.tsx#parameterDefaults": "one message for the whole group of parameter boxes, which are separate components",
  "src/app/(staff)/setup/rules/_components/PreviewDatesCard.tsx#financialYearEnd": "the key covers two inputs (day and month); the message sits in the day Field",
};


// Rule: a staff form's <FieldMessages> sits inside the <Field> of the input it is about, and its name="..." is the name of an
// input in that Field. A message outside its Field cannot be focused, and does not clear when the person types in the field.
export function fieldMessagesInField(path: string, text: string): Violation[] {
  if (!text.includes("<FieldMessages")) return [];
  const source = parseTsx(path, text);
  const hits: Violation[] = [];
  // A key matches an input name when they are the same, or differ only by a known prefix ("sample.periodStart" for periodStart; "param:" + key
  // for key). A key written as "a ?? b" counts as a and as b.
  const strip = (name: string) => name.replace(/^["'`](param:|sample\.)["'`]\s*\+\s*/, "").replace(/^(param:|sample\.)/, "");
  const matches = (key: string, name: string) => [key, ...key.split(" ?? ")].some((part) => strip(part.trim()) === strip(name));
  const keys = (attribute: ts.JsxAttribute | undefined): string[] => {
    const value = attribute?.initializer;
    const inner = value && ts.isJsxExpression(value) ? value.expression : undefined;
    if (inner && ts.isArrayLiteralExpression(inner)) return inner.elements.map((item) => (ts.isStringLiteralLike(item) ? item.text : item.getText()));
    const single = attributeText(attribute);
    if (single === undefined) return [];
    // A computed name (a choice between two strings) counts as each string in it, and as its own text.
    const literals: string[] = [];
    if (inner && !ts.isStringLiteralLike(inner)) walkNodes(inner, (node) => void (ts.isStringLiteralLike(node) && literals.push(node.text)));
    return [single, ...literals];
  };
  const inputNames = (field: ts.Node): Set<string> => {
    const names = new Set<string>();
    walkNodes(field, (node) => {
      const tag = jsxTag(node);
      if (tag && tag.tagName.getText() !== "FieldMessages") keys(jsxAttribute(tag, "name")).forEach((name) => names.add(name));
    });
    return names;
  };
  walkNodes(source, (node) => {
    const tag = jsxTag(node);
    if (!tag || tag.tagName.getText() !== "FieldMessages") return;
    const line = source.getLineAndCharacterOfPosition(tag.getStart()).line + 1;
    let field: ts.Node | undefined = node.parent;
    while (field && !(ts.isJsxElement(field) && WRAPPERS.has(field.openingElement.tagName.getText()))) field = field.parent;
    if (!field) {
      if (ALLOWED[path + "#" + (keys(jsxAttribute(tag, "name"))[0] ?? "")]) return;
      hits.push({ line, message: "<FieldMessages> is outside a <Field>. Move it inside the <Field> of its input, so focus and clear-as-you-type find it." });
      return;
    }
    const names = keys(jsxAttribute(tag, "name"));
    if (ALLOWED[path + "#" + (names[0] ?? "")]) return;
    if (names.length === 0) hits.push({ line, message: '<FieldMessages> has no name="...". Give it the fieldErrors key (the input name) so it clears when the person types.' });
    const inside = inputNames(field);
    if (names.length > 0 && !names.some((name) => [...inside].some((input) => matches(name, input)))) {
      hits.push({ line, message: '<FieldMessages name="' + names[0] + '"> matches no input name in its <Field>. Use the name of the input it sits beside, or move it into that input\'s <Field>.' });
    }
  });
  return hits;
}
