"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { Drawer } from "@/components/ui";

export interface DeadlineDrawerFrameProps {
  closeHref: string;
  children: ReactNode;
}

// The deadline drawer. It has the standard X (which asks before throwing away typed text); closing removes the deadline param from the address bar.
export function DeadlineDrawerFrame({ closeHref, children }: DeadlineDrawerFrameProps) {
  const router = useRouter();
  return (
    <Drawer open label="Deadline" onClose={() => router.push(closeHref, { scroll: false })}>
      {children}
    </Drawer>
  );
}
