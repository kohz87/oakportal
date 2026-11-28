"use client";

import { useContext } from "react";
import { FieldLabelContext } from "./field-label-context";

export function useFieldLabelId(): string | undefined {
  return useContext(FieldLabelContext);
}
