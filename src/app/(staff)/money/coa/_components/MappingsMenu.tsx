"use client";

import Link from "next/link";
import { MoreMenu } from "@/components/ui";

// The page head's More menu: the way to the accounting-system mappings card, which is off the default page.
export function MappingsMenu({ shown }: { shown: boolean }) {
  return (
    <MoreMenu label="More options">
      {() => <Link href={shown ? "/money/coa" : "/money/coa?mappings=1"}>{shown ? "Hide accounting system mappings" : "Accounting system mappings"}</Link>}
    </MoreMenu>
  );
}
