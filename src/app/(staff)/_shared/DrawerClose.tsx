"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";

// The Close button at the top right of a drawer whose body has no header row of its own. Render it after the body: it sits first
// on screen (CSS order) and stays in view while the drawer scrolls, but comes last in the tab order, so opening the drawer
// focuses its first real control, not Close. The label says which panel it closes, so it is not confused with "Close with proof".
export function DrawerClose({ href, label = "Close panel" }: { href: string; label?: string }) {
  const router = useRouter();
  return (
    <div className="drawer-x">
      <Button size="sm" aria-label={label} onClick={() => router.push(href, { scroll: false })}>
        Close
      </Button>
    </div>
  );
}
