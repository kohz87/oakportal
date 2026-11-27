"use client";

import Link from "next/link";
import { MoreMenu } from "@/components/ui";

export interface ServicesArchivedMenuProps {
  /** True while the Archived view is showing. */
  archived: boolean;
  /** Link that switches between the archived and the active view, keeping search and family. */
  href: string;
}

// A "..." menu in the services card toolbar: the Archived view lives here, so the status tabs stay as in the mockup.
export function ServicesArchivedMenu({ archived, href }: ServicesArchivedMenuProps) {
  return (
    <MoreMenu label="More views">
      {(close) => (
        <Link href={href} onClick={close} aria-current={archived ? "page" : undefined}>
          {archived ? "Back to active services" : "Archived services"}
        </Link>
      )}
    </MoreMenu>
  );
}
