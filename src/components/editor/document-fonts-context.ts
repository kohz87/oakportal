"use client";

import { createContext } from "react";
import type { FontKey } from "@/lib/templates/letter/document-fonts";

// The fonts whose files are on this server (bundled-fonts.ts), given once by the staff layout: the font controls offer no others.
export const DocumentFontsContext = createContext<readonly FontKey[]>([]);
