"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";

// The Close button pinned to the top right of a drawer, for drawers whose body has no header row of its own.
export function DrawerClose({ href }: { href: string }) {
  const router = useRouter();
  return (
    <Button size="sm" className="drawer-x" onClick={() => router.push(href, { scroll: false })}>
      Close
    </Button>
  );
}
