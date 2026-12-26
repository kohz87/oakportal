"use client";

import Link from "next/link";
import { MoreMenu } from "@/components/ui";

// The "…" menu in the head of the templates list, for owners: Remove all but….
export function TemplatesHeadMenu() {
  return (
    <MoreMenu label="More actions for templates">
      {(close) => (
        <Link href="/setup/templates/clear" onClick={close}>
          Remove all but…
        </Link>
      )}
    </MoreMenu>
  );
}
