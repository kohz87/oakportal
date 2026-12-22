"use client";

import type { ReactNode } from "react";
import { BackScopeContext } from "@/components/ui/back-scope-context";

/** Tells the Back buttons and the remembered list values below whose they are. */
export function BackScopeProvider({ scope, children }: { scope: string; children: ReactNode }) {
  return <BackScopeContext.Provider value={scope}>{children}</BackScopeContext.Provider>;
}
