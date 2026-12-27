"use client";

import { createContext } from "react";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

export interface TemplateScreen {
  /** The text on the screen now, published or not. */
  doc: TiptapNode;
  pageSize: string;
  /** What its fields are called, by key. */
  names: ReadonlyMap<string, string>;
  /** Selects the link to a section that can't print where it stands; null when there is none. */
  showStray: (() => void) | null;
}

// Lets the buttons in the head of a template's page ask for what is on the screen at the moment they are pressed.
export const TemplateScreenContext = createContext<(() => TemplateScreen) | null>(null);
