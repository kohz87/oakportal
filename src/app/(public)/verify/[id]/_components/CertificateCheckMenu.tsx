"use client";

import type { ReactNode } from "react";
import { MoreMenu } from "@/components/ui/MoreMenu";

// The certificate's single "…": the PDF check sits inside it, so the page keeps the mockup's one button row.
export function CertificateCheckMenu({ children }: { children: ReactNode }) {
  return <MoreMenu label="More ways to check this certificate">{() => children}</MoreMenu>;
}
