import type { Element } from "domhandler";
import { resolutionRun } from "./resolution-run";
import type { ResolutionPrototype } from "./resolution-prototype";
import { setTextValue } from "./set-text-value";
import { wordElement } from "./word-element";

// A run holding some text.
export function resolutionTextRun(prototype: ResolutionPrototype, value: string, bold: boolean): Element {
  const text = wordElement("w:t");
  setTextValue(text, value);
  return resolutionRun(prototype, [text], bold);
}
