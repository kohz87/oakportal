import ts from "typescript";

// The attribute called name on a tag, or undefined. A spread ({...props}) is never returned.
export function jsxAttribute(tag: ts.JsxOpeningLikeElement, name: string): ts.JsxAttribute | undefined {
  return tag.attributes.properties.find((prop): prop is ts.JsxAttribute => ts.isJsxAttribute(prop) && prop.name.getText() === name);
}
