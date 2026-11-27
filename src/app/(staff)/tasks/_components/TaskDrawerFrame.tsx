"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { Button, Drawer } from "@/components/ui";

export interface TaskDrawerFrameProps {
  closeHref: string;
  children: ReactNode;
}

// The task drawer. Closing it (button, Escape or the scrim) removes the task param from the address bar.
export function TaskDrawerFrame({ closeHref, children }: TaskDrawerFrameProps) {
  const router = useRouter();
  const close = () => router.push(closeHref, { scroll: false });
  return (
    <Drawer open label="Task" onClose={close}>
      <div className="acts drawer-bar">
        <Button size="sm" onClick={close}>
          Close
        </Button>
      </div>
      {children}
    </Drawer>
  );
}
