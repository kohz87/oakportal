// The only error names that go to the log; any other is "Other".
const NAMES = new Set(["Error", "TypeError", "RangeError", "SyntaxError", "ReferenceError", "EvalError", "URIError", "AbortError", "TimeoutError", "ProtocolError", "TargetCloseError", "DOMException"]);
const KINDS: readonly (readonly [RegExp, string])[] = [
  [/no element found for selector|failed to find element matching selector/i, "no-element-for-selector"],
  [/not clickable|not an element|not visible/i, "not-clickable"],
  [/waiting .*failed|timeout/i, "timeout"],
  [/detached|execution context was destroyed|frame/i, "page-changed"],
  [/target closed|session closed|connection closed|protocol error/i, "browser-closed"],
];

// An error of the browser in fixed words for the log. Its message is never logged, for it can hold a name or what was typed.
export function unexpectedErrorKind(error: unknown): { errorName: string; reason: string } {
  if (!(error instanceof Error)) return { errorName: "NonError", reason: "other" };
  return { errorName: NAMES.has(error.name) ? error.name : "Other", reason: KINDS.find(([pattern]) => pattern.test(error.message))?.[1] ?? "other" };
}
