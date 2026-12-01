"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { Drawer } from "@/components/ui";
import { DrawerClose } from "../../_shared/DrawerClose";

export interface DeadlineDrawerFrameProps {
  closeHref: string;
  children: ReactNode;
}

// The deadline drawer. Closing it removes the deadline param from the address bar.
export function DeadlineDrawerFrame({ closeHref, children }: DeadlineDrawerFrameProps) {
  const router = useRouter();
  return (
    <Drawer open hideClose label="Deadline" onClose={() => router.push(closeHref, { scroll: false })}>
      {children}
      <DrawerClose href={closeHref} label="Close deadline panel" />
    </Drawer>
  );
}
