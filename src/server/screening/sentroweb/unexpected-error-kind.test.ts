import { expect, it } from "vitest";
import { unexpectedErrorKind } from "./unexpected-error-kind";

it.each([
  ['No element found for selector: form input[name="birthDate"] 1980-01-01 ZZ UX TEST', "no-element-for-selector"],
  ["Node is either not clickable or not an Element", "not-clickable"],
  ["Waiting for selector `x` failed: Waiting failed: 30000ms exceeded", "timeout"],
  ["Execution context was destroyed, most likely because of a navigation", "page-changed"],
  ["Protocol error (Runtime.callFunctionOn): Target closed", "browser-closed"],
  ["ZZ UX TEST something else", "other"],
])("says only the kind of %j", (message, reason) => expect(unexpectedErrorKind(new Error(message))).toEqual({ errorName: "Error", reason }));

it.each([["TypeError", "TypeError"], ["TimeoutError", "TimeoutError"], ["ProtocolError", "ProtocolError"], ["AbortError", "AbortError"], ["ZzUxTest", "Other"], ["", "Other"]])("the name %j reads as %j", (name, errorName) => {
  expect(unexpectedErrorKind(Object.assign(new Error("x"), { name }))).toEqual({ errorName, reason: "other" });
});

it.each([["a text"], [null]])("%j is no error", (thrown) => expect(unexpectedErrorKind(thrown)).toEqual({ errorName: "NonError", reason: "other" }));
