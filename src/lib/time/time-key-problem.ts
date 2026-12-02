import { isTimeKey } from "./is-time-key";
import { parseTimeInput } from "./parse-time-input";
import { TIME_MESSAGE } from "./time-message";

// What is wrong with a value typed for a placeholder, in plain words, or null. Only a time box (see isTimeKey) can be wrong: a
// value there that is not a time of day ("abc") must never reach a document as the time. A blank value is not a problem here.
export function timeKeyProblem(key: string, value: string): string | null {
  const text = value.trim();
  if (text === "" || !isTimeKey(key)) return null;
  return parseTimeInput(text) === null ? TIME_MESSAGE : null;
}
