import ts from "typescript";
import { attributeText } from "./attribute-text";
import { jsxAttribute } from "./jsx-attribute";
import { jsxTag } from "./jsx-tag";
import { parseTsx } from "./parse-tsx";
import type { Violation } from "./violation";
import { walkNodes } from "./walk-nodes";

// Forms that hand React their action on purpose, each with the reason.
const ALLOWED: Record<string, string> = {
  "src/app/(staff)/companies/[id]/_components/LinkContactForm.tsx": "Search is sent by hand (startTransition) and the dialog loads its first results the same way",
  "src/app/(staff)/companies/bizfile/_components/BizfileUploadForm.tsx": "a drop zone: choosing the file sends it at once (requestSubmit) and its state is not an action result",
  "src/app/(staff)/setup/backup/_components/ScheduleForm.tsx": "saves on every change and keeps the typed values in React state, so nothing is lost",
};

// Rule: a staff form that hands React its action (useActionState, then action={formAction}) and has two or more typed inputs is
// cleared by React after a refused save. Submit through useKeptForm (spread {...formProps}) so what was typed stays.
export function keptFormValues(path: string, text: string): Violation[] {
  if (ALLOWED[path] || !text.includes("useActionState")) return [];
  const source = parseTsx(path, text);
  const dispatchers = new Set<string>();
  walkNodes(source, (node) => {
    if (!ts.isVariableDeclaration(node) || !ts.isArrayBindingPattern(node.name) || !node.initializer?.getText().startsWith("useActionState")) return;
    const second = node.name.elements[1];
    if (second && ts.isBindingElement(second)) dispatchers.add(second.name.getText());
  });
  const hits: Violation[] = [];
  walkNodes(source, (node) => {
    if (!ts.isJsxElement(node) || node.openingElement.tagName.getText() !== "form") return;
    const action = attributeText(jsxAttribute(node.openingElement, "action"));
    if (action === undefined || !dispatchers.has(action)) return;
    const names = new Set<string>();
    walkNodes(node, (inner) => {
      const tag = jsxTag(inner);
      const name = tag && attributeText(jsxAttribute(tag, "name"));
      if (tag && name && !/^(hidden)$/.test(attributeText(jsxAttribute(tag, "type")) ?? "") && tag.tagName.getText() !== "FieldMessages") names.add(name);
    });
    if (names.size >= 2) hits.push({ line: source.getLineAndCharacterOfPosition(node.openingElement.getStart()).line + 1, message: "<form action={" + action + "}> has " + names.size + " inputs and React clears them all after a refused save. Use useKeptForm and spread {...formProps} instead." });
  });
  return hits;
}
