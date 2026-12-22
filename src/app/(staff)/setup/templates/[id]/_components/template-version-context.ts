"use client";

import { createContext } from "react";

export interface TemplateVersionToken {
  /** The version the next save of this page carries; the server refuses it when someone else has saved since. */
  version: number;
  /** Called with the new version after a save from this page worked. */
  moveOn: (version: number) => void;
}

// Shared by the parts of a template's page that save on their own (the text, the field types, the Word file), so one's save does not make
// the others look out of date. Without a provider the version is 0, which the server refuses.
export const TemplateVersionContext = createContext<TemplateVersionToken>({ version: 0, moveOn: () => undefined });
