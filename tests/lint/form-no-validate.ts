import ts from "typescript";
import { attributeText } from "./attribute-text";
import { jsxAttribute } from "./jsx-attribute";
import { jsxTag } from "./jsx-tag";
import { parseTsx } from "./parse-tsx";
import type { Violation } from "./violation";
import { walkNodes } from "./walk-nodes";

// Forms that deliberately keep the browser's own checks (they are not staff data-entry forms).
const ALLOWED = new Set([
  "src/app/(staff)/setup/backup/_components/lock/LockedDownloadForm.tsx", // a one-box password prompt that downloads a file; the browser check is fine
  "src/components/shell/ask-score/AskScoreQuestionForm.tsx", // a one-line question box in the shell, not a record form
]);
// Boxes whose min, max, pattern or type the browser checks.
const BOXES = new Set(["input", "select", "textarea", "TextInput", "TextArea", "SelectInput", "DateInput", "DateTimeInput", "CountedTextInput"]);
const CHECKED_ATTRIBUTES = ["min", "max", "minLength", "pattern"];

// Rule: a <form> with an input the browser would check (required, type email or url, min, max, minLength, pattern) must spread
// useKeptForm's formProps or set noValidate, so the browser's own pop-up bubble never replaces the page's messages. Add a
// deliberate exception to ALLOWED with a reason.
export function formNoValidate(path: string, text: string): Violation[] {
  if (ALLOWED.has(path) || !text.includes("<form")) return [];
  const source = parseTsx(path, text);
  const hits: Violation[] = [];
  walkNodes(source, (node) => {
    if (!ts.isJsxElement(node) || node.openingElement.tagName.getText() !== "form") return;
    const tag = node.openingElement;
    const spreads = tag.attributes.properties.some((prop) => ts.isJsxSpreadAttribute(prop) && /formProps$/.test(prop.expression.getText()));
    if (spreads || jsxAttribute(tag, "noValidate")) return;
    let why: string | undefined;
    walkNodes(node, (inner) => {
      const innerTag = jsxTag(inner);
      if (!innerTag || why) return;
      const name = innerTag.tagName.getText();
      const type = attributeText(jsxAttribute(innerTag, "type"));
      if (jsxAttribute(innerTag, "required")) why = "a required input";
      else if (BOXES.has(name) && (type === "email" || type === "url")) why = 'a type="' + type + '" input';
      else if (BOXES.has(name) && CHECKED_ATTRIBUTES.some((attribute) => jsxAttribute(innerTag, attribute))) why = "an input with min, max, minLength or pattern";
    });
    if (why) hits.push({ line: source.getLineAndCharacterOfPosition(tag.getStart()).line + 1, message: "<form> has " + why + " but neither {...formProps} (from useKeptForm) nor noValidate, so the browser shows its own bubble. Spread formProps, or add noValidate." });
  });
  return hits;
}
