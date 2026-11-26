"use client";

import { usePathname, useRouter } from "next/navigation";
import { ChipGroup } from "@/components/ui";
import { AUDIT_KIND_OPTIONS } from "./audit-kind-options";

export interface KindFilterChipsProps {
  kind: string;
}

// Kind chips for the audit history. Each chip sets ?kind= in the URL.
export function KindFilterChips({ kind }: KindFilterChipsProps) {
  const router = useRouter();
  const pathname = usePathname();
  return (
    <ChipGroup
      label="Filter the history"
      options={AUDIT_KIND_OPTIONS}
      value={kind}
      onChange={(next) => router.push(next === "all" ? pathname : pathname + "?kind=" + next, { scroll: false })}
    />
  );
}
