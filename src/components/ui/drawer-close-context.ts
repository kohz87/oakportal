"use client";

import { createContext } from "react";

// What the X in a drawer's header row does: the drawer's own close, which asks before throwing away what was typed.
export const DrawerCloseContext = createContext<() => void>(() => {});
