"use client";

import type { ReactNode } from "react";
import type { FontKey } from "@/lib/templates/letter/document-fonts";
import { DocumentFontsContext } from "./document-fonts-context";

// Tells every document editor inside which fonts it can offer.
export function DocumentFontsProvider({ fonts, children }: { fonts: readonly FontKey[]; children: ReactNode }) {
  return <DocumentFontsContext value={fonts}>{children}</DocumentFontsContext>;
}
