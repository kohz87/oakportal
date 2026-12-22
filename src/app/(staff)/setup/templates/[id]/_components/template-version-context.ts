"use client";

import { createContext } from "react";
import type { SendSave } from "../_lib/save-queue";

export interface TemplateVersionToken {
  /** The version this page loaded with or last saved. The next save makes the one after it. */
  version: number;
  /** Every save of the page goes through this: it waits for the page's other saves and carries the version they made. */
  save: SendSave;
}

// Shared by the parts of a template's page that save on their own (the text, the field types, the Word file), so one's save does not make
// the others look out of date. Without a provider the version is 0, which the server refuses.
export const TemplateVersionContext = createContext<TemplateVersionToken>({ version: 0, save: (send) => send(0) });
