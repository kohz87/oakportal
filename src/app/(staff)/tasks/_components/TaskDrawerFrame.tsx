"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { Drawer } from "@/components/ui";

export interface TaskDrawerFrameProps {
  closeHref: string;
  children: ReactNode;
}

// The task drawer. Closing it (Escape or the scrim; the Close button is in the body) removes the task param from the address bar.
export function TaskDrawerFrame({ closeHref, children }: TaskDrawerFrameProps) {
  const router = useRouter();
  return (
    <Drawer open hideClose label="Task" onClose={() => router.push(closeHref, { scroll: false })}>
      {children}
    </Drawer>
  );
}
