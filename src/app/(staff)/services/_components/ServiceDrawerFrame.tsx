"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { Drawer } from "@/components/ui";
import { DrawerClose } from "../../_shared/DrawerClose";

export interface ServiceDrawerFrameProps {
  closeHref: string;
  children: ReactNode;
}

// The service drawer. Closing it removes the service param from the address bar.
export function ServiceDrawerFrame({ closeHref, children }: ServiceDrawerFrameProps) {
  const router = useRouter();
  return (
    <Drawer open hideClose label="Service" onClose={() => router.push(closeHref, { scroll: false })}>
      {children}
      <DrawerClose href={closeHref} label="Close service panel" />
    </Drawer>
  );
}
