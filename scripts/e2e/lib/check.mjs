// Throws when a visible expectation is not met. The message says what was expected.
export function check(condition, message) {
  if (!condition) throw new Error("Expected: " + message);
}
