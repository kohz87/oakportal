"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";

// The drawer's Close button, in the header row beside the company (mockup).
export function TaskDrawerClose({ href }: { href: string }) {
  const router = useRouter();
  return (
    <Button size="sm" onClick={() => router.push(href, { scroll: false })}>
      Close
    </Button>
  );
}
