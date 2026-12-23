"use client";

import type { ReactNode } from "react";
import { FieldLabelContext } from "./field-label-context";

// Field tells the control inside it which element holds the label text, so a control that draws its own list (the company
// picker) can be named by the label alone and not by the label plus every option.
export function FieldLabelProvider({ id, children }: { id: string | undefined; children: ReactNode }) {
  return <FieldLabelContext.Provider value={id}>{children}</FieldLabelContext.Provider>;
}
