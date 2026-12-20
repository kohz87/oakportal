"use client";

import { useState } from "react";
import { diffFieldSetup } from "./diff-field-setup";
import type { FieldSetup } from "./field-setup";

// Holds one question's settings while the person edits them. patchJson is the JSON of what changed from the original
// (empty when nothing did), ready for the save action. The state starts from original once: key the caller by question id.
export function useFieldSetup(original: FieldSetup): { value: FieldSetup; update: (change: Partial<FieldSetup>) => void; patchJson: string } {
  const [value, setValue] = useState<FieldSetup>(original);
  const update = (change: Partial<FieldSetup>) => setValue((previous) => ({ ...previous, ...change }));
  const patch = diffFieldSetup(original, value);
  return { value, update, patchJson: patch ? JSON.stringify(patch) : "" };
}
