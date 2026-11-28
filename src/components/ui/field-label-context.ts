"use client";

import { createContext } from "react";

// Holds the id of the element with a Field's label text (see Field).
export const FieldLabelContext = createContext<string | undefined>(undefined);
