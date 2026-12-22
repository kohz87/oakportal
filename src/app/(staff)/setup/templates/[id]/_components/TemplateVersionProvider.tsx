"use client";

import { useMemo, useState, type ReactNode } from "react";
import { TemplateVersionContext } from "./template-version-context";

export interface TemplateVersionProviderProps {
  /** The version the page loaded with. */
  version: number;
  children: ReactNode;
}

// Holds the version this page's saves carry. It moves on only with the page's own saves: a refresh for another reason must not give text
// opened earlier a newer version, or it would overwrite a colleague's change.
export function TemplateVersionProvider({ version: loaded, children }: TemplateVersionProviderProps) {
  const [version, setVersion] = useState(loaded);
  const token = useMemo(() => ({ version, moveOn: setVersion }), [version]);
  return <TemplateVersionContext.Provider value={token}>{children}</TemplateVersionContext.Provider>;
}
