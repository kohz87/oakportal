"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { withSearchParam } from "./with-search-param";

// Returns setFilter(key, value, alsoDrop?): sets one search parameter (null or blank removes it),
// removes the alsoDrop parameters (for example page and deadline) and replaces the history entry,
// keeping every other parameter.
export function useUrlFilter(): (key: string, value: string | null, alsoDrop?: readonly string[]) => void {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  return useCallback(
    (key: string, value: string | null, alsoDrop: readonly string[] = []) => {
      let query = withSearchParam(searchParams.toString(), key, value);
      for (const drop of alsoDrop) query = withSearchParam(query, drop, null);
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );
}
