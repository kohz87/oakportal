"use client";

import type { ReactNode } from "react";
import { MoreMenu } from "@/components/ui";

// The "…" menu in the client header: it holds every header action that is not a main button.
export function CompanyMoreMenu({ children }: { children: ReactNode }) {
  return <MoreMenu label="More actions for this client">{() => children}</MoreMenu>;
}
