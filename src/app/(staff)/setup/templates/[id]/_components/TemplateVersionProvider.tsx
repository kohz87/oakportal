"use client";

import { useMemo, useState, type ReactNode } from "react";
import { saveQueue } from "../_lib/save-queue";
import { TemplateVersionContext } from "./template-version-context";

export interface TemplateVersionProviderProps {
  /** The version the page loaded with. */
  version: number;
  children: ReactNode;
}

// Holds the version this page's saves carry, and lets them wait for each other. It moves on only with the page's own saves: a refresh for another reason must not give text
// opened earlier a newer version, or it would overwrite a colleague's change.
export function TemplateVersionProvider({ version: loaded, children }: TemplateVersionProviderProps) {
  const [version, setVersion] = useState(loaded);
  const [save] = useState(() => saveQueue(loaded, setVersion));
  const token = useMemo(() => ({ version, save }), [version, save]);
  return <TemplateVersionContext.Provider value={token}>{children}</TemplateVersionContext.Provider>;
}
